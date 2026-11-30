import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'explain-analyze',
    term: 'EXPLAIN ANALYZE',
    definition:
      'A command that runs a statement and prints its plan with the real time, rows, and loops of each node. With `BUFFERS`, it also prints the pages read.',
  },
  {
    id: 'plan-node',
    term: 'Plan node',
    definition:
      'One step in a query plan, such as a scan, a join, a sort, or a limit. Leaf nodes read tables, and each node passes rows up to its parent.',
  },
  {
    id: 'plan-loops',
    term: 'loops (in a plan)',
    definition:
      'The number of times a plan node ran. The actual time and rows of a node are averages per loop, so multiply them by `loops` for the total.',
  },
  {
    id: 'row-estimate',
    term: 'Row estimate',
    definition:
      'The number of rows that the planner expects a node to return. A wrong estimate at a low node can make the planner select a bad join or scan.',
  },
  {
    id: 'planner-statistics',
    term: 'Planner statistics',
    definition:
      'Samples of each column that `ANALYZE` collects: common values, a histogram, the count of distinct values, and the null share. The planner estimates rows from them.',
  },
  {
    id: 'extended-statistics',
    term: 'Extended statistics',
    definition:
      'Statistics on a group of columns, made with `CREATE STATISTICS`. They tell the planner that columns are correlated, such as city and postal code.',
  },
  {
    id: 'nested-loop-join',
    term: 'Nested loop join',
    definition:
      'A join that runs the inner side once for each outer row. It is fast for a few outer rows and an indexed inner side, and slow for many outer rows.',
  },
  {
    id: 'hash-join',
    term: 'Hash join',
    definition:
      'A join that builds a hash table from one input in memory, then probes it with each row of the other input. `Batches` above 1 means it spilled to disk.',
  },
  {
    id: 'merge-join',
    term: 'Merge join',
    definition: 'A join that reads two inputs sorted on the join key and merges them in one pass.',
  },
  {
    id: 'pg-stat-statements',
    term: 'pg_stat_statements',
    definition:
      'A PostgreSQL extension that records each normalized query with its call count, total time, mean time, and rows. Use it to rank queries by database load.',
    aws: 'CloudWatch Database Insights (includes Performance Insights)',
    gcp: 'Cloud SQL Query Insights',
    azure: 'Query Store',
  },
  {
    id: 'auto-explain',
    term: 'auto_explain',
    definition:
      'A PostgreSQL module that writes the plan of each slow statement to the server log. You then see the plan of the slow run itself.',
  },
  {
    id: 'work-mem',
    term: 'work_mem',
    definition:
      'The memory that one sort or hash node may use before it spills to disk. Each node of each query can use it, so a global increase multiplies memory use.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-find-query',
    title: 'Find the query before you read a plan',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'service fleet', sub: 'all queries', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 1, row: 0 },
      { id: 'pss', kind: 'process', label: 'pg_stat_stmts', sub: 'per query shape', col: 2, row: 0 },
      { id: 'rk', kind: 'note', label: 'rank by', sub: 'total_exec_time', col: 2, row: 1 },
      { id: 'ex', kind: 'note', label: 'EXPLAIN', sub: 'the top 3', col: 1, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'app', to: 'db', kind: 'sync', label: 'SQL' },
      { id: 'c', from: 'db', to: 'pss', kind: 'async', label: 'calls, time' },
    ],
    steps: [
      {
        caption: 'The fleet sends thousands of query shapes. One slow report is not always the largest load.',
        active: ['app', 'q', 'db'],
        packet: 'q',
      },
      {
        caption: '`pg_stat_statements` adds up calls and time for each normalized query shape.',
        active: ['db', 'c', 'pss'],
        packet: 'c',
      },
      {
        caption: 'Rank by total time. A 2 ms query at 3,000 calls per second uses more database time than a 4 s nightly report.',
        active: ['pss', 'rk'],
      },
      {
        caption: 'Run `EXPLAIN (ANALYZE, BUFFERS)` on the top three shapes, with real parameter values.',
        active: ['ex', 'db'],
      },
    ],
  },
  {
    id: 'd07-plan-tree',
    title: 'A plan is a tree: rows flow up',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'lim', kind: 'note', label: 'Limit', col: 1, row: 0 },
      { id: 'srt', kind: 'note', label: 'Sort', col: 1, row: 1 },
      { id: 'hj', kind: 'note', label: 'Hash Join', col: 1, row: 2 },
      { id: 'ss', kind: 'note', label: 'Seq Scan', col: 0, row: 3 },
      { id: 'is', kind: 'note', label: 'Index Scan', col: 2, row: 3 },
      { id: 'o', kind: 'datastore', label: 'orders', col: 0, row: 4 },
      { id: 'c', kind: 'datastore', label: 'customers', col: 2, row: 4 },
    ],
    edges: [
      { id: 'e1', from: 'srt', to: 'lim', kind: 'sync', label: 'rows' },
      { id: 'e2', from: 'hj', to: 'srt', kind: 'sync', label: 'rows' },
      { id: 'e3', from: 'ss', to: 'hj', kind: 'sync', label: 'probe' },
      { id: 'e4', from: 'is', to: 'hj', kind: 'sync', label: 'build' },
      { id: 'e5', from: 'o', to: 'ss', kind: 'link' },
      { id: 'e6', from: 'c', to: 'is', kind: 'link' },
    ],
  },
  {
    id: 'd07-nested-loop-blowup',
    title: 'A nested loop with a wrong outer estimate',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'nl', kind: 'note', label: 'Nested Loop', sub: 'chosen for 12 rows', col: 1, row: 0 },
      { id: 'out', kind: 'note', label: 'outer scan', sub: 'est 12, act 480k', col: 0, row: 1 },
      { id: 'inn', kind: 'note', label: 'inner Index Scan', sub: 'loops = 480k', col: 2, row: 1 },
      { id: 'sh', kind: 'datastore', label: 'shipments', col: 0, row: 2 },
      { id: 'rt', kind: 'datastore', label: 'routes', col: 2, row: 2 },
    ],
    edges: [
      { id: 'o', from: 'nl', to: 'out', kind: 'sync', label: 'next row' },
      { id: 'i', from: 'nl', to: 'inn', kind: 'sync', label: 'once per row' },
      { id: 'l1', from: 'out', to: 'sh', kind: 'link' },
      { id: 'l2', from: 'inn', to: 'rt', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Statistics are older than the bulk load. The planner expects 12 late shipments and selects a nested loop.',
        active: ['nl', 'out'],
      },
      {
        caption: 'The outer scan returns 480,000 rows, not 12.',
        active: ['out', 'sh', 'o'],
        packet: 'o',
      },
      {
        caption: 'The inner index scan runs once for each outer row: 480,000 times. Each run costs about 0.09 ms.',
        active: ['inn', 'rt', 'i'],
        packet: 'i',
        failed: ['i'],
      },
      {
        caption: 'Total: 480,000 × 0.094 ms ≈ 45 s. A hash join would read `routes` once.',
        failed: ['inn'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.6',
  title: 'Query plans',
  minutes: 25,
  objectives: [
    'Read EXPLAIN ANALYZE output, and identify a sequential scan, a bad join, or a row-count misestimate.',
    'Find the top queries by total execution time with `pg_stat_statements` before you read a plan.',
    'Select a fix for a misestimate: `ANALYZE`, extended statistics, an index, or a query rewrite.',
  ],
  pretest: [
    {
      id: '07.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A plan node shows `Index Scan ... (actual time=0.040..0.050 rows=1 loops=200000)`. How long did this node run in total?',
      options: [
        {
          id: 'a',
          text: 'About 10 seconds: 0.050 ms per loop × 200,000 loops.',
          correct: true,
          why: 'Actual time is the average per loop. The total is the per-loop time multiplied by `loops`.',
        },
        {
          id: 'b',
          text: 'About 0.05 ms.',
          correct: false,
          why: 'This is the time of one loop. It hides the cost when a node runs many times.',
        },
        {
          id: 'c',
          text: 'It cannot be known from the plan.',
          correct: false,
          why: 'The plan gives the per-loop time and the loop count. Their product is a good estimate of the total.',
        },
      ],
      explanation:
        'Always multiply by `loops`. A fast node that runs 200,000 times is often the slowest part of a plan.',
    },
    {
      id: '07.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A scan node shows `rows=12` in the estimate and `rows=480000` in the actual values. Its parent is a nested loop. What does this tell you?',
      options: [
        {
          id: 'a',
          text: 'The planner selected the join for 12 rows. With 480,000 rows, the nested loop runs its inner side 480,000 times.',
          correct: true,
          why: 'A nested loop is a good choice for a few outer rows. The misestimate made the planner select it for many.',
        },
        {
          id: 'b',
          text: 'Nothing important: estimates are always rough.',
          correct: false,
          why: 'An error of 40,000 times at a low node changes the plan above it. Small errors are normal; this one is not.',
        },
        {
          id: 'c',
          text: 'The index used by the scan is corrupt.',
          correct: false,
          why: 'A corrupt index returns wrong rows or errors. A misestimate comes from statistics, not from the index.',
        },
      ],
      explanation:
        'Compare estimated and actual rows from the leaves up. The lowest node with a large error usually explains the bad plan.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A nightly job loads 5 million rows into `shipments`, a table of 20 million rows. The "late shipments" report runs 10 minutes later. The report goes from 200 ms to 47 s.',
    },
    {
      kind: 'p',
      text: 'The plan shows `Nested Loop` with an outer estimate of `rows=12` and an actual count of `rows=480000`. The inner index scan runs 480,000 loops. An agent proposes to turn off nested loops for the whole database.',
    },
  ],
  segments: [
    {
      id: '07.6.s1',
      heading: 'Find the query first',
      blocks: [
        {
          kind: 'p',
          text: '{{term:pg-stat-statements}} records each normalized query with `calls`, `mean_exec_time`, and `total_exec_time`. Rank by total time. A 2 ms query at 3,000 calls per second uses more database time than a 4 s query that runs once a night.',
        },
        { kind: 'diagram', diagramId: 'd07-find-query', caption: 'Step through the search for the query.' },
        {
          kind: 'p',
          text: '{{term:auto-explain}} writes the plan of each statement above a time limit to the log, so you see the plan of the slow run. Managed services show the same ranking: CloudWatch Database Insights on AWS, Cloud SQL Query Insights on GCP, and Query Store on Azure.',
        },
      ],
    },
    {
      id: '07.6.s2',
      heading: 'Read the plan tree',
      blocks: [
        {
          kind: 'p',
          text: 'Each line of a plan is a {{term:plan-node|plan node}}. Leaf nodes read tables, and rows flow up to the parent. Each node shows the estimate `(cost=startup..total rows= width=)` and the actual values `(actual time=startup..total rows= loops=)`. The actual time and rows are per loop, so multiply them by {{term:plan-loops|loops}}.',
        },
        { kind: 'diagram', diagramId: 'd07-plan-tree', caption: 'Rows flow from the leaves to the top node.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'EXPLAIN (ANALYZE, BUFFERS), PostgreSQL 16',
            language: 'text',
            lines: [
              'Limit  (cost=46590.12..46590.24 rows=50 width=64) (actual time=202.418..202.431 rows=50 loops=1)',
              '  Buffers: shared hit=1204 read=8811',
              '  ->  Sort  (cost=46590.12..46593.24 rows=1250 width=64) (actual time=202.416..202.425 rows=50 loops=1)',
              '        Sort Key: o.created_at DESC',
              '        Sort Method: top-N heapsort  Memory: 39kB',
              '        ->  Hash Join  (cost=31.50..46552.48 rows=1250 width=64) (actual time=0.402..201.733 rows=1288 loops=1)',
              '              Hash Cond: (o.customer_id = c.id)',
              '              ->  Seq Scan on orders o  (cost=0.00..44901.00 rows=50000 width=40) (actual time=0.011..184.902 rows=50211 loops=1)',
              "                    Filter: (status = 'open'::text)",
              '                    Rows Removed by Filter: 1949789',
              '              ->  Hash  (cost=19.00..19.00 rows=1000 width=32) (actual time=0.371..0.372 rows=1000 loops=1)',
              '                    ->  Index Scan using customers_tenant_idx on customers c  (cost=0.28..19.00 rows=1000 width=32) (actual time=0.009..0.214 rows=1000 loops=1)',
              '                          Index Cond: (tenant_id = 42)',
              'Planning Time: 0.402 ms',
              'Execution Time: 202.502 ms',
            ],
          },
        },
        {
          kind: 'p',
          text: '{{term:explain-analyze|EXPLAIN ANALYZE}} runs the statement. For `INSERT`, `UPDATE`, or `DELETE`, run it inside `BEGIN` and `ROLLBACK`, so that the change is undone (09.1 explains transactions). Use `EXPLAIN (ANALYZE, BUFFERS)`. PostgreSQL 18 shows buffers by default with `ANALYZE` and prints actual rows with two decimals.',
        },
      ],
    },
    {
      id: '07.6.s3',
      heading: 'Scan nodes',
      blocks: [
        {
          kind: 'p',
          text: 'In the plan above, `Seq Scan on orders` removed 1,949,789 rows to keep 50,211. That is 97% waste, and 184 ms of the 202 ms total. The hash join then keeps only the 1,288 orders of the customers of tenant 42. An index on `orders (customer_id) WHERE status = \'open\'`, or a `tenant_id` column on `orders`, removes most of the scan.',
        },
        {
          kind: 'table',
          head: ['Node', 'What it reads', 'Sign of a problem'],
          rows: [
            ['`Seq Scan`', 'Every page of the table', 'Large `Rows Removed by Filter` on a large table'],
            ['`Index Scan`', 'Index entries, then heap rows', 'Many `loops`, or many rows with random heap reads'],
            ['`Index Only Scan`', 'Index entries, heap only for visibility', 'Large `Heap Fetches` (07.5)'],
            ['`Bitmap Index Scan` + `Bitmap Heap Scan`', 'Matching pages, in page order', '`lossy` heap blocks: the bitmap did not fit in `work_mem`'],
          ],
        },
      ],
    },
    {
      id: '07.6.s4',
      heading: 'Join nodes and the bad join',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:nested-loop-join|nested loop}} runs the inner side once for each outer row. It is good when the outer side is small and the inner side has an index. A {{term:hash-join|hash join}} builds a hash table from one input in memory, and `Batches` above 1 means that it spilled to disk. A {{term:merge-join|merge join}} reads two inputs sorted on the join key.',
        },
        { kind: 'diagram', diagramId: 'd07-nested-loop-blowup', caption: 'Step through the bad join of the scenario.' },
        {
          kind: 'p',
          text: 'A bad join is usually a nested loop where the planner expected a few outer rows and got many. The inner node then shows a small time per loop and a very large `loops` value.',
        },
      ],
    },
    {
      id: '07.6.s5',
      heading: 'Row estimates and statistics',
      blocks: [
        {
          kind: 'p',
          text: 'The planner makes each {{term:row-estimate|row estimate}} from {{term:planner-statistics|planner statistics}} that `ANALYZE` collects. Autovacuum runs `ANALYZE` after enough rows change, but a bulk load can finish before it runs. A sign of trouble: estimate and actual rows differ by more than 10 times at a low node. The error grows at each node above it.',
        },
        {
          kind: 'list',
          items: [
            'Causes: stale statistics, correlated columns (city and postal code), functions on columns, and generic plans.',
            'Fixes: `ANALYZE` the table, or add {{term:extended-statistics|extended statistics}} with `CREATE STATISTICS` for correlated columns.',
            'More fixes: a higher statistics target for one column, an index, or a query rewrite.',
            'PostgreSQL has no built-in query hints. Global planner switches change the plans of every query.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does an estimate of 12 rows make the planner select a nested loop?',
          answer:
            'For 12 outer rows, 12 index probes cost almost nothing, and a nested loop has no build step. A hash join must first read the whole inner table to build its hash table. With the wrong estimate, the nested loop looks cheaper by far.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose the 47-second report',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'EXPLAIN (ANALYZE, BUFFERS) of the late shipments report, 02:14',
          language: 'text',
          lines: [
            'Sort  (cost=1520.31..1520.34 rows=12 width=72) (actual time=46890.551..47012.902 rows=480000 loops=1)',
            '  Sort Key: s.due_at',
            '  Sort Method: external merge  Disk: 38912kB',
            '  Buffers: shared hit=1921458 read=512330, temp read=4864 written=4870',
            '  ->  Nested Loop  (cost=1.13..1520.07 rows=12 width=72) (actual time=0.061..46655.208 rows=480000 loops=1)',
            '        ->  Index Scan using shipments_status_due_idx on shipments s  (cost=0.56..48.92 rows=12 width=40) (actual time=0.032..1204.774 rows=480000 loops=1)',
            "              Index Cond: ((status = 'in_transit'::text) AND (due_at < now()))",
            '        ->  Index Scan using routes_pkey on routes r  (cost=0.57..122.45 rows=1 width=32) (actual time=0.090..0.094 rows=1 loops=480000)',
            '              Index Cond: (id = s.route_id)',
            'Planning Time: 0.712 ms',
            'Execution Time: 47081.344 ms',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Confirm the target. Since the load, `pg_stat_statements` shows the report as the top query by total time.',
        fade: 0,
      },
      {
        text: 'Find the largest own time. The nested loop takes 46,655 ms. Its outer scan takes 1,205 ms, and its inner scan takes 0.094 ms × 480,000 ≈ 45,100 ms.',
        fade: 0,
      },
      {
        text: 'Compare estimates with actual rows from the leaves up. The outer scan estimates 12 rows and returns 480,000. The inner scan estimates 1 and returns 1.',
        fade: 1,
      },
      {
        text: 'The lowest node with an error above 10 times is the index scan on `shipments`: 40,000 times.',
        fade: 1,
      },
      {
        text: 'Name the cause. `pg_stat_user_tables.last_autoanalyze` for `shipments` is from yesterday, before the load. The statistics do not know the 5 million new rows.',
        fade: 0,
      },
      {
        text: 'Select the fix and the proof. Run `ANALYZE shipments` now. Add an `ANALYZE` step at the end of the load job. Show the new plan: a hash join that reads `routes` once.',
        fade: 2,
      },
    ],
    result:
      'After `ANALYZE`, the plan uses a hash join, and the report takes a few seconds instead of 47 s. It now really returns 480,000 rows. A further cut needs a smaller result, not a different plan.',
  },
  failureModes: [
    {
      title: 'Plan change after a bulk load',
      symptom: 'Report latency goes from 200 ms to 47 s the morning after a large import.',
      signals:
        'The plan shows `rows=12` estimated and `rows=480000` actual at a scan node. `last_autoanalyze` of the table is older than the load.',
      fix: 'Run `ANALYZE` on the table. Add `ANALYZE` to the load job. If loads are frequent, lower `autovacuum_analyze_scale_factor` for that table.',
    },
    {
      title: 'Sort spill',
      symptom: 'A report gets slower as data grows, and disk read latency rises while it runs.',
      signals:
        'The plan shows `Sort Method: external merge  Disk: 245MB`. `temp_bytes` in `pg_stat_database` grows each time the report runs.',
      fix: 'Add an index that gives the order, or read fewer rows. Raise {{term:work-mem|work_mem}} only for that role or session, because each sort or hash node in each query can use it.',
    },
    {
      title: 'EXPLAIN ANALYZE on a write in production',
      symptom: 'An agent runs `EXPLAIN ANALYZE DELETE ...` "to check the plan". The row count of the table drops by 2 million.',
      signals:
        'The database log shows the `DELETE` statement with a duration. The audit log names the investigation role.',
      fix: 'Use plain `EXPLAIN`, or `EXPLAIN ANALYZE` inside `BEGIN` and `ROLLBACK` on a copy. Give investigation tools a read-only role.',
    },
  ],
  drill: {
    id: '07.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this performance investigation note with a production plan and a proposed fix. Review the reading of the plan and the fix. Mark each line with a defect.',
    artifact: {
      title: 'notes/late-deliveries-investigation.md (agent output)',
      language: 'text',
      lines: [
        '## /reports/late-deliveries is slow',
        'Symptom: p99 of the report is 17.1 s since Monday. It was 300 ms.',
        'Plan: production, EXPLAIN (ANALYZE, BUFFERS), PostgreSQL 16.',
        'Sort  (cost=912.40..912.43 rows=9 width=88) (actual time=16905.118..16911.302 rows=480000 loops=1)',
        '  Sort Key: d.promised_at',
        '  Sort Method: external merge  Disk: 41216kB',
        '  ->  Hash Join  (cost=10.98..912.26 rows=9 width=88) (actual time=0.214..16871.551 rows=480000 loops=1)',
        '        Hash Cond: (d.carrier_id = c.id)',
        '        ->  Nested Loop  (cost=0.99..900.11 rows=9 width=72) (actual time=0.052..16702.930 rows=480000 loops=1)',
        '              ->  Index Scan using deliveries_state_idx on deliveries d  (cost=0.43..36.52 rows=9 width=48) (actual time=0.019..402.611 rows=480000 loops=1)',
        "                    Index Cond: (state = 'late'::text)",
        '              ->  Index Scan using parcels_pkey on parcels p  (cost=0.56..95.95 rows=1 width=24) (actual time=0.031..0.033 rows=1 loops=480000)',
        '                    Index Cond: (id = d.parcel_id)',
        '        ->  Hash  (cost=6.10..6.10 rows=310 width=24) (actual time=0.151..0.152 rows=310 loops=1)',
        '              Buckets: 1024  Batches: 1  Memory Usage: 26kB',
        '              ->  Seq Scan on carriers c  (cost=0.00..6.10 rows=310 width=24) (actual time=0.007..0.061 rows=310 loops=1)',
        'Execution Time: 16968.877 ms',
        '',
        'Finding: the Sort is the problem. It spills to disk (external merge, 41 MB).',
        'Root cause: work_mem (4MB) is too small for this sort.',
        'Fix 1: set work_mem = 256MB in the DB parameter group.',
        'Fix 2: set enable_nestloop = off in the DB parameter group, so the planner uses hash joins.',
        'Verification: compare EXPLAIN (ANALYZE, BUFFERS) before and after, on production.',
      ],
    },
    defects: [
      {
        lines: [10, 12, 19, 20, 21],
        title: 'The note blames the wrong node',
        why: 'The sort adds about 40 ms: 16,911 − 16,871. The inner index scan runs 480,000 loops × 0.033 ms ≈ 16 s, and the estimate under it is 9 rows for 480,000. A global `work_mem` of 256MB also lets each sort node of each connection use that much memory.',
        fix: 'Fix the misestimate on `deliveries`: check `last_autoanalyze`, run `ANALYZE deliveries`, and add extended statistics if columns are correlated. Raise `work_mem` only for the report role if the spill still matters.',
      },
      {
        lines: [22],
        title: 'A global planner switch as a fix',
        why: '`enable_nestloop = off` in the parameter group changes the plans of every query on the instance. Thousands of small lookups that need a nested loop get hash joins or worse plans, and the cause, the bad estimate, stays.',
        fix: 'Remove the switch. Fix the statistics. If a planner setting is needed for diagnosis, use `SET` in one session, never in the instance config.',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: '`carriers` has 310 rows. A sequential scan of a few pages costs less than any index. This node takes 0.06 ms.',
      },
      {
        lines: [23],
        why: 'Comparing `EXPLAIN (ANALYZE, BUFFERS)` before and after, on the same data, is the correct proof for a plan fix.',
      },
    ],
    explanation:
      'Read a plan from the leaves up. Multiply by `loops`, compute the own time of each node, and find the lowest misestimate. A fix must change the cause for this query, not the planner for every query.',
  },
  retrieval: [
    {
      id: '07.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['a', 'b'],
      prompt:
        'Failure drill. Each night at 02:00 a job loads about 5 million rows into `events`. The 02:10 billing report usually takes 4 s. On Friday the job loads with one large `COPY` for the first time, instead of many small batches, and it ends at 02:08. The report takes 31 s, with the same SQL. Find the cause and select the actions.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Billing report duration and temp bytes written',
                unit: 's | MB/min',
                x: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                series: [
                  { label: 'report duration (s)', points: [4, 4, 5, 4, 31] },
                  { label: 'temp written (MB/min)', points: [12, 11, 13, 12, 1500] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'auto_explain excerpt, Friday 02:10',
                language: 'log',
                lines: [
                  'LOG:  duration: 31118.412 ms  plan:',
                  '  Hash Join  (cost=412.20..98021.77 rows=1200 width=56) (actual time=1180.231..30402.118 rows=5212480 loops=1)',
                  '    Hash Cond: (a.id = e.account_id)',
                  '    ->  Seq Scan on accounts a  (cost=0.00..61210.00 rows=2100000 width=32) (actual time=0.010..402.551 rows=2100000 loops=1)',
                  '    ->  Hash  (cost=397.20..397.20 rows=1200 width=32) (actual time=1179.902..1179.903 rows=5212480 loops=1)',
                  '          Buckets: 2048 (originally 2048)  Batches: 64 (originally 1)  Memory Usage: 4033kB',
                  "          ->  Index Scan using events_day_idx on events e  (cost=0.56..397.20 rows=1200 width=32) (actual time=0.031..812.114 rows=5212480 loops=1)",
                  "                Index Cond: (day = '2026-11-26'::date)",
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Do you want a hint?',
              answer:
                'Compare the estimate and the actual rows of the lowest node, then look at the `Batches` line of the hash.',
            },
          ],
          prompt: 'What is the most likely cause?',
          options: [
            {
              id: 'a',
              text: 'The statistics of `events` do not include the new rows. The planner sized the hash for 1,200 rows, got 5.2 million, and spilled to disk in 64 batches.',
              correct: true,
              why: 'The estimate for the new day is 1,200 rows, the actual is 5.2 million. The planner built the hash on the side it thought was small, and the hash spilled. The temp-bytes spike confirms the spill.',
            },
            {
              id: 'b',
              text: 'The disk is slow tonight.',
              correct: false,
              why: 'The database writes more than 100 times more temp data than usual. That is a plan effect, not a slow disk.',
            },
            {
              id: 'c',
              text: '`work_mem` is too small for this database.',
              correct: false,
              why: 'The same `work_mem` worked every night before. The change is the estimate, which made the planner hash the large side.',
            },
            {
              id: 'd',
              text: 'The database cached an old plan. A restart clears it.',
              correct: false,
              why: 'The plan was made for this run from the current statistics. A restart does not change the statistics, so the next plan is the same.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'psql, 02:24',
                language: 'shell',
                lines: [
                  "=> SELECT relname, n_mod_since_analyze, last_autoanalyze FROM pg_stat_user_tables WHERE relname = 'events';",
                  ' relname | n_mod_since_analyze |       last_autoanalyze',
                  '---------+---------------------+-------------------------------',
                  ' events  |             5212480 | 2026-11-26 02:09:41.118+00',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Do you want a hint?',
              answer: 'Select the fast action that changes the cause for this table only.',
            },
          ],
          prompt: 'The report must finish before 04:00. What is your first action?',
          options: [
            {
              id: 'a',
              text: 'Run `ANALYZE events`, check the new plan with `EXPLAIN`, then re-run the report.',
              correct: true,
              why: '`ANALYZE` on one table takes seconds to minutes and fixes the estimate. `EXPLAIN` proves the new plan before the long run.',
            },
            {
              id: 'b',
              text: 'Restart the database to clear the plan cache.',
              correct: false,
              why: 'There is no stale plan to clear: the statistics are stale. The restart drops every connection, and the next plan is the same.',
            },
            {
              id: 'c',
              text: 'Set `work_mem = 1GB` in the parameter group.',
              correct: false,
              why: 'Every sort and hash node of every connection can then use 1 GB. Under load, this can make the database run out of memory.',
            },
            {
              id: 'd',
              text: 'Set `enable_hashjoin = off` for the instance.',
              correct: false,
              why: 'This changes the plans of every query and leaves the wrong estimate. The report may get a worse plan, such as a nested loop over 5 million rows.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'After `ANALYZE`, the estimate for `events` is 5.1 million rows. The planner now builds the hash on `accounts`, the smaller input, and plans its batches from the start. The report finishes in 5 s.',
            },
          ],
          prompt: 'Which change prevents this tomorrow?',
          options: [
            {
              id: 'a',
              text: 'Add `ANALYZE events` as the last step of the load job, and alert when the report runs longer than 60 s.',
              correct: true,
              why: 'The load job knows when the data changed, so it is the right owner of the statistics update. The alert catches the next plan change early.',
            },
            {
              id: 'b',
              text: 'Schedule a database restart at 02:05 each night.',
              correct: false,
              why: 'A restart does not update statistics. It adds a nightly outage and fixes nothing.',
            },
            {
              id: 'c',
              text: 'Run `VACUUM FULL events` after each load.',
              correct: false,
              why: '`VACUUM FULL` rewrites the table under an exclusive lock. It does not update statistics unless you add `ANALYZE`, and it blocks all access for its run.',
            },
          ],
        },
      ],
      debrief: [
        'The temp-bytes spike and `Batches: 64` pointed to a spill. The estimate of 1,200 against 5.2 million actual rows explained it.',
        '`n_mod_since_analyze` equal to the load size proved that the statistics were older than the data. The small batches of earlier nights let autoanalyze run during the load; the single `COPY` did not.',
        'The first action was a targeted `ANALYZE`, proven with `EXPLAIN`, not a restart or a global setting.',
        'The load job now owns the statistics of the table that it loads.',
      ],
      explanation:
        'After a bulk change, the planner works from old statistics until `ANALYZE` runs. Check `n_mod_since_analyze` and `last_autoanalyze` before you change any setting.',
    },
    {
      id: '07.6.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd07-plan-tree',
      prompt: 'The diagram shows a plan tree. Match each node to its job in this plan.',
      pairs: [
        { id: 'a', left: 'Limit', right: 'Stops after the first N rows from its child' },
        { id: 'b', left: 'Sort', right: 'Orders all rows that it receives before it returns any' },
        { id: 'c', left: 'Hash Join', right: 'Builds a hash table from one input and probes it with the other' },
        { id: 'd', left: 'Seq Scan', right: 'Reads every page of `orders` and filters the rows' },
        { id: 'e', left: 'Index Scan', right: 'Finds `customers` rows through an index' },
      ],
      explanation:
        'Leaves read tables, and each parent works on the rows of its children. Read the actual rows at each level to see where rows grow or shrink.',
    },
    {
      id: '07.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps to diagnose a slow query in order.',
      items: [
        { id: 'a', text: 'Rank queries by total execution time in `pg_stat_statements`.' },
        { id: 'b', text: 'Run `EXPLAIN (ANALYZE, BUFFERS)` on the top query, with real parameter values.' },
        { id: 'c', text: 'Read the plan from the leaves up: multiply by `loops`, find the largest own time, and find the lowest large misestimate.' },
        { id: 'd', text: 'Fix the cause: statistics, an index, or a rewrite.' },
        { id: 'e', text: 'Prove the fix with a new plan and the query time in `pg_stat_statements`.' },
      ],
      explanation:
        'Go from the whole workload to one query, then to one node, then to one cause. Prove the fix with the same tools.',
    },
    {
      id: '07.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        '`pg_stat_statements` shows query A: 3,000 calls per second, mean 2 ms. Query B: 1 call per night, mean 40 s. Which query uses more database time per day?',
      options: [
        {
          id: 'a',
          text: 'Query A: about 518,000 s per day, against 40 s for query B.',
          correct: true,
          why: '3,000 × 86,400 × 0.002 s ≈ 518,400 s of execution per day. That is about 6 cores busy all day. Query B uses 40 s.',
        },
        {
          id: 'b',
          text: 'Query B, because 40 s is 20,000 times slower than 2 ms.',
          correct: false,
          why: 'Mean time ignores call count. Total time is mean × calls, and query A has 260 million calls per day.',
        },
        {
          id: 'c',
          text: 'They are about equal.',
          correct: false,
          why: 'The totals differ by a factor of more than 10,000. Compute mean × calls before you compare.',
        },
      ],
      explanation:
        'Rank by `total_exec_time`. A small gain on a frequent query often saves more database time than a large gain on a rare one.',
    },
    {
      id: '07.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt:
        'A query filters `WHERE city = \'Lyon\' AND postal_code = \'69001\'`. Statistics are fresh. The planner estimates 3 rows, and the actual count is 4,100. Why, and what is the fix?',
      options: [
        {
          id: 'a',
          text: 'The planner multiplies the two selectivities as if the columns were independent. Add `CREATE STATISTICS ... (dependencies) ON city, postal_code FROM addresses`, then `ANALYZE`.',
          correct: true,
          why: 'A postal code implies the city, so the product of the two selectivities is far too small. Extended statistics tell the planner about the dependency.',
        },
        {
          id: 'b',
          text: 'The statistics are stale. Run `ANALYZE`.',
          correct: false,
          why: 'The prompt says the statistics are fresh. A new `ANALYZE` gives the same per-column statistics and the same error.',
        },
        {
          id: 'c',
          text: 'Add an index on `postal_code`.',
          correct: false,
          why: 'An index changes the access path, not the estimate. The join above it can still be wrong.',
        },
        {
          id: 'd',
          text: 'Add a query hint to force a hash join.',
          correct: false,
          why: 'PostgreSQL has no built-in query hints. Fix the estimate so that the planner selects the right plan itself.',
        },
      ],
      explanation:
        'Fresh statistics can still give wrong estimates for correlated columns, functions on columns, and generic plans. Name the cause before you select the fix.',
    },
  ],
  checklist: [
    'A performance claim cites `EXPLAIN (ANALYZE, BUFFERS)` output, not only a timing.',
    'The reader multiplied by `loops` and compared estimated with actual rows, not only the top node.',
    'The fix changes the cause (statistics, index, query), not a global planner switch.',
    'Any `EXPLAIN ANALYZE` on a write runs in a rolled-back transaction or on a copy.',
    'Bulk-load jobs run `ANALYZE` on the tables that they load.',
  ],
  glossary: [
    'explain-analyze',
    'plan-node',
    'plan-loops',
    'row-estimate',
    'planner-statistics',
    'extended-statistics',
    'nested-loop-join',
    'hash-join',
    'merge-join',
    'pg-stat-statements',
    'auto-explain',
    'work-mem',
  ],
};
