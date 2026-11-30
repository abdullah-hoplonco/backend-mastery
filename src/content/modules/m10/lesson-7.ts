import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'oltp',
    term: 'OLTP (online transaction processing)',
    definition:
      'The workload of a service database: many short requests, few rows each, found by key, with high concurrency and many writes.',
  },
  {
    id: 'olap',
    term: 'OLAP (online analytical processing)',
    definition:
      'The workload of analytics: few long queries that read millions of rows, few columns, and compute aggregates. Writes come in large batches.',
  },
  {
    id: 'row-store',
    term: 'Row store',
    definition:
      'A storage layout that keeps all columns of a row together on disk. It is fast for reading and writing single rows, and slow for aggregates over a few columns.',
  },
  {
    id: 'column-store',
    term: 'Column store',
    definition:
      'A storage layout that keeps each column together on disk. A query reads only the columns it needs, and repeated values compress well. Single-row updates are slow.',
  },
  {
    id: 'data-warehouse',
    term: 'Data warehouse',
    definition:
      'A column-store database for analytics, loaded from the service databases by batch jobs or change capture. It is minutes to hours behind the source.',
    aws: 'Amazon Redshift',
    gcp: 'BigQuery',
    azure: 'Microsoft Fabric, Azure Synapse Analytics',
  },
  {
    id: 'columnar-file',
    term: 'Columnar file (Parquet)',
    definition:
      'A file format that stores data by column, with compression and statistics per block. A query engine reads only the columns and blocks it needs from object storage.',
    aws: 'Amazon Athena over S3',
    gcp: 'BigQuery external tables over Cloud Storage',
    azure: 'Azure Synapse serverless SQL over Data Lake Storage',
  },
  {
    id: 'etl-elt',
    term: 'ETL and ELT',
    definition:
      'Two ways to move data into analytics. ETL extracts, transforms, then loads. ELT extracts, loads the raw data, then transforms it inside the warehouse.',
  },
  {
    id: 'data-freshness',
    term: 'Freshness',
    definition:
      'How old the newest data in a store can be, compared with the source. A warehouse loaded every hour has a freshness of up to one hour plus the load time.',
  },
  {
    id: 'hot-standby',
    term: 'Hot standby (read replica)',
    definition:
      'A PostgreSQL replica that replays the WAL of the primary and accepts read-only queries. It is an asynchronous copy, usually seconds behind.',
    aws: 'Amazon RDS read replica, Aurora Replica',
    gcp: 'Cloud SQL read replica',
    azure: 'Azure Database for PostgreSQL read replica',
  },
  {
    id: 'replication-conflict',
    term: 'Replication conflict',
    definition:
      'On a hot standby, a WAL record that would remove row versions that a running query still needs. After `max_standby_streaming_delay` (default 30 s), PostgreSQL cancels the query.',
  },
  {
    id: 'hot-standby-feedback',
    term: 'hot_standby_feedback',
    definition:
      'A replica setting that tells the primary which rows the replica queries still need. It stops the cancels, but the primary keeps dead rows longer and its tables bloat.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-7-oltp-olap',
    title: 'Separate OLTP and OLAP stores',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'checkout API', col: 0, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'primary (OLTP)', sub: 'PostgreSQL', col: 1, row: 0 },
      { id: 'load', kind: 'process', label: 'load job', sub: 'hourly', col: 2, row: 0 },
      { id: 'an', kind: 'client', label: 'analyst', sub: 'dashboard', col: 1, row: 1 },
      { id: 'wh', kind: 'datastore', label: 'warehouse', sub: 'OLAP, columns', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'pri', kind: 'sync', label: 'short queries' },
      { id: 'e2', from: 'pri', to: 'load', kind: 'async', label: 'changes' },
      { id: 'e3', from: 'load', to: 'wh', kind: 'async', label: 'batch load' },
      { id: 'e4', from: 'an', to: 'wh', kind: 'sync', label: 'aggregate SQL' },
    ],
    steps: [
      {
        caption: 'The checkout API sends many short queries by key to the primary. Each one reads a few rows.',
        active: ['svc', 'pri', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A load job copies changes to the warehouse once per hour. The primary does one cheap read of recent rows.',
        active: ['pri', 'load', 'wh', 'e2', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Analysts run long aggregate queries on the warehouse. The primary never sees them.',
        active: ['an', 'wh', 'e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd10-7-row-vs-column',
    title: 'Row layout and column layout',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'rs', kind: 'datastore', label: 'row store', sub: 'PostgreSQL heap', col: 0, row: 0 },
      { id: 'r1', kind: 'note', label: 'row 1: 40 cols', sub: 'together on disk', col: 0, row: 1 },
      { id: 'r2', kind: 'note', label: 'row 2: 40 cols', sub: 'together on disk', col: 0, row: 2 },
      { id: 'cs', kind: 'datastore', label: 'column store', sub: 'warehouse', col: 2, row: 0 },
      { id: 'c1', kind: 'note', label: 'date: d1 d2 d3', sub: 'one file block', col: 2, row: 1 },
      { id: 'c2', kind: 'note', label: 'amount: a1 a2 a3', sub: 'one file block', col: 2, row: 2 },
      { id: 'q', kind: 'note', label: 'query needs 3', sub: 'of 40 columns', col: 1, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'rs', to: 'r1', kind: 'link' },
      { id: 'l2', from: 'r1', to: 'r2', kind: 'link' },
      { id: 'l3', from: 'cs', to: 'c1', kind: 'link' },
      { id: 'l4', from: 'c1', to: 'c2', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The row store must read every page of the table, with all 40 columns, to sum one column.',
        active: ['rs', 'r1', 'r2', 'q', 'l1', 'l2'],
      },
      {
        caption: 'The column store reads only the blocks of the 3 needed columns. Repeated values, such as dates and regions, compress well.',
        active: ['cs', 'c1', 'c2', 'q', 'l3', 'l4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.7',
  title: 'OLTP, OLAP, and analytics stores',
  minutes: 20,
  objectives: [
    'Find an analytics query that runs on the primary database. Select a better store.',
    'Estimate the bytes that a row store and a column store read for one aggregate query.',
    'Predict the effect of a long analytics query on the primary and on a hot-standby replica.',
  ],
  pretest: [
    {
      id: '10.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A report query on the primary runs for 9 minutes. A dashboard starts it every 5 minutes. What happens over one hour?',
      options: [
        {
          id: 'a',
          text: 'The runs overlap and pile up. Each holds a connection and an old snapshot, so pool waits and dead rows grow.',
          correct: true,
          why: 'A new run starts before the last one ends. More copies compete for I/O, so each run gets slower, and the pile grows.',
        },
        {
          id: 'b',
          text: 'Each run waits for the previous one, so only one runs at a time.',
          correct: false,
          why: 'Nothing in the database serializes two identical read queries. They run in parallel.',
        },
        {
          id: 'c',
          text: 'The second run uses the cached result of the first one.',
          correct: false,
          why: 'PostgreSQL has no result cache. A large sequential scan uses only a small ring of shared buffers. But it fills the operating system page cache and pushes out hot checkout pages.',
        },
      ],
      explanation: 'When the interval is shorter than the run time, the load grows until something fails.',
    },
    {
      id: '10.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A query sums one column of a 40-column table with 400 million rows. Which store reads fewer bytes from disk?',
      options: [
        {
          id: 'a',
          text: 'A column store, because it reads only the needed columns, and they compress well.',
          correct: true,
          why: 'It reads a few bytes per row instead of the full row of about 250 bytes.',
        },
        {
          id: 'b',
          text: 'A row store with a B-tree index on the summed column.',
          correct: false,
          why: 'The query needs every row. An index does not decrease the rows that a full aggregate must read.',
        },
        {
          id: 'c',
          text: 'Both read the same, because both must touch every row.',
          correct: false,
          why: 'Both touch every row, but the column store touches only one column of it.',
        },
      ],
      explanation: 'Storage layout decides the bytes read by an aggregate. Indexes help find few rows, not read all of them.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The agent adds `/admin/revenue-report`. It runs a `GROUP BY` over 400 million order rows on the primary. A dashboard calls it every 5 minutes, and each run takes 9 minutes, so the runs overlap.',
    },
    {
      kind: 'p',
      text: 'Checkout p99 goes from 80 ms to 1.2 s. The pool shows acquire waits. The age of the oldest transaction snapshot keeps growing, and so does `n_dead_tup` on the hot tables.',
    },
  ],
  segments: [
    {
      id: '10.7.s1',
      heading: 'Two workload shapes',
      blocks: [
        {
          kind: 'p',
          text: '{{term:oltp|OLTP}} is many short requests, a few rows each, by key, with many writes. {{term:olap|OLAP}} is few long queries over millions of rows and few columns. One engine tuned for one shape is slow for the other.',
        },
        {
          kind: 'table',
          head: ['Dimension', 'OLTP', 'OLAP'],
          rows: [
            ['Rows per query', '1 to 100', 'Millions to billions'],
            ['Columns per query', 'Most of the row', 'A few of many'],
            ['Concurrency', 'Thousands of requests per second', 'Tens of queries'],
            ['Latency target', 'Milliseconds', 'Seconds to minutes'],
            ['Writes', 'Many single-row writes', 'Batch loads'],
          ],
        },
        { kind: 'diagram', diagramId: 'd10-7-oltp-olap', caption: 'Keep the two shapes on different stores.' },
      ],
    },
    {
      id: '10.7.s2',
      heading: 'Row and column storage',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:row-store}} keeps each row together, so it reads all columns to aggregate one. A {{term:column-store}} keeps each column together. It reads only the needed columns, and it compresses well because values repeat.',
        },
        { kind: 'diagram', diagramId: 'd10-7-row-vs-column', caption: 'The same query reads 40 columns in one layout and 3 in the other.' },
        {
          kind: 'p',
          text: 'Column stores are slow for single-row updates, so they are a poor fit for the service path. {{term:columnar-file|Columnar files}} such as Parquet bring the same layout to object storage.',
        },
      ],
    },
    {
      id: '10.7.s3',
      heading: 'The cost on the primary',
      blocks: [
        {
          kind: 'list',
          items: [
            'CPU, disk I/O, and the operating system page cache go to the report instead of checkout.',
            'The query holds a connection from the {{term:connection-pool|pool}} for minutes (07.7).',
            'It holds an old snapshot, so the {{term:xmin-horizon}} stops. Vacuum cannot remove {{term:dead-tuple|dead tuples}} on any table of the database (09.4).',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a report on the orders table bloat the sessions table?',
          answer:
            'Vacuum removes a dead row only if no running transaction can still see it. The report snapshot is minutes old, so every row deleted or updated since then stays, in every table.',
        },
        {
          kind: 'p',
          text: 'If a report must stay on the primary for a short time, add guardrails. Run it as a separate role with a {{term:statement-timeout}}, through a separate small pool, and never more than one at a time.',
        },
      ],
    },
    {
      id: '10.7.s4',
      heading: 'The options',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:hot-standby}} replica is an asynchronous copy, seconds behind (details in 21.3 and 23.1). A long query on it meets a {{term:replication-conflict}}. PostgreSQL cancels it after `max_standby_streaming_delay`, default 30 s. {{term:hot-standby-feedback}} stops the cancel, but the primary keeps dead rows.',
        },
        {
          kind: 'table',
          head: ['Option', 'Freshness', 'Query latency', 'Effect on primary', 'Relative cost'],
          rows: [
            ['Query on the primary', 'Live', 'Minutes, and slows checkout', 'High: I/O, pool, vacuum', 'None extra'],
            ['Hot-standby replica', 'Seconds', 'Minutes; cancels after 30 s', 'Bloat if feedback is on', 'One more instance'],
            ['{{term:data-warehouse|Data warehouse}} (Redshift, BigQuery)', 'Minutes to hours', 'Seconds', 'One load job', 'Cluster or per-query charge'],
            ['Query engine on Parquet (Athena)', 'Hours, per export', 'Seconds to minutes', 'One export job', 'Per byte scanned'],
          ],
        },
        {
          kind: 'p',
          text: 'Data reaches the warehouse by {{term:etl-elt|ETL or ELT}} batch jobs, or by change capture. Each path adds its own delay.',
        },
      ],
    },
    {
      id: '10.7.s5',
      heading: 'Freshness is the first question',
      blocks: [
        {
          kind: 'p',
          text: 'Ask "how old can this number be?" before you accept a store. Then select by {{term:data-freshness|freshness}}, concurrency, and query flexibility. A dashboard must show "data as of <time>", so nobody reads an old number as live.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A finance number without its load time leads to wrong decisions. Put "data as of" into the dashboard spec as a requirement.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a store for a finance dashboard',
    problem: [
      {
        kind: 'p',
        text: 'Finance needs daily revenue by region for 3 years. 50 analysts use the dashboard, and a freshness of 1 hour is acceptable. The orders table has 400 million rows of about 250 bytes and 40 columns.',
      },
    ],
    steps: [
      { text: 'Shape: an aggregate over all rows, 3 of 40 columns, 50 users, no writes from users. This is OLAP.', fade: 0 },
      { text: 'Row store read: 400 million rows × 250 bytes = 100 GB per query.', fade: 0 },
      { text: 'Column store read: date (4 B) + region (2 B, dictionary) + amount (8 B) = 14 B per row. 14 B × 400 million ≈ 5.6 GB before compression, about 1 to 2 GB after.', fade: 1 },
      { text: 'A freshness of 1 hour allows an hourly batch load.', fade: 0 },
      { text: 'Decision: a warehouse with an hourly load. Reject the replica: 50 analysts with long queries give cancels, or bloat on the primary with feedback on.', fade: 2 },
      { text: 'Add the "data as of" time to the dashboard spec.', fade: 0 },
    ],
    result:
      'A warehouse reads about 50 to 100 times fewer bytes per query and keeps the load off the primary. The 1-hour freshness is stated on the dashboard.',
  },
  failureModes: [
    {
      title: 'Analytics on the primary',
      symptom: 'Checkout p99 rises from 80 ms to over 1 s during report runs. Pool acquire timeouts appear.',
      signals:
        '`pg_stat_activity` shows the report query `active` for 9 minutes, several times. `age(backend_xmin)` of that session grows. `n_dead_tup` grows on hot tables.',
      fix: 'Cancel the queries with `pg_cancel_backend`. Add a `statement_timeout` to the report role. Then move the report to a warehouse.',
    },
    {
      title: 'Replica conflict',
      symptom: 'Reports on the replica fail after about 30 seconds, more often when the primary is busy.',
      signals:
        'Report logs show `ERROR: canceling statement due to conflict with recovery` with `DETAIL: User query might have needed to see row versions that must be removed.`',
      fix: 'Use a warehouse for long queries. Do not turn on `hot_standby_feedback` on a shared replica without a bloat check on the primary.',
    },
    {
      title: 'Stale number read as live',
      symptom: 'Finance reports a mismatch between the dashboard and the order system.',
      signals: 'The dashboard has no load time. The last load job finished 3 hours ago, or failed.',
      fix: 'Show the load time on every panel. State the freshness in the spec, and alert when a load is late.',
    },
  ],
  drill: {
    id: '10.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the revenue report endpoint for the finance dashboard. Mark the lines with defects.',
    artifact: {
      title: 'admin/revenue-report.ts (agent output)',
      language: 'ts',
      lines: [
        '// GET /admin/revenue-report, mounted behind requireRole("finance").',
        '// The finance dashboard calls this endpoint every 5 minutes. Typical run: 6 to 9 minutes.',
        '// Migration 0142: CREATE INDEX CONCURRENTLY orders_created_at_idx ON orders (created_at);',
        "import type { Request, Response } from 'express';",
        "import { pool } from '../db/pool'; // shared pg.Pool of the checkout API, primary, max 20",
        '',
        'export async function revenueReport(req: Request, res: Response) {',
        "  const groupBy = String(req.query.groupBy ?? 'region');",
        "  const from = String(req.query.from ?? '2023-01-01');",
        '  const to = String(req.query.to ?? new Date().toISOString().slice(0, 10));',
        '',
        '  const sql = `',
        "    SELECT date_trunc('day', o.created_at) AS day,",
        '           o.${groupBy} AS dim,',
        '           sum(o.amount_cents) AS revenue_cents,',
        '           count(*) AS orders',
        '    FROM orders o',
        '    WHERE o.created_at >= $1 AND o.created_at < $2',
        "      AND o.status = 'paid'",
        '    GROUP BY 1, 2',
        '    ORDER BY 1, 2`;',
        '',
        '  const client = await pool.connect();',
        '  try {',
        '    const result = await client.query(sql, [from, to]);',
        '    res.json({ rows: result.rows });',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [2, 5, 23],
        title: 'A 9-minute report on the primary pool, with no timeout',
        why: 'The report runs on the checkout pool and primary, with no `statement_timeout`. Runs start every 5 minutes and last up to 9, so they overlap. Each one holds a connection and an old snapshot, so checkout waits and tables bloat.',
        fix: 'Move the report to a warehouse with an hourly load. Until then, use a separate role with `statement_timeout`, a pool of 1 connection, and a cached result that the dashboard reads.',
      },
      {
        lines: [8, 14],
        title: 'Column name from the query string goes into SQL text (security)',
        why: '`groupBy` is inserted into the SQL as an identifier. Parameters cannot protect identifiers. An input such as `region, (SELECT password_hash FROM users LIMIT 1)` changes the query and can read other tables.',
        fix: 'Map the input through an allow-list: `{ region: "o.region", channel: "o.channel" }`. Reject every other value with 400.',
      },
    ],
    decoys: [
      {
        lines: [3],
        why: 'The index on `created_at` does not make a 3-year report fast, because the query still reads most of the table. But it is not a defect: it serves other queries by date.',
      },
      {
        lines: [18],
        why: 'The dates go in as parameters `$1` and `$2`, so they cannot change the query.',
      },
    ],
    explanation:
      'Line 18 shows that the agent knows parameters. Line 14 shows that it forgot that identifiers are not parameters (07.9). The placement defect is in the comments: compare the run time with the refresh interval.',
  },
  retrieval: [
    {
      id: '10.7.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An events table has 1 billion rows of about 180 bytes. A query counts events per day per country. In a column store it reads the timestamp (8 B) and country (2 B, dictionary). About how many GB does the column store read before compression?',
      unit: 'GB',
      answer: 10,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Bytes per row read: 8 + 2 = 10 B.',
        'Total: 1 billion × 10 B = 10 GB before compression.',
        'Compare the row store: 1 billion × 180 B = 180 GB, about 18 times more.',
      ],
      explanation:
        'Bytes read = rows × bytes of the needed columns. In a per-byte-scanned engine such as Athena or BigQuery on demand, this number is also the cost driver.',
    },
    {
      id: '10.7.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Support agents need a page that shows the last 30 days of orders of one customer, live. 200 agents use it all day. The agent proposes the data warehouse, loaded every hour. What do you approve?',
      options: [
        {
          id: 'a',
          text: 'A query by customer id on the primary or a replica, with an index on `(customer_id, created_at)`.',
          correct: true,
          why: 'This is an OLTP shape: one customer, few rows, by key, and live data. An index makes it a millisecond query.',
        },
        {
          id: 'b',
          text: 'The warehouse, because it is the analytics store.',
          correct: false,
          why: 'The page needs live data, and the warehouse is up to an hour behind. Agents would see orders that are missing or out of date.',
        },
        {
          id: 'c',
          text: 'A new search engine for orders.',
          correct: false,
          why: 'The query is by key and date, with no text search. A new store adds lag and work for no gain.',
        },
        {
          id: 'd',
          text: 'Athena over a daily Parquet export.',
          correct: false,
          why: 'The data is a day old, and each query has seconds of latency and a per-byte charge.',
        },
      ],
      explanation: 'The word "report" does not decide the store. The shape and the freshness decide it.',
    },
    {
      id: '10.7.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A 4-minute report runs on a hot-standby replica with default settings. The primary updates and vacuums the orders table during the run. What is the most likely result?',
      options: [
        {
          id: 'a',
          text: 'The replica cancels the report after about 30 s of replay delay, with `canceling statement due to conflict with recovery`.',
          correct: true,
          why: 'Vacuum on the primary removes row versions that the report still needs. The replica waits up to `max_standby_streaming_delay` (30 s), then cancels the query.',
        },
        {
          id: 'b',
          text: 'The report completes, and the replica falls 4 minutes behind.',
          correct: false,
          why: 'This happens only if the delay setting is -1 (wait forever). The default limit is 30 s.',
        },
        {
          id: 'c',
          text: 'The primary keeps the old row versions until the report ends, and the report completes.',
          correct: false,
          why: 'This happens only with `hot_standby_feedback = on`. It is off by default.',
        },
      ],
      explanation:
        'A replica for long reports needs a decision: accept cancels, accept a lagging replica, or accept bloat on the primary. A warehouse avoids the choice.',
    },
    {
      id: '10.7.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'e'],
      multiple: true,
      prompt: 'An analytics query runs for minutes on the primary. Which effects can follow? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Vacuum cannot remove dead tuples in other tables of the same database.',
          correct: true,
          why: 'The query snapshot holds the xmin horizon for the whole database, not only for the table it reads.',
        },
        {
          id: 'b',
          text: 'Checkout requests wait for a pool connection.',
          correct: true,
          why: 'Each run holds one connection of a shared pool for minutes. Overlapping runs hold several.',
        },
        {
          id: 'c',
          text: 'Checkout queries wait longer for disk I/O.',
          correct: true,
          why: 'The scan reads about 100 GB. It competes with checkout for disk throughput and for the operating system page cache.',
        },
        {
          id: 'd',
          text: 'Rows that the query reads are locked against updates.',
          correct: false,
          why: 'A plain `SELECT` takes no row locks in PostgreSQL. MVCC lets writers continue.',
        },
      ],
      explanation: 'A long read does not block writers, but it takes shared resources: connections, I/O, cache, and the vacuum horizon.',
    },
    {
      id: '10.7.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'An agent fixes a report endpoint. It now takes `sortBy` from the query string. Which version is safe?',
      options: [
        {
          id: 'a',
          text: "`const col = { date: 'day', revenue: 'revenue_cents' }[sortBy]; if (!col) return 400;` then `ORDER BY ${col}`.",
          correct: true,
          why: 'Only values from a fixed map reach the SQL text. Any other input returns 400.',
        },
        {
          id: 'b',
          text: '`ORDER BY $3` with `sortBy` as a parameter.',
          correct: false,
          why: 'A parameter is a value, not an identifier. PostgreSQL cannot use it as a column name: the query fails, or it sorts by a constant.',
        },
        {
          id: 'c',
          text: "`ORDER BY ${sortBy.replace(/'/g, '')}`",
          correct: false,
          why: 'Removing quotes does not stop identifier injection. An input such as `1, (SELECT ...)` has no quotes.',
        },
      ],
      explanation: 'Identifiers from input go through an allow-list. Values go through parameters.',
    },
  ],
  checklist: [
    'Find each query that reads more than a small share of a large table. Check where it runs.',
    'Check that every report query has a timeout, its own role, and its own small pool.',
    'Ask for the freshness requirement before you accept a store.',
    'Check that a replica used for reports has a plan for conflict cancels or for bloat on the primary.',
    'Check that identifiers from input, such as column names and sort keys, go through an allow-list.',
  ],
  glossary: [
    'oltp',
    'olap',
    'row-store',
    'column-store',
    'data-warehouse',
    'columnar-file',
    'etl-elt',
    'data-freshness',
    'hot-standby',
    'replication-conflict',
    'hot-standby-feedback',
  ],
};
