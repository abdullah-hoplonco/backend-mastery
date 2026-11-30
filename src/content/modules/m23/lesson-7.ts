import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'tenant',
    term: 'Tenant',
    definition:
      'One customer organization in a shared (SaaS) product. All its users and data belong to it, and no other tenant may see them.',
  },
  {
    id: 'silo-model',
    term: 'Silo model',
    definition:
      'A tenancy model in which each tenant has its own database, or its own account. A missing filter cannot cross tenants, but each tenant has a fixed cost.',
    aws: 'AWS SaaS Lens: silo',
  },
  {
    id: 'bridge-model',
    term: 'Bridge model',
    definition:
      'A tenancy model in which tenants share a database server, and each tenant has its own schema. The separation depends on roles and on the `search_path`.',
    aws: 'AWS SaaS Lens: bridge',
  },
  {
    id: 'pool-model',
    term: 'Pool model',
    definition:
      'A tenancy model in which all tenants share the same tables, and each row has a `tenant_id`. It has the lowest cost per tenant, and isolation depends on every query and layer.',
    aws: 'AWS SaaS Lens: pool',
  },
  {
    id: 'tenant-tiering',
    term: 'Tenant tiering',
    definition:
      'Using different tenancy models for different tenant groups, such as pool for small tenants and silo for large or regulated tenants.',
  },
  {
    id: 'tenant-placement-map',
    term: 'Tenant placement map',
    definition:
      'A table that maps each tenant to its placement: the pool cluster, a silo database, or a schema. The router reads it for every request.',
  },
  {
    id: 'noisy-neighbor',
    term: 'Noisy neighbor',
    definition:
      'A tenant whose load uses so much shared capacity (CPU, IOPS, connections) that other tenants on the same resources get slower.',
  },
  {
    id: 'catalog-size',
    term: 'Catalog size',
    definition:
      'The number of relations (tables, indexes, sequences) in the PostgreSQL system catalog. Very large catalogs slow down `pg_dump`, autovacuum scheduling, and the memory each session uses for its relation cache.',
  },
  {
    id: 'per-tenant-key',
    term: 'Per-tenant key',
    definition:
      'An encryption key used only for one tenant data. The tenant can revoke it, and an audit shows each use.',
    aws: 'AWS KMS key per tenant, or a shared key with an encryption context',
    gcp: 'Cloud KMS key per tenant',
    azure: 'Key Vault key per tenant',
  },
  {
    id: 'per-tenant-restore',
    term: 'Per-tenant restore',
    definition:
      'Restoring the data of one tenant to an earlier time without changing other tenants. It is a normal restore in silo, and a data extraction job in pool.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-tenancy-models',
    title: 'Silo, bridge, and pool',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'hs', kind: 'note', label: 'silo', sub: 'one DB per tenant', col: 0, row: 0 },
      { id: 'hb', kind: 'note', label: 'bridge', sub: 'schema per tenant', col: 1, row: 0 },
      { id: 'hp', kind: 'note', label: 'pool', sub: 'shared tables', col: 2, row: 0 },
      { id: 'sa', kind: 'datastore', label: 'acme DB', sub: 'own instance', col: 0, row: 1 },
      { id: 'sb', kind: 'datastore', label: 'globex DB', sub: 'own instance', col: 0, row: 2 },
      { id: 'sc', kind: 'datastore', label: 'initech DB', sub: 'own instance', col: 0, row: 3 },
      { id: 'bs', kind: 'datastore', label: 'shared server', sub: 'one cluster', col: 1, row: 1 },
      { id: 'b1', kind: 'note', label: 'schema t_acme', col: 1, row: 2 },
      { id: 'b2', kind: 'note', label: 'schema t_globex', col: 1, row: 3 },
      { id: 'ps', kind: 'datastore', label: 'shared tables', sub: 'one cluster', col: 2, row: 1 },
      { id: 'p1', kind: 'note', label: 'tenant_id column', sub: 'on every row', col: 2, row: 2 },
      { id: 'p2', kind: 'note', label: 'RLS + filters', sub: 'in every layer', col: 2, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'bs', to: 'b1', kind: 'link' },
      { id: 'e2', from: 'b1', to: 'b2', kind: 'link' },
      { id: 'e3', from: 'ps', to: 'p1', kind: 'link' },
      { id: 'e4', from: 'p1', to: 'p2', kind: 'link' },
    ],
    groups: [
      { id: 'g-acme', label: 'tenant acme', col: 0, row: 1, w: 1, h: 1 },
      { id: 'g-globex', label: 'tenant globex', col: 0, row: 2, w: 1, h: 1 },
      { id: 'g-initech', label: 'tenant initech', col: 0, row: 3, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'Silo: each tenant has its own database. A bad query, migration, or restore touches one tenant.',
        active: ['hs', 'sa', 'sb', 'sc', 'g-acme', 'g-globex', 'g-initech'],
      },
      {
        caption: 'Bridge: one server, one schema per tenant. Roles and the `search_path` keep the tenants apart.',
        active: ['hb', 'bs', 'b1', 'b2', 'e1', 'e2'],
      },
      {
        caption: 'Pool: one set of tables. Every row has `tenant_id`, and every query and layer must filter by it.',
        active: ['hp', 'ps', 'p1', 'p2', 'e3', 'e4'],
      },
    ],
  },
  {
    id: 'd23-tiered',
    title: 'Pool for free tenants, silo for enterprise',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'map', kind: 'note', label: 'placement map', sub: 'tenant → target', col: 0, row: 0 },
      { id: 'rtr', kind: 'service', label: 'tenant router', sub: 'per request', col: 0, row: 1 },
      { id: 'pool', kind: 'datastore', label: 'pool cluster', sub: '18,000 free', col: 2, row: 0 },
      { id: 's1', kind: 'datastore', label: 'silo: acme', sub: 'own KMS key', col: 2, row: 1 },
      { id: 's2', kind: 'datastore', label: 'silo: globex', sub: 'own KMS key', col: 2, row: 2 },
    ],
    edges: [
      { id: 't1', from: 'rtr', to: 'map', kind: 'link', label: 'lookup' },
      { id: 't2', from: 'rtr', to: 'pool', kind: 'sync', label: 'free tier' },
      { id: 't3', from: 'rtr', to: 's1', kind: 'sync', label: 'enterprise' },
      { id: 't4', from: 'rtr', to: 's2', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The router reads the tenant from the verified token and looks up its placement.',
        active: ['rtr', 'map', 't1'],
      },
      {
        caption: 'A free-tier tenant goes to the pool cluster, where its rows sit next to 18,000 other tenants.',
        active: ['rtr', 'pool', 't2'],
        packet: 't2',
      },
      {
        caption: 'An enterprise tenant goes to its own silo database, with its own key and its own restore.',
        active: ['rtr', 's1', 't3'],
        packet: 't3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.7',
  title: 'Multi-tenant data isolation',
  minutes: 23,
  objectives: [
    'Compare silo, bridge, and pool models for isolation, cost, and noisy-neighbor risk.',
    'Estimate the monthly data cost per tenant for each model, and the time to run one migration across all tenants.',
    'Write a decision note that selects a model, or a tiered mix, for a stated tenant profile.',
  ],
  pretest: [
    {
      id: '23.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A developer forgets the `tenant_id` filter in one query. In which tenancy model can this mistake not return another tenant data?',
      options: [
        {
          id: 'a',
          text: 'Silo: each tenant has its own database.',
          correct: true,
          why: 'The connection itself points to the database of one tenant. No other tenant rows exist there.',
        },
        {
          id: 'b',
          text: 'Pool: all tenants share tables.',
          correct: false,
          why: 'Without the filter, or without an RLS policy, the query reads the rows of every tenant.',
        },
        {
          id: 'c',
          text: 'Bridge: each tenant has a schema, and the app uses one role for all schemas.',
          correct: false,
          why: 'A role with access to all schemas can read any of them. A wrong `search_path` or a schema-qualified name crosses tenants.',
        },
      ],
      explanation:
        'Silo puts the boundary in the infrastructure. Pool puts it in every query and layer, so it needs more controls.',
    },
    {
      id: '23.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A product uses one schema per tenant for 18,000 tenants. A migration takes 2 s per schema. About how long does one migration take across all tenants, if it runs one schema at a time?',
      options: [
        {
          id: 'a',
          text: 'About 10 hours.',
          correct: true,
          why: '18,000 × 2 s = 36,000 s = 10 hours. During that time, some tenants have the new schema and some have the old one.',
        },
        {
          id: 'b',
          text: 'About 2 seconds, because the schemas are on one server.',
          correct: false,
          why: 'Each schema has its own tables, so the change runs once per schema.',
        },
        {
          id: 'c',
          text: 'About 10 minutes.',
          correct: false,
          why: 'That needs 60 schemas per second. The estimate is off by 60 times.',
        },
      ],
      explanation:
        'In silo and bridge, every migration runs N times. The code must work with both schema versions until the last tenant is done.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A SaaS product has 40 enterprise tenants and 18,000 free tenants. The agent proposes "one PostgreSQL schema per tenant, on one cluster". A test migration adds one column. It takes 2 s per schema, so 18,040 schemas take about 10 hours.',
    },
    {
      kind: 'p',
      text: 'A failure at schema 9,312 leaves two schema versions live. In the same week, two enterprise customers require their own encryption key and a restore of their data only.',
    },
  ],
  segments: [
    {
      id: '23.7.s1',
      heading: 'Three models',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:tenant}} is one customer organization. The AWS SaaS Lens names three ways to place tenant data. In the {{term:silo-model|silo model}}, each tenant has its own database. In the {{term:bridge-model|bridge model}}, tenants share a server, each with its own schema. In the {{term:pool-model|pool model}}, all tenants share tables, and each row has `tenant_id`.',
        },
        { kind: 'diagram', diagramId: 'd23-tenancy-models', caption: 'The boundary moves from the infrastructure (silo) to every query (pool).' },
      ],
    },
    {
      id: '23.7.s2',
      heading: 'Isolation and blast radius',
      blocks: [
        {
          kind: 'p',
          text: 'Silo gives the strongest isolation. A missing filter cannot cross tenants, and a bad migration or restore affects one tenant. Pool depends on every query and every layer (lesson 23.8). Bridge is in the middle. One role with access to all schemas, or a `search_path` from untrusted input, removes the separation.',
        },
        {
          kind: 'table',
          head: ['Property', 'Silo', 'Bridge', 'Pool'],
          rows: [
            ['Leak from a missing filter', 'Not possible', 'Possible with a shared role', 'Possible; needs RLS and tests'],
            ['Blast radius of a bad change', 'One tenant', 'One schema, or all on a server failure', 'All tenants'],
            ['{{term:per-tenant-key|Per-tenant key}}', 'Simple: storage key per database', 'Hard: one storage key per server; needs application-level encryption', 'Hard: application-level encryption'],
            ['{{term:per-tenant-restore|Per-tenant restore}}', 'Normal restore', 'Restore to a copy, then copy one schema', 'Restore to a copy, then extract rows'],
            ['Data residency', 'Place the database in a region', 'Per server', 'Per cluster, so tiers'],
          ],
        },
        {
          kind: 'ask',
          question: 'In bridge, the app connects with one role that owns all 18,000 schemas. What is the effective isolation?',
          answer:
            'It is the same as pool, but with fewer controls. Any query with a schema-qualified name, or a `search_path` set from bad input, reads another tenant. Real separation needs one role per tenant, which makes the connection count grow with the tenant count.',
        },
      ],
    },
    {
      id: '23.7.s3',
      heading: 'Cost and operations at scale',
      blocks: [
        {
          kind: 'p',
          text: 'Silo has a fixed cost per tenant: instance, storage, backups, and a pool of connections. Bridge with thousands of schemas makes a large {{term:catalog-size|catalog}}. 18,000 schemas × 60 tables and indexes is over one million relations. That slows `pg_dump`, autovacuum, and the memory of each session.',
        },
        {
          kind: 'table',
          head: ['Model', 'Data cost per small tenant (us-east-1)', 'Migration runs', 'Connections', 'Catalog'],
          rows: [
            ['Silo', 'About $100/month: one small Multi-AZ instance', 'N', 'Pool per tenant database', 'Small per database'],
            ['Bridge', 'Cents/month', 'N (about 10 h for 18,000)', 'Shared, or a role per tenant', 'Over 1M relations'],
            ['Pool', 'About $0.33/month', '1', 'Shared', 'Small'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Prices are us-east-1 on-demand list prices for late 2026. Check the current price page before a decision.',
        },
      ],
    },
    {
      id: '23.7.s4',
      heading: 'Noisy neighbors',
      blocks: [
        {
          kind: 'p',
          text: 'In pool and bridge, a {{term:noisy-neighbor|noisy neighbor}} uses the shared CPU, IOPS, and connections. One heavy export can raise the p99 of every tenant on the cluster.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Share of total query time by tenant, pool cluster',
            unit: '% of DB time',
            x: ['13:30', '13:45', '14:00', '14:15', '14:30'],
            series: [
              { label: 'tenant t_8812 (export)', points: [3, 4, 68, 71, 70] },
              { label: 'all other tenants', points: [97, 96, 32, 29, 30] },
              { label: 'p99 all tenants (ms ÷ 10)', points: [12, 12, 61, 66, 64] },
            ],
          },
        },
        {
          kind: 'list',
          items: [
            'Set a per-tenant `statement_timeout` for tenant traffic.',
            'Limit connections per tenant in the pooler or the service.',
            'Set per-tenant rate limits at the API (lesson 26.4 has the full lesson).',
            'Move a tenant that outgrows the pool to a silo.',
          ],
        },
      ],
    },
    {
      id: '23.7.s5',
      heading: 'Tiered mix',
      blocks: [
        {
          kind: 'p',
          text: 'Many products use {{term:tenant-tiering|tenant tiering}}: pool for small tenants and silo for large or regulated tenants. A router reads the {{term:tenant-placement-map|tenant placement map}} for each request. The cost is two code paths, and a tenant move between models is a data migration (M34).',
        },
        { kind: 'diagram', diagramId: 'd23-tiered', caption: 'One router, one placement map, two models.' },
      ],
    },
  ],
  worked: {
    title: 'Select a tenancy model for 18,040 tenants',
    problem: [
      {
        kind: 'p',
        text: 'The product has 18,000 free tenants with less than 50 MB each and 40 enterprise tenants with 50–400 GB each. Two enterprise tenants require their own key and a per-tenant restore. Estimate the monthly data cost per tenant and select a model.',
      },
    ],
    steps: [
      {
        text: 'Silo for all: a small Multi-AZ instance (for example `db.t4g.medium`) with storage and backups costs about $100 per month. 18,040 × $100 ≈ $1.8M per month.',
        fade: 0,
      },
      {
        text: 'Pool for all: two large Multi-AZ instances with storage cost about $6,000 per month. $6,000 ÷ 18,040 ≈ $0.33 per tenant.',
        fade: 1,
      },
      {
        text: 'Bridge: a cost close to pool, but about 10 hours per migration and a catalog of over one million relations.',
        fade: 0,
      },
      {
        text: 'Enterprise needs: own key and own restore. Silo for 40 tenants costs about $4,000–$20,000 per month, by size.',
        fade: 1,
      },
      { text: 'Select a tiered mix: pool for free tenants, silo for enterprise tenants.', fade: 0 },
      {
        text: 'Write the decision note: the tenant profile, the estimate per tier with the price-page date, the selected mix, and the reversal cost. Moving a tenant between models is a data migration.',
        fade: 2,
      },
    ],
    result:
      'Tiered: pool for 18,000 free tenants at about $0.33 each, and silo for 40 enterprise tenants. One migration in the pool, 40 in the silos, and per-tenant keys and restore where the contracts need them.',
  },
  failureModes: [
    {
      title: 'Migration drift across schemas',
      symptom: 'After a deploy, errors appear only for some tenants.',
      signals:
        '`SELECT max(version) FROM t_xxx.schema_migrations` differs between schemas. The errors say `column "region" does not exist` for tenants past schema 9,312.',
      fix: 'Run migrations per tenant with stored state and resume (lesson 13.5). Keep the code compatible with both schema versions until every tenant is done.',
    },
    {
      title: 'Noisy neighbor',
      symptom: 'The p99 rises for all tenants at the same time, with no deploy.',
      signals:
        'Query logs tagged with the tenant id show one tenant at about 70% of database time. Samples of `pg_stat_activity` show the same when each query carries a tenant comment. `pg_stat_statements` alone cannot show this, because it groups by query shape, not by tenant. CPU and IOPS on the shared cluster are at the limit.',
      fix: 'Apply per-tenant timeouts and limits now. Move the tenant to a silo if it stays large.',
    },
    {
      title: 'Connection explosion in silo',
      symptom: 'New service tasks fail at startup, and small databases refuse connections.',
      signals:
        'Each service task opens a pool per tenant database. Small instances log `FATAL: remaining connection slots are reserved for roles with the SUPERUSER attribute`. Pool acquire timeouts rise after each scale-out.',
      fix: 'Use a shared pooler, lazy pools that close when idle, or route each tenant group to fewer tasks.',
    },
  ],
  drill: {
    id: '23.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the tenancy design note and the connection helper for the product in the scenario. Mark every line that causes a defect. Some lines look risky but are correct.',
    artifact: {
      title: 'docs/tenancy.md and src/db.ts (agent output)',
      language: 'text',
      lines: [
        '# Tenancy design',
        'Tenants: 40 enterprise, 18,000 free. Growth: about 2,000 free tenants per month.',
        'Model: one PostgreSQL schema per tenant (bridge) on one Aurora cluster, for all tiers.',
        'Reason: strong isolation and a simple per-tenant restore. Migrations run per schema at deploy.',
        'Enterprise tenants also get a silo database with their own KMS key, as the contracts require.',
        'Noisy neighbors: the API limits each free tenant to 50 requests per second.',
        '',
        '// src/db.ts',
        "import { Pool, type PoolClient } from 'pg';",
        'export const pool = new Pool({ connectionString: process.env.DB_URL, max: 50 });',
        '',
        '// req.auth is set by the JWT middleware from the verified token.',
        'type Req = { headers: Record<string, string | undefined>; auth: { tenantId: string } };',
        '',
        'export async function withTenant<T>(req: Req, fn: (c: PoolClient) => Promise<T>): Promise<T> {',
        '  const client = await pool.connect();',
        '  try {',
        "    const tenant = req.headers['x-tenant'];",
        '    if (tenant) {',
        '      await client.query(`SET search_path TO ${tenant}`);',
        '    }',
        '    return await fn(client);',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [18, 20],
        title: 'The tenant schema comes from a request header, built into SQL',
        why: 'Any caller can send `x-tenant: t_acme` and read another tenant schema. The value also goes into the SQL text with no quoting, so `t_x; DROP SCHEMA t_acme CASCADE` runs as a second statement.',
        fix: "Use `req.auth.tenantId` from the verified token. Map it to a schema name from the placement map, and run `SELECT set_config('search_path', $1, true)` inside a transaction.",
      },
      {
        lines: [19, 24],
        title: 'The search_path stays on the pooled connection',
        why: 'A plain `SET` lasts for the session, and the helper never resets it. When a request has no header, it runs in the schema of the previous borrower of that connection. That is a cross-tenant read with no error.',
        fix: 'Set the path with transaction scope (`SET LOCAL` or `set_config(..., true)`) on every request, and fail closed when the tenant is missing.',
      },
      {
        lines: [3, 4],
        title: 'Schema per tenant for 18,000 free tenants with no estimate',
        why: 'At 2 s per schema, one migration takes about 10 hours, and growth adds 2,000 schemas per month. The catalog passes one million relations. The note gives no migration time, no resume plan, and no catalog estimate.',
        fix: 'Use pool for free tenants and silo for enterprise tenants, or state the migration time, the resume plan, and the catalog limit.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'A silo database with its own KMS key for enterprise tenants is correct. It meets the key and restore needs of the contracts.',
      },
      {
        lines: [6],
        why: 'A per-tenant rate limit at the API is a correct noisy-neighbor control for a shared cluster.',
      },
    ],
    explanation:
      'The defects interact. The header gives any caller a choice of tenant, and the string build adds SQL injection. The session-level `SET` leaks the last tenant into requests with no header. The model choice also makes every migration a 10-hour, partial event.',
  },
  retrieval: [
    {
      id: '23.7.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. A health-records SaaS has 12,000 small clinics (under 100 MB each) and 15 hospital groups (200 GB to 2 TB each). Hospitals require EU residency, their own key, and a restore of their data only. Which model do you select?',
      options: [
        {
          id: 'a',
          text: 'Tiered: pool for the clinics, and a silo per hospital group in an EU region with its own key.',
          correct: true,
          why: 'Pool keeps the cost of 12,000 small tenants low with one migration. Silo meets the residency, key, and restore needs of the 15 groups, whose size justifies the fixed cost.',
        },
        {
          id: 'b',
          text: 'Silo for every tenant.',
          correct: false,
          why: 'It meets every need, but 12,015 databases cost about $1.2M per month and need 12,015 runs of each migration. The clinics do not need it.',
        },
        {
          id: 'c',
          text: 'Pool for every tenant, with RLS.',
          correct: false,
          why: 'RLS gives logical isolation, but per-tenant keys, per-tenant restore, and residency for one group are hard in shared tables.',
        },
        {
          id: 'd',
          text: 'Bridge for every tenant: one schema each on two clusters.',
          correct: false,
          why: 'It creates 12,015 schemas and 10-hour migrations. It still does not give hospitals their own key or a simple restore.',
        },
      ],
      explanation:
        'Select per tier, from the needs of each tier. Write the reversal cost in the note: moving a tenant between models is a data migration.',
    },
    {
      id: '23.7.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A pool cluster costs about $6,500 per month (instances, storage, and backups, us-east-1 list prices). It holds 20,000 small tenants. What is the data cost per tenant per month, in dollars?',
      unit: 'USD per month',
      answer: 0.33,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Cost per tenant = cluster cost ÷ tenants.',
        '$6,500 ÷ 20,000 ≈ $0.33 per tenant per month.',
        'Compare: a small silo instance is about $100 per tenant per month, about 300 times more. Check the current price page.',
      ],
      explanation:
        'Pool turns a fixed cost per tenant into a shared cost. The difference is large for small tenants and small for large tenants.',
    },
    {
      id: '23.7.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd23-tenancy-models',
      prompt: 'Match each model to the place where its tenant boundary is enforced.',
      pairs: [
        { id: 'a', left: 'silo', right: 'The database connection: one database per tenant' },
        { id: 'b', left: 'bridge', right: 'Database roles and the search_path: one schema per tenant' },
        { id: 'c', left: 'pool', right: 'Every query and every layer: the tenant_id on each row' },
      ],
      explanation:
        'The further the boundary moves into the code, the more places a single mistake can cross it.',
    },
    {
      id: '23.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'In a pool cluster, one tenant starts a large export at 14:00 that takes 70% of database time. No per-tenant limits exist. What do the other tenants see, and what is the first control to apply?',
      options: [
        {
          id: 'a',
          text: 'Their p99 rises at 14:00. Apply a per-tenant statement timeout and connection limit for the exporting tenant.',
          correct: true,
          why: 'They share CPU, IOPS, and connections with the export. A per-tenant limit returns the shared capacity to the others at once.',
        },
        {
          id: 'b',
          text: 'Nothing, because each tenant has its own rows.',
          correct: false,
          why: 'Rows are separate, but the server resources are shared. Isolation of data is not isolation of performance.',
        },
        {
          id: 'c',
          text: 'Their p99 rises. Scale the cluster up to the next instance size.',
          correct: false,
          why: 'A bigger instance takes minutes and a failover, and the export can use the new capacity too. Limits act at once and cost nothing.',
        },
      ],
      explanation:
        'In pool and bridge, every shared resource needs a per-tenant limit. Move a tenant that stays large to a silo.',
    },
    {
      id: '23.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'In a bridge model, where must the tenant identity that selects the schema come from?',
      options: [
        {
          id: 'a',
          text: 'From the verified token, mapped to a schema name by the server.',
          correct: true,
          why: 'The caller cannot change a verified claim, and the server controls the mapping. No caller input reaches the SQL text.',
        },
        {
          id: 'b',
          text: 'From a request header, checked against a list of valid schema names.',
          correct: false,
          why: 'The check stops injection, but any caller can still name another valid tenant. The header is caller input, not identity.',
        },
        {
          id: 'c',
          text: 'From the subdomain of the request host.',
          correct: false,
          why: 'The host is also caller input. It can select a tenant for display, but the server must check it against the token.',
        },
      ],
      explanation:
        'A tenant id is an authorization decision. It comes from the verified identity, not from any field the caller sets.',
    },
  ],
  checklist: [
    'Which model does each tenant tier use, and why?',
    'What is the cost per tenant for each tier, with the date of the price page?',
    'How long does one migration take across all tenants, and how does it resume after a failure?',
    'Where does the tenant identity come from: the verified token, or the request?',
    'Which controls stop one tenant from using the shared capacity?',
  ],
  glossary: [
    'tenant',
    'silo-model',
    'bridge-model',
    'pool-model',
    'tenant-tiering',
    'tenant-placement-map',
    'noisy-neighbor',
    'catalog-size',
    'per-tenant-key',
    'per-tenant-restore',
  ],
};
