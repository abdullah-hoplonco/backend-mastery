import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'tenant-context',
    term: 'Tenant context',
    definition:
      'The tenant id that the service takes from the verified token and passes to each layer: query, cache, job, and object storage. No layer takes it from caller input.',
  },
  {
    id: 'rls-policy',
    term: 'RLS policy',
    definition:
      'A rule on a PostgreSQL table that adds a filter to every query, such as `USING (tenant_id = current_setting(\'app.tenant_id\', true)::uuid)`. It applies only when RLS is on and the role does not bypass it.',
  },
  {
    id: 'bypassrls',
    term: 'BYPASSRLS',
    definition:
      'A PostgreSQL role attribute that makes every RLS policy skip that role. Superusers always have it. A service role must not have it.',
  },
  {
    id: 'security-invoker-view',
    term: 'security_invoker view',
    definition:
      'A view created with `WITH (security_invoker = true)` (PostgreSQL 15+). It checks permissions and RLS as the calling role. A normal view checks them as the view owner.',
  },
  {
    id: 'cross-tenant-test',
    term: 'Cross-tenant test',
    definition:
      'A test that creates tenants A and B, then calls every endpoint and job as A with the ids of B. Each call must return 404 or no rows.',
  },
  {
    id: 'tenant-prefix',
    term: 'Tenant prefix',
    definition:
      'A key or path that starts with the tenant id, such as `tenants/{tenantId}/exports/{id}.csv` or `t:{tenantId}:invoice:{id}`. It makes each key belong to one tenant.',
  },
  {
    id: 'session-tags',
    term: 'Session tags',
    definition:
      'Key-value tags set when a role is assumed. IAM policies can use them as `${aws:PrincipalTag/tenant_id}`, so one role gives each session access to one tenant prefix only.',
    aws: 'STS session tags (needs `sts:TagSession` in the trust policy)',
    gcp: 'IAM Conditions on resource.name',
    azure: 'ABAC conditions on blob path',
  },
  {
    id: 'tenant-mismatch-guard',
    term: 'Tenant mismatch guard',
    definition:
      'A runtime check that counts rows or objects whose tenant id differs from the tenant context, as a metric such as `tenant_mismatch_total`. Any value above 0 pages.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-tenant-context',
    title: 'The tenant id goes with every layer',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'tenant A user', sub: 'JWT', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'invoices API', sub: 'verifies token', col: 1, row: 0 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 't:{tenant}:...', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'RLS on', col: 3, row: 0 },
      { id: 'q', kind: 'queue', label: 'jobs queue', sub: 'tenantId in body', col: 1, row: 1 },
      { id: 'wk', kind: 'process', label: 'digest worker', sub: 'role app_worker', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'exports', sub: 'S3', col: 3, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'cl', to: 'api', kind: 'sync', label: 'Bearer token' },
      { id: 't2', from: 'api', to: 'rd', kind: 'sync', label: 'tenant key' },
      { id: 't3', from: 'api', to: 'q', kind: 'async', label: 'tenant_id' },
      { id: 't4', from: 'q', to: 'wk', kind: 'async', label: 'tenant_id' },
      { id: 't5', from: 'wk', to: 'pg', kind: 'sync', label: 'SET LOCAL' },
      { id: 't6', from: 'wk', to: 's3', kind: 'sync', label: 'tenant prefix' },
    ],
    groups: [{ id: 'g-trust', label: 'trust boundary', col: 1, row: 0, w: 1, h: 1 }],
    steps: [
      {
        caption: 'The API verifies the token and reads the tenant claim. This is the only source of the tenant id.',
        active: ['cl', 'api', 't1', 'g-trust'],
        packet: 't1',
      },
      {
        caption: 'Every cache key for tenant data starts with the tenant id.',
        active: ['api', 'rd', 't2'],
        packet: 't2',
      },
      {
        caption: 'The API puts the tenant id in the job message. The producer sets it from the verified context, not from the request body.',
        active: ['api', 'q', 't3', 't4'],
        packet: 't3',
      },
      {
        caption: 'The worker sets the tenant context in each transaction, with a role that cannot bypass RLS. It writes objects under the tenant prefix.',
        active: ['wk', 'pg', 's3', 't5', 't6'],
        packet: 't5',
      },
    ],
  },
  {
    id: 'd23-cache-key',
    title: 'A cache key with no tenant',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'client', label: 'tenant A user', col: 0, row: 0 },
      { id: 'b', kind: 'client', label: 'tenant B user', col: 0, row: 2 },
      { id: 'api', kind: 'service', label: 'invoices API', col: 1, row: 1 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'summary:812', col: 2, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'a', to: 'api', kind: 'sync', label: 'GET 812' },
      { id: 'k2', from: 'api', to: 'rd', kind: 'sync', label: 'SET / GET' },
      { id: 'k3', from: 'b', to: 'api', kind: 'sync', label: 'GET 812', labelSide: 'b' },
      { id: 'k4', from: 'api', to: 'b', kind: 'reply', label: 'A data' },
    ],
    steps: [
      {
        caption: 'A user of tenant A reads invoice 812. The database query runs with RLS for tenant A and finds the row.',
        active: ['a', 'api', 'k1'],
        packet: 'k1',
      },
      {
        caption: 'The API stores the result under `invoice-summary:812`. The key has no tenant.',
        active: ['api', 'rd', 'k2'],
        packet: 'k2',
      },
      {
        caption: 'A user of tenant B requests invoice 812. The API checks the cache first and finds the key.',
        active: ['b', 'api', 'rd', 'k3', 'k2'],
        packet: 'k3',
      },
      {
        caption: 'The API returns tenant A data to tenant B. RLS never runs, because the database is not called.',
        active: ['api', 'b', 'k4'],
        packet: 'k4',
        failed: ['k4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.8',
  title: 'Enforce tenant isolation in each layer',
  minutes: 25,
  objectives: [
    'Find four cross-tenant leak paths in an agent-written pool-model service: query, cache key, background job, and object path.',
    'Predict when PostgreSQL row-level security does not apply: table owner, a BYPASSRLS role, a view without security_invoker, or a session setting on a pooled connection.',
    'Select the first containment actions for a cross-tenant exposure report.',
  ],
  pretest: [
    {
      id: '23.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A table has RLS on with a tenant policy, but not `FORCE ROW LEVEL SECURITY`. A worker connects as the role that owns the table and runs a query with no tenant filter. What does it return?',
      options: [
        {
          id: 'a',
          text: 'The rows of every tenant.',
          correct: true,
          why: 'The table owner skips RLS policies unless the table has `FORCE ROW LEVEL SECURITY`. The query has no filter of its own.',
        },
        {
          id: 'b',
          text: 'No rows, because no tenant setting is set.',
          correct: false,
          why: 'That is the result for a normal role. The owner never evaluates the policy, so the setting does not matter.',
        },
        {
          id: 'c',
          text: 'An error, because RLS needs a tenant setting.',
          correct: false,
          why: 'RLS does not raise an error for an owner. It is silently not applied.',
        },
      ],
      explanation:
        'RLS is only as strong as the role that runs the query. Check which role each process uses, not only the policy.',
    },
    {
      id: '23.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The API caches invoice summaries under the key `invoice-summary:{invoiceId}` and checks the cache before the database. RLS is correct. Can a user of tenant B read a summary of tenant A?',
      options: [
        {
          id: 'a',
          text: 'Yes, if the summary is in the cache and B requests the same id.',
          correct: true,
          why: 'A cache hit returns before any database query runs. RLS never sees the request, and the key does not say which tenant owns the value.',
        },
        {
          id: 'b',
          text: 'No, because RLS protects every read.',
          correct: false,
          why: 'RLS protects reads from PostgreSQL. A cache is another copy of the data, outside RLS.',
        },
        {
          id: 'c',
          text: 'No, because invoice ids are UUIDs and cannot be guessed.',
          correct: false,
          why: 'Ids leak through links, logs, emails, and support tickets. A hard-to-guess id is not an authorization check.',
        },
      ],
      explanation:
        'Every copy of tenant data needs its own tenant boundary: cache keys, job messages, exports, and object paths.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A customer reports: "Our weekly digest email lists invoice totals from another company." The service uses the pool model with RLS on `invoices`. The API path passes a cross-tenant test.',
    },
    {
      kind: 'p',
      text: 'The digest job runs as a container task every Monday at 06:00 UTC. It connects with the `migrator` role, which owns the tables and has `BYPASSRLS` for backfills.',
    },
  ],
  segments: [
    {
      id: '23.8.s1',
      heading: 'Tenant context from a trusted source',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:tenant-context|tenant context}} comes from the verified token (lessons 14.3 and 14.5). It never comes from a header, a body field, or a path that the caller sets. Each layer receives it from the layer above, and each layer enforces it.',
        },
        { kind: 'diagram', diagramId: 'd23-tenant-context', caption: 'The API sets the tenant id once, inside the trust boundary. Every later layer carries it.' },
      ],
    },
    {
      id: '23.8.s2',
      heading: 'The query layer and RLS',
      blocks: [
        {
          kind: 'p',
          text: '{{term:row-level-security|Row-level security}} adds an {{term:rls-policy|RLS policy}} filter to every query. Use `NULLIF` so that a missing or empty setting gives NULL, and NULL matches no row. The query then fails closed.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'db/rls.sql',
            language: 'sql',
            lines: [
              'ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;',
              'ALTER TABLE invoices FORCE ROW LEVEL SECURITY;',
              'CREATE POLICY tenant_isolation ON invoices',
              "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);",
              '-- per transaction, from the verified token:',
              "SELECT set_config('app.tenant_id', $1, true);  -- same as SET LOCAL",
            ],
          },
        },
        {
          kind: 'table',
          head: ['Path', 'RLS applies?', 'Why', 'Fix'],
          rows: [
            ['Table owner, no FORCE', 'No', 'Owners skip policies by default', '{{term:force-row-level-security|FORCE ROW LEVEL SECURITY}}, and a non-owner app role'],
            ['Superuser or {{term:bypassrls|BYPASSRLS}} role', 'No', 'The attribute skips every policy', 'App and worker roles without it'],
            ['View without `security_invoker`', 'As the view owner', 'A view checks rights as its owner', '`WITH (security_invoker = true)`, PG15+ ({{term:security-invoker-view|security_invoker view}})'],
            ['`SET app.tenant_id` on a pooled connection', 'With the wrong tenant', 'A session setting stays for the next borrower', '{{term:set-local|SET LOCAL}} or `set_config(..., true)` in each transaction'],
            ['Normal app role, setting in the transaction', 'Yes', 'The policy filters every row', 'None'],
          ],
        },
        {
          kind: 'ask',
          question: 'The migrator role owns `invoice_summary`, a view on `invoices`, and has BYPASSRLS. The API role reads the view. What does the API see?',
          answer:
            'Rows of all tenants. The view checks RLS as its owner, and the owner bypasses RLS. `FORCE ROW LEVEL SECURITY` does not help against BYPASSRLS. Recreate the view with `security_invoker = true`, so RLS runs as the API role.',
        },
      ],
    },
    {
      id: '23.8.s3',
      heading: 'The cache layer',
      blocks: [
        {
          kind: 'p',
          text: 'Every {{term:cache-key|cache key}} for tenant data starts with the {{term:tenant-prefix|tenant prefix}}: `t:{tenantId}:invoice-summary:{id}` (lesson 11.1). A key with only an object id serves the value of tenant A to tenant B when ids collide or leak.',
        },
        { kind: 'diagram', diagramId: 'd23-cache-key', caption: 'The cache hit returns before RLS can run.' },
      ],
    },
    {
      id: '23.8.s4',
      heading: 'The job and object layers',
      blocks: [
        {
          kind: 'p',
          text: 'A job message carries `tenantId`, set by the producer from the verified context. The worker sets the tenant context in each transaction. It uses a role without BYPASSRLS and without table ownership, for example `app_worker`.',
        },
        {
          kind: 'p',
          text: 'Object keys start with the tenant prefix: `tenants/{tenantId}/exports/{exportId}.csv`. Check ownership in the database before you create a presigned URL (lesson 21.2). Then scope the credential of the worker to the prefix with {{term:session-tags|session tags}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'IAM policy for the export role (session tag tenant_id)',
            language: 'json',
            lines: [
              '{',
              '  "Version": "2012-10-17",',
              '  "Statement": [{',
              '    "Effect": "Allow",',
              '    "Action": ["s3:GetObject", "s3:PutObject"],',
              '    "Resource": "arn:aws:s3:::acme-exports/tenants/${aws:PrincipalTag/tenant_id}/*"',
              '  }]',
              '}',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A tenant prefix is a control only when the credential is scoped to it. If the role can read the whole bucket, any key that the code builds wrongly is still readable.',
        },
      ],
    },
    {
      id: '23.8.s5',
      heading: 'Prove it and contain it',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cross-tenant-test|cross-tenant test}} creates tenants A and B. It calls every endpoint and every job as A with the ids of B, and each call must return 404 or no rows. A {{term:tenant-mismatch-guard|tenant mismatch guard}} counts rows whose `tenant_id` differs from the context, and pages on any value above 0.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Declare a security incident: name one incident lead, set a high severity, and start a UTC timeline.',
            'Turn off the leaking path: a feature flag, a route, or the job schedule.',
            'Keep the evidence: application logs, job logs, and S3 data events from CloudTrail.',
            'Scope the impact: which tenants received which data, and since when.',
            'Fix the path, and add a cross-tenant test for it.',
            'Notify the affected tenants, as the contracts and the law require.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not delete the logs or rotate them out while you scope the leak. Without them, you cannot tell which tenants were exposed, and you must notify all of them.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the cause of the digest leak',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario. The API passes its cross-tenant test. The digest job connects as `migrator`. Find the cause, contain it, and state the fix.',
      },
    ],
    steps: [
      {
        text: 'API path: the tenant comes from the token, and `set_config(\'app.tenant_id\', $1, true)` runs in each transaction. No finding.',
        fade: 0,
      },
      {
        text: 'Job role: `migrator` owns `invoices` and has BYPASSRLS. RLS does not apply to the job, even with FORCE.',
        fade: 1,
      },
      {
        text: 'Job query: the totals query has no `tenant_id` filter. With no RLS, it sums the invoices of all tenants into each digest.',
        fade: 0,
      },
      {
        text: 'Contain and scope: stop the digest schedule and keep the job logs. List each digest sent since the job started to use `migrator`, with its recipients.',
        fade: 1,
      },
      {
        text: 'Fix: a role `app_worker` with no ownership and no BYPASSRLS, and `set_config(\'app.tenant_id\', msg.tenantId, true)` per job. Add a tenant filter to the query and a cross-tenant test for the job.',
        fade: 2,
      },
    ],
    result:
      'The leak is in the job layer: a bypass role plus a query with no filter. The API was correct, which is why its test passed. Each layer needs its own test.',
  },
  failureModes: [
    {
      title: 'RLS bypass by role',
      symptom: 'A job or report returns data of many tenants, while the API is correct.',
      signals:
        '`SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class` shows `relforcerowsecurity = f` on tenant tables. `SELECT rolname, rolbypassrls FROM pg_roles` shows `t` for a role that a service uses.',
      fix: 'Use a non-owner role without BYPASSRLS for every service and job, and set `FORCE ROW LEVEL SECURITY` on tenant tables.',
    },
    {
      title: 'Tenant setting leak on a pool',
      symptom: 'Rare cross-tenant results that nobody can reproduce on demand.',
      signals:
        'The wrong results match connection reuse in the pool. The code runs `SET app.tenant_id` outside a transaction, and some code paths skip it.',
      fix: 'Use `SET LOCAL` or `set_config(..., true)` in each transaction. Add the tenant mismatch guard.',
    },
    {
      title: 'Object path leak',
      symptom: 'A tenant downloads an export that belongs to another tenant.',
      signals:
        'S3 server access logs or CloudTrail data events show `GetObject` on a key that a different tenant requested. The keys have no tenant prefix, and the role can read the whole bucket.',
      fix: 'Add the tenant prefix, check ownership before presigning, and scope the credential to the prefix with session tags.',
    },
  ],
  drill: {
    id: '23.8.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'a'],
    prompt:
      'Review the pool-model invoicing service that an agent wrote. Find every cross-tenant leak path. Some lines look risky but are correct.',
    artifact: {
      title: 'invoicing service (agent output)',
      language: 'ts',
      lines: [
        '// db/rls.sql (run by the migrator role, which owns the tables and has BYPASSRLS)',
        '// ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;',
        '// ALTER TABLE invoices FORCE ROW LEVEL SECURITY;',
        "// CREATE POLICY tenant_isolation ON invoices USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);",
        '// CREATE VIEW invoice_summary AS SELECT id, tenant_id, customer_name, total, status FROM invoices;',
        '// GRANT SELECT ON invoices, invoice_summary TO app_api;',
        '',
        '// src/tenant.ts',
        'export async function withTenantTx<T>(req: AuthedRequest, fn: (c: PoolClient) => Promise<T>) {',
        '  const tenantId = req.auth.claims.tenant_id; // verified JWT claim',
        '  const c = await apiPool.connect(); // role app_api',
        '  try {',
        "    await c.query('BEGIN');",
        "    await c.query(\"SELECT set_config('app.tenant_id', $1, true)\", [tenantId]);",
        '    const out = await fn(c);',
        "    await c.query('COMMIT');",
        '    return out;',
        "  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }",
        '}',
        '',
        '// src/invoices.ts',
        'export async function searchInvoices(req: AuthedRequest, q: string) {',
        '  return withTenantTx(req, (c) => c.query(',
        "    'SELECT id, customer_name, total FROM invoice_summary WHERE customer_name ILIKE $1 LIMIT 50',",
        '    [`%${q}%`]));',
        '}',
        '',
        'export async function getInvoiceSummary(req: AuthedRequest, invoiceId: string) {',
        '  const key = `invoice-summary:${invoiceId}`;',
        '  const hit = await redis.get(key);',
        '  if (hit) return JSON.parse(hit);',
        '  const { rows } = await withTenantTx(req, (c) =>',
        "    c.query('SELECT id, total, status, due_date FROM invoices WHERE id = $1', [invoiceId]));",
        '  if (!rows[0]) throw new HttpError(404);',
        "  await redis.set(key, JSON.stringify(rows[0]), 'EX', 300);",
        '  return rows[0];',
        '}',
        '',
        '// src/exports.ts',
        'export async function getExportUrl(req: AuthedRequest, exportId: string) {',
        "  const cmd = new GetObjectCommand({ Bucket: 'acme-exports', Key: `exports/${exportId}.csv` });",
        '  return getSignedUrl(s3, cmd, { expiresIn: 900 });',
        '}',
        '',
        '// jobs/weekly-digest.ts (container task, Mondays 06:00 UTC)',
        'const jobPool = new Pool({ connectionString: process.env.MIGRATOR_DB_URL });',
        '',
        'export async function sendDigest(msg: { tenantId: string; recipients: string[] }) {',
        '  const { rows } = await jobPool.query(',
        '    `SELECT count(*) AS open_count, sum(total) AS open_total',
        "       FROM invoices WHERE status = 'open' AND due_date < now() + interval '7 days'`);",
        '  await mailer.send(msg.recipients, renderDigest(msg.tenantId, rows[0]));',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 24],
        title: 'Query layer: the search reads a view that bypasses RLS',
        why: 'The view `invoice_summary` has no `security_invoker`, so PostgreSQL checks RLS as its owner, `migrator`. That role has BYPASSRLS, so the search returns matching invoices of every tenant.',
        fix: 'Recreate the view `WITH (security_invoker = true)`, or have a non-bypass role own it. Add a cross-tenant test for the search.',
      },
      {
        lines: [29, 31],
        title: 'Cache layer: the summary key has no tenant',
        why: 'The cache is checked before the database. A user of tenant B who requests the id of an invoice of tenant A gets the cached value, and RLS never runs.',
        fix: 'Use the key `t:${tenantId}:invoice-summary:${invoiceId}`, with the tenant from the verified context.',
      },
      {
        lines: [46, 49, 50, 51],
        title: 'Job layer: the digest runs as migrator with no tenant filter',
        why: '`migrator` has BYPASSRLS, so RLS does not apply. The query has no `tenant_id` filter, so every digest shows the open invoices of all tenants.',
        fix: 'Connect as `app_worker` (no ownership, no BYPASSRLS), set `app.tenant_id` from `msg.tenantId` in a transaction, and filter by tenant in the query.',
      },
      {
        lines: [41, 42],
        title: 'Object layer: the export key comes from the path, with no ownership check',
        why: 'Any caller can send the id of an export of another tenant and receive a valid presigned URL. The key has no tenant prefix, so nothing in the path or the credential stops it.',
        fix: 'Load the export with `withTenantTx` to check ownership, build `tenants/${tenantId}/exports/${exportId}.csv`, and scope the role to the prefix with session tags.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: 'The tenant id comes from a verified JWT claim. This is the correct source.',
      },
      {
        lines: [14],
        why: '`set_config(..., true)` inside the transaction is the same as `SET LOCAL`. The setting ends at COMMIT or ROLLBACK, so it cannot leak to the next borrower of the connection.',
      },
    ],
    explanation:
      'Four layers, four leaks. The transaction helper is correct, so a test of a plain table read passes. The view and the job use a bypass role, the cache key has no tenant, and the export path trusts a caller id. Each layer needs its own tenant check and its own cross-tenant test.',
  },
  retrieval: [
    {
      id: '23.8.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      multiple: true,
      prompt:
        'A tenant table has RLS on and `FORCE ROW LEVEL SECURITY`. The policy uses `current_setting(\'app.tenant_id\', true)`. In which cases does a query still return rows of other tenants? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The query runs as a role with BYPASSRLS.',
          correct: true,
          why: 'BYPASSRLS skips every policy, and FORCE does not change that.',
        },
        {
          id: 'b',
          text: 'The query reads a view without `security_invoker`, owned by a BYPASSRLS role.',
          correct: true,
          why: 'The view checks RLS as its owner, and its owner bypasses RLS.',
        },
        {
          id: 'c',
          text: 'The code runs `SET app.tenant_id` outside a transaction, and a later request on the same pooled connection skips the set.',
          correct: true,
          why: 'The session setting stays on the connection. The later request runs with the tenant of the previous borrower.',
        },
        {
          id: 'd',
          text: 'The query runs as the table owner, which has no BYPASSRLS.',
          correct: false,
          why: 'FORCE ROW LEVEL SECURITY makes the policy apply to the owner too.',
        },
        {
          id: 'e',
          text: 'The tenant setting is missing, and the policy uses `NULLIF(..., \'\')`.',
          correct: false,
          why: 'A missing setting gives NULL, and NULL matches no row. The query fails closed and returns nothing.',
        },
      ],
      explanation:
        'RLS depends on the role, the object (table or view), and the session state. Review all three.',
    },
    {
      id: '23.8.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A customer reports data of another company in an export. Put the first actions in order.',
      items: [
        { id: 'a', text: 'Declare a security incident, name the incident lead, and start a UTC timeline.' },
        { id: 'b', text: 'Turn off the export path with a feature flag.' },
        { id: 'c', text: 'Keep the application logs and the S3 data events from CloudTrail.' },
        { id: 'd', text: 'Use the kept logs to scope which tenants received which objects, and since when.' },
        { id: 'e', text: 'Notify the tenants that the scope shows as affected, as the contracts and the law require.' },
      ],
      explanation:
        'Stop the exposure before you investigate, and keep the evidence before anything rotates it out. The scope needs the logs, and the notice needs the scope. The code fix and its cross-tenant test follow the containment.',
    },
    {
      id: '23.8.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'e'],
      justify: true,
      prompt:
        'A review finds two leak paths. Path 1: the summary cache key has no tenant (5-minute TTL; ids are UUIDs shared in emails). Path 2: the export endpoint presigns any `exportId` from the URL path (exports hold full customer lists). You can ship one fix today. Which one do you ship first?',
      options: [
        {
          id: 'a',
          text: 'Path 2, the export: it exposes full datasets to any authenticated caller who has or guesses an export id.',
          correct: true,
          why: 'The export leak gives whole customer lists for the lifetime of each presigned URL, and nothing in the path or the credential stops it. The cache leak gives one summary, only while it is cached.',
        },
        {
          id: 'b',
          text: 'Path 1, the cache: it affects more requests.',
          correct: false,
          why: 'Request count is not the measure. The amount and kind of data per leak, and the effort of the attack, decide the severity.',
        },
        {
          id: 'c',
          text: 'Neither: the ids are UUIDs, so both paths are safe enough.',
          correct: false,
          why: 'UUIDs leak through emails, logs, and links. An id that is hard to guess is not an access check.',
        },
      ],
      explanation:
        'Rank leak paths by data exposed per call and by attack effort. Fix the worst one first, but fix both.',
    },
    {
      id: '23.8.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A pooled service sets the tenant for RLS. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: "Run `SELECT set_config('app.tenant_id', $1, true)` inside the transaction of each request.",
          correct: true,
          why: 'The `true` argument limits the setting to the transaction, like `SET LOCAL`. It ends at COMMIT, and it takes a bind parameter, so no injection is possible.',
        },
        {
          id: 'b',
          text: 'Run `SET app.tenant_id = ...` once when the connection opens.',
          correct: false,
          why: 'Pooled connections serve many tenants. A setting made once stays for every later borrower.',
        },
        {
          id: 'c',
          text: "Run `SET app.tenant_id = '${tenantId}'` before each query.",
          correct: false,
          why: 'It lasts for the session, so a code path that skips it leaks the last tenant. The string build is also an injection path.',
        },
      ],
      explanation:
        'Tie the tenant setting to the transaction, and pass the value as a parameter.',
    },
    {
      id: '23.8.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent reports that tenant isolation is tested. The API suite logs in as tenant A and checks that A sees only its own invoices. Which gap does this test leave?',
      options: [
        {
          id: 'a',
          text: 'It never uses the ids of tenant B, and it never runs the jobs, the cache path, or the exports.',
          correct: true,
          why: 'A leak shows only when A asks for the data of B. Jobs and caches run outside the API transaction, so the API test does not cover them.',
        },
        {
          id: 'b',
          text: 'It should log in as an admin instead.',
          correct: false,
          why: 'An admin test shows nothing about the boundary between two normal tenants.',
        },
        {
          id: 'c',
          text: 'No gap: if A sees only its own data, isolation works.',
          correct: false,
          why: 'Seeing your own data is the normal path. Isolation is about the requests that should fail, such as A with the ids of B.',
        },
      ],
      explanation:
        'A cross-tenant test calls every endpoint and job as A with the ids of B, and expects 404 or no rows.',
    },
  ],
  checklist: [
    'Does the tenant id come only from the verified token, in each layer?',
    'Which roles connect to tenant tables, and can any of them bypass RLS (owner without FORCE, BYPASSRLS, superuser)?',
    'Do views on tenant tables use `security_invoker = true`?',
    'Do cache keys, job messages, and object keys all carry the tenant, and is the S3 credential scoped to the prefix?',
    'Is there a cross-tenant test for each endpoint and each job, and a mismatch guard in production?',
  ],
  glossary: [
    'tenant-context',
    'rls-policy',
    'bypassrls',
    'security-invoker-view',
    'cross-tenant-test',
    'tenant-prefix',
    'session-tags',
    'tenant-mismatch-guard',
  ],
};
