import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'status-page',
    term: 'Status page',
    definition:
      'A public page where a company posts the state of its services and incident updates for customers. Only the communications lead posts on it during an incident.',
    aws: 'AWS Health Dashboard (the provider page for AWS itself)',
    gcp: 'Google Cloud Service Health',
    azure: 'Azure status page',
  },
  {
    id: 'stakeholder-update',
    term: 'Stakeholder update',
    definition:
      'A short internal summary for leaders, support, and account managers during an incident. It has the numbers, the decisions, and any decision that needs a leader.',
  },
  {
    id: 'update-cadence',
    term: 'Update cadence',
    definition:
      'The promised interval between incident updates, set by severity, for example every 30 minutes at SEV1. The update goes out at the promised time, also when nothing changed.',
  },
  {
    id: 'monitoring-state',
    term: 'Monitoring (incident state)',
    definition:
      'The incident state after the mitigation, while the SLI recovers. The incident moves to "resolved" only when the SLI meets its target for an agreed window and backlogs are drained.',
  },
  {
    id: 'communications-handoff',
    term: 'Communications handoff',
    definition:
      'A note from one communications lead to the next. It lists the last post and its time, the next due time, the audiences, and the open questions.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd32-comms-channels',
    title: 'Three channels, three audiences',
    cols: 4,
    rows: 3,
    groups: [{ id: 'g-work', label: 'Working channel', col: 0, row: 0, w: 2, h: 3 }],
    nodes: [
      { id: 'ic', kind: 'process', label: 'IC', sub: 'facts, decisions', col: 0, row: 0 },
      { id: 'ops', kind: 'process', label: 'Operations lead', col: 0, row: 1 },
      { id: 'sme', kind: 'process', label: 'SMEs', col: 0, row: 2 },
      { id: 'comms', kind: 'process', label: 'Comms lead', sub: 'only poster', col: 2, row: 1 },
      { id: 'stake', kind: 'note', label: 'Stakeholder chan', sub: 'leaders, AMs', col: 3, row: 0 },
      { id: 'support', kind: 'client', label: 'Support', sub: 'reply text', col: 3, row: 1 },
      { id: 'status', kind: 'external', label: 'Status page', sub: 'customers', col: 3, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'ic', to: 'ops', kind: 'link' },
      { id: 'w2', from: 'ops', to: 'sme', kind: 'link' },
      { id: 'f1', from: 'ic', to: 'comms', kind: 'sync', label: 'facts' },
      { id: 'o1', from: 'comms', to: 'stake', kind: 'async', label: 'summary' },
      { id: 'o2', from: 'comms', to: 'support', kind: 'async', label: 'approved text' },
      { id: 'o3', from: 'comms', to: 'status', kind: 'async', label: 'post' },
    ],
    steps: [
      {
        caption: 'The working channel is for responders only: the IC, the operations lead, and the SMEs.',
        active: ['g-work', 'ic', 'ops', 'sme', 'w1', 'w2'],
      },
      {
        caption: 'The IC gives facts to the communications lead at each checkpoint. Nobody else in the working channel writes for outside readers.',
        active: ['ic', 'comms', 'f1'],
        packet: 'f1',
      },
      {
        caption: 'The communications lead sends a summary to leaders, reply text to support, and a post to customers. Questions come back to the communications lead.',
        active: ['comms', 'stake', 'support', 'status', 'o1', 'o2', 'o3'],
        packet: 'o3',
      },
    ],
  },
  {
    id: 'd32-update-states',
    title: 'Incident states on the status page',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'inv', kind: 'note', label: 'Investigating', sub: 'impact known', col: 0, row: 0 },
      { id: 'idf', kind: 'note', label: 'Identified', sub: 'cause area known', col: 1, row: 0 },
      { id: 'mon', kind: 'note', label: 'Monitoring', sub: 'fix applied', col: 2, row: 0 },
      { id: 'res', kind: 'note', label: 'Resolved', sub: 'SLI met 30 min', col: 3, row: 0 },
      { id: 'early', kind: 'note', label: 'Resolved early', sub: 'errors still 4%', col: 2, row: 1 },
      { id: 'reop', kind: 'note', label: 'Reopened', sub: 'trust lost', col: 3, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'inv', to: 'idf', kind: 'sync' },
      { id: 's2', from: 'idf', to: 'mon', kind: 'sync', label: 'mitigated' },
      { id: 's3', from: 'mon', to: 'res', kind: 'sync', label: 'SLI window ok' },
      { id: 's4', from: 'mon', to: 'early', kind: 'sync', label: 'too soon' },
      { id: 's5', from: 'early', to: 'reop', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Post "investigating" with the impact as soon as you know it. You do not need the cause.',
        active: ['inv'],
      },
      {
        caption: 'Move to "identified" when the team knows the area of the cause, and to "monitoring" after the mitigation.',
        active: ['idf', 'mon', 's1', 's2'],
        packet: 's2',
      },
      {
        caption: 'Move to "resolved" only after the SLI meets its target for the agreed window, for example 30 minutes, and backlogs are drained.',
        active: ['mon', 'res', 's3'],
        packet: 's3',
      },
      {
        caption: 'A "resolved" post while errors continue forces a reopen. Customers then trust the next post less.',
        active: ['early', 'reop', 's4', 's5'],
        failed: ['early', 'reop'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '32.3',
  title: 'Communication during incidents',
  minutes: 22,
  objectives: [
    'Write a status update with impact, actions, and next update time.',
    'Select the audience, the channel, and the cadence of updates for each severity.',
    'Find speculation, internal data, and an early "resolved" claim in an agent-drafted customer update.',
  ],
  pretest: [
    {
      id: '32.3.p1',
      type: 'choice',
      exercise: 'review',
      prompt: 'A SEV1 was declared 12 minutes ago. The cause is unknown. Which first status-page post is best?',
      options: [
        {
          id: 'a',
          text: '"Investigating: card checkout fails for some customers in Europe since 09:12 UTC. Other payment methods work. Next update 09:45 UTC."',
          correct: true,
          why: 'It gives the state, the impact in user terms, the start time, a workaround, and the next update time. It does not guess the cause.',
        },
        {
          id: 'b',
          text: '"We are seeing some issues. We are looking into it."',
          correct: false,
          why: 'It says nothing that a customer can act on: no flow, no region, no time, no next update. Support still has no text to send.',
        },
        {
          id: 'c',
          text: '"Checkout fails because of an AWS outage. It will be fixed in 20 minutes."',
          correct: false,
          why: 'It guesses the cause and gives an ETA that nobody measured. If either is wrong, the team must correct it in public.',
        },
        {
          id: 'd',
          text: 'Wait until the cause is known, so the first post is accurate.',
          correct: false,
          why: 'Silence makes customers and leaders ask the responders directly. The impact is already known, and that is enough for a first post.',
        },
      ],
      explanation: 'A first post needs the impact, not the cause. Post it within 15 minutes of a SEV1 declaration.',
    },
    {
      id: '32.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'During a SEV1, the VP asks the operations lead for an ETA four times in 30 minutes. No stakeholder update has gone out. What happens to the response?',
      options: [
        {
          id: 'a',
          text: 'The operations lead stops work to answer each time, and the mitigation comes later.',
          correct: true,
          why: 'Each question breaks the focus of the person who makes the changes. Regular stakeholder updates remove the reason to ask.',
        },
        {
          id: 'b',
          text: 'Nothing: the operations lead can ignore the questions.',
          correct: false,
          why: 'In practice people answer a VP. The questions also spread to other channels when nobody answers.',
        },
        {
          id: 'c',
          text: 'The response gets faster, because the VP adds pressure.',
          correct: false,
          why: 'Pressure does not add information or hands. It adds interruptions to the person on the critical path.',
        },
        {
          id: 'd',
          text: 'The IC must answer instead, which is the IC job.',
          correct: false,
          why: 'The IC gives facts to the communications lead, who answers leaders. If the IC answers every question, nobody watches the incident.',
        },
      ],
      explanation: 'Questions from leaders are a signal of missing updates. Fix the cadence, and route the questions to the communications lead.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'SEV1: card checkout fails for about 30% of customers in Europe since 09:12 UTC. In 40 minutes, 22 people join the incident channel. The VP asks for an ETA four times. Support gets 300 tickets and has no text to send.',
    },
    {
      kind: 'p',
      text: 'The first status-page post comes at 09:58 and says "We are seeing some issues". An engineer writes "it is the AWS outage" in a public forum. AWS Health shows no event.',
    },
  ],
  segments: [
    {
      id: '32.3.s1',
      heading: 'Three channels, three audiences',
      blocks: [
        {
          kind: 'p',
          text: 'The working channel is for responders only: the IC, the operations lead, and the SMEs. The stakeholder channel gets short {{term:stakeholder-update|stakeholder updates}} for leaders, support, and account managers. Their questions go to the {{term:communications-lead|communications lead}}.',
        },
        {
          kind: 'p',
          text: 'The external channel is the {{term:status-page|status page}} and customer email. Only the communications lead posts outside the working channel, with facts from the IC.',
        },
        { kind: 'diagram', diagramId: 'd32-comms-channels', caption: 'Step through the flow of facts from the IC to each audience.' },
        {
          kind: 'ask',
          question: 'In the scenario, 22 people joined the working channel. Why is that a problem?',
          answer:
            'Most of them only want status. They add questions and noise, and the responders lose the thread of the work. Move them to the stakeholder channel, and give them updates on a schedule.',
        },
      ],
    },
    {
      id: '32.3.s2',
      heading: 'The update template',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:status-update|status update}} has fixed fields. A reader must find the same facts in the same place in every update.',
        },
        {
          kind: 'table',
          head: ['Field', 'Example'],
          rows: [
            ['State', 'Monitoring'],
            ['Impact in user terms', 'Card checkout fails for about 30% of customers in Europe since 09:12 UTC.'],
            ['What the team does now', 'We moved card traffic to the backup payment path.'],
            ['Workaround', 'Other payment methods work.'],
            ['Next update', 'Next update at 11:00 UTC.'],
          ],
        },
        {
          kind: 'p',
          text: 'Leave out guesses about the cause, an ETA that nobody measured, and blame. Also leave out names of people or customers, internal hostnames, secrets, and personal data.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A customer email address or an order ID with personal data on a public page is a data exposure. It can start a second incident with legal duties. Write "some orders", not an order ID.',
        },
      ],
    },
    {
      id: '32.3.s3',
      heading: 'Cadence by severity',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:update-cadence|update cadence}} depends on the severity. Post at the promised time, also when nothing changed: "No change. Next update 11:00 UTC." Silence makes people ask the responders directly, and that slows the work.',
        },
        {
          kind: 'table',
          head: ['Severity', 'First post', 'Interval', 'Audience'],
          rows: [
            ['SEV1', 'Within 15 min of the declaration', 'Every 30 min', 'Status page, stakeholders, support'],
            ['SEV2', 'Within 30 min', 'Every 60 min', 'Status page if customers see it, stakeholders'],
            ['SEV3', 'Internal note', 'At state changes', 'Internal only'],
          ],
        },
        {
          kind: 'ask',
          question: 'The 10:30 update is due, and nothing has changed since 10:00. Why post anyway?',
          answer:
            'Readers cannot tell "no change" from "nobody is working". A short post at the promised time keeps trust and stops direct questions to the responders.',
        },
      ],
    },
    {
      id: '32.3.s4',
      heading: 'State changes and the end',
      blocks: [
        {
          kind: 'p',
          text: 'Use the {{term:monitoring-state|monitoring state}} after the mitigation, while the SLI recovers. Use "resolved" only when the SLI meets its target for an agreed window, for example 30 minutes, and backlogs are drained.',
        },
        { kind: 'diagram', diagramId: 'd32-update-states', caption: 'Step through the states and the cost of an early "resolved".' },
        {
          kind: 'p',
          text: 'For a security incident, legal and the security lead approve the external text. Do not post details that help an attacker, or facts that the team has not scoped yet (lesson 32.7).',
        },
        {
          kind: 'p',
          text: 'A {{term:communications-handoff|communications handoff}} note lists the last post and its time, the next due time, the audiences, and the open questions.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the 10:30 UTC update for the checkout SEV1',
    problem: [
      {
        kind: 'p',
        text: 'At 10:22 the operations lead moved card traffic to the backup payment path. The error ratio falls: 9.8% at 10:20, 4.0% at 10:28. 4,100 checkouts have failed since 09:12. Write the external update and the internal version.',
      },
    ],
    steps: [
      { text: 'State: monitoring. The mitigation is in place, and the error ratio falls. It is not "resolved", because the SLI is still above the target.', fade: 0 },
      {
        text: 'Impact: "Since 09:12 UTC, card checkout failed for about 30% of customers in Europe. Other regions and existing orders are not affected."',
        fade: 2,
      },
      { text: 'Action: "We moved card traffic to the backup payment path. Errors are going down."', fade: 0 },
      { text: 'Workaround: "Other payment methods work."', fade: 1 },
      { text: 'Next update: "11:00 UTC."', fade: 1 },
      {
        text: 'Internal version: add the numbers (4,100 failed checkouts, the burn rate, the IC name) and the decisions that need a leader.',
        fade: 0,
      },
    ],
    result:
      'The external post has a state, the user impact, the action, a workaround, and the next update time. The internal version adds the numbers and the decisions.',
  },
  failureModes: [
    {
      title: 'Silence',
      symptom: 'Leaders and customers ask the responders directly, and the mitigation slows down.',
      signals:
        'The last post is at 09:58, and the promised 10:28 post does not come. Support tickets increase three times in 20 minutes. Leaders send direct messages to responders.',
      fix: 'The communications lead posts on time, also with "no change", and uses a timer for each due time.',
    },
    {
      title: 'A guess that the team must take back',
      symptom: 'The company corrects a public statement about the cause.',
      signals: 'A public post says "AWS outage". AWS Health shows no event. A correction follows 40 minutes later.',
      fix: 'Write what you see, not why it happens. The cause goes into the postmortem after the evidence is complete.',
    },
    {
      title: 'Early "resolved"',
      symptom: 'The incident opens again after the team said it was over.',
      signals: '"Resolved" at 10:40. The error ratio is 4% at 10:45. The incident opens again at 10:52.',
      fix: 'Stay in "monitoring" until the SLI meets the target for the agreed window.',
    },
  ],
  drill: {
    id: '32.3.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'c', 'e'],
    prompt:
      'An agent drafted a status-page post and a stakeholder update from the incident channel. The error-ratio panel export is attached at the end. Mark the lines that must not go out.',
    artifact: {
      title: 'Draft: status page post + stakeholder update (agent: comms-assistant), 10:38 UTC',
      language: 'markdown',
      lines: [
        '### Status page — Card checkout errors in Europe',
        '**Resolved** — 10:38 UTC',
        'Between 09:12 and 10:30 UTC, card checkout failed for about 30% of customers in Europe.',
        'The cause was an AWS outage in eu-west-1 that affected our payment gateway.',
        'We moved card traffic to our backup payment path at 10:22.',
        'We do not have an estimate for when the primary path will be back.',
        'Affected example: order 88412-DE (a.becker@acme-gmbh.de, Acme GmbH) failed at 09:47.',
        'This is our final update for this incident.',
        '',
        '### Stakeholder update (internal)',
        'IC: R. Okafor. Comms: L. Haas. 4,100 failed checkouts since 09:12.',
        'Errors on pay-gw-2.prod.internal stopped after the switch to the backup path.',
        'Decision needed: approve a credit for merchants with > 100 failed checkouts.',
        '',
        '### Attached panel export: checkout 5xx ratio, EU',
        '10:20 9.8% | 10:25 6.3% | 10:30 4.4% | 10:35 4.0% | target < 0.5%',
      ],
    },
    defects: [
      {
        lines: [4],
        title: 'The post guesses the cause and blames a vendor',
        why: 'No AWS Health event exists, and the channel has no evidence of an AWS fault. If the guess is wrong, the company must correct it in public, and the vendor relationship suffers.',
        fix: 'Remove the cause. Write what customers see and what the team does.',
      },
      {
        lines: [2, 3, 8],
        title: '"Resolved" while the panel shows 4% errors, with no next update',
        why: 'The attached panel shows 4.4% at 10:30 and 4.0% at 10:35, eight times the target. Line 3 says that the failure ended at 10:30, which is false. "Final update" removes the next update time, so customers get no news if errors stay.',
        fix: 'Use "Monitoring" and add "Next update at 11:00 UTC". Post "resolved" after the SLI meets its target for the agreed window.',
      },
      {
        lines: [7],
        title: 'Customer name and personal data on a public page',
        why: 'The line publishes a customer company, an order ID, and a personal email address. This is a personal-data exposure, and it can trigger legal duties.',
        fix: 'Remove the line. Contact the affected customer through the account team, not through the status page.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'The team has no measured ETA, so the post gives none. This is correct and honest.',
      },
      {
        lines: [12],
        why: 'The internal hostname is acceptable in the internal stakeholder update. It must not appear on the public post, and it does not.',
      },
    ],
    explanation:
      'Compare the draft with the evidence, not only with the template. The panel at the end contradicts "resolved". The public part guesses a cause and exposes personal data.',
  },
  retrieval: [
    {
      id: '32.3.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'e'],
      prompt:
        'SEV2: since 14:05 UTC, product search returns no results for about 15% of queries in all regions. Browsing by category works. The team turned off the new ranking flag at 14:31, and errors fall. Write the 14:40 UTC external status update in 3–5 lines.',
      modelAnswer: [
        'Monitoring — 14:40 UTC.',
        'Since 14:05 UTC, about 15% of product searches returned no results. Browsing by category was not affected.',
        'We reverted a recent search change at 14:31. Search results are returning to normal.',
        'You can find products by category in the meantime. Next update at 15:40 UTC.',
      ],
      rubric: [
        { id: 'r1', text: 'States the state ("monitoring" or "identified"), not "resolved".' },
        { id: 'r2', text: 'Gives the impact in user terms with the start time in UTC and the share.' },
        { id: 'r3', text: 'States the action without internal names, flags, or hostnames.' },
        { id: 'r4', text: 'Gives a workaround.' },
        { id: 'r5', text: 'Gives the next update time, within 60 minutes for a SEV2.' },
        { id: 'r6', text: 'Has no guess about the cause, no ETA, and no blame.' },
      ],
      passCount: 4,
      explanation:
        'The update tells customers what fails, since when, what to do now, and when they hear more. Internal detail goes to the stakeholder update.',
    },
    {
      id: '32.3.r2',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'Review this SEV1 status update before it goes out. The incident started at 07:50 UTC and the mitigation is still running. Mark any line that must change, or approve it.',
      artifact: {
        title: 'Draft status update, 08:30 UTC',
        language: 'markdown',
        lines: [
          '**Investigating** — 08:30 UTC',
          'Since 07:50 UTC, about 20% of customers in North America cannot log in to the mobile app.',
          'Web login and existing sessions work.',
          'We do not know the cause yet. We are moving login traffic to a second set of servers.',
          'The share of affected customers has not changed since our 08:00 update.',
          'Next update at 09:00 UTC.',
        ],
      },
      defects: [],
      explanation:
        'Approve. The update has a state and the impact with a share and a UTC start time. It also has a workaround, the action, and the next update time 30 minutes later. Line 4 says "we do not know the cause yet": this is honest, and it is not a guess. Line 5 reports "no change", which is correct at a promised update time.',
    },
    {
      id: '32.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'A SEV1 was declared 13 minutes ago. The team knows the impact but not the cause. The IC thinks the cause is a bad config push, with about 60% confidence. What does the first external post say? Give your reason.',
      options: [
        {
          id: 'a',
          text: 'Post "investigating" with the impact, a workaround if one exists, and the next update time. Leave out the cause.',
          correct: true,
          why: 'Customers need the impact now. A 60% guess about the cause can be wrong, and a public correction costs more trust than silence about the cause.',
        },
        {
          id: 'b',
          text: 'Post "identified: a configuration change caused the problem".',
          correct: false,
          why: 'The team has not confirmed the cause. If the guess is wrong, the post must be corrected in public.',
        },
        {
          id: 'c',
          text: 'Wait until the cause is confirmed, and then post once with all facts.',
          correct: false,
          why: 'Waiting breaks the 15-minute first-post rule. Support and customers have no information while the tickets grow.',
        },
        {
          id: 'd',
          text: 'Post the internal timeline, so that customers see the work.',
          correct: false,
          why: 'An internal timeline has names, hostnames, and guesses. It is not written for customers.',
        },
      ],
      explanation: 'The first external post is about impact. The cause can wait for evidence and the postmortem.',
    },
    {
      id: '32.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the status-page states of one incident in the correct order.',
      items: [
        { id: 'a', text: 'Investigating: the impact is known, the cause is not.' },
        { id: 'b', text: 'Identified: the team knows the area of the cause.' },
        { id: 'c', text: 'Monitoring: the mitigation is applied, and the SLI recovers.' },
        { id: 'd', text: 'Resolved: the SLI meets its target for the agreed window, and backlogs are drained.' },
      ],
      explanation: 'Each state tells customers what to expect. "Resolved" needs evidence over a window, not one good data point.',
    },
    {
      id: '32.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'b'],
      prompt: 'An incident is a confirmed security incident with possible access to customer data. Who approves the external text?',
      options: [
        {
          id: 'a',
          text: 'Legal and the security lead, with the communications lead writing the text.',
          correct: true,
          why: 'Security text has legal effects and can help an attacker. Legal and security check both before anything goes out.',
        },
        {
          id: 'b',
          text: 'The communications lead alone, as for any incident.',
          correct: false,
          why: 'The communications lead writes the text, but a security incident needs legal and security approval.',
        },
        {
          id: 'c',
          text: 'The on-call engineer, because that person knows the facts best.',
          correct: false,
          why: 'The engineer knows the technical facts, but not the legal duties or what details help an attacker.',
        },
        {
          id: 'd',
          text: 'Nobody: security incidents get no external text.',
          correct: false,
          why: 'Customers and authorities can have a right to notice. The decision is made with legal, not skipped.',
        },
      ],
      explanation: 'For a security incident, external text needs legal and security approval before it goes out.',
    },
  ],
  checklist: [
    'Each update has a state, impact in user terms, the action, and a next update time.',
    'Updates arrive at the promised time, also when nothing changed.',
    'No update guesses the cause, blames a person or a vendor, or contains internal or personal data.',
    '"Resolved" comes only after the SLI meets its target for the agreed window.',
    'Legal and the security lead approve external text for a security incident.',
  ],
  glossary: ['status-page', 'stakeholder-update', 'update-cadence', 'monitoring-state', 'communications-handoff'],
};
