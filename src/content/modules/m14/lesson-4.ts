import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'rbac',
    term: 'RBAC (role-based access control)',
    definition:
      'An authorization model where users get roles and roles get permissions, such as `billing-admin` with `invoice:refund`. It is simple to audit and coarse.',
    aws: 'IAM roles and groups (for AWS access); Cognito groups (for app users)',
  },
  {
    id: 'role-explosion',
    term: 'Role explosion',
    definition:
      'The growth of the role count when roles encode a tenant or a resource, such as `acme-proj42-editor`. Access reviews and audits stop working.',
  },
  {
    id: 'abac',
    term: 'ABAC (attribute-based access control)',
    definition:
      'An authorization model where a policy decides from attributes of the subject, the resource, the action, and the context. Example: "record clinic equals clinician clinic".',
    aws: 'IAM condition keys and tags; Amazon Verified Permissions',
  },
  {
    id: 'rebac',
    term: 'ReBAC (relationship-based access control)',
    definition:
      'An authorization model where access follows relationships in a graph, such as user → member of team → editor of folder → parent of document. Examples: Google Zanzibar, OpenFGA, SpiceDB.',
  },
  {
    id: 'relationship-tuple',
    term: 'Relationship tuple',
    definition:
      'One edge in a ReBAC store, written as object, relation, and subject, such as `folder:42#editor@team:ops#member`.',
  },
  {
    id: 'policy-enforcement-point',
    term: 'Policy enforcement point (PEP)',
    definition:
      'The code in the service that asks for a decision and blocks the request on deny, such as an authorization middleware.',
  },
  {
    id: 'policy-decision-point',
    term: 'Policy decision point (PDP)',
    definition:
      'The component that evaluates the policies and returns allow or deny. It is a library in the process or a separate service.',
    aws: 'Amazon Verified Permissions',
  },
  {
    id: 'policy-engine',
    term: 'Policy engine',
    definition:
      'Software that evaluates policies written in a policy language, outside the business code. Examples: OPA with Rego, Cedar, OpenFGA.',
  },
  {
    id: 'default-deny',
    term: 'Default deny',
    definition:
      'The rule that a request with no matching allow is denied. A missing or broken rule then removes access instead of adding it.',
  },
  {
    id: 'cedar',
    term: 'Cedar',
    definition:
      'An open-source policy language from AWS with `permit` and `forbid` policies. It denies by default, and any matching `forbid` overrides every `permit`.',
    aws: 'Amazon Verified Permissions',
  },
  {
    id: 'opa',
    term: 'OPA (Open Policy Agent)',
    definition:
      'An open-source, general policy engine of the CNCF. Policies are written in Rego. It runs as a library, a sidecar, or a service, and loads policy bundles.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-4-rbac',
    title: 'RBAC, and roles that explode',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'u1', kind: 'note', label: 'ana', sub: 'user', col: 0, row: 0 },
      { id: 'r1', kind: 'note', label: 'billing-admin', sub: 'role', col: 1, row: 0 },
      { id: 'p1', kind: 'note', label: 'invoice:refund', sub: 'permission', col: 2, row: 0 },
      { id: 'u2', kind: 'note', label: 'ben', sub: 'user', col: 0, row: 1 },
      { id: 'x1', kind: 'note', label: 'acme-p42-editor', sub: 'role', col: 1, row: 1 },
      { id: 'x2', kind: 'note', label: 'acme-p43-editor', sub: 'role', col: 1, row: 2 },
      { id: 'p2', kind: 'note', label: 'project:edit', sub: 'permission', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'u1', to: 'r1', kind: 'link', label: 'has' },
      { id: 'e2', from: 'r1', to: 'p1', kind: 'link', label: 'grants' },
      { id: 'e3', from: 'u2', to: 'x1', kind: 'link', label: 'has' },
      { id: 'e4', from: 'x1', to: 'p2', kind: 'link' },
      { id: 'e5', from: 'x2', to: 'p2', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Row 1: a job function becomes a role, and the role grants permissions. "Who can refund?" is one query.',
        active: ['u1', 'r1', 'p1', 'e1', 'e2'],
      },
      {
        caption: 'Rows 2 and 3: the role name encodes the tenant and the project. Each new project adds roles, and the count grows with customers × projects.',
        active: ['u2', 'x1', 'x2', 'p2', 'e3', 'e4', 'e5'],
        failed: ['x1', 'x2'],
      },
    ],
  },
  {
    id: 'd14-4-abac',
    title: 'ABAC: decide from attributes',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clinician', sub: 'clinic=north', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'records API', sub: 'PEP', col: 1, row: 0 },
      { id: 'pdp', kind: 'process', label: 'Policy engine', sub: 'PDP', col: 2, row: 0 },
      { id: 'at', kind: 'datastore', label: 'Staff + records', sub: 'clinic, shift', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'cl', to: 'svc', kind: 'sync', label: 'GET /rec/9' },
      { id: 'a2', from: 'svc', to: 'at', kind: 'sync', label: 'attributes' },
      { id: 'a3', from: 'svc', to: 'pdp', kind: 'sync', label: 'allow?' },
      { id: 'a4', from: 'pdp', to: 'svc', kind: 'reply', label: 'allow/deny', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The clinician asks for record 9. The token gives the user ID only.', active: ['cl', 'svc', 'a1'], packet: 'a1' },
      {
        caption: 'The service loads attributes from trusted stores: the clinician clinic and shift, and the record clinic. Never from the request body.',
        active: ['svc', 'at', 'a2'],
        packet: 'a2',
      },
      { caption: 'The engine evaluates the policy "record clinic equals clinician clinic, during the shift" and returns a decision.', active: ['svc', 'pdp', 'a3', 'a4'], packet: 'a4' },
    ],
  },
  {
    id: 'd14-4-rebac-graph',
    title: 'ReBAC: access follows relationships',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'u', kind: 'note', label: 'user:ana', col: 0, row: 0 },
      { id: 't', kind: 'note', label: 'team:ops', col: 1, row: 0 },
      { id: 'f', kind: 'note', label: 'folder:42', col: 2, row: 0 },
      { id: 'd', kind: 'note', label: 'doc:907', col: 3, row: 0 },
      { id: 'q', kind: 'note', label: 'ana can edit 907?', sub: '3 hops to check', col: 1, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'u', to: 't', kind: 'link', label: 'member' },
      { id: 'r2', from: 't', to: 'f', kind: 'link', label: 'editor' },
      { id: 'r3', from: 'f', to: 'd', kind: 'link', label: 'parent' },
    ],
    steps: [
      { caption: 'The store holds tuples: ana is a member of ops, ops is an editor of folder 42, folder 42 is the parent of document 907.', active: ['u', 't', 'f', 'd', 'r1', 'r2', 'r3'] },
      { caption: 'A check walks the graph: 3 hops from the user to the document. Deeper sharing means more hops per check.', active: ['q', 'r1', 'r2', 'r3'] },
      { caption: 'Ana leaves the team. If the app deletes the member row but not the tuple, ana still edits document 907.', active: ['r1'], failed: ['r1'] },
    ],
  },
  {
    id: 'd14-4-pep-pdp',
    title: 'Where the decision runs',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'pep', kind: 'process', label: 'PEP middleware', sub: 'blocks on deny', col: 1, row: 0 },
      { id: 'h', kind: 'process', label: 'Handler', col: 1, row: 1 },
      { id: 'pdp', kind: 'service', label: 'PDP (OPA)', sub: 'sidecar, ~1 ms', col: 2, row: 0 },
      { id: 'ps', kind: 'datastore', label: 'Policy store', sub: 'bundles in S3', col: 3, row: 0 },
    ],
    edges: [
      { id: 'p1', from: 'cl', to: 'pep', kind: 'sync', label: 'request' },
      { id: 'p2', from: 'pep', to: 'pdp', kind: 'sync', label: 'allow?' },
      { id: 'p3', from: 'pdp', to: 'pep', kind: 'reply', label: 'deny if slow', labelSide: 'b' },
      { id: 'p4', from: 'ps', to: 'pdp', kind: 'async', label: 'bundles' },
      { id: 'p5', from: 'pep', to: 'h', kind: 'sync', label: 'on allow' },
    ],
    groups: [{ id: 'g', label: 'orders pod', col: 1, row: 0, w: 2, h: 2 }],
    steps: [
      { caption: 'The PEP middleware receives the request before the handler.', active: ['cl', 'pep', 'p1'], packet: 'p1' },
      { caption: 'The PEP sends the subject, the action, the resource, and trusted attributes to the PDP.', active: ['pep', 'pdp', 'p2'], packet: 'p2' },
      { caption: 'The PDP loads policy bundles in the background, so a decision needs no store call.', active: ['ps', 'pdp', 'p4'], packet: 'p4' },
      { caption: 'On timeout or error, the PEP denies: it fails closed. Only an allow reaches the handler.', active: ['pdp', 'pep', 'p3', 'p5', 'h'], failed: ['p3'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.4',
  title: 'Authorization models: RBAC, ABAC, ReBAC',
  minutes: 22,
  objectives: [
    'Select an authorization model for three product requirements, and give the trade-off.',
    'Label the policy decision point and the policy enforcement point in a request path.',
    'Find a policy rule that grants access across tenants.',
  ],
  pretest: [
    {
      id: '14.4.p1',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'Users share folders with teams, and documents inherit the access of their folder. Which model expresses this rule with the least custom code?',
      options: [
        {
          id: 'a',
          text: 'ReBAC: relationships user → team → folder → document.',
          correct: true,
          why: 'Sharing and inheritance are relationships. A relationship graph answers the check by walking member, editor, and parent edges.',
        },
        {
          id: 'b',
          text: 'RBAC with one role per folder.',
          correct: false,
          why: 'One role per folder is role explosion. Inheritance from folder to document needs custom code anyway.',
        },
        {
          id: 'c',
          text: 'ABAC with a `folder_id` attribute on the user.',
          correct: false,
          why: 'A user can have access to thousands of folders through many teams. A list attribute on the user grows without limit and goes stale.',
        },
        {
          id: 'd',
          text: 'API scopes such as `folders:write`.',
          correct: false,
          why: 'A scope limits the client, not the folder. It cannot say which folders a user can open.',
        },
      ],
      explanation: 'Select the model from the facts that the rule needs. Sharing and inheritance are graph facts.',
    },
    {
      id: '14.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The authorization middleware calls a remote policy service. Its code is `try { allowed = await pdp.check(req) } catch { allowed = true }`. The policy service goes down for 10 minutes. What happens?',
      options: [
        {
          id: 'a',
          text: 'Every request is allowed for 10 minutes, including deletes by users who have no permission.',
          correct: true,
          why: 'The catch block turns every error into "allow". The middleware fails open, so the outage removes all authorization.',
        },
        {
          id: 'b',
          text: 'Every request fails with 503 for 10 minutes.',
          correct: false,
          why: 'That is the fail-closed design. This code sets `allowed = true` on error.',
        },
        {
          id: 'c',
          text: 'Requests use the last cached decision.',
          correct: false,
          why: 'The code has no cache. A decision cache is a valid design, but it is not in this code.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the token was already verified.',
          correct: false,
          why: 'Token verification is authentication. It says who the caller is, not what the caller may do.',
        },
      ],
      explanation:
        'An authorization check must {{term:fail-open|fail closed}}. An outage of the policy service must cause errors, not open access.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent models permissions in a B2B project tool as one role per customer and per project, such as `acme-proj42-editor`. After one year, the role table has 180,000 roles for 9,000 customers.',
    },
    {
      kind: 'p',
      text: 'An auditor asks "who can edit project 42?". A support engineer needs two days to answer. Product now asks for folder sharing with teams. You must decide the model before the agent adds more roles.',
    },
  ],
  segments: [
    {
      id: '14.4.s1',
      heading: 'RBAC',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:rbac|RBAC}}, users get roles, and roles get permissions. It is simple to audit: "which roles have `invoice:refund`?" is one query. It is coarse: it cannot say "only your own invoices" without extra rules.',
        },
        { kind: 'diagram', diagramId: 'd14-4-rbac', caption: 'Step through: a job-function role, then roles that encode resources.' },
        {
          kind: 'p',
          text: '{{term:role-explosion|Role explosion}} starts when a role name encodes the tenant or the resource. Keep roles global, such as `editor`, and store the assignment as (user, role, tenant) or (user, role, project).',
        },
      ],
    },
    {
      id: '14.4.s2',
      heading: 'ABAC',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:abac|ABAC}}, a policy decides from attributes of the subject, the resource, the action, and the context, such as time or network. Example: "a clinician reads a record when the record clinic equals the clinician clinic".',
        },
        { kind: 'diagram', diagramId: 'd14-4-abac', caption: 'Step through: trusted attributes in, a decision out.' },
        {
          kind: 'p',
          text: 'ABAC is flexible, but "who can read record X?" is hard to answer. Attributes must come from trusted stores or the verified token, never from the request body. A caller who controls an attribute controls the decision (05.4).',
        },
      ],
    },
    {
      id: '14.4.s3',
      heading: 'ReBAC',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:rebac|ReBAC}}, access follows relationships in a graph. Each edge is a {{term:relationship-tuple|relationship tuple}}. It models sharing and inheritance. Google Zanzibar, OpenFGA, and SpiceDB use this model.',
        },
        { kind: 'diagram', diagramId: 'd14-4-rebac-graph', caption: 'Step through a check, and a stale tuple.' },
        {
          kind: 'list',
          items: [
            'The relationship store is a second copy of facts that the app database also holds. Two writes to two stores with no shared transaction can diverge (12.7).',
            'Each check walks the graph, so deep nesting costs time.',
            '"List all documents I can see" costs much more than one check.',
          ],
        },
      ],
    },
    {
      id: '14.4.s4',
      heading: 'Policy engines and placement',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:policy-enforcement-point|policy enforcement point (PEP)}} is in the service. The {{term:policy-decision-point|policy decision point (PDP)}} is a library in the process or a remote service. A {{term:policy-engine|policy engine}} keeps the rules out of the business code.',
        },
        { kind: 'diagram', diagramId: 'd14-4-pep-pdp', caption: 'Step through the decision path and the timeout rule.' },
        {
          kind: 'p',
          text: 'A remote PDP adds a network round trip per check, about 1 ms as a sidecar or in one zone. It also adds a failure: the service must deny when the PDP is down or slow. Engines: {{term:opa|OPA}} with Rego, {{term:cedar|Cedar}} in Amazon Verified Permissions, and OpenFGA. All use {{term:default-deny|default deny}}.',
        },
        {
          kind: 'ask',
          question: 'Verified Permissions evaluates the entity data that the service sends. What does that mean for a review?',
          answer:
            'The engine trusts the attributes in the request. If the service sends a tenant or a department that came from the request body, the policy decides on attacker data. Review how the service builds the entities, not only the policies.',
        },
      ],
    },
    {
      id: '14.4.s5',
      heading: 'Decision table',
      blocks: [
        {
          kind: 'table',
          head: ['Model', 'Expresses', '"Who can do X?"', 'Data to keep in sync', 'Use when'],
          rows: [
            ['RBAC', 'Job functions', 'One query', 'Role assignments', 'A few fixed functions, such as admin tools'],
            ['ABAC', 'Rules on attributes and context', 'Hard: evaluate per subject', 'Attributes in trusted stores', 'Rules on location, time, clinic, or data class'],
            ['ReBAC', 'Sharing, ownership, inheritance', 'Graph expansion', 'All relationship tuples', 'Users share objects with users and teams'],
          ],
        },
        {
          kind: 'p',
          text: 'Start with RBAC for job functions. Add attribute or relationship rules only for requirements that RBAC cannot express. Most products end with a mix: global roles, a tenant condition, and some relationships.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a model for three requirements',
    problem: [
      {
        kind: 'list',
        items: [
          '(a) An internal admin tool with four job functions: support, billing, finance, and engineering.',
          '(b) Clinicians read records only in their own clinic, and only during their shift.',
          '(c) Users share folders with teams, and documents inherit the folder access.',
        ],
      },
    ],
    steps: [
      { text: 'List the facts that each rule needs. (a) The job function. (b) The user clinic, the record clinic, and the shift. (c) Team membership, folder grants, and the folder of each document.', fade: 0 },
      { text: 'Mark each fact: (a) is a fixed job function. (b) is a set of resource and subject attributes. (c) is a set of relationships.', fade: 0 },
      { text: 'Select RBAC for (a). Four roles cover the tool, and the audit question is one query.', fade: 0 },
      { text: 'Select ABAC for (b). The clinic comes from the staff directory and the record row, and the shift from the rota system.', fade: 1 },
      { text: 'Select ReBAC for (c). State the sync cost: every team, folder, and move must write a tuple, with a reconciliation job.', fade: 1 },
      { text: 'Write the decision note with one rejected option per requirement. (a) Not ABAC: four roles are enough. (b) Not RBAC: a role cannot hold the shift time. (c) Not RBAC per folder: roles explode.', fade: 2 },
    ],
    result:
      'Three requirements need three different facts, so they get three models. The decision note records the rejected options and the sync cost of ReBAC.',
  },
  failureModes: [
    {
      title: 'Role explosion',
      symptom: 'Access reviews stop, and nobody can answer who can edit a project.',
      signals:
        'The role count grows with customers × projects, for example 180,000 roles for 9,000 customers. Role names contain tenant or project IDs.',
      fix: 'Use global roles plus a resource-scoped assignment (user, role, tenant), or a relationship model for sharing.',
    },
    {
      title: 'Stale permissions in the relationship store',
      symptom: 'A removed team member still reads new documents in the team folder.',
      signals:
        'The app database shows no membership row, but the store still has `team:ops#member@user:ana`. A reconciliation report shows thousands of tuples with no source row.',
      fix: 'Write relationship changes through one path, such as an outbox. Use the consistency token of the engine for checks right after a change. Run a reconciliation job.',
    },
    {
      title: 'PDP failure opens access',
      symptom: 'During a policy service outage, users change data they have no right to change.',
      signals:
        'Logs show `pdp check failed: context deadline exceeded` while 2xx responses continue on protected routes at the normal rate.',
      fix: 'Fail closed with a timeout shorter than the request budget, and alert on PDP errors. Run the PDP as a sidecar or library to remove the network hop.',
    },
  ],
  drill: {
    id: '14.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the authorization design and the Cedar policies for a multi-tenant project tool. Mark the defects.',
    artifact: {
      title: 'docs/authz.md (agent output)',
      language: 'markdown',
      lines: [
        '# Authorization for the project tool',
        '',
        '- Engine: Amazon Verified Permissions, one policy store for all tenants.',
        '- Entities come from PostgreSQL: User { tenant, role, suspended }, Project { tenant, department, owner, archived }.',
        '- `context.department` comes from the `department` field of the request body.',
        '- On an IsAuthorized error or a timeout of 150 ms, the service returns 503.',
        '',
        '```cedar',
        '// P1: members read the projects of their own tenant',
        'permit (principal, action == Action::"ReadProject", resource)',
        'when { principal.tenant == resource.tenant };',
        '',
        '// P2: editors edit the projects of their own tenant',
        'permit (principal, action == Action::"EditProject", resource)',
        'when { principal.role == "editor" && principal.tenant == resource.tenant };',
        '',
        '// P3: tenant admins manage projects',
        'permit (principal, action in [Action::"EditProject", Action::"DeleteProject"], resource)',
        'when { principal.role == "admin" };',
        '',
        '// P4: budget viewers see the budgets of their department',
        'permit (principal, action == Action::"ViewBudget", resource)',
        'when { principal.tenant == resource.tenant && context.department == resource.department };',
        '',
        '// P5: suspended users can do nothing',
        'forbid (principal, action, resource)',
        'when { principal.suspended };',
        '',
        '// P6: owners share their projects',
        'permit (principal, action == Action::"ShareProject", resource)',
        'when { resource.owner == principal };',
        '',
        '// P7: archived projects are read-only',
        'forbid (principal, action in [Action::"EditProject", Action::"DeleteProject"], resource)',
        'when { resource.archived };',
        '',
        '// P8: editors comment on the projects of their own tenant',
        'permit (principal, action == Action::"CommentProject", resource)',
        'when { principal.role == "editor" && principal.tenant == resource.tenant };',
        '```',
      ],
    },
    defects: [
      {
        lines: [18, 19],
        title: 'The admin rule has no tenant condition',
        why: 'P3 permits any principal with role `admin` to edit or delete any project. The policy store holds all tenants, so a tenant admin of A deletes the projects of B.',
        fix: 'Add `&& principal.tenant == resource.tenant` to P3. Add a test: an admin of tenant A gets deny on a project of tenant B.',
      },
      {
        lines: [5, 23],
        title: 'The department attribute comes from the request',
        why: 'The engine trusts the entity and context data that the service sends. The caller writes `department` in the body, so any user of the tenant sees the budget of any department.',
        fix: 'Load the user department from the staff directory or the database, and put it on the `User` entity. Never build context from the request body.',
      },
    ],
    decoys: [
      {
        lines: [26, 27],
        why: 'A `forbid` for suspended users is correct. In Cedar, any matching `forbid` overrides every `permit`, so a suspended admin also gets deny.',
      },
      {
        lines: [6],
        why: 'Returning 503 on an error or timeout is fail closed. The tool loses availability during an outage, but no access opens.',
      },
      {
        lines: [30, 31],
        why: 'The owner is a `User` entity of one tenant, so the owner check also limits the tenant.',
      },
    ],
    explanation:
      'Read each `permit` and ask: what limits the tenant here? Then read the entity sources in the design note, because the engine decides only on the data it receives.',
  },
  retrieval: [
    {
      id: '14.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A SaaS tool has 9,000 tenants. Each tenant has users with one of three roles: viewer, editor, admin. Every rule is "role X can do Y inside your own tenant". Which model do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'RBAC with global roles, assigned per tenant as (user, role, tenant), and a tenant condition in every rule.',
          correct: true,
          why: 'Three roles cover the rules. The assignment table answers "who can edit in tenant 7?" with one query, and the role count stays at three.',
        },
        {
          id: 'b',
          text: 'One role per tenant and role, such as `acme-editor`.',
          correct: false,
          why: 'This makes 27,000 roles with the same meaning. It is role explosion with no gain.',
        },
        {
          id: 'c',
          text: 'ReBAC with a relationship store.',
          correct: false,
          why: 'There is no sharing or inheritance. ReBAC adds a second store to keep in sync and gives nothing that the assignment table does not.',
        },
        {
          id: 'd',
          text: 'ABAC with a `role` field that the client sends.',
          correct: false,
          why: 'A role from the client is attacker input. Attributes must come from trusted stores.',
        },
      ],
      explanation: 'Select the simplest model that expresses all rules. Here, roles plus a tenant condition are enough.',
    },
    {
      id: '14.4.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd14-4-pep-pdp',
      prompt: 'Match each component of the request path to its role.',
      pairs: [
        { id: 'a', left: 'The middleware that asks for a decision and blocks the request on deny', right: 'Policy enforcement point (PEP)' },
        { id: 'b', left: 'The engine that evaluates the policies and returns allow or deny', right: 'Policy decision point (PDP)' },
        { id: 'c', left: 'The database that gives the user role and tenant', right: 'Attribute source' },
        { id: 'd', left: 'The bucket from which the engine loads policy bundles', right: 'Policy store' },
      ],
      explanation: 'The PEP enforces, the PDP decides, the attribute sources give facts, and the policy store gives rules. Each one can fail separately.',
    },
    {
      id: '14.4.r3',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent wrote the OPA policy for the projects API. The input holds the user from the verified token and the project row from the database. Mark the defects.',
      artifact: {
        title: 'policy/projects.rego',
        language: 'text',
        lines: [
          'package projects.authz',
          '',
          'import rego.v1',
          '',
          'default allow := false',
          '',
          'allow if {',
          '  input.action == "read"',
          '  input.user.tenant == input.project.tenant',
          '}',
          '',
          'allow if {',
          '  input.action in {"edit", "delete"}',
          '  "project-admin" in input.user.roles',
          '}',
          '',
          'allow if {',
          '  input.action == "edit"',
          '  input.user.id == input.project.owner_id',
          '}',
        ],
      },
      defects: [
        {
          lines: [13, 14],
          title: 'The admin rule grants access across tenants',
          why: 'The rule checks only the role. A project admin of tenant A can edit and delete the projects of every tenant.',
          fix: 'Add `input.user.tenant == input.project.tenant` to the rule.',
        },
      ],
      decoys: [
        {
          lines: [5],
          why: '`default allow := false` is default deny. A request that matches no rule is denied.',
        },
        {
          lines: [19],
          why: 'Owner IDs are global user IDs, and the owner belongs to the project tenant. The owner check also limits the tenant.',
        },
      ],
      explanation: 'In a policy for many tenants, every rule that grants access must limit the tenant. Check each `allow` separately, because any one of them grants access.',
    },
    {
      id: '14.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An app keeps team membership in PostgreSQL and writes the same facts as tuples to OpenFGA in a second call after the commit. The OpenFGA call fails for 2% of removals, with no retry. What do users see?',
      options: [
        {
          id: 'a',
          text: 'About 2% of removed members keep access to the team folders, with no error anywhere.',
          correct: true,
          why: 'The checks read OpenFGA, which still has the member tuple. The app database looks correct, so nobody notices.',
        },
        {
          id: 'b',
          text: 'About 2% of removals fail and show an error to the admin.',
          correct: false,
          why: 'The commit already succeeded, and the agent did not surface the second call failure. The admin sees success.',
        },
        {
          id: 'c',
          text: 'Nothing, because OpenFGA reads PostgreSQL during each check.',
          correct: false,
          why: 'OpenFGA checks its own tuple store. It does not read the app database.',
        },
        {
          id: 'd',
          text: 'All checks fail for the affected teams.',
          correct: false,
          why: 'The stale tuple makes the check allow, not fail. The error is silent access, not denial.',
        },
      ],
      explanation:
        'Two stores with no shared transaction diverge. Write tuples through an outbox with retries, and run a reconciliation job that compares both stores.',
    },
    {
      id: '14.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'In Cedar, a request matches one `permit` policy and one `forbid` policy. Another request matches no policy. What are the two decisions?',
      options: [
        {
          id: 'a',
          text: 'Deny and deny.',
          correct: true,
          why: 'A matching `forbid` overrides every `permit`. With no match, the default is deny.',
        },
        {
          id: 'b',
          text: 'Allow and deny.',
          correct: false,
          why: 'Cedar has no "first match wins" order. Any matching `forbid` wins.',
        },
        {
          id: 'c',
          text: 'Deny and allow.',
          correct: false,
          why: 'Cedar never allows without a matching `permit`. Default allow would turn every missing rule into open access.',
        },
        {
          id: 'd',
          text: 'It depends on the order of the policies in the store.',
          correct: false,
          why: 'Cedar evaluates all policies, and the order has no effect. This makes reviews of single policies safe.',
        },
      ],
      explanation: 'Default deny plus "forbid wins" makes it safe to add a `forbid` for a block rule, such as suspended users.',
    },
  ],
  checklist: [
    'The model matches the requirements, and no role encodes a tenant or a resource.',
    'Every rule that grants access also limits the tenant.',
    'Attributes come from trusted stores or the verified token, never from the request.',
    'The service denies when the decision point fails or times out, and an alert fires on PDP errors.',
    'The team can answer "who can do X on Y?" with one query or one tool command.',
  ],
  glossary: [
    'rbac',
    'role-explosion',
    'abac',
    'rebac',
    'relationship-tuple',
    'policy-enforcement-point',
    'policy-decision-point',
    'policy-engine',
    'default-deny',
    'cedar',
    'opa',
  ],
};
