import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'sql-injection',
    term: 'SQL injection',
    definition:
      'An attack where input that code puts into SQL text becomes part of the SQL code. The attacker can then read or change data that the query was not meant to touch.',
  },
  {
    id: 'parameterized-query',
    term: 'Parameterized query',
    definition:
      'A query whose values travel apart from the SQL text, as parameters such as `$1`. The server never parses a parameter value as SQL.',
  },
  {
    id: 'extended-query-protocol',
    term: 'Extended query protocol',
    definition:
      'The PostgreSQL wire protocol mode with separate messages: Parse for the SQL text, Bind for the values, then Execute. It accepts one statement per Parse.',
  },
  {
    id: 'allow-list',
    term: 'Allow-list',
    definition:
      'A fixed set of accepted values. Input that is not in the set is rejected. For SQL, it maps each API value to a fixed column name or keyword.',
  },
  {
    id: 'identifier-quoting',
    term: 'Identifier quoting',
    definition:
      'Escaping a table or column name so that the parser reads it only as a name, with `format(\'%I\', name)` or `quote_ident()`. Use it only when the set of names is not fixed.',
  },
  {
    id: 'second-order-injection',
    term: 'Second-order injection',
    definition:
      'An injection where a value is first stored safely, then a later job or query puts the stored value into SQL text.',
  },
  {
    id: 'blind-sql-injection',
    term: 'Blind SQL injection',
    definition:
      'An injection where the attacker sees no query result. The attacker learns one bit per request from a side effect, such as the row order, an error, or a delay.',
  },
  {
    id: 'database-role',
    term: 'Database role',
    definition:
      'A PostgreSQL user or group with privileges on objects. The role of a connection decides what any query on it, including an injected one, can read or change.',
    aws: 'RDS database user, optionally with IAM database authentication',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-injection-path',
    title: 'Input as SQL text, or input as a value',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'caller', sub: 'sort=(CASE...', col: 0, row: 0 },
      { id: 'sc', kind: 'service', label: 'api: concat', sub: 'builds SQL text', col: 1, row: 0 },
      { id: 'p1', kind: 'datastore', label: 'SQL parser', sub: 'input = code', col: 2, row: 0 },
      { id: 'sp', kind: 'service', label: 'api: params', sub: 'text + values', col: 1, row: 1 },
      { id: 'p2', kind: 'datastore', label: 'SQL parser', sub: 'input = data', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'sc', kind: 'sync', label: 'query string' },
      { id: 'e2', from: 'sc', to: 'p1', kind: 'sync', label: 'one SQL text' },
      { id: 'e3', from: 'cl', to: 'sp', kind: 'sync', label: 'same input' },
      { id: 'e4', from: 'sp', to: 'p2', kind: 'sync', label: 'Parse, Bind' },
    ],
    steps: [
      {
        caption: 'The caller sends a sort value that contains SQL. It crosses the trust boundary of the service.',
        active: ['cl', 'e1', 'sc'],
        packet: 'e1',
      },
      {
        caption: 'The service pastes the value into the SQL text. The parser cannot tell the code of the service from the input.',
        active: ['sc', 'e2', 'p1'],
        packet: 'e2',
        failed: ['e2', 'p1'],
      },
      {
        caption: 'With parameters, the SQL text goes in a Parse message, and the value goes later in a Bind message.',
        active: ['cl', 'e3', 'sp', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The parser has finished before the value arrives. The value is only data, whatever it contains.',
        active: ['p2'],
      },
    ],
  },
  {
    id: 'd07-allowlist-map',
    title: 'An allow-list maps API values to fixed SQL',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c1', kind: 'client', label: 'sort=amount', col: 0, row: 0 },
      { id: 'mp', kind: 'note', label: 'map lookup', sub: 'to amount_cents', col: 1, row: 0 },
      { id: 'sv', kind: 'service', label: 'reports API', sub: 'fixed fragment', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
      { id: 'c2', kind: 'client', label: 'sort=(CASE...', col: 0, row: 1 },
      { id: 'rj', kind: 'note', label: '400 Bad Request', sub: 'not in the map', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'c1', to: 'mp', kind: 'sync', label: 'amount' },
      { id: 'a2', from: 'mp', to: 'sv', kind: 'sync', label: 'amount_cents' },
      { id: 'a3', from: 'sv', to: 'db', kind: 'sync', label: 'ORDER BY ...' },
      { id: 'b1', from: 'c2', to: 'rj', kind: 'sync', label: 'lookup miss' },
    ],
    failures: ['b1'],
  },
  {
    id: 'd07-db-roles',
    title: 'Three roles limit the blast radius',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'api', kind: 'service', label: 'api', sub: 'DML, own tables', col: 0, row: 0 },
      { id: 'mig', kind: 'process', label: 'migrator', sub: 'owner, DDL', col: 0, row: 1 },
      { id: 'rep', kind: 'service', label: 'reports', sub: 'SELECT only', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'no superuser', sub: 'for any app role', col: 2, row: 2 },
    ],
    edges: [
      { id: 'r1', from: 'api', to: 'db', kind: 'sync', label: 'orders_api' },
      { id: 'r2', from: 'mig', to: 'db', kind: 'sync', label: 'deploy only' },
      { id: 'r3', from: 'rep', to: 'db', kind: 'sync', label: 'reporting_ro' },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.9',
  title: 'SQL injection and safe query building',
  minutes: 23,
  objectives: [
    'Find string-built SQL in agent data-access code, such as a dynamic ORDER BY, and replace it with parameters or an allow-list.',
    'Classify each part of a query as a value (use a parameter) or an identifier or keyword (use an allow-list).',
    'State the blast radius of an injection from the privileges of the database role, and select a least-privilege role set.',
  ],
  pretest: [
    {
      id: '07.9.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler builds the query below. A caller sends `number` = `x\' OR \'1\'=\'1`. What does the query return?',
      artifact: {
        title: 'src/repo/invoices.ts',
        language: 'ts',
        lines: ["const { rows } = await pool.query(`SELECT * FROM invoices WHERE tenant_id = 7 AND number = '${number}'`);"],
      },
      options: [
        {
          id: 'a',
          text: 'Every invoice of every tenant: the `OR` is part of the SQL, and `AND` binds tighter than `OR`.',
          correct: true,
          why: 'The text becomes `... tenant_id = 7 AND number = \'x\' OR \'1\'=\'1\'`. The `OR` makes the whole condition true for every row.',
        },
        {
          id: 'b',
          text: 'No rows, because no invoice has that number.',
          correct: false,
          why: 'This is what a parameter would give. Here the input changes the structure of the query.',
        },
        {
          id: 'c',
          text: 'Only the invoices of tenant 7.',
          correct: false,
          why: 'The tenant filter is inside the `AND` group. The `OR` branch does not include it.',
        },
      ],
      explanation:
        'Any input inside SQL text can change the query. A parameter keeps the same input as a value.',
    },
    {
      id: '07.9.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent "fixes" a sort with parameters: `pool.query(\'SELECT id FROM reports ORDER BY $1\', [\'created_at\'])`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The query runs, but it sorts by the constant text `\'created_at\'`, so the row order does not change.',
          correct: true,
          why: 'A parameter is always a value. `ORDER BY $1` sorts by a constant, not by a column, and PostgreSQL gives no error.',
        },
        {
          id: 'b',
          text: 'It sorts by the `created_at` column.',
          correct: false,
          why: 'Column names are part of the SQL structure. A parameter cannot become a column name.',
        },
        {
          id: 'c',
          text: 'It fails with a syntax error.',
          correct: false,
          why: 'The SQL is valid. That is why this defect passes tests that do not check the order.',
        },
      ],
      explanation:
        'Parameters work for values only. For a column name or a keyword, map the input to a fixed SQL fragment.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds sorting to `GET /reports`: `ORDER BY ${req.query.sort}`. A security tester sends `sort=(CASE WHEN (SELECT substr(password_hash,1,1) FROM admins LIMIT 1)=\'a\' THEN created_at ELSE amount END)`.',
    },
    {
      kind: 'p',
      text: 'The row order shows if the guess is correct. The tester reads the admin hash one character at a time. The service connects with the role that owns all tables, so the injected query can read any table.',
    },
  ],
  segments: [
    {
      id: '07.9.s1',
      heading: 'How injection works',
      blocks: [
        {
          kind: 'p',
          text: 'The database parses the SQL text. Input that the code puts into the text becomes part of the SQL code. That is {{term:sql-injection|SQL injection}}. The request input is untrusted at the {{term:trust-boundary|trust boundary}} of the service (05.4).',
        },
        { kind: 'diagram', diagramId: 'd07-injection-path', caption: 'Step through the two paths of the same input.' },
        {
          kind: 'p',
          text: 'In the scenario, the tester never sees a query result. The row order gives one bit per request. This is {{term:blind-sql-injection|blind SQL injection}}, and a script reads a 60-character bcrypt hash in a few thousand requests.',
        },
      ],
    },
    {
      id: '07.9.s2',
      heading: 'Parameters for values',
      blocks: [
        {
          kind: 'p',
          text: 'In a {{term:parameterized-query|parameterized query}}, the SQL text and the values travel in separate messages of the {{term:extended-query-protocol|extended query protocol}}: Parse, then Bind. The server never parses the values as SQL. In `pg`: `pool.query(\'... WHERE id = $1\', [id])`.',
        },
        {
          kind: 'p',
          text: 'A parameterized query can contain only one statement, so stacked statements such as `; DROP TABLE` fail there. A query with no parameters goes through the simple protocol, which accepts several statements. A single statement can still leak data with `UNION SELECT`, so parameters, not the protocol, are the fix.',
        },
        {
          kind: 'table',
          head: ['Input', 'Safe form'],
          rows: [
            ['One value', '`WHERE id = $1`'],
            ['A list of values', '`WHERE id = ANY($1)` with an array, not a joined string'],
            ['`LIKE` search text', '`title ILIKE $1` with `%` and `_` escaped in the value'],
            ['Page size', '`LIMIT $3`, with a server-side maximum (07.8)'],
            ['A date range', '`created_at >= $1 AND created_at < $2`'],
          ],
        },
      ],
    },
    {
      id: '07.9.s3',
      heading: 'Allow-lists for identifiers and keywords',
      blocks: [
        {
          kind: 'p',
          text: 'Column names, table names, and `ASC` or `DESC` cannot be parameters. Use an {{term:allow-list|allow-list}}: map each API value to a fixed SQL fragment, such as `{ created: \'created_at\', amount: \'amount_cents\' }`. Reject other values with 400. Map the direction to the fixed text `ASC` or `DESC`.',
        },
        { kind: 'diagram', diagramId: 'd07-allowlist-map', caption: 'Only text from the map reaches the SQL.' },
        {
          kind: 'p',
          text: 'Use {{term:identifier-quoting|identifier quoting}} (`format(\'%I\', ...)` in SQL, or `pg-format` in Node.js) only when the set of names is not fixed. Even then, check the name against the catalog, because quoting stops injection but not access to another column.',
        },
        {
          kind: 'ask',
          question: 'Why use a `Map` or `Object.hasOwn` for the lookup, and not `SORT_COLUMNS[key]` on a plain object?',
          answer:
            'A plain object also returns inherited properties. `SORT_COLUMNS[\'constructor\']` returns a function, and its text goes into the SQL. It is not an injection path, but it gives 500 errors and confuses the review. A `Map` returns only the keys that you put in.',
        },
      ],
    },
    {
      id: '07.9.s4',
      heading: 'ORM escape hatches and dynamic SQL',
      blocks: [
        {
          kind: 'p',
          text: 'ORMs send parameters for their normal calls. Their raw APIs that take a plain string are unsafe with string building. In a database function, `EXECUTE` with string concatenation is the same defect: use `format(\'%I\', ...)` for names and `USING` for values.',
        },
        {
          kind: 'table',
          head: ['API', 'Safe?', 'Review action'],
          rows: [
            ['Prisma `$queryRaw` with a tagged template', 'Yes: values become parameters', 'Check that it is the tagged form, not a call with a string'],
            ['Prisma `$queryRawUnsafe`, `Prisma.raw()`', 'No, with interpolation', 'Replace, or prove that every interpolated part is from an allow-list'],
            ['Knex `raw(sql, bindings)` with `?` and `??`', 'Yes: `?` is a value, `??` is a quoted identifier', 'Search for template strings inside the SQL argument'],
            ['Sequelize `literal()`, TypeORM `query()` with a template string', 'No, with interpolation', 'Replace with bindings'],
            ['PL/pgSQL `EXECUTE` with `||` concatenation', 'No', '`EXECUTE format(\'... %I ...\', name) USING value`'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:second-order-injection|Second-order injection}} starts with a safe insert. A later job reads the stored value and puts it into SQL text. The value was never "user input" in that job, so a review of the job misses it.',
        },
      ],
    },
    {
      id: '07.9.s5',
      heading: 'Blast radius and database roles',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:database-role|database role}} of the connection decides what an injection can read or change. That is the {{term:blast-radius|blast radius}}. Apply {{term:least-privilege|least privilege}} with three roles.',
        },
        {
          kind: 'list',
          items: [
            'Service role: `SELECT`, `INSERT`, `UPDATE`, `DELETE` on its own tables only. No ownership, no DDL.',
            'Migration role: owns the schema. Only the deploy step uses it.',
            'Reporting role: read-only, on the tables that reports need.',
          ],
        },
        { kind: 'diagram', diagramId: 'd07-db-roles', caption: 'Each client connects with its own role.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not send database error text to the client. Messages such as `column "password_hash" does not exist` help an attacker map the schema. Log the error with the request ID, and return a stable error code.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make the /reports sort and filter handler safe',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'src/repo/reports.ts (before)',
          language: 'ts',
          lines: [
            'export async function listReports(tenantId: string, q: ListQuery) {',
            '  const statuses = q.status.map((s) => `\'${s}\'`).join(\',\');',
            '  const sql = `SELECT id, title, amount_cents, created_at FROM reports',
            '    WHERE tenant_id = ${tenantId} AND status IN (${statuses})',
            '    ORDER BY ${q.sort} ${q.dir} LIMIT ${q.limit}`;',
            '  return (await pool.query(sql)).rows;',
            '}',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List every input that reaches the SQL text: `tenantId`, `q.status`, `q.sort`, `q.dir`, and `q.limit`.',
        fade: 0,
      },
      {
        text: 'Classify them. Values: `tenantId`, the statuses, and `limit`. Identifier: `sort`. Keyword: `dir`.',
        fade: 1,
      },
      {
        text: 'Move the values to parameters: `tenant_id = $1 AND status = ANY($2) ... LIMIT $3`, with `limit` clamped to 200.',
        fade: 0,
      },
      {
        text: 'Move `sort` and `dir` to allow-list maps, such as `created` → `created_at` and `desc` → `DESC`. Return 400 for other values.',
        fade: 1,
      },
      {
        text: 'Search the repository for `$queryRawUnsafe`, `raw(` with template strings, and `EXECUTE` in database functions.',
        fade: 0,
      },
      {
        text: 'Check the role of the service connection. Remove ownership and DDL rights. Grant DML on its own tables only.',
        fade: 2,
      },
      {
        text: 'Add a test that sends `sort=(CASE WHEN 1=1 THEN id END)` and expects 400.',
        fade: 0,
      },
    ],
    result:
      'Five inputs: three become parameters, two go through allow-lists. The query text now contains only fixed strings from the code. The role limits any future defect to the tables of this service.',
  },
  failureModes: [
    {
      title: 'Blind injection probes',
      symptom: 'Many 500 responses from one client in a short time, on one endpoint with sort or filter options.',
      signals:
        'The database log shows `ERROR: syntax error at or near "CASE"`. The access log shows query parameters with SQL keywords such as `SELECT`, `CASE`, and `pg_sleep`.',
      fix: 'Block the client and ship the allow-list fix. Treat the data that the role can read as exposed, and start the security incident process (M32 teaches it).',
    },
    {
      title: 'Second-order injection in a job',
      symptom: 'The nightly report job fails for one tenant only.',
      signals: 'The job log shows `ERROR: syntax error at or near "Brien"`. The tenant name is `O\'Brien\'s Shop`.',
      fix: 'Use parameters in the job. Search for other jobs that build SQL from stored values.',
    },
    {
      title: 'An overprivileged service role',
      symptom: 'After an injection, tables that the service never uses are read or dropped.',
      signals: 'The audit log (pgAudit or the database log) shows `DROP TABLE` or reads of unrelated tables by the service role.',
      fix: 'Give the service a role with access to its own tables only. Run migrations with a separate role.',
    },
  ],
  drill: {
    id: '07.9.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the search and export functions of the reports service, and the connection config. Review how each input reaches the database. Mark each line with a defect.',
    artifact: {
      title: 'src/db.ts and src/repo/search.ts (agent output)',
      language: 'ts',
      lines: [
        '// src/db.ts',
        'export const pool = new Pool({',
        '  connectionString: process.env.DATABASE_URL,',
        '  max: 10,',
        '  connectionTimeoutMillis: 2_000,',
        '});',
        "export const knex = Knex({ client: 'pg', connection: process.env.DATABASE_URL });",
        '// .env.production: DATABASE_URL=postgres://app_owner:***@db:5432/app',
        '// app_owner runs the migrations and owns all tables.',
        '',
        '// src/repo/search.ts',
        'const SORT_COLUMNS = new Map([',
        "  ['created', 'created_at'],",
        "  ['amount', 'amount_cents'],",
        ']);',
        '',
        '// GET /reports?q=&sort=&dir=',
        'export async function searchReports(tenantId: string, q: string, sort: string, dir: string) {',
        '  const { rows } = await pool.query(',
        '    `SELECT id, title, amount_cents, created_at FROM reports',
        '      WHERE tenant_id = $1 AND title ILIKE $2',
        '      ORDER BY ${sort} ${dir}',
        '      LIMIT 50`,',
        '    [tenantId, `%${escapeLike(q)}%`],',
        '  );',
        '  return rows;',
        '}',
        '',
        '// POST /reports/export, body: { ids: number[] }',
        'export async function exportReports(tenantId: string, ids: number[]) {',
        '  const result = await knex.raw(',
        '    `SELECT id, title, body FROM reports WHERE tenant_id = ? AND id IN (${ids.join(\',\')})`,',
        '    [tenantId],',
        '  );',
        '  return result.rows;',
        '}',
        '',
        '// GET /reports/recent?sort=',
        'export async function recentReports(tenantId: string, key: string) {',
        "  const column = SORT_COLUMNS.get(key) ?? 'created_at';",
        '  const { rows } = await pool.query(',
        '    `SELECT id, title FROM reports WHERE tenant_id = $1 ORDER BY ${column} DESC LIMIT 20`,',
        '    [tenantId],',
        '  );',
        '  return rows;',
        '}',
      ],
    },
    defects: [
      {
        lines: [22],
        title: 'Sort column and direction come from the request',
        why: '`sort` and `dir` go into the SQL text as they arrive. A caller can send a `CASE` expression with a subquery and read any table one bit at a time through the row order.',
        fix: 'Look up `sort` in `SORT_COLUMNS` and `dir` in a map to `ASC` or `DESC`. Return 400 for any other value.',
      },
      {
        lines: [32],
        title: 'Request IDs are joined into the SQL text',
        why: 'The `number[]` type is not checked at run time, so the JSON body can hold strings. An element such as `0) UNION SELECT id, email, password_hash FROM admins --` returns admin data in the export.',
        fix: 'Validate that each element is a positive integer. Then use the query builder, `knex(\'reports\').where({ tenant_id: tenantId }).whereIn(\'id\', ids)`, or `pool.query` with `id = ANY($2)`.',
      },
      {
        lines: [3, 7, 8, 9],
        title: 'The service connects with the owner role',
        why: 'The owner can read every table, change any row, and run DDL such as `DROP TABLE`. Any injection in this service gets all of these rights.',
        fix: 'Create a service role with `SELECT`, `INSERT`, `UPDATE`, `DELETE` on the reports tables only. Keep `app_owner` for the migration step.',
      },
    ],
    decoys: [
      {
        lines: [42],
        why: '`column` comes only from the `Map` or the fixed default. No request text can reach the SQL, so this interpolation is safe.',
      },
      {
        lines: [21, 24],
        why: 'The search text is a parameter, and `escapeLike` escapes `%` and `_`. The tenant filter limits the scan to the rows of one tenant.',
      },
    ],
    explanation:
      'Follow each request input to the SQL text. Values must be parameters, and names must come from a fixed map. Then check the role, because it decides the cost of any defect that you miss.',
  },
  retrieval: [
    {
      id: '07.9.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill the "Data access rules" section of a spec for an agent that builds a filtered invoice list. Fill five blanks: how values reach SQL, and how sort and filter names reach SQL. Then the service role, the error text for the client, and the required injection test.',
      modelAnswer: [
        'Values: every value is a parameter (`$n`). Lists use `= ANY($n)`. `LIKE` text escapes `%` and `_`. `LIMIT` is a parameter with a maximum of 200.',
        'Names: sort and filter names map through a fixed allow-list in the code. Unknown values return 400 `invalid_sort`. No raw or Unsafe ORM API.',
        'Role: `invoices_api`, with `SELECT`, `INSERT`, `UPDATE` on the invoice tables only. No ownership, no DDL.',
        'Errors: the client gets a stable code and the request ID. Database messages go only to the log.',
        'Test: send `sort=(CASE WHEN 1=1 THEN id END)` and `status=x\') OR 1=1--`, and expect 400 for both.',
      ],
      rubric: [
        { id: 'r1', text: 'All values are parameters, including lists and `LIMIT`.' },
        { id: 'r2', text: 'Names and keywords come from a fixed allow-list, with 400 for others.' },
        { id: 'r3', text: 'The service role has DML on its own tables only, with no DDL.' },
        { id: 'r4', text: 'Database error text never reaches the client.' },
        { id: 'r5', text: 'The test sends a real injection payload and asserts the rejection.' },
      ],
      passCount: 4,
      explanation:
        'A data access section turns "write safe SQL" into checks that a reviewer can verify line by line. The test makes the rule permanent.',
    },
    {
      id: '07.9.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps to make a handler with dynamic SQL safe in order.',
      items: [
        { id: 'a', text: 'List every request input that reaches the SQL text.' },
        { id: 'b', text: 'Classify each input as a value or as an identifier or keyword.' },
        { id: 'c', text: 'Rewrite the query: parameters for values, allow-list maps for identifiers and keywords.' },
        { id: 'd', text: 'Send an injection payload to the fixed handler, and confirm that it returns 400.' },
      ],
      explanation:
        'Find the inputs first, then classify them, because the fix depends on the class. The check against the fixed handler proves the fix, and a test keeps it in place.',
    },
    {
      id: '07.9.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent proposes database roles for a new billing service. Which proposal do you approve?',
      options: [
        {
          id: 'a',
          text: '`billing_api` with `SELECT`, `INSERT`, `UPDATE` on `billing.*` tables. `billing_owner` owns the schema and is used only by the migration job.',
          correct: true,
          why: 'The service role has only the rights that its queries need. An injection cannot run DDL or read other schemas.',
        },
        {
          id: 'b',
          text: 'One role `billing` that owns the schema and is used by the service and the migrations, to keep the setup simple.',
          correct: false,
          why: 'An injection in the service then has owner rights: it can drop tables or change any row. This was the defect in the scenario.',
        },
        {
          id: 'c',
          text: 'The service uses the RDS master user, protected by a strong password in Secrets Manager.',
          correct: false,
          why: 'A strong password does not limit what an injected query can do. The master user can read and change every database on the instance.',
        },
        {
          id: 'd',
          text: '`billing_api` with `ALL PRIVILEGES` on all tables of the `billing` schema and `CREATE` on the schema, but no access to other schemas.',
          correct: false,
          why: 'This limits the schemas, but `ALL` on tables includes `TRUNCATE` and `TRIGGER`, and `CREATE` on the schema allows new objects. The service needs only DML on its tables.',
        },
      ],
      explanation:
        'Least privilege decides the blast radius of every defect that the review misses. Separate the runtime role from the migration role.',
    },
    {
      id: '07.9.r4',
      type: 'match',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Match each part of a query that comes from a request to its safe form.',
      pairs: [
        { id: 'a', left: 'A customer ID', right: 'A parameter: `WHERE customer_id = $1`' },
        { id: 'b', left: 'A list of 50 IDs', right: 'An array parameter: `WHERE id = ANY($1)`' },
        { id: 'c', left: 'The sort column', right: 'An allow-list map to a fixed column name' },
        { id: 'd', left: 'The sort direction', right: 'A map to the fixed text `ASC` or `DESC`' },
        { id: 'e', left: 'Search text for `ILIKE`', right: 'A parameter with `%` and `_` escaped' },
      ],
      explanation:
        'Values become parameters. Names and keywords come from fixed text in the code. Nothing from the request goes into the SQL text.',
    },
    {
      id: '07.9.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A signup stores a company name with a parameterized `INSERT`. A nightly job runs the query below for each company. A company named `Acme\'; --` signs up. What do you predict?',
      artifact: {
        title: 'jobs/orderCounts.ts',
        language: 'ts',
        lines: ["const { rows } = await pool.query(`SELECT count(*) FROM orders WHERE company = '${row.name}'`);"],
      },
      options: [
        {
          id: 'a',
          text: 'The job builds SQL from the stored name, so the name changes the query. This is second-order injection.',
          correct: true,
          why: 'The safe insert stored the text exactly. The job then treats stored data as trusted and puts it into SQL text.',
        },
        {
          id: 'b',
          text: 'Nothing bad: the name was stored with a parameter, so it is clean.',
          correct: false,
          why: 'A parameter keeps the insert safe. It does not change the stored text, which the job later uses as code.',
        },
        {
          id: 'c',
          text: 'The insert at signup fails, because the name contains a quote.',
          correct: false,
          why: 'A parameterized insert accepts any text, including quotes. The problem appears later, in the job.',
        },
      ],
      explanation:
        'Every query that puts text into SQL is a defect, whatever the source of the text. Stored data is not trusted SQL.',
    },
  ],
  checklist: [
    'Search for template strings and `+` that build SQL. Each interpolated part comes from a fixed allow-list.',
    'Values use parameters, lists use `= ANY($1)`, and `LIKE` input escapes `%` and `_`.',
    'Raw ORM calls use the parameterized form, not the Unsafe form.',
    'The service connects with a role that cannot run DDL or read unrelated tables.',
    'Client errors leave out SQL text and database messages.',
  ],
  glossary: [
    'sql-injection',
    'parameterized-query',
    'extended-query-protocol',
    'allow-list',
    'identifier-quoting',
    'second-order-injection',
    'blind-sql-injection',
    'database-role',
  ],
};
