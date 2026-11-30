import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'offset-pagination',
    term: 'Offset pagination',
    definition:
      'Paging with `LIMIT n OFFSET k`. The database finds and discards `k` rows, then returns `n`. The cost grows with the page number, and concurrent inserts or deletes shift the rows between pages.',
  },
  {
    id: 'keyset-pagination',
    term: 'Keyset pagination',
    definition:
      'Paging that continues after the sort values of the last row that the client received, for example `WHERE (created_at, id) < ($1, $2)`. Each page costs the same, and inserts do not shift the pages.',
  },
  {
    id: 'pagination-cursor',
    term: 'Cursor (pagination)',
    definition:
      'A token that the server returns with a page and that the client sends back to get the next page. In keyset pagination, it holds the sort values of the last row.',
  },
  {
    id: 'opaque-cursor',
    term: 'Opaque cursor',
    definition:
      'A cursor that clients must not build, parse, or change. The contract defines it only as a string, so the server can change its content and format without a breaking change.',
  },
  {
    id: 'sort-tiebreaker',
    term: 'Tiebreaker (sort)',
    definition:
      'A unique column, such as `id`, added at the end of an `ORDER BY`. It gives rows with equal sort values a fixed order, so no row falls between two pages.',
  },
  {
    id: 'total-order',
    term: 'Total order',
    definition:
      'An order in which no two rows are equal. A sort is a total order when its last column is unique. Keyset pagination needs a total order.',
  },
  {
    id: 'page-size-limit',
    term: 'Page size limit',
    definition:
      'The largest page that the server returns, for example 200 items. The server clamps a larger requested size to this value, so one request cannot read an unbounded number of rows.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-4-offset-scan',
    title: 'A deep offset page reads every skipped row',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Partner sync', sub: 'page 15,000', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'orders, 2 M rows', col: 2, row: 0 },
      { id: 'skip', kind: 'note', label: 'skip 1,499,900', sub: 'read, then discard', col: 1, row: 1 },
      { id: 'ret', kind: 'note', label: 'return 100', sub: 'the page', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'svc', kind: 'sync', label: '?offset=' },
      { id: 'sql', from: 'svc', to: 'db', kind: 'sync', label: 'OFFSET 1499900' },
      { id: 'l1', from: 'db', to: 'skip', kind: 'link', label: 'reads' },
      { id: 'l2', from: 'db', to: 'ret', kind: 'link', label: 'returns' },
    ],
  },
  {
    id: 'd06-4-offset-shift',
    title: 'Offset pages shift when rows arrive',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Partner sync', sub: 'newest first', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'orders', sub: 'newest first', col: 2, row: 0 },
      { id: 'co', kind: 'service', label: 'Checkout', sub: '30 inserts/s', col: 2, row: 1 },
      { id: 'p1', kind: 'note', label: 'Page 1', sub: 'rows 1–100', col: 0, row: 1 },
      { id: 'p2', kind: 'note', label: 'Page 2', sub: '3 rows repeat', col: 0, row: 2 },
      { id: 'del', kind: 'note', label: 'Delete case', sub: '1 row skipped', col: 1, row: 2 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'db', kind: 'sync', label: 'LIMIT 100' },
      { id: 'r', from: 'db', to: 'cl', kind: 'reply', label: '100 rows', labelSide: 'b' },
      { id: 'ins', from: 'co', to: 'db', kind: 'sync', label: 'INSERT ×3' },
    ],
    steps: [
      {
        caption: 'The partner reads page 1 with `OFFSET 0 LIMIT 100`. It gets rows 1 to 100.',
        active: ['cl', 'db', 'q', 'r', 'p1'],
        packet: 'r',
      },
      {
        caption: 'Three new orders arrive. In newest-first order they go to the top, so every old row moves down three positions.',
        active: ['co', 'db', 'ins'],
        packet: 'ins',
      },
      {
        caption: 'The partner reads page 2 with `OFFSET 100`. The first three rows are the last three rows of page 1.',
        active: ['cl', 'db', 'q', 'r', 'p2'],
        packet: 'r',
        failed: ['p2'],
      },
      {
        caption: 'A delete does the opposite. The rows move up one position, and the next page skips one row that the client never sees.',
        active: ['db', 'del'],
        failed: ['del'],
      },
    ],
  },
  {
    id: 'd06-4-keyset',
    title: 'Keyset pages continue after the last row',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Partner sync', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', sub: 'decodes cursor', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'index (t, id)', col: 2, row: 0 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'svc', kind: 'sync', label: '?cursor=' },
      { id: 'sql', from: 'svc', to: 'db', kind: 'sync', label: 'WHERE (t,id) <' },
      { id: 'rows', from: 'db', to: 'svc', kind: 'reply', label: '101 rows', labelSide: 'b' },
      { id: 'next', from: 'svc', to: 'cl', kind: 'reply', label: 'next_cursor', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The first request has no cursor. The service asks for `LIMIT 101`, one row more than the page of 100.',
        active: ['cl', 'svc', 'db', 'q', 'sql'],
        packet: 'sql',
      },
      {
        caption: 'The database returns 101 rows. The extra row proves that a next page exists. The service drops it.',
        active: ['db', 'svc', 'rows'],
        packet: 'rows',
      },
      {
        caption: 'The service encodes `(created_at, id)` of row 100 as `next_cursor` and returns the page.',
        active: ['svc', 'cl', 'next'],
        packet: 'next',
      },
      {
        caption: 'The next request sends the cursor. The index finds the position at once, so page 15,000 costs the same as page 1.',
        active: ['cl', 'svc', 'db', 'q', 'sql'],
        packet: 'q',
      },
      {
        caption: 'New rows do not shift the pages, because the position is a value, not a count. A page with fewer than 101 rows has no `next_cursor`.',
        active: ['svc', 'cl', 'next'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.4',
  title: 'Pagination: offset and cursor',
  minutes: 25,
  objectives: [
    'Predict the defect of offset pagination under concurrent inserts. Select a cursor design.',
    'Estimate the rows that the database reads for a deep offset page and for a full sync.',
    'Find a cursor defect: a sort key that is not unique, or an old cursor with a new filter.',
  ],
  pretest: [
    {
      id: '06.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client pages through orders, newest first, with `limit=100&offset=N`. After it reads page 1, three new orders arrive. What does page 2 (`offset=100`) contain?',
      options: [
        {
          id: 'a',
          text: 'Its first three rows are the last three rows of page 1.',
          correct: true,
          why: 'The new rows take positions 1 to 3. Every old row moves down three positions, so offset 100 now starts three rows earlier in the old list.',
        },
        {
          id: 'b',
          text: 'Rows 101 to 200 of the original list, with no change.',
          correct: false,
          why: 'An offset is a count from the top of the current result, not a fixed position. The top changed.',
        },
        {
          id: 'c',
          text: 'The three new orders, then 97 old rows.',
          correct: false,
          why: 'The new orders are at the top, inside the first 100 positions. Page 2 starts after them.',
        },
        {
          id: 'd',
          text: 'The database returns an error, because the table changed.',
          correct: false,
          why: 'Each page is a separate query on the current data. Nothing detects a change between pages.',
        },
      ],
      explanation: 'Offset counts positions. Inserts above the position move rows into the next page, so the client sees duplicates.',
    },
    {
      id: '06.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A table has an index on `created_at`. A query runs `ORDER BY created_at DESC LIMIT 100 OFFSET 1499900`. About how much work does the database do?',
      options: [
        {
          id: 'a',
          text: 'It steps over about 1.5 million index entries and rows, then returns 100.',
          correct: true,
          why: 'The index gives the order, but it cannot jump to a position number. The executor reads each skipped row and discards it.',
        },
        {
          id: 'b',
          text: 'It reads 100 rows, because the index jumps to the offset.',
          correct: false,
          why: 'A B-tree index finds values, not positions. To reach position 1,499,900, the scan must count every entry before it.',
        },
        {
          id: 'c',
          text: 'It sorts the full table, then returns 100.',
          correct: false,
          why: 'With the index, no sort is needed. The cost is the walk over the skipped entries.',
        },
        {
          id: 'd',
          text: 'It reads 100 rows from the end of the index.',
          correct: false,
          why: 'The offset counts from the start of the requested order. It does not read from the far end.',
        },
      ],
      explanation:
        'The cost of an offset page grows with the offset. An index removes the sort, not the skip.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A partner syncs 2 million orders with `?offset=N&limit=100`, newest first. New orders arrive at 30 per second. The partner finds 0.4% duplicate orders and some missing orders.',
    },
    {
      kind: 'p',
      text: 'At page 1, the p99 latency is 40 ms. At page 15,000, it is 4.2 s, and database CPU rises each night during the sync. The partner asks for a higher timeout.',
    },
  ],
  segments: [
    {
      id: '06.4.s1',
      heading: 'How offset works',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:offset-pagination|offset pagination}}, the database finds and discards `offset` rows, then returns `limit` rows. The cost grows with the page number. Page 15,000 at 100 rows per page steps over about 1.5 million rows.',
        },
        { kind: 'diagram', diagramId: 'd06-4-offset-scan', caption: 'The page is 100 rows. The work is 1.5 million rows.' },
        {
          kind: 'p',
          text: 'An index on the sort column does not remove this cost. The index gives the order, but the database still steps over each skipped entry. Lesson 07.4 teaches indexes.',
        },
      ],
    },
    {
      id: '06.4.s2',
      heading: 'Offset under concurrent writes',
      blocks: [
        {
          kind: 'p',
          text: 'Each page is a new query on the current data. In newest-first order, an insert moves the rows down, so the next page repeats a row. A delete moves the rows up, so the next page skips a row.',
        },
        { kind: 'diagram', diagramId: 'd06-4-offset-shift', caption: 'Step through page 1, three inserts, and page 2.' },
        {
          kind: 'ask',
          question: 'The partner can remove duplicates by order ID. Why can it not repair the missing orders the same way?',
          answer:
            'A duplicate is visible: the same ID arrives twice. A skipped row never arrives, so the client has nothing to detect. Only a full reconciliation of counts or IDs finds it.',
        },
      ],
    },
    {
      id: '06.4.s3',
      heading: 'Keyset cursor',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:keyset-pagination|keyset pagination}}, the {{term:pagination-cursor|cursor}} holds the sort values of the last row. The next query continues after these values. The position is a value, not a count, so inserts do not shift the pages.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'keyset page query (PostgreSQL)',
            language: 'sql',
            lines: [
              'SELECT id, status, total_cents, created_at',
              '  FROM orders',
              ' WHERE account_id = $1',
              '   AND (created_at, id) < ($2, $3)   -- values from the cursor',
              ' ORDER BY created_at DESC, id DESC',
              ' LIMIT $4 + 1;                        -- one extra row: is there a next page?',
            ],
          },
        },
        {
          kind: 'p',
          text: 'The `id` column is the {{term:sort-tiebreaker|tiebreaker}}. It makes the sort a {{term:total-order|total order}}, so rows with the same `created_at` cannot fall between two pages. With an index on `(account_id, created_at, id)`, each page costs the same. Lesson 07.5 teaches this index.',
        },
        { kind: 'diagram', diagramId: 'd06-4-keyset', caption: 'Step through two keyset pages.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A transaction can commit after the cursor has passed its `created_at` value. A sync that must see every row re-reads a short overlap, for example the last 5 s, and drops duplicates by `id`.',
        },
      ],
    },
    {
      id: '06.4.s4',
      heading: 'The cursor contract',
      blocks: [
        {
          kind: 'p',
          text: 'The contract makes the cursor an {{term:opaque-cursor|opaque cursor}}: clients do not build or parse it. The server can then change the format, for example add a version field, without a breaking change.',
        },
        {
          kind: 'table',
          head: ['Contract rule', 'Defect when the rule is absent'],
          rows: [
            ['The cursor is opaque', 'Clients build cursors from dates, and a format change breaks them'],
            ['The cursor binds the filter and the sort', 'An old cursor with a new filter starts at a wrong position'],
            ['A filter mismatch returns 400', 'The client gets duplicates or gaps with no error'],
            ['The server clamps the page size to a max', '`limit=100000` reads 100,000 rows in one request'],
            ['`next_cursor` is null or absent on the last page', 'Clients loop, or stop at an empty page they did not expect'],
            ['No total count by default', 'Each page runs a count over all matching rows'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:page-size-limit|page size limit}} protects the database from one large request. The trade-off of a cursor: a client cannot jump to page N. For a sync or an infinite list, this does not matter.',
        },
      ],
    },
  ],
  worked: {
    title: 'Convert the partner sync to a keyset cursor',
    problem: [
      {
        kind: 'p',
        text: 'Convert the partner sync endpoint `GET /v1/orders?status=paid` from offset to a keyset cursor. The table has 2 million paid orders and 30 inserts per second. Rows from a bulk import share one `created_at` value.',
      },
    ],
    steps: [
      {
        text: 'Select the sort order: oldest first, `created_at ASC`. New orders then land at the end, and the last pages of the sync read them.',
        fade: 0,
      },
      {
        text: 'Add a unique tiebreaker: `ORDER BY created_at, id`. Rows from the bulk import now have a fixed order.',
        fade: 1,
      },
      {
        text: 'Define the cursor content: a version, the last `created_at` with microseconds, the last `id`, and a filter hash. Encode it as base64url. A JavaScript `Date` drops microseconds, so keep the timestamp as text.',
        fade: 1,
      },
      {
        text: 'Write the predicate: `WHERE status = $1 AND (created_at, id) > ($2, $3) ORDER BY created_at, id LIMIT $4 + 1`.',
        fade: 2,
      },
      {
        text: 'Set the page size: default 100, max 500. The server clamps a larger value to 500.',
        fade: 0,
      },
      {
        text: 'Write the acceptance check: given 2 million orders and 30 inserts/s during the sync, each order ID arrives exactly once. The p99 per page is below 100 ms on the first and the last page.',
        fade: 2,
      },
    ],
    result:
      'The sync reads about 2 million rows instead of about 2 × 10¹⁰ row entries. No row repeats or disappears, and the last page costs the same as the first.',
  },
  failureModes: [
    {
      title: 'Deep offset latency',
      symptom: 'Latency grows with the page number. Late pages time out, and the database slows down for all users during the sync.',
      signals:
        'The p99 grows in a straight line with the page number. The slow-query log shows `duration: 4100.512 ms  statement: SELECT ... LIMIT 100 OFFSET 1499900`. Database CPU rises during the partner sync.',
      fix: 'Change to a keyset cursor. As a temporary stop, cap the max offset and return 400 above it.',
    },
    {
      title: 'Sort key that is not unique',
      symptom: 'Some rows never arrive at the client, although no row was deleted.',
      signals:
        'A reconciliation shows missing rows grouped at bulk-import timestamps. All missing rows share a `created_at` value with the last row of a page.',
      fix: 'Add `id` as the tiebreaker in the `ORDER BY` and in the cursor. Compare both values in the predicate.',
    },
    {
      title: 'Old cursor with a new filter',
      symptom: 'The client changes `status=` and keeps the cursor. The page starts at a wrong position.',
      signals:
        'Duplicates or gaps appear only after a filter change. The access log shows the same cursor value with two different `status` parameters.',
      fix: 'The cursor includes a hash of the filter. The server returns 400 with type `cursor-filter-mismatch` on a mismatch.',
    },
  ],
  drill: {
    id: '06.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent replaced offset paging with a cursor for the order list. Review the handler. Mark each line that has a defect.',
    artifact: {
      title: 'orders/list.ts (agent output, PR #845)',
      language: 'ts',
      lines: [
        "import type { Request, Response } from 'express';",
        "import { pool } from './db';",
        "import { problem } from './errors';",
        '',
        'type Cursor = { createdAt: string };',
        '',
        "const encode = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString('base64url');",
        'const decode = (s: string): Cursor | null => {',
        "  try { return JSON.parse(Buffer.from(s, 'base64url').toString()); } catch { return null; }",
        '};',
        '',
        'export async function listOrders(req: Request, res: Response) {',
        '  const limit = Number(req.query.limit ?? 50);',
        '  const cursor = req.query.cursor ? decode(String(req.query.cursor)) : null;',
        "  if (req.query.cursor && !cursor) return problem(res, 400, 'invalid-cursor');",
        '',
        '  const { rows } = await pool.query(',
        '    `SELECT id, status, total_cents, created_at::text AS created_at',
        '       FROM orders',
        '      WHERE account_id = $1',
        '        AND ($2::timestamptz IS NULL OR created_at < $2::timestamptz)',
        '      ORDER BY created_at DESC',
        '      LIMIT $3`,',
        '    [req.accountId, cursor?.createdAt ?? null, limit + 1],',
        '  );',
        '',
        '  const hasMore = rows.length > limit;',
        '  const items = hasMore ? rows.slice(0, limit) : rows;',
        '  const last = items[items.length - 1];',
        '  res.json({',
        '    items,',
        '    next_cursor: hasMore ? encode({ createdAt: last.created_at }) : null,',
        '  });',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 21, 22],
        title: 'No tiebreaker: the sort is not a total order',
        why: 'Orders from one bulk import or one batch share a `created_at`. If a page ends inside such a group, `created_at < $2` skips the rest of the group. The client never sees those orders, and nothing reports an error.',
        fix: 'Put `id` in the cursor. Use `(created_at, id) < ($2, $3)` and `ORDER BY created_at DESC, id DESC`, with an index on `(account_id, created_at, id)`.',
      },
      {
        lines: [13],
        title: 'Page size has no max',
        why: '`limit=100000` is accepted, so one request reads and serializes 100,000 rows. `limit=abc` gives `NaN`, and the query fails with a 500.',
        fix: 'Parse and clamp: an integer from 1 to 200, default 50. Return 400 for a value that is not a number.',
      },
    ],
    decoys: [
      {
        lines: [7, 9],
        why: 'The cursor is base64url JSON, not encrypted. A client can read or change it, but the query still filters by the account of the caller. A changed cursor only moves the position inside the own data of the caller. At worst, a bad value fails the cast and returns an error to that caller.',
      },
      {
        lines: [27, 28],
        why: 'Fetching `limit + 1` rows and dropping the extra row is the correct way to know if a next page exists, with no count query.',
      },
    ],
    explanation:
      'The cursor removes the offset cost and the insert shift, so the change looks complete. The missing tiebreaker loses rows only when timestamps repeat, which a test with distinct timestamps never shows. The page size is the second unbounded input.',
  },
  retrieval: [
    {
      id: '06.4.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A partner syncs 2,000,000 rows with offset pagination at 100 rows per page. Each page reads the skipped rows plus its own rows. Estimate the total number of row entries that the database reads for the full sync.',
      unit: 'row entries',
      answer: 20000000000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Pages: 2,000,000 ÷ 100 = 20,000. Page k reads about k × 100 rows.',
        'The sum over all pages is about 100 × 20,000² ÷ 2 = 2 × 10¹⁰. The same result: N² ÷ (2 × limit) = (2 × 10⁶)² ÷ 200.',
        'Page 15,000 alone steps over about 1.5 million rows. A keyset sync reads about 2 × 10⁶ rows in total, 10,000 times less.',
      ],
      explanation:
        'The total cost of an offset sync grows with the square of the row count. A keyset cursor makes it grow in a straight line.',
    },
    {
      id: '06.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'An internal admin table lists 5,000 support tickets. Staff need page numbers and "jump to page 40". Writes are rare. Which pagination do you approve?',
      options: [
        {
          id: 'a',
          text: 'Offset pagination with a max page size of 100.',
          correct: true,
          why: 'At 5,000 rows, the deepest page skips about 4,900 rows, which takes milliseconds. Page jumps need offset. Rare writes make shifted pages rare and harmless here.',
        },
        {
          id: 'b',
          text: 'A keyset cursor, because offset is always a defect.',
          correct: false,
          why: 'A cursor cannot jump to page 40, which the staff need. The offset costs are small at this size.',
        },
        {
          id: 'c',
          text: 'Return all 5,000 rows in one response.',
          correct: false,
          why: 'It works today, but the table grows with no bound. A page size limit costs nothing now and prevents that.',
        },
        {
          id: 'd',
          text: 'A keyset cursor plus a total count on every page.',
          correct: false,
          why: 'It adds a count query to each page and still cannot jump to a page number.',
        },
      ],
      explanation:
        'Offset is a defect for large tables, syncs, and data that changes during paging. For a small, stable table with page jumps, it is the correct trade-off. Write the size limit and the reason in the decision note.',
    },
    {
      id: '06.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A cursor holds only `created_at`. The query is `WHERE created_at < $1 ORDER BY created_at DESC LIMIT 100`. A bulk import inserted 250 orders with the same `created_at`. Page 3 ends at the 30th order of that group. What happens on page 4?',
      options: [
        {
          id: 'a',
          text: 'Page 4 starts after the whole group. The other 220 orders of the group never arrive.',
          correct: true,
          why: 'The predicate is strictly less than the timestamp of the group. Every row with that timestamp is excluded, including the 220 that the client has not seen.',
        },
        {
          id: 'b',
          text: 'Page 4 starts with order 31 of the group.',
          correct: false,
          why: 'The cursor has no value that marks a position inside the group. Only a tiebreaker such as `id` can do that.',
        },
        {
          id: 'c',
          text: 'Page 4 repeats the 30 orders of the group.',
          correct: false,
          why: 'That would happen with `<=`. With `<`, the group is skipped, not repeated.',
        },
        {
          id: 'd',
          text: 'The order inside the group is random, so the pages are correct on average.',
          correct: false,
          why: 'Rows are lost, not reordered. No average makes a lost row appear.',
        },
      ],
      explanation:
        'Without a total order, a keyset cursor loses or repeats rows at equal sort values. Add a unique tiebreaker to the sort, the cursor, and the predicate.',
    },
    {
      id: '06.4.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A client reads two pages with `?status=paid`, then sends the third request with `?status=refunded` and the same cursor. What must the contract say?',
      options: [
        {
          id: 'a',
          text: 'The server returns 400 with type `cursor-filter-mismatch`. The cursor binds the filter that made it.',
          correct: true,
          why: 'The cursor marks a position in the paid list. In the refunded list, the position means nothing, so the page would start at a wrong place.',
        },
        {
          id: 'b',
          text: 'The server applies the new filter from the cursor position.',
          correct: false,
          why: 'The client gets a page that starts at an arbitrary point in the refunded list, and earlier refunded orders are missing with no error.',
        },
        {
          id: 'c',
          text: 'The server ignores the cursor and returns page 1.',
          correct: false,
          why: 'A client in a loop then reads page 1 again and again, or merges unrelated pages. The error must be explicit.',
        },
        {
          id: 'd',
          text: 'Nothing. Clients are responsible for their own cursors.',
          correct: false,
          why: 'An opaque cursor gives the client no way to check what it contains. The server made the cursor, so the server must check it.',
        },
      ],
      explanation:
        'Put a hash of the filter and the sort in the cursor. On a mismatch, the server rejects the request instead of returning a wrong page.',
    },
    {
      id: '06.4.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review this keyset page query and its handler. Mark each line that has a defect. If you find no defect, approve it.',
      artifact: {
        title: 'tickets/list.ts (agent output)',
        language: 'ts',
        lines: [
          'const MAX = 200;',
          "const size = Math.min(Math.max(parseInt(String(req.query.limit ?? '50'), 10) || 50, 1), MAX);",
          "const status = typeof req.query.status === 'string' ? req.query.status : null;",
          "const f = filterHash({ status, sort: 'created_at_desc' });",
          'const c = req.query.cursor ? decodeCursor(String(req.query.cursor)) : null; // base64url JSON, null if invalid',
          "if (req.query.cursor && (!c || c.f !== f)) return problem(res, 400, 'cursor-filter-mismatch');",
          '',
          'const { rows } = await pool.query(',
          '  `SELECT id, subject, status, created_at::text AS created_at FROM tickets',
          '    WHERE team_id = $1 AND ($2::text IS NULL OR status = $2::text)',
          '      AND ($3::timestamptz IS NULL OR (created_at, id) < ($3::timestamptz, $4::uuid))',
          '    ORDER BY created_at DESC, id DESC LIMIT $5`,',
          '  [req.teamId, status, c?.t ?? null, c?.id ?? null, size + 1],',
          ');',
          'const page = rows.slice(0, size);',
          'const last = page.at(-1);',
          'const next = rows.length > size ? encodeCursor({ t: last.created_at, id: last.id, f }) : null;',
          'res.json({ items: page, next_cursor: next }); // no total count',
        ],
      },
      defects: [],
      explanation:
        'Approve. The page size is parsed and clamped to 1–200. The cursor binds the filter, and a mismatch returns 400. The sort ends with the unique `id`, and the predicate compares both values. Line 18 has no total count, which is a deliberate rule. Line 5 is a readable cursor, but the query still filters by the team of the caller.',
    },
    {
      id: '06.4.r6',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the server steps for one keyset page request in order.',
      items: [
        { id: 'a', text: 'Check the input: clamp the page size, decode the cursor, and return 400 if its filter hash does not match.' },
        { id: 'b', text: 'Run the query with the keyset predicate and `LIMIT size + 1`.' },
        { id: 'c', text: 'If the query returned more than `size` rows, drop the extra row.' },
        { id: 'd', text: 'Encode the sort values of the last row of the page as `next_cursor`.' },
        { id: 'e', text: 'Return the items and `next_cursor`, or no cursor on the last page.' },
      ],
      explanation:
        'Check and bound the input first, then query. Drop the extra row before you build the cursor, so the cursor holds the last row that the client receives.',
    },
  ],
  checklist: [
    'The sort order is total: it ends with a unique column, and the cursor and the predicate use that column.',
    'Clients cannot build or change the cursor format. The contract calls it an opaque string.',
    'The cursor binds the filter and the sort. A mismatch returns 400.',
    'The server sets a max page size and clamps larger values. A value that is not a number returns 400 or uses the default.',
    'No total count by default, or the count has a stated cost limit.',
    'Offset is accepted only for small, stable data with a stated size limit and a reason.',
  ],
  glossary: [
    'offset-pagination',
    'keyset-pagination',
    'pagination-cursor',
    'opaque-cursor',
    'sort-tiebreaker',
    'total-order',
    'page-size-limit',
  ],
};
