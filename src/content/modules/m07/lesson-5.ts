import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'composite-index',
    term: 'Composite index',
    definition:
      'An index on two or more columns, such as `(tenant_id, status, created_at)`. The column order decides which queries it can serve.',
  },
  {
    id: 'equality-sort-range',
    term: 'Equality, sort, range',
    definition:
      'A rule for the column order of a composite index: columns compared with `=` first, then the `ORDER BY` column, then columns with a range condition.',
  },
  {
    id: 'partial-index',
    term: 'Partial index',
    definition:
      'An index with a `WHERE` clause. It holds entries only for the rows that match, so it is smaller and writes to other rows do not touch it.',
  },
  {
    id: 'covering-index',
    term: 'Covering index',
    definition:
      'An index that holds every column a query needs, often with `INCLUDE (...)` payload columns. The query can then skip the table.',
  },
  {
    id: 'index-only-scan',
    term: 'Index-only scan',
    definition:
      'A plan node that returns rows from the index alone. It reads the heap only for pages that VACUUM has not marked all-visible.',
  },
  {
    id: 'heap-fetch',
    term: 'Heap fetch',
    definition:
      'A table read that an index-only scan must still do, to check that a row is visible. EXPLAIN reports it as `Heap Fetches: N`.',
  },
  {
    id: 'hot-update',
    term: 'HOT update',
    definition:
      'A heap-only tuple update. When an update changes no indexed column and the page has free space, PostgreSQL writes the new row version with no index writes.',
  },
  {
    id: 'index-write-cost',
    term: 'Index write cost',
    definition:
      'The extra work that each index adds to writes: an entry per insert and new entries for updates of indexed columns. It also adds WAL and uses cache memory.',
  },
  {
    id: 'create-index-concurrently',
    term: 'CREATE INDEX CONCURRENTLY',
    definition:
      'An index build that lets inserts, updates, and deletes continue. It takes longer, cannot run inside a transaction block, and leaves an invalid index if it fails.',
  },
  {
    id: 'invalid-index',
    term: 'Invalid index',
    definition:
      'An index left by a failed concurrent build. The planner does not use it, but writes still update it. `pg_index.indisvalid` is false for it.',
  },
  {
    id: 'generic-plan',
    term: 'Generic plan',
    definition:
      'A plan for a prepared statement that does not depend on the parameter values. PostgreSQL can switch to it after five executions of a named prepared statement.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-esr-scan',
    title: 'One ordered read that stops at 50',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'tickets API', sub: 'LIMIT 50', col: 0, row: 0 },
      { id: 'ix', kind: 'datastore', label: 'idx (t, s, time)', sub: 'sorted', col: 2, row: 0 },
      { id: 'n1', kind: 'note', label: '1. seek', sub: 't = 7, s = open', col: 0, row: 1 },
      { id: 'n2', kind: 'note', label: '2. read in order', sub: 'newest first', col: 1, row: 1 },
      { id: 'n3', kind: 'note', label: '3. stop at 50', sub: 'no Sort node', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'api', to: 'ix', kind: 'sync', label: 'query' },
      { id: 'rp', from: 'ix', to: 'api', kind: 'reply', label: '50 rows', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The query has `tenant_id = 7`, `status = \'open\'`, `ORDER BY created_at DESC`, and `LIMIT 50`.',
        active: ['api', 'q', 'ix'],
        packet: 'q',
      },
      {
        caption: 'The two equality columns lead the index. The scan seeks to the last entry for tenant 7 and status open.',
        active: ['ix', 'n1'],
      },
      {
        caption: 'Inside that range, entries are sorted by `created_at`. The scan reads backward, newest first.',
        active: ['ix', 'n2'],
      },
      {
        caption: 'After 50 entries it stops and returns the rows. The plan has no `Sort` node, and the cost does not grow with the tenant size.',
        active: ['n3', 'rp', 'api'],
        packet: 'rp',
      },
    ],
  },
  {
    id: 'd07-partial-index',
    title: 'A partial index holds only open tickets',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't', kind: 'datastore', label: 'tickets', sub: '40M rows', col: 0, row: 0 },
      { id: 'pi', kind: 'datastore', label: 'open index', sub: '0.8M entries', col: 2, row: 0 },
      { id: 'w', kind: 'service', label: 'close ticket', sub: 'UPDATE status', col: 0, row: 1 },
      { id: 'n', kind: 'note', label: 'closed rows', sub: 'leave the index', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l', from: 't', to: 'pi', kind: 'link', label: 'WHERE open' },
      { id: 'u', from: 'w', to: 't', kind: 'sync', label: 'UPDATE' },
    ],
  },
  {
    id: 'd07-index-only',
    title: 'Index-only scan and the heap fetch',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'tickets API', col: 0, row: 0 },
      { id: 'ix', kind: 'datastore', label: 'index + INCLUDE', sub: 'key + title', col: 1, row: 0 },
      { id: 'hp', kind: 'datastore', label: 'heap', sub: 'table pages', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'skipped when', sub: 'page all-visible', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'api', to: 'ix', kind: 'sync', label: 'list query' },
      { id: 'hf', from: 'ix', to: 'hp', kind: 'link', label: 'heap fetch' },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.5',
  title: 'Composite, partial, and covering indexes',
  minutes: 24,
  objectives: [
    'Design an index for a query with a filter and a sort, and state its write cost.',
    'Select a partial or a covering index for a stated query, and predict an index-only scan.',
    'Estimate the index size and the extra writes per insert for a table with several indexes.',
  ],
  pretest: [
    {
      id: '07.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The query is `WHERE tenant_id = $1 AND status = \'open\' ORDER BY created_at DESC LIMIT 50`. Which index lets the scan stop after 50 entries with no sort?',
      options: [
        {
          id: 'a',
          text: '`(tenant_id, status, created_at)`',
          correct: true,
          why: 'The two equality columns come first. Inside their range, entries are sorted by `created_at`, so the scan reads 50 entries in order and stops.',
        },
        {
          id: 'b',
          text: '`(created_at, tenant_id, status)`',
          correct: false,
          why: 'The index is sorted by time across all tenants. The scan must read entries of every tenant and filter them, until it finds 50 matches.',
        },
        {
          id: 'c',
          text: '`(tenant_id, created_at, status)`',
          correct: false,
          why: 'This serves the sort for one tenant, but each closed ticket in the range is read and filtered. If most tickets are closed, it reads many entries per match.',
        },
        {
          id: 'd',
          text: 'Three single-column indexes on `tenant_id`, `status`, and `created_at`.',
          correct: false,
          why: 'The planner can combine indexes with a bitmap, but a bitmap loses the order. The plan then needs a sort of all matches.',
        },
      ],
      explanation:
        'Put equality columns first, then the sort column. Then the index delivers rows in the order that the query asks for.',
    },
    {
      id: '07.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A partial index is defined `WHERE status = \'open\'`. The query is `WHERE tenant_id = $1 AND status = \'pending\' ORDER BY created_at DESC LIMIT 50`. Can the planner use the partial index?',
      options: [
        {
          id: 'a',
          text: 'No. The index holds only open rows, and the query asks for pending rows.',
          correct: true,
          why: 'The planner uses a partial index only when the query condition proves the index condition. Pending rows are not in the index.',
        },
        {
          id: 'b',
          text: 'Yes, and it filters the rows after the scan.',
          correct: false,
          why: 'Filtering after the scan cannot add rows that are missing from the index. The result would be wrong, so the planner never does this.',
        },
        {
          id: 'c',
          text: 'Yes, if `tenant_id` is the first column.',
          correct: false,
          why: 'Column order does not matter here. The rows of the query are not in the index at all.',
        },
      ],
      explanation:
        'A partial index serves only queries whose `WHERE` clause implies its predicate. Write the predicate for the subset that the hot query reads.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The "my open tickets" endpoint runs `WHERE tenant_id = $1 AND status = \'open\' ORDER BY created_at DESC LIMIT 50`. The table has 40 million rows, and 2% are open. The only index is on `tenant_id`.',
    },
    {
      kind: 'p',
      text: 'For the largest tenant, the query reads 400,000 rows and sorts them. p99 is 2.4 s. The agent proposes six new single-column indexes. In the load test, insert p99 goes from 3 ms to 9 ms. You must select one index and state what it costs.',
    },
  ],
  segments: [
    {
      id: '07.5.s1',
      heading: 'Column order: equality, then sort, then range',
      blocks: [
        {
          kind: 'p',
          text: 'In a {{term:composite-index|composite index}}, follow the {{term:equality-sort-range|equality, sort, range}} rule. Put the columns with `=` first, then the `ORDER BY` column, then range columns. With `(tenant_id, status, created_at)`, the scan finds the first matching entry, reads in order, and stops after 50.',
        },
        { kind: 'diagram', diagramId: 'd07-esr-scan', caption: 'Step through the scan.' },
        {
          kind: 'p',
          text: 'A range column before the sort column forces a sort. A B-tree can scan backward, so one index serves `ASC` and `DESC`. Mixed directions, such as `a ASC, b DESC`, need an index with the same mixed order.',
        },
      ],
    },
    {
      id: '07.5.s2',
      heading: 'Partial index',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:partial-index|partial index}} holds entries only for rows that match its `WHERE` clause. `CREATE INDEX ON tickets (tenant_id, created_at) WHERE status = \'open\'` holds the 2% open rows. It is 50 times smaller, and writes to closed tickets do not touch it.',
        },
        { kind: 'diagram', diagramId: 'd07-partial-index', caption: 'Only open rows have an entry.' },
        {
          kind: 'p',
          text: 'The planner uses a partial index only when the query `WHERE` clause proves the index predicate. A partial unique index enforces a rule on a subset of rows. Example: `CREATE UNIQUE INDEX ON users (tenant_id, lower(email)) WHERE deleted_at IS NULL` lets a deleted user sign up again.',
        },
      ],
    },
    {
      id: '07.5.s3',
      heading: 'Covering index and index-only scan',
      blocks: [
        {
          kind: 'p',
          text: '`INCLUDE (title, priority)` adds payload columns to the leaf entries. If the index then holds every column of the query, it is a {{term:covering-index|covering index}}. The plan can use an {{term:index-only-scan|index-only scan}}. `INCLUDE` columns are not part of the search or of a uniqueness rule.',
        },
        { kind: 'diagram', diagramId: 'd07-index-only', caption: 'The heap fetch is skipped only for all-visible pages.' },
        {
          kind: 'p',
          text: 'An index-only scan must still check that each row is visible. When VACUUM has marked the table page all-visible, it skips the heap (09.4 explains VACUUM). Otherwise it does a {{term:heap-fetch|heap fetch}}. EXPLAIN shows `Heap Fetches: N`, and a large N means that the scan reads the heap anyway.',
        },
        {
          kind: 'ask',
          question: 'A table gets 2,000 updates per second spread over all pages. Will an index-only scan on it skip the heap?',
          answer:
            'Mostly not. Each update clears the all-visible flag of its page until the next VACUUM. With updates on all pages, most pages are not all-visible, and `Heap Fetches` stays high. Covering indexes pay off best on tables with few updates, or on recent pages that VACUUM keeps up with.',
        },
      ],
    },
    {
      id: '07.5.s4',
      heading: 'Write cost and size',
      blocks: [
        {
          kind: 'p',
          text: 'Each insert writes the table and every index. This is the {{term:index-write-cost|index write cost}}. An update of an indexed column writes new index entries. An update that changes no indexed column can be a {{term:hot-update|HOT update}} and skip all index writes, if the page has free space. A new index on that column removes the benefit.',
        },
        {
          kind: 'p',
          text: 'Each index adds WAL volume and uses cache memory. An index on `(a)` is usually redundant when `(a, b)` exists. `pg_stat_user_indexes.idx_scan = 0` over weeks marks an unused index. For size, a B-tree entry for one `bigint` key needs about 20 bytes plus fill space: about 22 MB per million rows.',
        },
        {
          kind: 'p',
          text: 'These sizes are for keys that are mostly unique. From PostgreSQL 13, B-tree deduplication stores a repeated key value once with a list of row pointers. So an index on a column with many repeats, such as `tenant_id`, can be 2 to 3 times smaller. Use the unique-key size as an upper bound, and check `pg_relation_size` after the build.',
        },
        {
          kind: 'table',
          head: ['Index', 'Bytes per entry', 'Size at 40 million rows', 'Index writes per insert'],
          rows: [
            ['`(id)` bigint, unique', 'about 22', 'about 0.9 GB', '1'],
            ['`(tenant_id, status, created_at)`, 24-byte key', 'about 40', 'about 1.6 GB', '1'],
            ['Same key, partial `WHERE status = \'open\'` (2%)', 'about 40', 'about 32 MB', '1 only for open rows'],
            ['Six single-column indexes', 'up to about 22 each', 'up to about 5.3 GB', '6'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A plain `CREATE INDEX` blocks inserts, updates, and deletes on the table until the build ends. On a live table, use {{term:create-index-concurrently}}. It takes longer, cannot run inside a transaction block, and leaves an {{term:invalid-index|invalid index}} if it fails. 23.4 teaches the full lock model of schema changes.',
        },
      ],
    },
  ],
  worked: {
    title: 'Design the index for "my open tickets"',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario: 40 million tickets, 2% open, a list of 50 per page with `id`, `title`, and `created_at`. The only index today is `(tenant_id)`.',
      },
    ],
    steps: [
      {
        text: 'Write the query shape: equality on `tenant_id` and `status`, sort on `created_at DESC`, `LIMIT 50`.',
        fade: 0,
      },
      {
        text: 'Order the columns: `tenant_id`, then `created_at`, with the status in the predicate. Equality first, then sort.',
        fade: 1,
      },
      {
        text: 'Decide partial or full: only 2% of rows are open, and the hot query reads only open rows. Select a partial index `WHERE status = \'open\'`.',
        fade: 1,
      },
      {
        text: 'Decide on `INCLUDE`: the list needs `id` and `title`. `INCLUDE (id, title)` allows an index-only scan. Check `Heap Fetches` on a production-size copy before you keep it.',
        fade: 0,
      },
      {
        text: 'Estimate the size: 0.8 million entries × about 40 bytes ≈ 32 MB. Writes: one extra index entry only for open tickets.',
        fade: 1,
      },
      {
        text: 'Write the migration with `CREATE INDEX CONCURRENTLY`, outside a transaction. Check for leftovers with `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid`.',
        fade: 0,
      },
      {
        text: 'State the evidence: EXPLAIN before (Sort of 400,000 rows) and after (Index Only Scan, 50 rows). Name an index to drop, and keep `(tenant_id)` only if a query still needs it.',
        fade: 2,
      },
    ],
    result:
      '`CREATE INDEX CONCURRENTLY tickets_open_list_idx ON tickets (tenant_id, created_at) INCLUDE (id, title) WHERE status = \'open\'`. About 32 MB, one write per open ticket, p99 from 2.4 s to a few milliseconds.',
  },
  failureModes: [
    {
      title: 'A plain CREATE INDEX on a busy table',
      symptom: 'For the 12 minutes of the index build, insert requests time out.',
      signals:
        '`pg_stat_activity` shows many inserts with `wait_event_type = \'Lock\'` and `wait_event = \'relation\'`, all waiting behind the `CREATE INDEX` session.',
      fix: 'Cancel the build. Run `CREATE INDEX CONCURRENTLY` outside a transaction. Find leftovers with `pg_index.indisvalid = false`, and drop them.',
    },
    {
      title: 'A partial index that a generic plan cannot use',
      symptom: 'A query is fast at first, then p99 rises on each long-lived connection.',
      signals:
        'The query uses `status = $2` in a named prepared statement. The first five runs are fast. Then the plan changes, and `EXPLAIN EXECUTE` shows another index or a sequential scan.',
      fix: 'Write the fixed value in the SQL text: `status = \'open\'`. It is a constant, not user input. A {{term:generic-plan|generic plan}} cannot prove that `$2` equals `\'open\'`.',
    },
    {
      title: 'Too many indexes',
      symptom: 'Insert p99 and WAL bytes per second rise after a migration.',
      signals: 'The migration added six indexes. After two weeks, four of them have `idx_scan = 0` in `pg_stat_user_indexes`.',
      fix: 'Drop the unused ones. Replace several single-column indexes with one composite index that serves the real query.',
    },
  ],
  drill: {
    id: '07.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote a design note and a migration for the ticket search API. Review the indexes against the target queries and the table facts. Mark each line with a defect.',
    artifact: {
      title: 'migrations/20261130_ticket_indexes.sql (agent output)',
      language: 'sql',
      lines: [
        '-- This file runs outside a transaction (runner option: transaction = false).',
        '-- Target query A, ticket list, 900 calls/s:',
        "--   SELECT id, title, created_at FROM tickets WHERE tenant_id = $1 AND status = 'open'",
        '--   ORDER BY created_at DESC LIMIT 50;',
        '-- Target query B, by assignee, 40 calls/s:',
        '--   SELECT id FROM tickets WHERE tenant_id = $1 AND assignee_id = $2;',
        '-- tickets: 40 million rows, 2% open, 3,000 tenants, live table with 600 inserts/s.',
        '-- Test copy (200k rows): query A shows Index Only Scan, Heap Fetches: 0.',
        '',
        'CREATE INDEX tickets_list_idx',
        '  ON tickets (created_at, tenant_id, status)',
        '  INCLUDE (id, title);',
        '',
        'CREATE INDEX CONCURRENTLY tickets_assignee_idx',
        '  ON tickets (tenant_id, assignee_id);',
        '',
        '-- Keep the old index for safety:',
        '-- tickets_tenant_idx ON tickets (tenant_id) is not dropped.',
      ],
    },
    defects: [
      {
        lines: [11],
        title: 'The leading column is the sort column',
        why: 'The index is sorted by time across all 3,000 tenants. The scan reads entries of every tenant and status, and filters them until it finds 50 matches. On the 200,000-row test copy this was fast; on 40 million rows it reads most of the index.',
        fix: "Use `(tenant_id, created_at) INCLUDE (id, title) WHERE status = 'open'`, or `(tenant_id, status, created_at)`. Equality columns first, then the sort column.",
      },
      {
        lines: [10],
        title: 'A plain CREATE INDEX on a live table',
        why: 'A plain build blocks inserts, updates, and deletes until it ends. On 40 million rows that takes minutes, and the 600 inserts per second wait and time out.',
        fix: 'Use `CREATE INDEX CONCURRENTLY`, as the second statement already does. Check for an invalid leftover after the build.',
      },
      {
        lines: [17, 18],
        title: 'A redundant index stays',
        why: 'The fixed list index and the assignee index start with `tenant_id`, so they serve every query that `(tenant_id)` served. The old index adds a write to each of the 600 inserts per second and uses cache memory for no reads. This is minor.',
        fix: 'After the new indexes are valid and in use, drop the old one with `DROP INDEX CONCURRENTLY tickets_tenant_idx`.',
      },
    ],
    decoys: [
      {
        lines: [12],
        why: 'Query A reads `id`, `title`, and `created_at`. `INCLUDE (id, title)` makes the index cover the query, and the note shows `Heap Fetches: 0`. The payload columns are correct.',
      },
      {
        lines: [14, 15],
        why: 'This build is concurrent, and line 1 says the file runs outside a transaction. Equality on both columns serves query B.',
      },
    ],
    explanation:
      'Check the column order against each target query, then the build method against the table size and write rate. Last, list the indexes that the change makes redundant. A test copy that is 200 times smaller hides a wrong column order.',
  },
  retrieval: [
    {
      id: '07.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill the "Index" section of a spec for an agent. The query is `SELECT id, amount_cents FROM payments WHERE merchant_id = $1 AND state = \'pending\' ORDER BY created_at LIMIT 100`. The table has 200 million rows, 0.5% pending, and 2,000 inserts per second. Fill these blanks: target query, index definition, expected plan node, size estimate, build method, index to drop.',
      modelAnswer: [
        'Target query: the pending list per merchant, oldest first, 100 rows.',
        "Index definition: `(merchant_id, created_at) INCLUDE (id, amount_cents) WHERE state = 'pending'`.",
        'Expected plan node: `Index Only Scan` with no `Sort` node, about 100 rows read. Accept a few heap fetches.',
        'Size estimate: 1 million entries × about 40 bytes ≈ 40 MB. One extra write only for pending rows.',
        'Build method: `CREATE INDEX CONCURRENTLY` outside a transaction, then check `pg_index.indisvalid`.',
        'Index to drop: `(merchant_id)` if the new index serves all its queries; prove it with `idx_scan` after a week.',
      ],
      rubric: [
        { id: 'r1', text: 'Equality column first, then the sort column.' },
        { id: 'r2', text: 'The index is partial on `state = \'pending\'`, or the answer explains why not.' },
        { id: 'r3', text: 'The expected plan has no `Sort` node and reads about 100 entries.' },
        { id: 'r4', text: 'The size estimate uses the pending row count, not the full table.' },
        { id: 'r5', text: 'The build is concurrent, outside a transaction, with an invalid-index check.' },
        { id: 'r6', text: 'The answer names an index to drop, or states that none is redundant.' },
      ],
      passCount: 4,
      explanation:
        'Each blank is a check that you run on the result. The plan node and the size give the agent a target that you can verify with EXPLAIN and `pg_relation_size`.',
    },
    {
      id: '07.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        '`orders` has 40 million rows and five B-tree indexes. Three have one 8-byte key each. Two have a three-column key of 24 bytes each. Estimate the total size of the five indexes in GB. Use about 22 bytes per entry for an 8-byte key and about 40 bytes for a 24-byte key.',
      unit: 'GB',
      answer: 5.8,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'One 8-byte index: 40 million × 22 bytes ≈ 880 MB. Three of them: about 2.6 GB.',
        'One 24-byte index: 40 million × 40 bytes ≈ 1.6 GB. Two of them: about 3.2 GB.',
        'Total: 2.6 + 3.2 ≈ 5.8 GB. Each insert also writes 5 index entries plus the heap row.',
      ],
      explanation:
        'Index size decides how much of the hot data fits in memory. The real size grows above the estimate after page splits and bloat, so check `pg_relation_size` too.',
    },
    {
      id: '07.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The query is `WHERE tenant_id = $1 AND status = \'open\' ORDER BY created_at DESC LIMIT 50`. Open rows are 2% of 40 million. Two other lists have the same shape with `status = \'pending\'` and `status = \'blocked\'`, each about 1% of rows. Which index do you select?',
      options: [
        {
          id: 'a',
          text: '`(tenant_id, status, created_at)`: one full index that serves all three status lists.',
          correct: true,
          why: 'One index serves every status with equality first and sort second. Its size, about 1.6 GB, is acceptable for three query shapes. Three partial indexes would add three write paths and three migrations.',
        },
        {
          id: 'b',
          text: 'A partial index `(tenant_id, created_at) WHERE status = \'open\'` only.',
          correct: false,
          why: 'It is the best fit for the open list, but the pending and blocked lists then have no good index.',
        },
        {
          id: 'c',
          text: 'Separate single-column indexes on `tenant_id`, `status`, and `created_at`.',
          correct: false,
          why: 'A bitmap combination loses the order, so every list needs a sort of all matches. Three indexes also cost three writes per insert.',
        },
        {
          id: 'd',
          text: '`(created_at, tenant_id, status)`, because every query sorts by `created_at`.',
          correct: false,
          why: 'The leading sort column makes the scan read rows of all tenants. Equality columns must come first.',
        },
      ],
      explanation:
        'A partial index wins for one hot subset. When several subsets of the same shape are hot, one full composite index with the status column after the tenant is simpler.',
    },
    {
      id: '07.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'EXPLAIN shows `Index Only Scan using tickets_open_list_idx ... Heap Fetches: 47` for a query that returns 50 rows. The table gets many updates, and autovacuum has not run on it for 6 hours. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'The scan reads the heap for most entries, because few pages are marked all-visible. It costs about as much as an index scan.',
          correct: true,
          why: 'An index-only scan checks the visibility map. Pages changed since the last VACUUM are not all-visible, so each entry on them needs a heap fetch.',
        },
        {
          id: 'b',
          text: 'The index is corrupt and must be rebuilt.',
          correct: false,
          why: 'Heap fetches are normal behavior for pages that VACUUM has not processed. Nothing is broken.',
        },
        {
          id: 'c',
          text: 'The `INCLUDE` columns are missing, so the plan reads the heap for them.',
          correct: false,
          why: 'If a column were missing, the planner would select an `Index Scan`, not an `Index Only Scan`. Heap fetches are visibility checks.',
        },
      ],
      explanation:
        'A covering index needs a VACUUM that keeps up. On a table with heavy updates, check `Heap Fetches` and the autovacuum settings before you claim an index-only scan.',
    },
    {
      id: '07.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A `CREATE UNIQUE INDEX CONCURRENTLY` fails after 40 minutes with a unique violation. What is the state of the database, and what do you do?',
      options: [
        {
          id: 'a',
          text: 'An invalid index stays. Writes still update it, but no query uses it. Fix the duplicate data, drop the invalid index, and build again.',
          correct: true,
          why: 'A failed concurrent build does not roll back the catalog entry. `pg_index.indisvalid` is false, and the leftover costs write time until you drop it. A unique leftover can also reject new duplicate writes.',
        },
        {
          id: 'b',
          text: 'Nothing stays. The build rolls back like a transaction.',
          correct: false,
          why: 'A concurrent build runs outside a transaction block in several steps. A failure leaves the partly built index.',
        },
        {
          id: 'c',
          text: 'The index is valid but incomplete, and queries can return wrong rows.',
          correct: false,
          why: 'The planner never uses an invalid index, so queries stay correct. The cost is the extra write work.',
        },
      ],
      explanation:
        'Every migration with `CONCURRENTLY` needs a check for invalid indexes, in the migration or in monitoring.',
    },
  ],
  checklist: [
    'The column order follows equality, then sort, then range, for the target query.',
    'Each new index names the query that it serves, with EXPLAIN before and after.',
    'Each partial index predicate matches a literal in the query text, not a parameter.',
    'A migration on a large live table uses `CREATE INDEX CONCURRENTLY` outside a transaction, with an invalid-index check.',
    'The change states the write cost: indexes per table, size, and redundant or unused indexes to drop.',
  ],
  glossary: [
    'composite-index',
    'equality-sort-range',
    'partial-index',
    'covering-index',
    'index-only-scan',
    'heap-fetch',
    'hot-update',
    'index-write-cost',
    'create-index-concurrently',
    'invalid-index',
    'generic-plan',
  ],
};
