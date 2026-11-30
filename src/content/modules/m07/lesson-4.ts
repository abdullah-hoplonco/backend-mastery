import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'b-tree-index',
    term: 'B-tree index',
    definition:
      'The default PostgreSQL index. It keeps the key values sorted in a balanced tree of pages, and each leaf entry points to a row in the table.',
  },
  {
    id: 'table-heap',
    term: 'Heap (table storage)',
    definition:
      'The main storage of a PostgreSQL table: pages of rows in no particular order. An index entry points to a row in the heap by page and item number.',
  },
  {
    id: 'sequential-scan',
    term: 'Sequential scan',
    definition:
      'A plan node that reads every page of a table in order and tests each row. Its cost grows with the table size, not with the number of matches.',
  },
  {
    id: 'index-scan',
    term: 'Index scan',
    definition:
      'A plan node that finds matching entries in an index, then reads each matching row from the heap. Each heap read can be a random page read.',
  },
  {
    id: 'bitmap-scan',
    term: 'Bitmap scan',
    definition:
      'A plan in two nodes. A bitmap index scan collects the pages that hold matches. A bitmap heap scan then reads those pages in physical order.',
  },
  {
    id: 'selectivity',
    term: 'Selectivity',
    definition:
      'The share of rows that a predicate matches. A predicate that matches 0.01% of rows is highly selective. One that matches 80% is not selective.',
  },
  {
    id: 'sargable-predicate',
    term: 'Sargable predicate',
    definition:
      'A predicate that an index can serve: the bare indexed column, or the exact indexed expression, compared with an operator that the index supports.',
  },
  {
    id: 'expression-index',
    term: 'Expression index',
    definition:
      'An index on the result of an expression, such as `lower(email)`. The query must use the same expression. The functions in it must be `IMMUTABLE`.',
  },
  {
    id: 'leftmost-prefix',
    term: 'Leftmost prefix',
    definition:
      'The rule that a multicolumn B-tree index serves conditions on its first column, or on its first columns in order. A condition on a later column alone cannot seek.',
  },
  {
    id: 'skip-scan',
    term: 'Skip scan',
    definition:
      'A B-tree method from PostgreSQL 18. It uses a multicolumn index without a condition on the first column, by one seek per distinct first-column value.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-btree-lookup',
    title: 'Index lookup of id = 42',
    cols: 3,
    rows: 3,
    groups: [
      { id: 'gi', label: 'index', col: 1, row: 0, w: 1, h: 3 },
      { id: 'gt', label: 'table', col: 2, row: 2, w: 1, h: 1 },
    ],
    nodes: [
      { id: 'api', kind: 'service', label: 'orders API', sub: 'WHERE id = 42', col: 0, row: 0 },
      { id: 'root', kind: 'datastore', label: 'root page', sub: '1 page', col: 1, row: 0 },
      { id: 'int', kind: 'datastore', label: 'internal page', sub: 'about 300 links', col: 1, row: 1 },
      { id: 'leaf', kind: 'datastore', label: 'leaf page', sub: 'keys + row refs', col: 1, row: 2 },
      { id: 'heap', kind: 'datastore', label: 'heap page 7', sub: 'row item 3', col: 2, row: 2 },
    ],
    edges: [
      { id: 'q', from: 'api', to: 'root', kind: 'sync', label: 'seek 42' },
      { id: 'r1', from: 'root', to: 'int', kind: 'sync', label: '1 to 9000' },
      { id: 'r2', from: 'int', to: 'leaf', kind: 'sync', label: '1 to 80' },
      { id: 'h', from: 'leaf', to: 'heap', kind: 'sync', label: 'TID (7,3)' },
    ],
    steps: [
      {
        caption: 'The lookup starts at the root page. The root holds key ranges and links to the next level.',
        active: ['api', 'q', 'root'],
        packet: 'q',
      },
      {
        caption: 'It follows the link for the range that contains 42 to an internal page.',
        active: ['root', 'r1', 'int'],
        packet: 'r1',
      },
      {
        caption: 'The internal page leads to one leaf page. For 100 million rows, the tree has only 3 or 4 levels.',
        active: ['int', 'r2', 'leaf'],
        packet: 'r2',
      },
      {
        caption: 'The leaf entry for 42 holds a row pointer: heap page 7, item 3. One more page read returns the row.',
        active: ['leaf', 'h', 'heap'],
        packet: 'h',
      },
    ],
  },
  {
    id: 'd07-leftmost-prefix',
    title: 'Which queries can seek in (tenant_id, created_at)',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'q1', kind: 'note', label: 'tenant_id = 7', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'tenant + time', sub: 'tenant_id, range', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'created_at only', sub: 'no tenant_id', col: 0, row: 2 },
      { id: 'ix', kind: 'datastore', label: 'idx tenant, time', sub: 'sorted by tenant', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'q1', to: 'ix', kind: 'sync', label: 'seek' },
      { id: 'e2', from: 'q2', to: 'ix', kind: 'sync', label: 'seek + range' },
      { id: 'e3', from: 'q3', to: 'ix', kind: 'sync', label: 'no seek' },
    ],
    failures: ['e3'],
  },
];

export const lesson: Lesson = {
  id: '07.4',
  title: 'B-tree indexes',
  minutes: 22,
  objectives: [
    'Predict whether a query uses an index, from the index columns and the WHERE clause.',
    'Find a predicate that stops index use (a function or cast on the column, a leading wildcard), and select the fix.',
    'Explain why the planner selects a sequential scan when a predicate matches a large share of rows.',
  ],
  pretest: [
    {
      id: '07.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The `users` table has 20 million rows and a B-tree index on `email`. An agent changes the login query to `WHERE lower(email) = lower($1)`. Which plan do you expect?',
      options: [
        {
          id: 'a',
          text: 'A sequential scan of the 20 million rows, because the index holds `email`, not `lower(email)`.',
          correct: true,
          why: 'The index is sorted by the stored values. The planner cannot seek a computed value in it, so it reads every row and computes `lower()`.',
        },
        {
          id: 'b',
          text: 'An index scan, because `lower()` does not change the sort order much.',
          correct: false,
          why: 'The planner does not reason about "almost the same order". It uses an index only for the exact column or the exact indexed expression.',
        },
        {
          id: 'c',
          text: 'An index scan, because PostgreSQL rewrites `lower(email)` to use the index.',
          correct: false,
          why: 'PostgreSQL does not rewrite a function call on a column into an index condition. You must add an expression index.',
        },
      ],
      explanation:
        'A function on the indexed column hides the column from the index. The fix is an index on the same expression, or a predicate on the bare column.',
    },
    {
      id: '07.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`accounts` has 10 million rows and an index on `status`. 80% of the rows have `status = \'active\'`. A report runs `SELECT * FROM accounts WHERE status = \'active\'`. Which plan does the planner select?',
      options: [
        {
          id: 'a',
          text: 'A sequential scan, because it reads almost every page anyway, in order and with no index reads.',
          correct: true,
          why: 'With 80% of rows matching, almost every page has a match. Reading all pages in order costs less than 8 million index lookups.',
        },
        {
          id: 'b',
          text: 'An index scan, because an index exists on the column.',
          correct: false,
          why: 'An index is a choice, not a rule. Each match through the index costs a heap page read, often random.',
        },
        {
          id: 'c',
          text: 'An index-only scan, because the index holds `status`.',
          correct: false,
          why: '`SELECT *` needs all columns, and the index holds only `status`. The query must read the heap.',
        },
      ],
      explanation:
        'Selectivity decides the plan. An index helps when a predicate matches a small share of rows.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent changed the login query to `WHERE lower(email) = lower($1)` "to fix case bugs". The `users` table has 20 million rows and a B-tree index on `email`.',
    },
    {
      kind: 'p',
      text: 'After the deploy, login p99 goes from 4 ms to 1.8 s, and database CPU goes from 30% to 85%. The pull request had passed tests on a table of 200 rows.',
    },
  ],
  segments: [
    {
      id: '07.4.s1',
      heading: 'What a B-tree index is',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:b-tree-index|B-tree index}} is a sorted copy of the key columns. Each leaf entry points to one row in the {{term:table-heap|heap}}, the main table storage. A lookup reads the root, one or two internal levels, and one leaf: 3 or 4 pages for 100 million rows. Then it reads the heap page of the row.',
        },
        { kind: 'diagram', diagramId: 'd07-btree-lookup', caption: 'Step through one lookup.' },
        {
          kind: 'p',
          text: 'An {{term:index-scan|index scan}} does this for each match. A {{term:sequential-scan|sequential scan}} reads every page of the table and tests every row. Its cost depends on the table size, not on the number of matches.',
        },
      ],
    },
    {
      id: '07.4.s2',
      heading: 'Predicates that can use the index',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:sargable-predicate|sargable predicate}} compares the bare indexed column with a value, using an operator that the B-tree supports. The index can then seek the first match and read in order.',
        },
        {
          kind: 'table',
          head: ['Predicate', 'Can a B-tree on the column serve it?'],
          rows: [
            ['`col = $1`, `col < $1`, `col BETWEEN $1 AND $2`', 'Yes'],
            ['`col IN (...)`, `col = ANY($1)`', 'Yes'],
            ['`col IS NULL`', 'Yes'],
            ['`ORDER BY col LIMIT 20`', 'Yes: it reads in order and stops after 20'],
            ['`col LIKE \'abc%\'`', 'Only with the `C` collation, or an index with `text_pattern_ops`'],
            ['`col <> $1`', 'Rarely: it matches most rows'],
          ],
        },
      ],
    },
    {
      id: '07.4.s3',
      heading: 'Predicates that defeat the index',
      blocks: [
        {
          kind: 'p',
          text: 'A function or an expression on the column hides it from the index. Examples: `lower(email)`, `date(created_at)`, and `created_at + interval \'1 day\' > now()`. A cast on the column, `LIKE \'%abc\'`, and `ILIKE` do the same.',
        },
        {
          kind: 'p',
          text: 'There are two fixes. Rewrite the predicate to a range on the bare column. Or add an {{term:expression-index|expression index}}, such as `CREATE INDEX ON users (lower(email))`. The query must then use exactly the same expression.',
        },
        {
          kind: 'table',
          head: ['Bad predicate', 'Rewrite', 'Or index'],
          rows: [
            ['`lower(email) = $1`', 'Store email in lower case', '`(lower(email))`'],
            ['`date(created_at) = $1`', '`created_at >= $1 AND created_at < $1 + interval \'1 day\'`', 'Only with a fixed zone: `((created_at AT TIME ZONE \'UTC\')::date)`, and the query must use the same expression. Plain `date()` of a `timestamptz` depends on `TimeZone`'],
            ['`created_at + interval \'1 day\' > now()`', '`created_at > now() - interval \'1 day\'`', 'Not needed after the rewrite'],
            ['`id::text = $1`', 'Cast the parameter: `id = $1::bigint`', 'Not needed after the rewrite'],
            ['`name ILIKE \'%term%\'`', 'None', 'Trigram GIN index (`pg_trgm`)'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why can the index on `email` not find `lower(email) = \'ann@x.io\'`?',
          answer:
            'The index is sorted by the stored values, such as `Ann@X.io`. The value `ann@x.io` has a different place in that order, or no place at all. To find all matches, the database must compute `lower()` for every row.',
        },
      ],
    },
    {
      id: '07.4.s4',
      heading: 'Selectivity decides the plan',
      blocks: [
        {
          kind: 'p',
          text: 'The planner estimates the matched rows from table statistics. That share is the {{term:selectivity}} of the predicate. Each index match costs a heap page read, often random. When a large share of rows matches, a sequential scan costs less, and the planner is right to select it.',
        },
        {
          kind: 'p',
          text: 'A {{term:bitmap-scan|bitmap scan}} is the middle case. It collects all matches from the index first, then reads the heap pages in physical order, each page once.',
        },
        {
          kind: 'table',
          head: ['Share of rows matched', 'Typical plan'],
          rows: [
            ['A few rows, or under about 1%', 'Index scan'],
            ['About 1% to 10%', 'Bitmap index scan plus bitmap heap scan'],
            ['More than about 10% to 20%', 'Sequential scan'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'A sequential scan is a defect only when few rows match. The limits in the table move with row width, cache state, and `random_page_cost`.',
        },
      ],
    },
    {
      id: '07.4.s5',
      heading: 'Multicolumn order: the leftmost prefix',
      blocks: [
        {
          kind: 'p',
          text: 'An index on `(tenant_id, created_at)` is sorted by tenant first, then by time inside each tenant. By the {{term:leftmost-prefix|leftmost prefix}} rule, it serves `tenant_id = $1` and `tenant_id = $1 AND created_at > $2`. For `created_at > $2` alone, it cannot seek.',
        },
        { kind: 'diagram', diagramId: 'd07-leftmost-prefix', caption: 'The query with no `tenant_id` cannot seek.' },
        {
          kind: 'p',
          text: 'PostgreSQL 16 and 17 can then only read the full index, or select a sequential scan. PostgreSQL 18 adds {{term:skip-scan|skip scan}}: one seek per distinct `tenant_id`. It helps when the first column has few distinct values. With 40,000 tenants, skip scan does not help.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the plans for five queries',
    problem: [
      {
        kind: 'p',
        text: '`orders` has 30 million rows and 2,000 tenants. The largest tenant, 7, has 40% of the rows. Tenant 42 has 5,000 rows. The indexes are `(tenant_id, created_at)` and `(lower(email))`. The database is PostgreSQL 16.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          '`WHERE tenant_id = 42 AND created_at >= now() - interval \'1 day\'`',
          '`WHERE lower(email) = lower($1)`',
          '`WHERE tenant_id = 42 ORDER BY created_at DESC LIMIT 20`',
          '`WHERE tenant_id = 7`',
          '`WHERE created_at >= now() - interval \'1 hour\'` (admin view, all tenants, every 10 s)',
        ],
      },
    ],
    steps: [
      {
        text: 'List the indexes in column order: `(tenant_id, created_at)` and the expression `(lower(email))`.',
        fade: 0,
      },
      {
        text: 'Mark the predicates. Queries 1, 3, and 4 use the bare `tenant_id`. Query 2 uses exactly the indexed expression. Query 5 uses only `created_at`.',
        fade: 0,
      },
      {
        text: 'Check the leading column. Queries 1, 3, and 4 start with `tenant_id`. Query 5 has no `tenant_id`, so it cannot seek in the index.',
        fade: 1,
      },
      {
        text: 'Estimate the matched share. Queries 1 to 3 match a few rows. Query 4 matches 40% of the table, 12 million rows.',
        fade: 1,
      },
      {
        text: 'Predict. Queries 1 and 2: index scan. Query 3: index scan backward with no sort node. Query 4: sequential scan, which is correct. Query 5: sequential scan of 30 million rows every 10 seconds.',
        fade: 0,
      },
      {
        text: 'Fix query 5: add an index on `(created_at)`. It serves the recent range, and the planner selects it because the last hour is a tiny share of rows.',
        fade: 2,
      },
    ],
    result:
      'Four plans are correct. Only query 5 needs a change, and it needs a new index, not a rewrite. Query 4 is slow, but no index can make it read fewer rows.',
  },
  failureModes: [
    {
      title: 'A function on an indexed column after a code change',
      symptom: 'Latency of one endpoint jumps at deploy time, and database CPU rises.',
      signals:
        'In `pg_stat_statements`, the mean time of the query goes from 0.3 ms to 900 ms. The plan shows `Seq Scan` with `Rows Removed by Filter: 19999999`.',
      fix: 'Roll back first if the deploy is the cause. Then add the expression index with `CREATE INDEX CONCURRENTLY` (07.5), or rewrite the predicate.',
    },
    {
      title: 'Leading-wildcard search',
      symptom: 'Search gets slower as the table grows, and database CPU follows search traffic.',
      signals: 'The query uses `ILIKE \'%term%\'` on a table of 50 million rows. Each search plan is a sequential scan.',
      fix: 'Use a trigram index (the `pg_trgm` extension with a GIN index) or a search engine (10.5). Limit each search to one tenant.',
    },
    {
      title: 'An index that nothing uses',
      symptom: 'Insert latency is higher after a migration, and no query got faster.',
      signals: 'An agent added an index on `is_deleted boolean`. After two weeks, `pg_stat_user_indexes.idx_scan = 0` for it.',
      fix: 'Drop it. If a query reads the small set, such as the rare deleted rows, use a partial index (07.5).',
    },
  ],
  drill: {
    id: '07.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote a repository with four queries and the migration that created the indexes. Review each query against the indexes. Mark each line where the query will not use an index that it needs.',
    artifact: {
      title: 'migration and repository/orders.ts (agent output)',
      language: 'ts',
      lines: [
        '-- migrations/20261115_orders_indexes.sql',
        '-- orders: 120 million rows, 40,000 tenants, PostgreSQL 16.',
        'CREATE INDEX orders_tenant_created_idx ON orders (tenant_id, created_at);',
        'CREATE INDEX orders_tenant_status_idx  ON orders (tenant_id, status);',
        'CREATE INDEX orders_created_idx        ON orders (created_at);',
        '',
        "import { pool } from '../db';",
        '',
        '// Reconciliation service, about 2,000 calls per day: orders of one UTC day.',
        'export async function ordersForDay(day: string) {',
        '  const { rows } = await pool.query(',
        "    'SELECT id, tenant_id, total_cents FROM orders WHERE date(created_at) = $1',",
        '    [day],',
        '  );',
        '  return rows;',
        '}',
        '',
        '// Tenant dashboard: the latest 50 orders of one tenant.',
        'export async function latestOrders(tenantId: string) {',
        '  const { rows } = await pool.query(',
        "    'SELECT id, status, total_cents, created_at FROM orders WHERE tenant_id = $1 ' +",
        "      'ORDER BY created_at DESC LIMIT 50',",
        '    [tenantId],',
        '  );',
        '  return rows;',
        '}',
        '',
        '// Retry worker, every minute: failed payments of all tenants, about 300 rows.',
        'export async function failedPayments() {',
        '  const { rows } = await pool.query(',
        '    "SELECT id, tenant_id FROM orders WHERE status = \'payment_failed\' " +',
        '      "AND updated_at < now() - interval \'10 minutes\'",',
        '  );',
        '  return rows;',
        '}',
        '',
        '// Nightly finance report. 70% of all orders have this status.',
        'export async function archivedTotals() {',
        '  return pool.query("SELECT count(*), sum(total_cents) FROM orders WHERE status = \'archived\'");',
        '}',
      ],
    },
    defects: [
      {
        lines: [12],
        title: 'A function on the indexed column',
        why: '`date(created_at)` hides `created_at` from both indexes. Each call reads 120 million rows to return about 0.3% of them. An index on `date(created_at)` is not possible, because `date()` of a `timestamptz` depends on the session `TimeZone`.',
        fix: "Use a range on the bare column: `created_at >= $1::timestamptz AND created_at < $1::timestamptz + interval '1 day'`, with the day passed as UTC midnight.",
      },
      {
        lines: [31, 32],
        title: 'A condition on the second index column only',
        why: 'The index starts with `tenant_id`, and the query has none. On PostgreSQL 16 the planner reads the full index or the full table every minute. Skip scan in PostgreSQL 18 would not help with 40,000 tenants.',
        fix: "Add `CREATE INDEX CONCURRENTLY ON orders (updated_at) WHERE status = 'payment_failed'`. The partial index holds only about 300 rows.",
      },
    ],
    decoys: [
      {
        lines: [39],
        why: 'The query matches 70% of the table and returns one row. A sequential scan is the cheapest plan, and the job runs once a night. An index would not help.',
      },
      {
        lines: [21, 22],
        why: 'The query uses the leading column with `=` and sorts by the second column. The index `(tenant_id, created_at)` gives the order, and a backward scan stops after 50 rows.',
      },
    ],
    explanation:
      'For each query, find the index it needs. Then check the leading column, and check that the column is bare. Last, estimate the matched share, because a sequential scan of most rows is correct.',
  },
  retrieval: [
    {
      id: '07.4.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd07-btree-lookup',
      prompt: 'The diagram shows the lookup of `id = 42`. Match each element to what it holds or does.',
      pairs: [
        { id: 'a', left: 'Root page', right: 'Key ranges and links to the next level' },
        { id: 'b', left: 'Leaf page', right: 'Sorted keys, each with a row pointer' },
        { id: 'c', left: 'Edge labeled TID (7,3)', right: 'The row pointer: heap page 7, item 3' },
        { id: 'd', left: 'Heap page', right: 'The full row with all its columns' },
      ],
      explanation:
        'An index scan reads 3 or 4 index pages and then one heap page per match. The heap reads make an index scan expensive when many rows match.',
    },
    {
      id: '07.4.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The database uses the `en_US.UTF-8` collation. `products` has a plain B-tree index on `sku`. The query is `WHERE sku LIKE \'AB-12%\'`. Will the planner use the index for the prefix?',
      options: [
        {
          id: 'a',
          text: 'No. With a non-C collation, `LIKE` needs an index with `text_pattern_ops` or the `C` collation.',
          correct: true,
          why: 'The sort order of `en_US` is not a plain byte order, so a prefix range in it is not safe. A pattern-ops index sorts by bytes.',
        },
        {
          id: 'b',
          text: 'Yes. A prefix pattern always uses a B-tree index.',
          correct: false,
          why: 'This is true only with the `C` collation or a pattern-ops index. Many databases use a language collation by default.',
        },
        {
          id: 'c',
          text: 'No. `LIKE` can never use a B-tree index.',
          correct: false,
          why: 'A prefix `LIKE` can use a B-tree with the right operator class. Only a leading wildcard always prevents it.',
        },
      ],
      explanation:
        'Check the collation before you trust a prefix search. Add `CREATE INDEX ON products (sku text_pattern_ops)` when the collation is not `C`.',
    },
    {
      id: '07.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '`events` has 50 million rows and an index on `type`. The query `WHERE type = \'click\'` matches 60% of rows. An agent reports "the index is not used, the planner is broken" and wants to force it. What is your answer?',
      options: [
        {
          id: 'a',
          text: 'The planner is right. A sequential scan is cheaper when 60% of rows match.',
          correct: true,
          why: 'An index scan would make 30 million heap reads. A sequential scan reads every page once, in order.',
        },
        {
          id: 'b',
          text: 'Run `ANALYZE events`, and the planner will then use the index.',
          correct: false,
          why: 'Fresh statistics will still show 60%. The plan is correct for this selectivity.',
        },
        {
          id: 'c',
          text: 'Set `enable_seqscan = off` for the query.',
          correct: false,
          why: 'This forces a plan that costs more. Planner switches are for diagnosis, not for production fixes.',
        },
        {
          id: 'd',
          text: 'Add a second index on `type` with a different name.',
          correct: false,
          why: 'A duplicate index has the same cost model. It adds write cost and changes nothing.',
        },
      ],
      explanation:
        'Before you call a sequential scan a defect, estimate the share of rows that match. If the query must read most rows, reduce the rows it needs instead.',
    },
    {
      id: '07.4.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A query uses `WHERE date(created_at) = $1`, and `created_at` is `timestamptz`. An agent proposes `CREATE INDEX ON orders (date(created_at))`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The command fails: functions in an index expression must be `IMMUTABLE`, and `date()` of a `timestamptz` depends on the `TimeZone` setting.',
          correct: true,
          why: 'The same instant has a different date in different zones. PostgreSQL rejects the index. Rewrite the predicate to a range instead.',
        },
        {
          id: 'b',
          text: 'The index is created, and the query uses it.',
          correct: false,
          why: 'This works only for a `timestamp` or `date` column. For `timestamptz`, PostgreSQL rejects the expression.',
        },
        {
          id: 'c',
          text: 'The index is created, but the planner never uses an expression index.',
          correct: false,
          why: 'The planner uses an expression index when the query has the same expression. Here the index cannot be created at all.',
        },
      ],
      explanation:
        'A range on the bare column is the general fix for date filters: `created_at >= $1 AND created_at < $1 + interval \'1 day\'`.',
    },
    {
      id: '07.4.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An index on `(region, created_at)` exists. `region` has 4 distinct values. The query is `WHERE created_at > now() - interval \'5 minutes\'`. What changes from PostgreSQL 16 to PostgreSQL 18?',
      options: [
        {
          id: 'a',
          text: 'PostgreSQL 18 can use a skip scan: one seek per region, 4 seeks in total. PostgreSQL 16 must read the full index or the table.',
          correct: true,
          why: 'Skip scan works well when the first column has few distinct values. Four regions means four short range reads.',
        },
        {
          id: 'b',
          text: 'Nothing. A query without the first column can never use the index.',
          correct: false,
          why: 'That was true before PostgreSQL 18. Skip scan changes it for a first column with few distinct values.',
        },
        {
          id: 'c',
          text: 'Both versions use the index the same way, because `created_at` is in the index.',
          correct: false,
          why: 'On PostgreSQL 16 the index is sorted by region first, so the query cannot seek a time range in it.',
        },
      ],
      explanation:
        'State the version in a review. A plan that is good on PostgreSQL 18 can be a full scan on 16. With many distinct first-column values, add an index that starts with the filtered column.',
    },
  ],
  checklist: [
    'Each predicate on a large table uses the bare indexed column, or the exact expression of an expression index.',
    'Each query uses the leading column of the composite index that it needs, or the review states the version and skip-scan conditions.',
    'No leading-wildcard `LIKE` or `ILIKE` runs on a large table without a trigram or search index.',
    'A sequential scan is called a defect only when the query matches a small share of rows.',
    'Each "index for performance" claim comes with a plan that shows the index in use.',
  ],
  glossary: [
    'b-tree-index',
    'table-heap',
    'sequential-scan',
    'index-scan',
    'bitmap-scan',
    'selectivity',
    'sargable-predicate',
    'expression-index',
    'leftmost-prefix',
    'skip-scan',
  ],
};
