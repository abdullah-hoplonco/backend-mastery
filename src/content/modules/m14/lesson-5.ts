import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'bola',
    term: 'BOLA (broken object level authorization), also IDOR',
    definition:
      'A missing object check: the caller reads or changes an object that belongs to another user or tenant, usually by changing an ID. Item 1 of the OWASP API Security Top 10 (2023).',
  },
  {
    id: 'bfla',
    term: 'BFLA (broken function level authorization)',
    definition:
      'A missing function check: a normal user calls an admin or internal function, because the server checks only that the user is logged in. Item 5 of the OWASP API Security Top 10 (2023).',
  },
  {
    id: 'bopla',
    term: 'BOPLA (broken object property level authorization)',
    definition:
      'A missing field check. The caller writes a field it must not set, such as `role` or `tenant_id`, or reads a field it must not see. Item 3 of the OWASP API Security Top 10 (2023).',
  },
  {
    id: 'mass-assignment',
    term: 'Mass assignment',
    definition:
      'Copying all fields of the request body into a database row. The caller can then set fields that the endpoint never meant to accept.',
  },
  {
    id: 'tenant-scoping',
    term: 'Tenant scoping',
    definition:
      'Putting the tenant ID from the verified token into every query that reads or writes tenant data, such as `WHERE id = $1 AND tenant_id = $2`.',
  },
  {
    id: 'row-level-security',
    term: 'Row-level security (RLS)',
    definition:
      'A PostgreSQL feature that adds a policy filter to every query on a table, such as `tenant_id = current_setting(\'app.tenant_id\')::uuid`. Superusers and `BYPASSRLS` roles skip it.',
    aws: 'Amazon RDS and Aurora PostgreSQL support it',
  },
  {
    id: 'force-row-level-security',
    term: 'FORCE ROW LEVEL SECURITY',
    definition:
      'A table option that applies RLS policies to the table owner too. Without it, the owner role, which apps often use, skips the policies.',
  },
  {
    id: 'set-local',
    term: 'SET LOCAL',
    definition:
      'A PostgreSQL command that changes a setting until the end of the current transaction only. `set_config(name, value, true)` does the same with bind parameters.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-5-scoped-query',
    title: 'Scope the query, not the result',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'tenant t-3', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'invoices API', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'invoices', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'token → t-3', sub: 'never from body', col: 1, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'cl', to: 'svc', kind: 'sync', label: 'GET /inv/812' },
      { id: 'q2', from: 'svc', to: 'db', kind: 'sync', label: 'AND tenant=$2' },
      { id: 'q3', from: 'db', to: 'svc', kind: 'reply', label: '0 rows → 404', labelSide: 'b' },
      { id: 'q4', from: 'svc', to: 'nt', kind: 'link' },
    ],
    steps: [
      { caption: 'The service takes the tenant from the verified token, not from the path, the query string, or the body.', active: ['cl', 'svc', 'nt', 'q1', 'q4'], packet: 'q1' },
      { caption: 'The query has both IDs: `WHERE id = $1 AND tenant_id = $2`. The database never returns a row of another tenant.', active: ['svc', 'db', 'q2'], packet: 'q2' },
      { caption: 'Invoice 812 belongs to t-7, so the query returns 0 rows, and the service returns 404.', active: ['db', 'svc', 'q3'], packet: 'q3' },
      {
        caption: 'Defect version: `WHERE id = $1`, then return the row. The row of t-7 leaves the database, and one forgotten check on one path leaks it.',
        active: ['svc', 'db', 'q2'],
        failed: ['q2'],
      },
    ],
  },
  {
    id: 'd14-5-nested-path',
    title: 'Nested path: two links to check',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'user u-41', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'projects API', col: 1, row: 0 },
      { id: 'mem', kind: 'datastore', label: 'memberships', col: 2, row: 0 },
      { id: 'prj', kind: 'datastore', label: 'projects', col: 2, row: 1 },
    ],
    edges: [
      { id: 'n1', from: 'cl', to: 'svc', kind: 'sync', label: '/orgs/7/p/9' },
      { id: 'n2', from: 'svc', to: 'mem', kind: 'sync', label: 'u-41 in org 7?' },
      { id: 'n3', from: 'svc', to: 'prj', kind: 'sync', label: 'p 9 in org 7?' },
    ],
    steps: [
      { caption: 'The client calls `PATCH /orgs/7/projects/9`.', active: ['cl', 'svc', 'n1'], packet: 'n1' },
      { caption: 'Check 1: the caller is a member of org 7, with the needed role.', active: ['svc', 'mem', 'n2'], packet: 'n2' },
      { caption: 'Check 2: project 9 belongs to org 7. Put both IDs in the `WHERE` clause.', active: ['svc', 'prj', 'n3'], packet: 'n3' },
      {
        caption: 'Defect version: the code checks only membership in org 7, then loads project 9 by ID. Project 9 belongs to org 12, and the caller changes it.',
        active: ['svc', 'prj', 'n3'],
        failed: ['n3'],
      },
    ],
  },
  {
    id: 'd14-5-defense-layers',
    title: 'Each layer checks the tenant',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'token valid?', col: 0, row: 0 },
      { id: 'mw', kind: 'process', label: 'Authz middleware', sub: 'route permission', col: 1, row: 0 },
      { id: 'dal', kind: 'process', label: 'Data access', sub: 'needs tenantId', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'RLS policy', col: 3, row: 0 },
      { id: 'nt', kind: 'note', label: 'Deny by default', sub: 'no perm → reject', col: 1, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'gw', to: 'mw', kind: 'sync', label: 'claims' },
      { id: 'l2', from: 'mw', to: 'dal', kind: 'sync', label: 'tenant t-3' },
      { id: 'l3', from: 'dal', to: 'db', kind: 'sync', label: 'SET LOCAL' },
      { id: 'l4', from: 'mw', to: 'nt', kind: 'link' },
    ],
    groups: [{ id: 'g', label: 'service process', col: 1, row: 0, w: 2, h: 2 }],
  },
];

export const lesson: Lesson = {
  id: '14.5',
  title: 'Enforce authorization in the service',
  minutes: 24,
  objectives: [
    'Find a missing object, function, or tenant check in an agent-written handler and its query.',
    'Write an authorization spec for one endpoint, with three acceptance checks.',
    'Predict the log pattern of an object-ID enumeration attack.',
  ],
  pretest: [
    {
      id: '14.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`GET /v1/invoices/{id}` loads the invoice by ID and checks only that the caller has a valid token. Invoice IDs are sequential integers. What can any customer do?',
      options: [
        {
          id: 'a',
          text: 'Read the invoices of every customer, by counting through the IDs.',
          correct: true,
          why: 'The query does not filter by owner or tenant, and the IDs are simple to guess. A script reads them all.',
        },
        {
          id: 'b',
          text: 'Nothing more than before, because the token is verified.',
          correct: false,
          why: 'Token verification says who the caller is. It says nothing about which invoices the caller may read.',
        },
        {
          id: 'c',
          text: 'Read other invoices only if the gateway scope allows it.',
          correct: false,
          why: 'The scope `invoices:read` passes for every invoice. Scopes do not limit objects.',
        },
        {
          id: 'd',
          text: 'Nothing, if the service switches to UUIDs.',
          correct: false,
          why: 'Random IDs slow enumeration, but IDs leak through links, logs, and shared screens. Random IDs are not authorization.',
        },
      ],
      explanation: 'This is {{term:bola|BOLA}}, the most common API defect. Only an object check in the query or the handler stops it.',
    },
    {
      id: '14.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A user of tenant 3 asks for a project that exists but belongs to tenant 7. Which response is the usual choice?',
      options: [
        {
          id: 'a',
          text: '404 Not Found, the same as for an ID that does not exist.',
          correct: true,
          why: 'The caller cannot tell "exists in another tenant" from "does not exist", so the response leaks nothing.',
        },
        {
          id: 'b',
          text: '403 Forbidden.',
          correct: false,
          why: '403 confirms that the project exists. Use 403 for a member of the right tenant who lacks a role.',
        },
        {
          id: 'c',
          text: '401 Unauthorized.',
          correct: false,
          why: 'The caller is authenticated. 401 makes the client log in again for no reason.',
        },
        {
          id: 'd',
          text: '200 with the project name only.',
          correct: false,
          why: 'Any field of another tenant is a leak, and the success code tells the caller that the ID is valid.',
        },
      ],
      explanation: 'Use 404 for objects outside the caller tenant, and 403 for a wrong role inside the tenant. Write the rule in the spec, so tests can check it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`GET /v1/invoices/{id}` loads an invoice by ID and checks only that the caller is logged in. Invoice IDs are sequential integers.',
    },
    {
      kind: 'p',
      text: 'In two hours, one account reads 48,000 invoices of 1,900 other customers. All responses are 200, so no alert fires. A customer finds a competitor invoice in a support ticket and reports it.',
    },
  ],
  segments: [
    {
      id: '14.5.s1',
      heading: 'Three missing checks',
      blocks: [
        {
          kind: 'table',
          head: ['Check', 'Example request', 'Fix'],
          rows: [
            ['Object level ({{term:bola|BOLA}})', '`GET /invoices/812` of another tenant', 'Owner or tenant in the query'],
            ['Function level ({{term:bfla|BFLA}})', '`POST /admin/refunds` by a normal user', 'Role check on the server for each function'],
            ['Property level ({{term:bopla|BOPLA}})', '`PATCH /me` with `"role": "admin"`', 'Writable-field allow-list; response field list'],
          ],
        },
        {
          kind: 'p',
          text: 'These are items 1, 5, and 3 of the OWASP API Security Top 10 (2023). Lesson 30.2 teaches the full list. A route that is only hidden from a menu is not protected: a script calls it directly.',
        },
        {
          kind: 'p',
          text: '{{term:mass-assignment|Mass assignment}} is the usual cause of BOPLA. The handler copies the body into the row, and the caller sets `tenant_id`, `role`, or `status`.',
        },
      ],
    },
    {
      id: '14.5.s2',
      heading: 'Scope the query, not the result',
      blocks: [
        {
          kind: 'p',
          text: 'Take the tenant and the user from the verified token. Put them in the `WHERE` clause. This is {{term:tenant-scoping|tenant scoping}}. A load-then-check in code is often missing on one path.',
        },
        { kind: 'diagram', diagramId: 'd14-5-scoped-query', caption: 'Step through a scoped query and the load-then-return defect.' },
        {
          kind: 'p',
          text: 'Random IDs (07.3) make {{term:id-enumeration|ID enumeration}} slower, but they are not authorization. The authorization check also runs before any cached data returns (11.1).',
        },
      ],
    },
    {
      id: '14.5.s3',
      heading: 'Lists, bulk calls, and nested paths',
      blocks: [
        {
          kind: 'list',
          items: [
            'A list endpoint filters by tenant in SQL, not after the fetch. A filter in code still loads other tenants and breaks page sizes.',
            'A bulk endpoint checks every ID. One foreign ID in a list of 100 must fail the request or be skipped.',
            'A nested path `/orgs/{org}/projects/{p}` checks two links: the caller belongs to `org`, and `p` belongs to `org`.',
          ],
        },
        { kind: 'diagram', diagramId: 'd14-5-nested-path', caption: 'Step through both checks, then the defect version.' },
        {
          kind: 'ask',
          question: 'The handler checks that the caller is a member of org 7 and then runs `SELECT * FROM projects WHERE id = $1`. What is wrong?',
          answer:
            'The path says org 7, but the query ignores it. A member of org 7 sends the ID of a project in org 12 and gets it. The query needs `AND org_id = $2`.',
        },
      ],
    },
    {
      id: '14.5.s4',
      heading: 'Deny by default, and a second layer',
      blocks: [
        {
          kind: 'p',
          text: 'Put the check in one middleware, and in a data-access function that requires a tenant argument. A new route must declare its permission, or the router rejects it at startup.',
        },
        { kind: 'diagram', diagramId: 'd14-5-defense-layers', caption: 'Each layer checks the tenant, so one missed check does not leak data.' },
        {
          kind: 'p',
          text: 'An optional second layer is PostgreSQL {{term:row-level-security|row-level security}} with a policy on `current_setting(\'app.tenant_id\')`. Superusers and `BYPASSRLS` roles always skip it. The table owner skips it unless the table has {{term:force-row-level-security|FORCE ROW LEVEL SECURITY}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'RLS setup and per-request use',
            language: 'sql',
            lines: [
              'ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;',
              'ALTER TABLE invoices FORCE ROW LEVEL SECURITY;',
              'CREATE POLICY tenant_isolation ON invoices',
              "  USING (tenant_id = current_setting('app.tenant_id', true)::uuid);",
              '',
              '-- per request, inside one transaction:',
              'BEGIN;',
              "SELECT set_config('app.tenant_id', $1, true);  -- true = local to this transaction",
              'SELECT id, amount_cents FROM invoices WHERE id = $2;',
              'COMMIT;',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'With a connection pool, a plain `SET` stays on the connection for the next request, which can belong to another tenant. Use {{term:set-local|SET LOCAL}} or `set_config(..., true)` inside a {{term:transaction|transaction}}. Lesson 09.1 teaches transactions in full.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the authorization spec for one endpoint',
    problem: [
      {
        kind: 'p',
        text: 'Write the authorization part of the {{term:spec|spec}} for `PATCH /v1/tenants/{t}/projects/{p}` in a multi-tenant API. The agent implements it.',
      },
    ],
    steps: [
      { text: 'Caller source: the user ID and the tenant ID come from the verified token only. The path value `t` must equal the token tenant.', fade: 0 },
      { text: 'Rule: the caller is a member of `t` with role `editor` or `admin`, and project `p` belongs to `t`.', fade: 0 },
      { text: 'Writable fields: `name`, `description`, `due_date`. Any other field in the body returns 400 and changes nothing.', fade: 1 },
      { text: 'Responses: 401 with no valid token; 404 for a project in another tenant or no project; 403 for a member without `editor`.', fade: 0 },
      { text: 'Query: `UPDATE projects SET name = $3, ... WHERE id = $1 AND tenant_id = $2`. Zero rows updated returns 404.', fade: 1 },
      { text: 'Acceptance checks. A project ID of another tenant returns 404. A viewer gets 403. A body with `tenant_id` returns 400, and the row keeps its tenant.', fade: 2 },
    ],
    result:
      'The spec names the identity source, the rule, the field allow-list, the status codes, the query shape, and three tests. The agent can implement it, and the reviewer can check it line by line.',
  },
  failureModes: [
    {
      title: 'Enumeration',
      symptom: 'One account reads thousands of objects of other customers, with no errors.',
      signals:
        'Access logs show one `sub` with thousands of distinct object IDs in a short time, in sequence, all 200: `GET /v1/invoices/100231 200`, `GET /v1/invoices/100232 200`, and so on.',
      fix: 'Scope the query by tenant and owner. Alert on the count of distinct objects per caller per hour.',
    },
    {
      title: 'Mass assignment',
      symptom: 'A normal user becomes an admin, or moves a record to another tenant.',
      signals:
        'Audit rows show `role` or `tenant_id` changed through `PATCH /v1/me` or a profile update by a non-admin. The request body in the trace has extra fields.',
      fix: 'Use a writable-field allow-list per endpoint and role. Reject unknown fields with 400.',
    },
    {
      title: 'Pooled tenant setting leaks',
      symptom: 'Under load only, a request sees rows of another tenant.',
      signals:
        'The leak appears at high concurrency and not in tests. The code runs `SET app.tenant_id` outside a transaction, and the next request on that pooled connection has no `SET` of its own.',
      fix: 'Use `SET LOCAL` or `set_config(..., true)` inside a transaction, or pass the tenant ID as a query parameter.',
    },
  ],
  drill: {
    id: '14.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote three billing routes. The auth middleware sets `req.user` from a verified token. Mark the defects.',
    artifact: {
      title: 'billing/routes.ts',
      language: 'ts',
      lines: [
        "import { Router } from 'express';",
        "import { pool } from '../db';",
        "import { requireAuth } from '../auth';",
        '',
        '// all columns of the invoices table that a client may name',
        "const INVOICE_COLUMNS = new Set(['customer_id', 'tenant_id', 'amount_cents', 'status', 'due_date', 'memo']);",
        '',
        'export const router = Router();',
        'router.use(requireAuth); // req.user = { id, tenantId, role }',
        '',
        "router.get('/v1/invoices/:id', async (req, res) => {",
        '  const { rows } = await pool.query(',
        "    'SELECT id, customer_id, amount_cents, status, due_date, memo FROM invoices WHERE id = $1',",
        '    [req.params.id],',
        '  );',
        "  if (rows.length === 0) return res.status(404).json({ title: 'Not Found', status: 404 });",
        '  res.json(rows[0]);',
        '});',
        '',
        "router.patch('/v1/invoices/:id', async (req, res) => {",
        '  const cols = Object.keys(req.body).filter((c) => INVOICE_COLUMNS.has(c)); // no unknown columns',
        "  if (cols.length === 0) return res.status(400).json({ title: 'Nothing to update', status: 400 });",
        "  const set = cols.map((c, i) => `${c} = $${i + 3}`).join(', ');",
        '  const { rowCount } = await pool.query(',
        '    `UPDATE invoices SET ${set}, updated_at = now() WHERE id = $1 AND tenant_id = $2`,',
        '    [req.params.id, req.user.tenantId, ...cols.map((c) => req.body[c])],',
        '  );',
        "  if (rowCount === 0) return res.status(404).json({ title: 'Not Found', status: 404 });",
        '  res.status(204).end();',
        '});',
        '',
        "router.post('/v1/admin/refunds', async (req, res) => {",
        '  if (!req.user) return res.status(401).end();',
        '  const { invoiceId, amountCents } = req.body;',
        '  const { rows } = await pool.query(',
        '    `INSERT INTO refunds (invoice_id, tenant_id, amount_cents, created_by)',
        '     SELECT id, tenant_id, $2, $3 FROM invoices',
        '     WHERE id = $1 AND tenant_id = $4 AND amount_cents >= $2',
        '     RETURNING id`,',
        '    [invoiceId, amountCents, req.user.id, req.user.tenantId],',
        '  );',
        "  if (rows.length === 0) return res.status(404).json({ title: 'Not Found', status: 404 });",
        '  res.status(201).json({ refundId: rows[0].id });',
        '});',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'The GET query has no tenant filter',
        why: 'Any logged-in user reads any invoice by ID. With sequential IDs, a script reads all customers. This is BOLA.',
        fix: 'Use `WHERE id = $1 AND tenant_id = $2` with `req.user.tenantId`. Add a cross-tenant test that expects 404.',
      },
      {
        lines: [6, 21],
        title: 'The column filter is not a field allow-list',
        why: 'The set lists every column, including `tenant_id`, `amount_cents`, and `status`. A customer sets `status` to `paid`, changes the amount, or moves the invoice to another tenant. This is mass assignment.',
        fix: 'Allow only the fields this endpoint may change, such as `due_date` and `memo`. Reject other fields with 400.',
      },
      {
        lines: [32, 33],
        title: 'The admin function checks login, not the role',
        why: 'Every user of the tenant can create refunds, because the route checks only that a user exists. Its path says admin, but nothing on the server enforces it. This is BFLA.',
        fix: "Require a role on the server, such as `requireRole('billing-admin')` on the route. Add a test: a normal user gets 403.",
      },
    ],
    decoys: [
      {
        lines: [23],
        why: 'The column names in the SQL text come only from the fixed set, and every value is a `$n` parameter. This is not SQL injection.',
      },
      {
        lines: [25],
        why: 'The UPDATE is scoped by `id` and `tenant_id` from the token. Zero rows returns 404, so a foreign ID leaks nothing.',
      },
      {
        lines: [16, 42],
        why: '404 for a missing or foreign object is the correct, non-leaking response.',
      },
    ],
    explanation:
      'The three routes show the three checks: object, property, and function. Each defect looks like normal code. Read each route with three questions: whose object, which fields, which role?',
  },
  retrieval: [
    {
      id: '14.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the authorization spec for `DELETE /v1/tenants/{t}/documents/{d}`. Only document owners and tenant admins may delete. Include the identity source, the rule, the responses, the query shape, and three acceptance checks.',
      modelAnswer: [
        'Identity: user ID, tenant ID, and roles come from the verified token only. The path `t` must equal the token tenant.',
        'Rule: the caller is the owner of `d`, or has role `admin` in `t`; `d` belongs to `t`.',
        'Responses: 401 with no valid token, and 404 if `d` does not exist in `t`. A tenant member who is neither owner nor admin gets 403. Success returns 204.',
        'Query: `DELETE FROM documents WHERE id = $1 AND tenant_id = $2 AND (owner_id = $3 OR $4)`, where `$4` is the server-side admin flag.',
        'Acceptance checks. A document ID of another tenant returns 404. A member who is not the owner gets 403. An admin of tenant A gets 404 for a document of tenant B.',
      ],
      rubric: [
        { id: 'a', text: 'Takes the user, tenant, and role from the verified token, not from the path or body.' },
        { id: 'b', text: 'States the rule with both the owner-or-admin condition and the document-in-tenant condition.' },
        { id: 'c', text: 'Distinguishes 404 for another tenant from 403 for a wrong role inside the tenant.' },
        { id: 'd', text: 'Puts the tenant ID in the `WHERE` clause of the delete.' },
        { id: 'e', text: 'Has at least three acceptance checks, including a cross-tenant check.' },
      ],
      passCount: 4,
      explanation:
        'An authorization spec is testable when it names the identity source, the rule, the codes, and the query. The cross-tenant check is the most important test.',
    },
    {
      id: '14.5.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt: 'An attacker enumerates objects through an endpoint with a missing object check. Which access log pattern do you expect?',
      options: [
        {
          id: 'a',
          text: 'One caller, thousands of distinct IDs in sequence, almost all 200, at a steady rate.',
          correct: true,
          why: 'The endpoint returns every object, so the responses succeed. The sequence and the count of distinct IDs per caller show the attack.',
        },
        {
          id: 'b',
          text: 'A spike of 403 responses from many IPs.',
          correct: false,
          why: '403s appear when the check works. A missing check returns 200, which no error alert sees.',
        },
        {
          id: 'c',
          text: 'Many 401 responses with expired tokens.',
          correct: false,
          why: 'The attacker uses a valid account. Authentication passes.',
        },
        {
          id: 'd',
          text: 'A rise of p99 latency on the database.',
          correct: false,
          why: 'Primary-key lookups are cheap. A few requests per second do not change the latency.',
        },
      ],
      explanation:
        'Error-rate alerts do not see enumeration. Alert on distinct objects per caller, and on access to objects outside the caller tenant if you log both.',
    },
    {
      id: '14.5.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'a'],
      prompt: 'An agent added RLS as a second layer. The table has a tenant policy and `FORCE ROW LEVEL SECURITY`. Review the request code and mark the defects.',
      artifact: {
        title: 'reports/tenant-db.ts',
        language: 'ts',
        lines: [
          "import { pool } from '../db'; // pg.Pool, max 20 connections",
          '',
          'export async function listInvoices(tenantId: string, limit: number) {',
          "  await pool.query(\"SELECT set_config('app.tenant_id', $1, false)\", [tenantId]);",
          '  const { rows } = await pool.query(',
          "    'SELECT id, amount_cents, status FROM invoices ORDER BY created_at DESC LIMIT $1',",
          '    [Math.min(limit, 100)],',
          '  );',
          '  return rows;',
          '}',
        ],
      },
      defects: [
        {
          lines: [4],
          title: 'The tenant setting is session-wide and may be on another connection',
          why: '`pool.query` can use a different connection for each call. The setting with `false` also stays on its connection for the next request. Under load, a request reads with the tenant of another request.',
          fix: 'Check out one client, run `BEGIN`, `set_config(\'app.tenant_id\', $1, true)`, the query, and `COMMIT` on that client.',
        },
      ],
      decoys: [
        {
          lines: [7],
          why: 'Capping the limit at 100 is correct. It bounds the result size.',
        },
        {
          lines: [6],
          why: 'The query has no tenant filter, but RLS adds it here. With `FORCE ROW LEVEL SECURITY` the filter also applies to the owner role.',
        },
      ],
      explanation:
        'RLS is only as correct as the setting it reads. Bind the setting to one transaction on one connection. Tests with one request at a time do not show the leak.',
    },
    {
      id: '14.5.r4',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'A table has RLS enabled with a tenant policy. Which database roles still see all rows? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A superuser.',
          correct: true,
          why: 'Superusers always skip RLS. Apps must never connect as a superuser.',
        },
        {
          id: 'b',
          text: 'A role with the `BYPASSRLS` attribute.',
          correct: true,
          why: 'This attribute exists to skip RLS, for example for backups. It must not be the app role.',
        },
        {
          id: 'c',
          text: 'The table owner, when the table does not have `FORCE ROW LEVEL SECURITY`.',
          correct: true,
          why: 'Owners skip the policies by default. Apps often run as the owner that ran the migrations.',
        },
        {
          id: 'd',
          text: 'A normal role with `SELECT` permission.',
          correct: false,
          why: 'A normal role gets the policy filter. This is the role the app should use.',
        },
      ],
      explanation: 'Check the app role in review: not a superuser, no `BYPASSRLS`, and either not the owner or the table has `FORCE ROW LEVEL SECURITY`.',
    },
    {
      id: '14.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A list endpoint runs `SELECT * FROM documents ORDER BY created_at DESC LIMIT 50` and then removes the rows of other tenants in code. The table holds 3,000 tenants. What do users see?',
      options: [
        {
          id: 'a',
          text: 'Pages that are often empty or short, while the service still loads other tenants\' rows.',
          correct: true,
          why: 'Most of the 50 newest rows belong to other tenants, so the filter leaves few rows. Foreign data still leaves the database, and one bug in the filter leaks it.',
        },
        {
          id: 'b',
          text: 'Correct pages of 50 rows of their own tenant.',
          correct: false,
          why: 'The `LIMIT` applies before the code filter. The page holds the newest rows of all tenants.',
        },
        {
          id: 'c',
          text: 'An error, because the filter removes rows.',
          correct: false,
          why: 'Removing rows in code causes no error. It causes short pages and broken pagination.',
        },
        {
          id: 'd',
          text: 'Correct pages, but slower.',
          correct: false,
          why: 'The pages are wrong, not only slow. The tenant filter must be in SQL.',
        },
      ],
      explanation: 'Filter by tenant in the `WHERE` clause, with an index that starts with `tenant_id`. Then `LIMIT` and the cursor work on the right rows.',
    },
  ],
  checklist: [
    'Every query that loads by ID also filters by tenant or owner from the token.',
    'Every write uses a field allow-list for the endpoint and the role.',
    'Every admin function checks the role on the server.',
    'There is a cross-tenant test for each route that takes an ID.',
    'New routes fail closed if they declare no permission, and RLS settings are local to one transaction.',
  ],
  glossary: ['bola', 'bfla', 'bopla', 'mass-assignment', 'tenant-scoping', 'row-level-security', 'force-row-level-security', 'set-local'],
};
