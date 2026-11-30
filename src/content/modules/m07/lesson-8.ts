import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'n-plus-one-query',
    term: 'N+1 queries',
    definition:
      'A pattern where code runs one query for a list, then one more query for each of the N rows. The query count grows with the data, not with traffic.',
  },
  {
    id: 'lazy-loading',
    term: 'Lazy loading',
    definition:
      'An ORM behavior that runs a query for a relation only when the code first reads it. Inside a loop, it creates N+1 queries with no visible query call.',
  },
  {
    id: 'eager-loading',
    term: 'Eager loading',
    definition:
      'An ORM option, such as `include` or `with`, that loads a relation together with the parent rows, with a join or one extra batched query.',
  },
  {
    id: 'batched-query',
    term: 'Batched query',
    definition:
      'One query that loads the children of many parents at once, such as `WHERE order_id = ANY($1)` with an array of parent IDs.',
  },
  {
    id: 'unbounded-result-set',
    term: 'Unbounded result set',
    definition:
      'A query with no `LIMIT`, or with a limit that the client controls without a maximum. Its size, memory, and latency grow with the largest tenant.',
  },
  {
    id: 'row-explosion',
    term: 'Row explosion',
    definition:
      'The row growth when one query joins two one-to-many relations of the same parent. Each parent returns a × b rows, one for each pair of children.',
  },
  {
    id: 'query-count-assertion',
    term: 'Query count assertion',
    definition:
      'A test that counts the SQL statements one request sends and fails when the count changes. It catches N+1 regressions before production.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-n-plus-one',
    title: 'One request, 2,001 round trips',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'service', label: 'orders handler', sub: 'loop with await', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'same zone', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: '1 + 200 + 1,800', sub: 'queries', col: 1, row: 1 },
    ],
    edges: [{ id: 'q', from: 'h', to: 'db', kind: 'sync', label: '~0.8 ms each' }],
    steps: [
      {
        caption: 'Query 1 reads the 200 orders of the customer.',
        active: ['h', 'q', 'db'],
        packet: 'q',
      },
      {
        caption: 'The loop reads the items of order 1. The handler waits for the reply before the next query.',
        active: ['h', 'q', 'db'],
        packet: 'q',
      },
      {
        caption: 'Order 2, order 3, and so on: 200 item queries, one after the other.',
        active: ['h', 'q', 'db'],
        packet: 'q',
      },
      {
        caption: 'An inner loop reads the product of each of 1,800 items: 1,800 more queries.',
        active: ['h', 'q', 'db', 'n'],
        packet: 'q',
      },
      {
        caption: 'Total: 2,001 round trips × about 0.8 ms ≈ 1.6 s, even though each query is fast.',
        active: ['n'],
        failed: ['q'],
      },
    ],
  },
  {
    id: 'd07-batched-load',
    title: 'Three queries, whatever the size of N',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'h', kind: 'service', label: 'orders handler', col: 0, row: 1 },
      { id: 'o', kind: 'datastore', label: 'orders', sub: 'LIMIT 50', col: 2, row: 0 },
      { id: 'i', kind: 'datastore', label: 'order_items', sub: 'by order IDs', col: 2, row: 1 },
      { id: 'p', kind: 'datastore', label: 'products', sub: 'by product IDs', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'h', to: 'o', kind: 'sync', label: '1 query' },
      { id: 'e2', from: 'h', to: 'i', kind: 'sync', label: '= ANY($1)' },
      { id: 'e3', from: 'h', to: 'p', kind: 'sync', label: '= ANY($1)' },
    ],
  },
  {
    id: 'd07-fanout-pool',
    title: 'Promise.all over 200 queries drains the pool',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'service', label: 'list handler', sub: 'Promise.all x200', col: 0, row: 0 },
      { id: 'pl', kind: 'process', label: 'pool (10)', sub: 'all busy', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 0 },
      { id: 'oe', kind: 'service', label: 'other endpoints', col: 0, row: 1 },
      { id: 'q', kind: 'queue', label: '190 waiting', sub: 'pool queue', col: 1, row: 1 },
    ],
    edges: [
      { id: 'f', from: 'h', to: 'pl', kind: 'sync', label: '200 at once' },
      { id: 'd', from: 'pl', to: 'db', kind: 'sync', label: '10 at a time' },
      { id: 'w', from: 'oe', to: 'q', kind: 'sync', label: 'acquire' },
      { id: 'l', from: 'q', to: 'pl', kind: 'link' },
    ],
    failures: ['w'],
  },
];

export const lesson: Lesson = {
  id: '07.8',
  title: 'N+1 queries and ORM pitfalls',
  minutes: 22,
  objectives: [
    'Find N+1 queries and unbounded result sets in agent-written data-access code.',
    'Estimate the latency and the pool use of an N+1 loop from the round-trip time and N.',
    'Select a fix: one join, one batched query with `= ANY($1)`, or a bounded page.',
  ],
  pretest: [
    {
      id: '07.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A list handler runs one query for the orders of a customer, then one query per order for its items. Each query takes 0.05 ms in the database. Small customers see 20 ms. What do the largest customers see?',
      options: [
        {
          id: 'a',
          text: 'Much higher latency: the number of round trips grows with the number of orders of the customer.',
          correct: true,
          why: 'Each query costs a network round trip, about 0.5 to 1 ms in one zone. A customer with 2,000 orders pays about 2,000 round trips.',
        },
        {
          id: 'b',
          text: 'About the same, because each query is fast.',
          correct: false,
          why: 'The execution time is small, but the round trip is paid per query. The count of queries, not their speed, decides the latency.',
        },
        {
          id: 'c',
          text: 'About the same, because the database caches the repeated query.',
          correct: false,
          why: 'PostgreSQL does not cache query results. Each query runs and each round trip happens.',
        },
      ],
      explanation:
        'N+1 latency follows the data size of the caller. Load tests with small test customers do not show it.',
    },
    {
      id: '07.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent replaces the loop with `await Promise.all(orders.map((o) => loadItems(o.id)))` for 200 orders. The pool has `max: 10`. What happens to other endpoints of the same instance while this request runs?',
      options: [
        {
          id: 'a',
          text: 'They wait for a connection: the 200 queries take all 10 connections and fill the pool queue.',
          correct: true,
          why: 'All 200 acquire calls start at once. Ten run, and 190 wait in the pool queue before any other request.',
        },
        {
          id: 'b',
          text: 'Nothing changes for them. The list request is only faster.',
          correct: false,
          why: 'The pool is shared by all handlers of the instance. One request now holds all its connections.',
        },
        {
          id: 'c',
          text: 'The database rejects the extra queries.',
          correct: false,
          why: 'The pool limits the connections to 10, so the database sees 10. The queue is in the service.',
        },
      ],
      explanation:
        'Concurrency does not remove N+1 work. It moves the cost into the shared pool, where other requests pay for it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The orders list endpoint runs 1 query for orders, 1 query per order for its items, and 1 query per item for its product. For a large customer that is 1 + 200 + 1,800 = 2,001 queries per request. p99 is 3.2 s.',
    },
    {
      kind: 'p',
      text: '`pg_stat_statements` shows `SELECT ... FROM order_items WHERE order_id = $1` at 45,000 calls per second with a mean time of 0.05 ms. No single query is slow. The agent proposes a database upgrade.',
    },
  ],
  segments: [
    {
      id: '07.8.s1',
      heading: 'The N+1 shape',
      blocks: [
        {
          kind: 'p',
          text: 'In the {{term:n-plus-one-query|N+1}} shape, one query reads the parent list. Then the code runs one query per row in a loop. An ORM can hide this behind a relation property, with {{term:lazy-loading|lazy loading}}. The loop then has no visible query call.',
        },
        {
          kind: 'p',
          text: 'Cost ≈ (N + 1) × (round-trip time + execution time). In one zone, the {{term:round-trip-time|round trip}} is about 0.5 to 1 ms (03.8 card). The cost grows with the data of the largest customer, not with traffic.',
        },
        { kind: 'diagram', diagramId: 'd07-n-plus-one', caption: 'Step through one request.' },
      ],
    },
    {
      id: '07.8.s2',
      heading: 'The fixes',
      blocks: [
        {
          kind: 'list',
          items: [
            'One join, when each parent has a few children and the result stays small.',
            'A {{term:batched-query|batched query}}: read the parents, then `SELECT ... WHERE order_id = ANY($1)` with the array of parent IDs, and group in memory.',
            'An ORM {{term:eager-loading|eager load}}, such as `include` or `with`. Check the SQL that it really sends.',
          ],
        },
        { kind: 'diagram', diagramId: 'd07-batched-load', caption: 'The query count is constant: 3 for any N.' },
        {
          kind: 'p',
          text: 'The proof of the fix is a constant query count per request. A {{term:query-count-assertion|query count assertion}} in a test makes the proof permanent.',
        },
      ],
    },
    {
      id: '07.8.s3',
      heading: 'The concurrent "fix"',
      blocks: [
        {
          kind: 'p',
          text: 'An agent can replace the loop with `Promise.all` over N queries. Latency goes down, but the request now needs up to N connections at once. This {{term:fan-out}} drains the pool (07.7), and other endpoints wait. Database work stays the same.',
        },
        { kind: 'diagram', diagramId: 'd07-fanout-pool', caption: 'One request holds the whole pool.' },
        {
          kind: 'ask',
          question: 'What do the other endpoints see when one request starts 200 queries at once?',
          answer:
            'They wait in the pool queue behind 190 queries of one request. Their latency rises, and with an acquire timeout some fail with 503. Without an acquire timeout, they wait until the caller gives up.',
        },
      ],
    },
    {
      id: '07.8.s4',
      heading: 'Unbounded result sets',
      blocks: [
        {
          kind: 'p',
          text: '`findMany()` or a `SELECT` with no `LIMIT` returns all rows of the largest tenant. Such an {{term:unbounded-result-set|unbounded result set}} makes memory, response size, and latency grow with that tenant. A `limit` parameter from the client with no maximum is a denial-of-service path.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Risk', 'Fix'],
          rows: [
            ['No `LIMIT` on a list query', 'Memory and latency grow with the largest tenant', 'Server-side default and maximum page size'],
            ['`limit` from the client, no maximum', 'One request reads millions of rows', 'Clamp: `min(limit ?? 50, 200)`, reject bad values with 400'],
            ['`OFFSET` deep pages', 'Each page reads and discards all rows before it', '{{term:keyset-pagination|Keyset page}}: `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 50`'],
            ['Full export in one query', 'Process runs out of memory', 'Stream with a cursor, in pages of a fixed size'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A client-controlled limit with no maximum lets one caller make the service read a whole table into memory. Treat it as a security defect, not only a performance defect.',
        },
      ],
    },
    {
      id: '07.8.s5',
      heading: 'Other ORM pitfalls',
      blocks: [
        {
          kind: 'p',
          text: 'Eager loading two one-to-many relations in one joined query causes {{term:row-explosion|row explosion}}. A parent with 20 items and 5 shipments returns 100 rows. Other pitfalls are quieter, but each one costs time on every request.',
        },
        {
          kind: 'table',
          head: ['Pitfall', 'Signal', 'Fix'],
          rows: [
            ['Two one-to-many joins in one query', 'Rows returned ≫ rows used; duplicated children', 'Separate batched queries per relation'],
            ['`SELECT *` with large text or JSONB columns', 'High bytes per row; slow network transfer', 'Select only the columns the endpoint returns'],
            ['Per-row `UPDATE` in a loop', 'N statements for one change', 'One set-based `UPDATE ... WHERE id = ANY($1)`'],
            ['Exact `count(*)` on every page', 'Each page reads the full match set', 'Show "more" with `LIMIT n + 1`, or count once'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Fix the orders list handler',
    problem: [
      {
        kind: 'trace',
        title: 'GET /customers/881/orders, one trace (first spans of 2,001)',
        spans: [
          { name: 'GET /customers/:id/orders', service: 'orders-api', start: 0, duration: 3180, depth: 0 },
          { name: 'pg.query SELECT orders', service: 'orders-api', start: 2, duration: 4, depth: 1 },
          { name: 'pg.query SELECT order_items', service: 'orders-api', start: 7, duration: 1, depth: 1 },
          { name: 'pg.query SELECT products', service: 'orders-api', start: 9, duration: 1, depth: 1 },
          { name: 'pg.query SELECT products', service: 'orders-api', start: 11, duration: 1, depth: 1 },
          { name: 'pg.query SELECT order_items', service: 'orders-api', start: 13, duration: 1, depth: 1 },
        ],
      },
    ],
    steps: [
      {
        text: 'Count the queries per request from the trace: 1 orders query, 200 item queries, and 1,800 product queries.',
        fade: 0,
      },
      {
        text: 'Find the loop: `for (const order of orders)` with `order.items` read inside, then `item.product` in an inner loop. Both relations load lazily.',
        fade: 0,
      },
      {
        text: 'Estimate the latency: 2,001 × about 0.8 ms ≈ 1.6 s of round trips alone, before any service work.',
        fade: 1,
      },
      {
        text: 'Select the fix: one query for orders, one `= ANY($1)` query for items, one `= ANY($1)` query for products. Group in memory.',
        fade: 1,
      },
      {
        text: 'Bound the parent list: a default page of 50, a maximum of 200, and a keyset cursor for the next page.',
        fade: 2,
      },
      {
        text: 'Verify: 3 queries per request in the trace, and a test that asserts the query count for a customer with 500 orders.',
        fade: 0,
      },
    ],
    result:
      'Each request now sends three queries, for any customer. The p99 drops from 3.2 s to about 40 ms. The `order_items` query falls from 45,000 calls per second to a few hundred.',
  },
  failureModes: [
    {
      title: 'N+1 grows with the data',
      symptom: 'Latency follows customer size. Large customers time out, and small ones are fast.',
      signals:
        'A trace shows hundreds of short, identical database spans in one request. In `pg_stat_statements`, one query has very high `calls` and a tiny mean time.',
      fix: 'Use a join or a batched query. Add a test that asserts the query count per request.',
    },
    {
      title: '`Promise.all` fan-out drains the pool',
      symptom: 'Unrelated endpoints slow down when one large customer opens the list.',
      signals:
        '`pool.waitingCount` spikes at the same moment. Other endpoints log `timeout exceeded when trying to connect`.',
      fix: 'Use one batched query. Where a loop is unavoidable, cap the concurrency, for example at 4.',
    },
    {
      title: 'Unbounded export',
      symptom: 'The service restarts during the export of a large tenant.',
      signals:
        'The process memory grows during the export. Node.js stops with `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`. If the container limit comes first, the kernel {{term:oom-killer|OOM killer}} stops the process (02.5).',
      fix: 'Stream the rows with a cursor, in pages of a fixed size. Write each page to the output before you read the next one.',
    },
  ],
  drill: {
    id: '07.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'An agent wrote the customer orders endpoints and a nightly job. Review the data access. Mark each line with a defect.',
    artifact: {
      title: 'src/routes/customerOrders.ts and src/jobs/reindexOrders.ts (agent output)',
      language: 'ts',
      lines: [
        "import { db, pool } from '../db';",
        '',
        '// GET /customers/:id/orders?limit=',
        'export async function listCustomerOrders(req: Request, res: Response) {',
        '  const tenantId = req.auth.tenantId;',
        '  const customerId = BigInt(req.params.id);',
        '  const take = req.query.limit ? Number(req.query.limit) : undefined;',
        '',
        '  const orders = await db.order.findMany({',
        '    where: { tenantId, customerId },',
        "    orderBy: { createdAt: 'desc' },",
        '    take,',
        '  });',
        '',
        '  for (const order of orders) {',
        '    order.items = await db.orderItem.findMany({ where: { orderId: order.id } });',
        '  }',
        '  res.json(orders);',
        '}',
        '',
        '// GET /customers/:id/orders/summary: items and shipments in one round trip.',
        'export async function orderSummary(req: Request, res: Response) {',
        '  const { rows } = await pool.query(',
        '    `SELECT o.id, o.created_at, i.sku, i.quantity, s.carrier, s.status',
        '       FROM orders o',
        '       LEFT JOIN order_items i ON i.order_id = o.id',
        '       LEFT JOIN shipments  s ON s.order_id = o.id',
        '      WHERE o.tenant_id = $1 AND o.customer_id = $2',
        '      ORDER BY o.created_at DESC',
        '      LIMIT 200`,',
        '    [req.auth.tenantId, req.params.id],',
        '  );',
        '  res.json(groupByOrder(rows));',
        '}',
        '',
        '// src/jobs/reindexOrders.ts: nightly, all orders of all tenants.',
        'export async function reindexOrders(lastId = 0n) {',
        '  for (;;) {',
        '    const page = await db.order.findMany({',
        "      where: { id: { gt: lastId } }, orderBy: { id: 'asc' }, take: 500, select: { id: true },",
        '    });',
        '    if (page.length === 0) return;',
        '    const { rows } = await pool.query(',
        "      'SELECT order_id, sku, quantity FROM order_items WHERE order_id = ANY($1)',",
        '      [page.map((o) => o.id.toString())],',
        '    );',
        '    await searchIndex.upsert(rows);',
        '    lastId = page[page.length - 1].id;',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [15, 16],
        title: 'N+1: one item query per order',
        why: 'The loop awaits one query per order. A customer with 2,000 orders costs 2,001 round trips, about 1.6 s, and the cost grows with the largest customer.',
        fix: 'Load the items in one query: `db.orderItem.findMany({ where: { orderId: { in: orders.map((o) => o.id) } } })`, then group by `orderId`. Or use `include: { items: true }` and check the SQL.',
      },
      {
        lines: [7, 12],
        title: 'Security: the client controls the page size, with no maximum',
        why: 'With no `limit`, `take` is `undefined`, and the query returns every order of the customer. With `limit=10000000`, one request reads the whole history into memory. A caller can use this to exhaust memory and the pool.',
        fix: 'Set a server-side default and maximum: `take = Math.min(parsedLimit ?? 50, 200)`. Reject a value that is not a positive integer with 400. Use a keyset cursor for the next page.',
      },
      {
        lines: [26, 27, 30],
        title: 'Row explosion: two one-to-many joins in one query',
        why: 'An order with 20 items and 5 shipments returns 100 rows. `LIMIT 200` then counts joined rows, not orders, so the response has only 2 such orders, and their children are duplicated.',
        fix: 'Read a page of orders first, with `LIMIT` on orders. Then load items and shipments with two `= ANY($1)` queries.',
      },
    ],
    decoys: [
      {
        lines: [43, 44, 45],
        why: 'This is bounded batching: one query per page of 500 orders, with a keyset on `id`. The query count is N ÷ 500, and memory stays constant per page.',
      },
      {
        lines: [10],
        why: 'The filter includes `tenantId` from the authenticated request, so a caller cannot read the orders of another tenant through this query.',
      },
    ],
    explanation:
      'Look for an `await` inside a loop over rows, a `take` or `LIMIT` that the client controls, and joins of two child relations. Then check the batch job: a loop over pages is correct when each page is bounded and uses one query.',
  },
  retrieval: [
    {
      id: '07.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A handler loads a page of 50 orders. Then it runs one query per order for its items, and one query per order for its shipping address. Each round trip is 0.6 ms, and each query runs 0.1 ms in the database. Estimate the total database time of one request, in milliseconds.',
      unit: 'ms',
      answer: 70.7,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Queries: 1 + 50 + 50 = 101.',
        'Cost per query: 0.6 ms round trip + 0.1 ms execution = 0.7 ms.',
        'Total: 101 × 0.7 ≈ 71 ms. With two batched queries, it would be 3 × 0.7 ≈ 2 ms.',
      ],
      explanation:
        'Round trips dominate N+1 cost. Multiply the query count by the round-trip time from the 03.8 card, then compare with the batched version.',
    },
    {
      id: '07.8.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A dashboard shows 100 projects, each with its open tasks (0 to 3,000 per project) and its members (2 to 40). An agent proposes one query: projects joined to tasks and to members. Which design do you select?',
      options: [
        {
          id: 'a',
          text: 'Three queries: the 100 projects, then tasks with `project_id = ANY($1)`, then members with `project_id = ANY($1)`. Group in memory.',
          correct: true,
          why: 'The query count is constant, and each child set comes back once. No row multiplication happens between tasks and members.',
        },
        {
          id: 'b',
          text: 'One query with two joins, as proposed.',
          correct: false,
          why: 'A project with 3,000 tasks and 40 members returns 120,000 rows. The two child relations multiply each other.',
        },
        {
          id: 'c',
          text: 'One query for projects, then `Promise.all` over 200 child queries.',
          correct: false,
          why: 'Latency drops, but one request takes the whole pool. Other endpoints wait, and the database does the same work.',
        },
        {
          id: 'd',
          text: 'Cache the dashboard result in Redis for 1 minute and keep the loop.',
          correct: false,
          why: 'A cache miss still costs 201 queries, and many misses at once cause a burst. Fix the access pattern first.',
        },
      ],
      explanation:
        'Join for one-to-one or small one-to-many. Batch with `= ANY($1)` when two or more child relations must load, or when child counts vary widely.',
    },
    {
      id: '07.8.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        '`pg_stat_statements` shows `SELECT ... FROM order_items WHERE order_id = $1` with 45,000 calls per second and a mean time of 0.05 ms. Database CPU is 70%. The agent says "the queries are fast, so the database needs more CPU". What do you predict about a larger instance?',
      options: [
        {
          id: 'a',
          text: 'The CPU percentage drops, but request latency stays high, because the round trips per request do not change.',
          correct: true,
          why: 'Each query has a fixed cost per call: parse, plan, network, and protocol work. The fix is fewer calls, not more CPU.',
        },
        {
          id: 'b',
          text: 'It solves the problem, because the queries then run even faster.',
          correct: false,
          why: '0.05 ms is already small. The request time is dominated by the number of round trips, which the instance size does not change.',
        },
        {
          id: 'c',
          text: 'It has no effect on CPU.',
          correct: false,
          why: 'More vCPUs lower the CPU percentage. The point is that latency per request does not improve.',
        },
      ],
      explanation:
        'Very high `calls` with a tiny mean time is the database signature of N+1. Fix the access pattern before you buy capacity.',
    },
    {
      id: '07.8.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An endpoint accepts `?limit=` and passes it to the query. Which rule makes it safe?',
      options: [
        {
          id: 'a',
          text: 'A server-side default and maximum, for example 50 and 200, and a 400 for a value that is not a positive integer.',
          correct: true,
          why: 'The server decides the largest read that one request can cause. The client can ask for less, never for more.',
        },
        {
          id: 'b',
          text: 'Parse the value with `Number()` before it reaches the query.',
          correct: false,
          why: 'Parsing stops bad text, but `limit=50000000` is a valid number and still reads millions of rows.',
        },
        {
          id: 'c',
          text: 'Document the recommended limit in the API reference.',
          correct: false,
          why: 'A caller who wants to harm the service does not read the recommendation. The server must enforce the limit.',
        },
        {
          id: 'd',
          text: 'Add a `statement_timeout` of 30 s.',
          correct: false,
          why: 'A timeout stops very long queries, but a large read can finish in 30 s and still exhaust the memory of the service.',
        },
      ],
      explanation:
        'Every list endpoint needs a server-side maximum page size. Pair it with a keyset cursor for the next page.',
    },
    {
      id: '07.8.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'A query joins one invoice to its 30 lines and its 12 payments with two `LEFT JOIN`s. How many rows does the database return for that invoice?',
      options: [
        {
          id: 'a',
          text: '360',
          correct: true,
          why: 'Each line pairs with each payment: 30 × 12 = 360 rows. The two child relations multiply.',
        },
        {
          id: 'b',
          text: '42',
          correct: false,
          why: '30 + 12 = 42 is the count of distinct children. A join returns one row per matching pair, not per child.',
        },
        {
          id: 'c',
          text: '43',
          correct: false,
          why: 'This counts the parent plus the children. A join repeats the parent in every row.',
        },
      ],
      explanation:
        'Two one-to-many joins on the same parent give a × b rows. Load each child relation with its own batched query.',
    },
  ],
  checklist: [
    'The query count per request of each list endpoint is constant, not a function of N.',
    'No `await` of a query runs inside a loop over rows, and no `Promise.all` runs over an unbounded list.',
    'Every list query has a `LIMIT` with a server-side default and maximum.',
    'Eager-load options send the SQL that you expect, and a test logs or counts it.',
    'Exports and batch reads stream or page with a fixed page size.',
  ],
  glossary: [
    'n-plus-one-query',
    'lazy-loading',
    'eager-loading',
    'batched-query',
    'unbounded-result-set',
    'row-explosion',
    'query-count-assertion',
  ],
};
