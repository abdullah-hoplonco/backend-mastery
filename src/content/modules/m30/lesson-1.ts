import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'threat-model',
    term: 'Threat model',
    definition:
      'A written analysis of a system: what can go wrong, which threats matter most, and what the team does about each one. It has a data-flow diagram, a threat list, and decisions with owners.',
  },
  {
    id: 'data-flow-diagram',
    term: 'Data-flow diagram (DFD)',
    definition:
      'A diagram of how data moves through a system. It has five element kinds: external entity, process, data store, data flow, and trust boundary.',
  },
  {
    id: 'external-entity',
    term: 'External entity (DFD)',
    definition:
      'A person or system outside your control that sends data to the system or gets data from it. Examples: a user or a vendor API.',
  },
  {
    id: 'dfd-process',
    term: 'Process (DFD)',
    definition: 'An element of a data-flow diagram that runs code and changes data, such as a service, a worker, or a function.',
  },
  {
    id: 'dfd-data-store',
    term: 'Data store (DFD)',
    definition:
      'An element of a data-flow diagram that keeps data at rest, such as a database, a bucket, a cache, or a log group.',
  },
  {
    id: 'data-flow',
    term: 'Data flow (DFD)',
    definition:
      'An arrow in a data-flow diagram: data that moves between two elements, such as an HTTP request, a queue message, or a file upload.',
  },
  {
    id: 'stride',
    term: 'STRIDE',
    definition:
      'A list of six threat kinds, one per security property: spoofing, tampering, repudiation, information disclosure, denial of service, and elevation of privilege.',
  },
  {
    id: 'spoofing',
    term: 'Spoofing',
    definition: 'A threat where an attacker claims to be another user, service, or tenant. It breaks authentication.',
  },
  {
    id: 'tampering',
    term: 'Tampering',
    definition: 'A threat where an attacker changes data in transit or at rest. It breaks integrity.',
  },
  {
    id: 'repudiation',
    term: 'Repudiation',
    definition:
      'A threat where an actor denies an action and the system has no trusted record to prove it. It breaks accountability.',
  },
  {
    id: 'information-disclosure',
    term: 'Information disclosure',
    definition: 'A threat where data goes to a reader that must not see it. It breaks confidentiality.',
  },
  {
    id: 'denial-of-service',
    term: 'Denial of service (DoS)',
    definition:
      'A threat where an attacker uses up a resource, such as CPU, connections, money, or a quota, so that real users cannot get service. It breaks availability.',
  },
  {
    id: 'elevation-of-privilege',
    term: 'Elevation of privilege',
    definition:
      'A threat where an actor gets permissions that it must not have, such as a user who acts as an admin. It breaks authorization.',
  },
  {
    id: 'stride-per-element',
    term: 'STRIDE per element',
    definition:
      'A method that applies only the STRIDE letters that fit each DFD element kind. Processes get all six letters. Data flows get T, I, and D.',
  },
  {
    id: 'risk-acceptance',
    term: 'Risk acceptance',
    definition:
      'A recorded decision to keep a threat with no new mitigation. It needs a reason, a named owner, and a review date.',
  },
  {
    id: 'residual-risk',
    term: 'Residual risk',
    definition: 'The risk that stays after the mitigations are in place. The owner accepts it or asks for more controls.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-dfd',
    title: 'doc-export: data-flow diagram with trust boundaries',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'user', kind: 'client', label: 'User', sub: 'tenant admin', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'JWT check', col: 1, row: 0 },
      { id: 'api', kind: 'service', label: 'export-api', col: 2, row: 0 },
      { id: 'q', kind: 'queue', label: 'export-jobs', sub: 'SQS', col: 2, row: 1 },
      { id: 'wk', kind: 'process', label: 'export-worker', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'invoices DB', col: 2, row: 2 },
      { id: 'bkt', kind: 'datastore', label: 'exports bucket', sub: 'S3', col: 1, row: 2 },
      { id: 'mail', kind: 'external', label: 'Email provider', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'user', to: 'gw', kind: 'sync', label: 'POST /exports' },
      { id: 'e2', from: 'gw', to: 'api', kind: 'sync' },
      { id: 'e3', from: 'api', to: 'q', kind: 'async', label: 'job message' },
      { id: 'e4', from: 'q', to: 'wk', kind: 'async' },
      { id: 'e5', from: 'wk', to: 'db', kind: 'sync', label: 'read invoices' },
      { id: 'e6', from: 'wk', to: 'bkt', kind: 'sync', label: 'PUT pdf' },
      { id: 'e7', from: 'wk', to: 'mail', kind: 'sync', label: 'send link' },
    ],
    groups: [
      { id: 'g-net', label: 'internet', col: 0, row: 0, w: 1, h: 1 },
      { id: 'g-vpc', label: 'VPC', col: 1, row: 0, w: 2, h: 3 },
      { id: 'g-3p', label: 'third party', col: 3, row: 1, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'Boundary 1: internet to VPC. The user is outside your control, so the gateway checks the token on every request.',
        active: ['user', 'gw', 'e1', 'g-net'],
        packet: 'e1',
      },
      {
        caption: '`export-api` checks that the user may export for the tenant. It then sends a job message.',
        active: ['api', 'q', 'e3'],
        packet: 'e3',
      },
      {
        caption:
          'Boundary 2 hides here: the queue accepts messages from every principal with `sqs:SendMessage`. The worker cannot tell who wrote a message.',
        active: ['q', 'wk', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The worker reads invoices and writes the PDF. Both stores are inside the VPC, but each one has its own access policy.',
        active: ['wk', 'db', 'bkt', 'e5', 'e6'],
      },
      {
        caption: 'Boundary 3: VPC to third party. The email provider receives a link that opens customer data.',
        active: ['wk', 'mail', 'e7', 'g-3p'],
        packet: 'e7',
      },
    ],
  },
  {
    id: 'd30-stride-matrix',
    title: 'STRIDE letters per DFD element kind',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'k1', kind: 'note', label: 'External entity', col: 0, row: 0 },
      { id: 'v1', kind: 'note', label: 'S  R', sub: 'who, and proof', col: 1, row: 0 },
      { id: 'k2', kind: 'note', label: 'Process', col: 0, row: 1 },
      { id: 'v2', kind: 'note', label: 'S T R I D E', sub: 'all six', col: 1, row: 1 },
      { id: 'k3', kind: 'note', label: 'Data store', col: 0, row: 2 },
      { id: 'v3', kind: 'note', label: 'T  I  D', sub: '+ R if it has logs', col: 1, row: 2 },
      { id: 'k4', kind: 'note', label: 'Data flow', col: 0, row: 3 },
      { id: 'v4', kind: 'note', label: 'T  I  D', sub: 'in transit', col: 1, row: 3 },
    ],
    edges: [
      { id: 'm1', from: 'k1', to: 'v1', kind: 'link' },
      { id: 'm2', from: 'k2', to: 'v2', kind: 'link' },
      { id: 'm3', from: 'k3', to: 'v3', kind: 'link' },
      { id: 'm4', from: 'k4', to: 'v4', kind: 'link' },
    ],
  },
  {
    id: 'd30-boundary-cross',
    title: 'A queue with two senders is a trust boundary',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'export-api', sub: 'checks tenant', col: 0, row: 0 },
      { id: 'bs', kind: 'service', label: 'billing-sync', sub: 'other team', col: 0, row: 1 },
      { id: 'q', kind: 'queue', label: 'export-jobs', col: 1, row: 0 },
      { id: 'wk', kind: 'process', label: 'export-worker', sub: 'trusts orgId', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'export_jobs', sub: 'owner per job', col: 2, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'api', to: 'q', kind: 'async', label: 'orgId: 41' },
      { id: 'b2', from: 'bs', to: 'q', kind: 'async', label: 'spoofed orgId', labelSide: 'b' },
      { id: 'b3', from: 'q', to: 'wk', kind: 'async' },
      { id: 'b4', from: 'wk', to: 'db', kind: 'sync', label: 'load owner' },
    ],
    failures: ['b2'],
    steps: [
      {
        caption: '`export-api` checks the caller and sends `{"orgId": 41, "range": "2026-Q3"}`.',
        active: ['api', 'q', 'b1'],
        packet: 'b1',
      },
      {
        caption:
          'A compromised `billing-sync` task also has `sqs:SendMessage` and sends `{"orgId": 7}`. The queue accepts it, because it checks only the IAM permission.',
        active: ['bs', 'q', 'b2'],
        failed: ['b2'],
        packet: 'b2',
      },
      {
        caption: 'The worker reads `orgId` from the message and exports tenant 7. No check runs at the receiver.',
        active: ['q', 'wk', 'b3'],
        failed: ['wk'],
        packet: 'b3',
      },
      {
        caption:
          'The fix: the message carries only a job ID. The worker loads the owner and the range from the `export_jobs` table, and the queue policy allows one sender.',
        active: ['wk', 'db', 'b4'],
        packet: 'b4',
      },
    ],
  },
  {
    id: 'd30-risk-grid',
    title: 'doc-export threats on a likelihood and impact grid',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'ih', kind: 'note', label: 'Impact: high', col: 0, row: 0 },
      { id: 'im', kind: 'note', label: 'Impact: medium', col: 0, row: 1 },
      { id: 'il', kind: 'note', label: 'Impact: low', col: 0, row: 2 },
      { id: 'll', kind: 'note', label: 'Likely: low', col: 1, row: 3 },
      { id: 'lm', kind: 'note', label: 'Likely: medium', col: 2, row: 3 },
      { id: 'lh', kind: 'note', label: 'Likely: high', col: 3, row: 3 },
      { id: 't1', kind: 'note', label: 'Spoofed orgId', sub: 'S: fix now', col: 3, row: 0 },
      { id: 't2', kind: 'note', label: '7-day link', sub: 'I: fix now', col: 2, row: 0 },
      { id: 't3', kind: 'note', label: 'No re-export log', sub: 'R: this quarter', col: 2, row: 1 },
      { id: 't4', kind: 'note', label: '2M-row export', sub: 'D: this quarter', col: 3, row: 1 },
      { id: 't5', kind: 'note', label: 'Re-render flood', sub: 'accept: owner+date', col: 1, row: 2 },
    ],
    edges: [],
  },
];

export const lesson: Lesson = {
  id: '30.1',
  title: 'Threat modeling with STRIDE',
  minutes: 23,
  objectives: [
    'Apply STRIDE to a data-flow diagram. List threats and mitigations.',
    'Mark the trust boundaries on a data-flow diagram, and find the flows that cross a boundary with no check at the receiver.',
    'Rank the threats by likelihood and impact, and give each one an owner and a decision: mitigate, accept, transfer, or avoid.',
  ],
  pretest: [
    {
      id: '30.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A design note for an export service says: "All traffic uses TLS. Data is encrypted at rest." A worker reads `orgId` from an SQS message and exports the invoices of that tenant. Four services can send to the queue. What can a compromised sender do?',
      options: [
        {
          id: 'a',
          text: 'Export the invoices of any tenant, because the worker trusts the `orgId` that the sender writes.',
          correct: true,
          why: 'TLS protects the bytes in transit, and encryption at rest protects the disk. Neither one checks who wrote the message or if that sender may name that tenant.',
        },
        {
          id: 'b',
          text: 'Nothing, because SQS encrypts each message with KMS.',
          correct: false,
          why: 'Server-side encryption protects the message on the SQS disks. Any principal with `sqs:SendMessage` still writes any content it wants.',
        },
        {
          id: 'c',
          text: 'Only read the messages of other senders, not send new ones.',
          correct: false,
          why: 'The scenario says four services have send permission. Sending a crafted message is the threat, not reading.',
        },
        {
          id: 'd',
          text: 'Nothing, because the worker runs inside the VPC.',
          correct: false,
          why: 'Network location is not identity. The attacker controls a sender that is also inside the VPC and holds a valid IAM role.',
        },
      ],
      explanation:
        'Security claims must name the threat they stop. "TLS and encryption at rest" stop network readers and disk thieves. They do not stop a spoofed message from a sender with valid permissions.',
    },
    {
      id: '30.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A partner sends webhooks to your API. Which control stops an attacker who changes the webhook body in transit or replays an old one?',
      options: [
        {
          id: 'a',
          text: 'An HMAC signature over the body and a timestamp, with a short replay window.',
          correct: true,
          why: 'The MAC proves that the body is unchanged and comes from the key holder. The timestamp check rejects old copies.',
        },
        {
          id: 'b',
          text: 'Encryption at rest on the database that stores the webhooks.',
          correct: false,
          why: 'Storage encryption protects stored data from a disk thief. It does not check the integrity or the age of an incoming request.',
        },
        {
          id: 'c',
          text: 'A firewall rule that allows only the partner IP range.',
          correct: false,
          why: 'An IP allow-list reduces who can connect. It does not detect a replayed body, and partner IP ranges change.',
        },
        {
          id: 'd',
          text: 'Logging every webhook body.',
          correct: false,
          why: 'Logs help after the event. They do not stop a changed or replayed request, and full bodies in logs create a new disclosure risk.',
        },
      ],
      explanation: 'Match each control to the property it protects. Tampering and replay break integrity, so the control must check integrity and freshness.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent wrote the design note for `doc-export`. A user asks for a PDF of the invoices of a quarter. `export-api` puts a message on an SQS queue. A worker renders the PDF, writes it to S3, and emails a presigned link.',
    },
    {
      kind: 'p',
      text: 'The "Security" section of the note has one line: "All traffic uses TLS. Data is encrypted at rest." Three months after launch, a penetration test finds that the worker trusts the `orgId` in the message. Four other services have `sqs:SendMessage` on the queue, so each of them can export the invoices of any tenant.',
    },
    {
      kind: 'p',
      text: 'You lead the team. You must find this kind of gap at design time, from the design note, before an agent writes the code.',
    },
  ],
  segments: [
    {
      id: '30.1.s1',
      heading: 'The data-flow diagram',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:threat-model}} starts with a {{term:data-flow-diagram}}. It has five element kinds: {{term:external-entity|external entities}}, {{term:dfd-process|processes}}, {{term:dfd-data-store|data stores}}, {{term:data-flow|data flows}}, and {{term:trust-boundary|trust boundaries}}.',
        },
        {
          kind: 'p',
          text: 'Draw the DFD at the level where trust changes, not at the class level. A trust boundary is a line where the identity, the privilege, or the owner changes. A boundary can be inside one VPC.',
        },
        { kind: 'diagram', diagramId: 'd30-dfd', caption: 'Step through the flows. Three of them cross a trust boundary.' },
        {
          kind: 'ask',
          question: 'The queue and the worker are in the same VPC and the same account. Why is the queue still a trust boundary?',
          answer:
            'More than one principal can send to the queue. The worker cannot know which sender wrote a message. So the message is input from a less trusted source, and the worker must check it.',
        },
      ],
    },
    {
      id: '30.1.s2',
      heading: 'STRIDE per element',
      blocks: [
        {
          kind: 'p',
          text: 'Each letter of {{term:stride}} is a threat against one security property. Use the table to name the property and a matching control.',
        },
        {
          kind: 'table',
          head: ['Threat', 'Property it breaks', 'Typical control'],
          rows: [
            ['{{term:spoofing|Spoofing}}', 'Authentication', 'Token or mTLS check at the receiver; signed messages'],
            ['{{term:tampering|Tampering}}', 'Integrity', 'MAC or signature; write permissions; checksums'],
            ['{{term:repudiation|Repudiation}}', 'Accountability', 'Audit event that the actor cannot change'],
            ['{{term:information-disclosure|Information disclosure}}', 'Confidentiality', 'Authorization per object; short-lived links; encryption'],
            ['{{term:denial-of-service|Denial of service}}', 'Availability', 'Limits, quotas, timeouts, page caps'],
            ['{{term:elevation-of-privilege|Elevation of privilege}}', 'Authorization', 'Function and object checks; least-privilege roles'],
          ],
        },
        {
          kind: 'p',
          text: 'With {{term:stride-per-element}}, you apply only the letters that fit each element kind. This keeps the list short and complete.',
        },
        { kind: 'diagram', diagramId: 'd30-stride-matrix', caption: 'The letters to check for each element kind.' },
        {
          kind: 'ask',
          question: 'Why does a data store get R only when it holds logs?',
          answer:
            'Repudiation is about proof of who did what. A store becomes part of that proof only when it holds the records. Then an attacker who changes the store can deny the action.',
        },
      ],
    },
    {
      id: '30.1.s3',
      heading: 'The "internal is trusted" defect',
      blocks: [
        {
          kind: 'p',
          text: 'Every flow that crosses a boundary needs three checks at the receiver: authentication, authorization, and input checks. Agent designs often skip them for internal flows, because "only our services call this".',
        },
        { kind: 'diagram', diagramId: 'd30-boundary-cross', caption: 'Step through the spoofed message and the fix.' },
        {
          kind: 'list',
          items: [
            'The message carries only a job ID. The worker loads the owner and the parameters from the database, where `export-api` wrote them after its own checks.',
            'The queue policy allows `sqs:SendMessage` only for the `export-api` role.',
            'The worker logs a warning and drops a job ID that does not exist.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A tenant ID inside a message from a shared queue is attacker input. If the worker trusts it, every principal that can send to the queue can read the data of every tenant.',
        },
      ],
    },
    {
      id: '30.1.s4',
      heading: 'From threat to decision',
      blocks: [
        {
          kind: 'p',
          text: 'Each threat gets a mitigation that matches the property it breaks. Encryption at rest does not stop tampering in transit. A MAC or a signature does.',
        },
        {
          kind: 'p',
          text: 'Rank each threat on a 3 × 3 grid of likelihood and impact. Then select one decision per threat: mitigate, accept, transfer, or avoid. Transfer moves the risk to another party, for example with insurance or a vendor contract. Avoid removes the feature or the data.',
        },
        { kind: 'diagram', diagramId: 'd30-risk-grid', caption: 'Fix the top-right cells first. An accepted threat needs an owner and a date.' },
        {
          kind: 'list',
          items: [
            '{{term:risk-acceptance|Risk acceptance}}: a reason, a named owner, and a review date. "Low risk" with no owner is not a decision.',
            'Each mitigation needs a verification: a test, a config check, or an alert. A mitigation that nobody checks can be gone after the next deploy.',
            'Write down the {{term:residual-risk}} after the mitigations, so the owner knows what remains.',
          ],
        },
        {
          kind: 'ask',
          question: 'An agent writes "Accepted: low risk" for the spoofed-orgId threat. What do you ask for?',
          answer:
            'A reason that holds against the evidence, a named owner, and a review date. Here the reason does not hold: any of four services can read any tenant. Ask for a mitigation instead.',
        },
      ],
    },
  ],
  worked: {
    title: 'Apply STRIDE to doc-export and rank the threats',
    problem: [
      {
        kind: 'p',
        text: 'Use the `doc-export` DFD. Produce a ranked threat list with a mitigation, an owner, and a verification for each threat.',
      },
    ],
    steps: [
      {
        text: 'Draw the DFD and mark three trust boundaries: internet to VPC, the shared queue, and VPC to the email provider.',
        fade: 0,
      },
      {
        text: 'List the flows that cross a boundary: user → gateway, `export-api` → queue → worker, and worker → email provider.',
        fade: 0,
      },
      {
        text: 'S on the queue message: any sender can set `orgId`. Mitigation: the message holds a job ID only, and the queue policy allows only the `export-api` role.',
        fade: 0,
      },
      {
        text: 'I on the presigned link: a 7-day link in a forwarded email opens the PDF for anyone. Mitigation: a 15-minute expiry, and the email links to a page that needs a login and then makes the presigned URL.',
        fade: 1,
      },
      {
        text: 'R on admin re-exports: there is no record of who started them. Mitigation: an audit event with the actor, the tenant, and the job ID (lesson 30.8).',
        fade: 1,
      },
      {
        text: 'D on large exports: one tenant asks for 2 million invoices and holds all workers. Mitigation: a page cap per job and a concurrency limit per tenant.',
        fade: 0,
      },
      {
        text: 'Rank: spoofed `orgId` first (any tenant, low effort for an insider), then the 7-day link, then the large export, then the missing audit event. Give each one an owner and a verification, such as a cross-tenant test or a check on the queue policy.',
        fade: 2,
      },
    ],
    result:
      'Four threats, each with a matching mitigation, an owner, and a verification. The "TLS and encryption at rest" line covered none of them.',
  },
  failureModes: [
    {
      title: 'A missing boundary',
      symptom: 'A worker exports the data of a tenant that the caller does not belong to.',
      signals:
        'Worker logs show `orgId` values that do not match the owner of the job: `export.start job=8812 orgId=7 requestedBy=user-41@tenant-41`. A penetration-test finding says "cross-tenant export through SendMessage".',
      fix: 'Add the boundary to the DFD. Send the job ID only, and load the owner at the worker. Restrict the queue policy to one sender.',
    },
    {
      title: 'A mitigation that does not match the threat',
      symptom: 'The threat table lists "encryption at rest" against tampering of an incoming webhook. A replayed webhook refunds an order twice.',
      signals:
        'Logs show `webhook accepted event=refund.created ts=2026-11-27T09:14:00Z` on 30 November, a payload with a 3-day-old timestamp. Two refunds share one event ID.',
      fix: 'Use an HMAC signature with a timestamp and a replay window (lesson 08.3). Store event IDs and reject repeats.',
    },
    {
      title: 'A stale model',
      symptom: 'The system sends data to two new vendors, and the threat model shows neither of them.',
      signals:
        'Egress proxy logs show two new domains, an LLM API and an error-tracking vendor, each with about 40,000 requests per day. The DFD was last changed 9 months ago.',
      fix: 'Make "update the threat model" a step of each design change that adds a boundary, a data store, or an external entity. Review the DFD in the design review.',
    },
  ],
  drill: {
    id: '30.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the threat model for `doc-export` and the code that makes the download link. Review the note and the code together. Mark the lines with defects.',
    artifact: {
      title: 'docs/doc-export-threat-model.md and worker/link.ts',
      language: 'markdown',
      lines: [
        '# doc-export: threat model (agent draft v2)',
        '',
        '## Data-flow diagram',
        'User --HTTPS--> API gateway --> export-api --SQS--> export-worker --> S3 exports bucket',
        'export-worker --> invoices DB (read-only role)',
        'export-worker --HTTPS--> email provider (presigned link)',
        'Logs: application logs in CloudWatch Logs, retention 14 days; ops role can delete log streams',
        'Trust boundaries:',
        '- B1: internet | API gateway (JWT check, tenant claim)',
        '- B2: VPC | email provider',
        '- Trusted internal zone: export-api, SQS queue, export-worker, invoices DB, S3',
        '',
        '## STRIDE table',
        '| Element | Threat | Mitigation | Owner | Decision |',
        '| User -> gateway | S: stolen token | JWT 15 min, MFA for admins | identity | mitigate |',
        '| export-api | E: user exports other tenant | tenant check on orgId vs JWT claim | export | mitigate |',
        '| S3 exports bucket | I: link forwarded | presigned links expire in 15 minutes | export | mitigate |',
        '| email provider | I: vendor reads links | DPA signed; links expire in 15 minutes | security | transfer |',
        '| Admin re-export | R: admin denies a re-export | N/A: we keep application logs | export | accept |',
        '| re-render job | D: internal job floods workers | one internal caller, 10 req/min limit; review 2027-03-01 | platform (J. Ortiz) | accept |',
        '',
        '```ts',
        '// worker/link.ts',
        "import { GetObjectCommand } from '@aws-sdk/client-s3';",
        "import { getSignedUrl } from '@aws-sdk/s3-request-presigner';",
        '',
        'export async function makeDownloadLink(jobId: string): Promise<string> {',
        "  const cmd = new GetObjectCommand({ Bucket: 'doc-exports-prod', Key: `exports/${jobId}.pdf` });",
        '  return getSignedUrl(s3, cmd, { expiresIn: 604800 }); // long enough for slow readers',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The shared queue sits in a "trusted internal zone" with no S or T row',
        why: 'Several principals can send to the queue, so it is a trust boundary. The table has no spoofing or tampering row for the queue → worker flow. A sender can set any `orgId`, and the export-api tenant check on line 16 does not protect the worker.',
        fix: 'Mark the queue as boundary B3. Add S and T rows: the message holds a job ID only, and the worker loads the owner from the database. The queue policy allows only the `export-api` role.',
      },
      {
        lines: [19],
        title: 'Repudiation "mitigated" by mutable, short-lived application logs',
        why: 'Application logs are kept for 14 days, and the operators who run re-exports can change or delete them. They cannot prove who started a re-export. The row is also marked "accept" with no reason, no review date, and a team instead of a person.',
        fix: 'Write an audit event for each re-export (actor, tenant, job ID, time, outcome) to an append-only store (lesson 30.8). Change the decision to mitigate.',
      },
      {
        lines: [29],
        title: 'The link lives 7 days, but the table claims 15 minutes',
        why: '`expiresIn: 604800` is 7 days, the SigV4 maximum. Lines 17 and 18 base two mitigations on a 15-minute expiry. A URL signed with temporary role credentials also stops when those credentials expire, but that is hours, not 15 minutes. A forwarded email opens the invoices for the whole time.',
        fix: 'Set `expiresIn: 900`. Better: email a link to a page that needs a login and makes a fresh presigned URL on each click.',
      },
    ],
    decoys: [
      {
        lines: [20],
        why: 'This is a valid risk acceptance. It has a reason (one internal caller with a rate limit), a named owner, and a review date.',
      },
    ],
    explanation:
      'The note looks complete: a DFD, a table, owners, and decisions. The defects sit between the parts. The boundary list hides a shared queue, the R row rests on logs that prove nothing, and the code contradicts the table. Read the claims of the note against the code.',
  },
  retrieval: [
    {
      id: '30.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd30-dfd',
      prompt:
        'Use the `doc-export` DFD. Match each element to the STRIDE letters that STRIDE per element applies to it. Assume that the invoices DB also holds the audit table of re-exports.',
      pairs: [
        { id: 'a', left: 'User (external entity)', right: 'S, R' },
        { id: 'b', left: 'export-worker (process)', right: 'S, T, R, I, D, E' },
        { id: 'c', left: 'invoices DB (data store that holds audit records)', right: 'T, R, I, D' },
        { id: 'd', left: 'export-api → queue (data flow)', right: 'T, I, D' },
      ],
      explanation:
        'Processes get all six letters. External entities can be spoofed and can deny actions. Stores and flows can be changed, read, or made unavailable. A store that holds logs or audit records also gets R, because a change to it removes the proof of an action.',
    },
    {
      id: '30.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A threat: a large customer can start 50 exports at once and slow exports for other tenants for about 10 minutes. It happened once in a year. The fix, a per-tenant concurrency limit, takes 3 days of work. What is the best decision?',
      options: [
        {
          id: 'a',
          text: 'Accept it for now with the reason, an owner, and a review date, and add an alert on export queue age.',
          correct: true,
          why: 'Impact is low and short, the likelihood is low, and the alert makes the risk visible. The review date makes the team decide again if usage changes.',
        },
        {
          id: 'b',
          text: 'Mitigate it now, because every threat needs a mitigation.',
          correct: false,
          why: 'Teams that mitigate every threat spend time on low risks and delay high risks. A ranked list exists so that low risks can wait with a recorded decision.',
        },
        {
          id: 'c',
          text: 'Accept it with the note "low risk".',
          correct: false,
          why: 'An acceptance with no owner and no review date is forgotten. Nobody checks it again when the customer count grows.',
        },
        {
          id: 'd',
          text: 'Avoid it by removing the export feature for large customers.',
          correct: false,
          why: 'Avoidance removes the business value to stop a low, short impact. The cost is much larger than the risk.',
        },
      ],
      explanation:
        'A good acceptance is a decision with a reason, an owner, a date, and a signal that tells you when the reason stops being true.',
    },
    {
      id: '30.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a STRIDE threat model in order.',
      items: [
        { id: 'a', text: 'Draw the DFD at the level where trust changes.' },
        { id: 'b', text: 'Mark the trust boundaries, including shared queues and third parties.' },
        { id: 'c', text: 'Apply the STRIDE letters that fit each element and each flow that crosses a boundary.' },
        { id: 'd', text: 'Rank the threats by likelihood and impact. For each one, record a decision, a matching mitigation, and an owner.' },
        { id: 'e', text: 'Add a verification for each mitigation: a test, a config check, or an alert.' },
      ],
      explanation: 'You cannot find threats on flows that are not drawn, and you cannot rank threats that are not listed. Verification comes last, because it checks the chosen mitigations.',
    },
    {
      id: '30.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A threat table lists "data is encrypted at rest" as the mitigation for each threat on a bucket. Which threat does storage encryption stop?',
      options: [
        {
          id: 'a',
          text: 'A reader who gets the physical disks or a raw copy of the storage outside the normal access path.',
          correct: true,
          why: 'Storage encryption protects data when the storage leaves the normal access path. Any principal with read permission gets plaintext.',
        },
        {
          id: 'b',
          text: 'An app role that reads objects of other tenants.',
          correct: false,
          why: 'The storage service decrypts for every authorized caller. Tenant isolation needs an authorization check per object.',
        },
        {
          id: 'c',
          text: 'A person who gets a forwarded presigned link.',
          correct: false,
          why: 'A presigned URL carries the signer permission. The storage service decrypts the object for the link holder.',
        },
        {
          id: 'd',
          text: 'A worker that writes a changed PDF over a correct one.',
          correct: false,
          why: 'This is tampering by a principal with write permission. Encryption does not stop an authorized write.',
        },
      ],
      explanation: 'When a design says "encrypted", ask which reader the encryption stops. Most threats come through the normal, authorized path.',
    },
    {
      id: '30.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt: 'A team adds an LLM API to summarize support tickets. Which change to the threat model is needed?',
      options: [
        {
          id: 'a',
          text: 'Add the LLM API as an external entity with a new trust boundary, and apply STRIDE to the new flows.',
          correct: true,
          why: 'A new external entity adds a boundary. Ticket text leaves your control (I), and the response is untrusted input (T, S).',
        },
        {
          id: 'b',
          text: 'No change, because the call uses TLS.',
          correct: false,
          why: 'TLS protects the bytes in transit. It does not decide which data may go to the vendor, or if the response is safe to use.',
        },
        {
          id: 'c',
          text: 'Add the LLM API as a process inside the VPC.',
          correct: false,
          why: 'The vendor runs outside your control. Drawing it inside your boundary hides the disclosure and input threats.',
        },
        {
          id: 'd',
          text: 'Wait for the yearly threat model review.',
          correct: false,
          why: 'A model that waits a year misses each new boundary. Update the model in the design change that adds the boundary.',
        },
      ],
      explanation: 'A new external entity, a new data store, or a new boundary is the trigger to update the threat model in the same design change.',
    },
  ],
  checklist: [
    'Does the DFD show every trust boundary, including queues with several senders and third parties?',
    'Does each flow that crosses a boundary have authentication, authorization, and input checks at the receiver?',
    'Does each mitigation match the property that the threat breaks?',
    'Does each accepted risk have an owner, a reason, and a review date?',
    'Does each mitigation have a verification: a test, a config check, or an alert?',
    'Do the numbers in the threat table (expiry, limits, retention) match the code and the config?',
  ],
  glossary: [
    'threat-model',
    'data-flow-diagram',
    'external-entity',
    'dfd-process',
    'dfd-data-store',
    'data-flow',
    'stride',
    'spoofing',
    'tampering',
    'repudiation',
    'information-disclosure',
    'denial-of-service',
    'elevation-of-privilege',
    'stride-per-element',
    'risk-acceptance',
    'residual-risk',
  ],
};
