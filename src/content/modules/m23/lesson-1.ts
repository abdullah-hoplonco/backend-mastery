import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'read-routing',
    term: 'Read routing',
    definition:
      'The rule that decides which database node serves each read: the primary or a read replica. The rule depends on how much staleness each flow can accept.',
  },
  {
    id: 'primary-pin-window',
    term: 'Primary pin window',
    definition:
      'A time window after a user writes. During the window, the reads of that user go to the primary. The window must be longer than the p99 replica lag.',
  },
  {
    id: 'wal-position-check',
    term: 'WAL-position check',
    definition:
      'A read-routing rule. After a commit, the service stores the primary WAL position. A replica serves the next read only when its replay position is at or past that value.',
    aws: 'RDS for PostgreSQL read replicas: no built-in feature; the application stores and compares the LSN',
  },
  {
    id: 'reader-endpoint',
    term: 'Reader endpoint',
    definition:
      'One DNS name that spreads new connections over the read replicas of a cluster. It balances per connection, not per query.',
    aws: 'Aurora reader endpoint',
    gcp: 'AlloyDB read pool instance',
    azure: 'Azure Database for PostgreSQL virtual endpoint (read replicas)',
  },
  {
    id: 'replica-fallback',
    term: 'Replica fallback',
    definition:
      'What a read router does when replicas lag or fail: it sends their reads to the primary or sheds them. The primary must have the capacity for that load.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-replica-read',
    title: 'A read that misses the write',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Customer', sub: 'order page', col: 0, row: 1 },
      { id: 'api', kind: 'service', label: 'orders API', col: 1, row: 1 },
      { id: 'pri', kind: 'datastore', label: 'orders DB', sub: 'primary', col: 2, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'orders DB', sub: 'replica', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'api', kind: 'sync', label: 'POST /pay' },
      { id: 'e2', from: 'api', to: 'pri', kind: 'sync', label: 'UPDATE paid' },
      { id: 'e3', from: 'pri', to: 'rep', kind: 'link', label: 'WAL stream' },
      { id: 'e4', from: 'api', to: 'rep', kind: 'sync', label: 'SELECT order', labelSide: 'b' },
      { id: 'e5', from: 'api', to: 'cl', kind: 'reply', label: 'status unpaid', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The customer pays. The API receives `POST /pay`.',
        active: ['cl', 'api', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The API sets the order to paid on the primary. The commit returns at 18:02:11.400.',
        active: ['api', 'pri', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The order page loads 200 ms later. The helper sends the `SELECT` to the replica, which is 9 s behind.',
        active: ['api', 'rep', 'e4'],
        packet: 'e4',
        failed: ['e4'],
      },
      {
        caption: 'The replica has not replayed the commit. The API returns the old row: status unpaid.',
        active: ['api', 'cl', 'e5'],
        packet: 'e5',
        failed: ['e5'],
      },
      {
        caption: 'The replica replays the WAL some seconds later. The next read is correct, but the customer already opened a ticket.',
        active: ['pri', 'rep', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd23-lag-sources',
    title: 'What makes replica lag grow',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'pri', kind: 'datastore', label: 'orders DB', sub: 'primary', col: 0, row: 0 },
      { id: 'bulk', kind: 'note', label: 'bulk UPDATE', sub: '2 GB of WAL', col: 0, row: 1 },
      { id: 'rep', kind: 'datastore', label: 'orders DB', sub: 'replica', col: 1, row: 0 },
      { id: 'rpt', kind: 'process', label: 'report query', sub: '40 s on replica', col: 1, row: 1 },
      { id: 'api', kind: 'service', label: 'orders API', sub: 'user reads', col: 2, row: 0 },
    ],
    edges: [
      { id: 'w1', from: 'bulk', to: 'pri', kind: 'link', label: 'writes WAL' },
      { id: 'w2', from: 'pri', to: 'rep', kind: 'link', label: 'WAL stream' },
      { id: 'w3', from: 'rpt', to: 'rep', kind: 'link', label: 'replay waits' },
      { id: 'w4', from: 'api', to: 'rep', kind: 'sync', label: 'SELECT' },
    ],
    steps: [
      {
        caption: 'A bulk update writes 2 GB of WAL in one minute. The replica replays WAL with one process, so it falls behind.',
        active: ['bulk', 'pri', 'rep', 'w1', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'A 40 s report on the replica needs old row versions. Replay of the cleanup records waits for the report, up to `max_standby_streaming_delay`.',
        active: ['rpt', 'rep', 'w3'],
        failed: ['w3'],
      },
      {
        caption: 'User reads on the same replica now see data that is many seconds old. The report and the user flow share one lag.',
        active: ['api', 'rep', 'w4'],
        failed: ['w4'],
        packet: 'w4',
      },
    ],
  },
  {
    id: 'd23-fallback',
    title: 'All replicas lag: the reads go back',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'orders API', col: 0, row: 0 },
      { id: 'rtr', kind: 'service', label: 'read router', sub: 'lag limit 5 s', col: 1, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'orders DB', sub: 'CPU 78% → 100%', col: 2, row: 0 },
      { id: 'ra', kind: 'datastore', label: 'replica A', sub: 'lag 20 s', col: 0, row: 1 },
      { id: 'rb', kind: 'datastore', label: 'replica B', sub: 'lag 25 s', col: 1, row: 1 },
      { id: 'shed', kind: 'note', label: 'shed list reads', sub: '503 + Retry-After', col: 2, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'app', to: 'rtr', kind: 'sync', label: 'reads' },
      { id: 'f2', from: 'rtr', to: 'ra', kind: 'sync', label: 'stale-ok' },
      { id: 'f3', from: 'rtr', to: 'rb', kind: 'sync', label: 'stale-ok' },
      { id: 'f4', from: 'rtr', to: 'pri', kind: 'sync', label: 'all reads' },
      { id: 'f5', from: 'rtr', to: 'shed', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Normal state: the router sends stale-tolerant reads to replicas A and B, and the other reads to the primary.',
        active: ['app', 'rtr', 'ra', 'rb', 'f1', 'f2', 'f3'],
        packet: 'f2',
      },
      {
        caption: 'A bulk job on the primary makes both replicas lag past the 5 s limit. The router removes them.',
        active: ['rtr', 'ra', 'rb'],
        failed: ['ra', 'rb'],
      },
      {
        caption: 'Every read now goes to the primary. Its CPU goes from 78% to 100%, and write p99 increases ten times.',
        active: ['rtr', 'pri', 'f4'],
        packet: 'f4',
        failed: ['pri'],
      },
      {
        caption: 'The correct fallback sheds stale-tolerant reads, such as product lists, and keeps the primary for reads that need fresh data.',
        active: ['rtr', 'shed', 'f5', 'pri'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.1',
  title: 'Read replicas and read routing',
  minutes: 22,
  objectives: [
    'Find a read-after-write defect from reads sent to replicas.',
    'Select a read-routing rule (primary pin window, WAL-position check, or primary only) for four flows, and state its cost.',
    'Estimate the replica count for a read load, including the load that returns to the primary when replicas lag.',
  ],
  pretest: [
    {
      id: '23.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service writes a row on the primary and commits. 200 ms later it reads the same row from an asynchronous read replica. Replica lag is 9 s. What does the read return?',
      options: [
        {
          id: 'a',
          text: 'The old version of the row, from before the write.',
          correct: true,
          why: 'The replica replays the WAL after the commit. With 9 s of lag, the commit is not on the replica yet, so the read sees the old row.',
        },
        {
          id: 'b',
          text: 'The new version, because the commit waited for the replica.',
          correct: false,
          why: 'An asynchronous replica does not delay the commit. The primary confirms the commit after its own WAL flush only.',
        },
        {
          id: 'c',
          text: 'An error, because the row is locked on the replica.',
          correct: false,
          why: 'Replicas do not hold the row locks of the primary. A read on a replica never waits for a primary transaction.',
        },
        {
          id: 'd',
          text: 'The new version, because the replica forwards a missing row to the primary.',
          correct: false,
          why: 'PostgreSQL replicas never forward reads. The replica answers from its own state, which is behind.',
        },
      ],
      explanation:
        'A read replica is a copy that is behind by the replica lag. A read on it can miss any write from the last N seconds, including the write of the same user.',
    },
    {
      id: '23.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A read router removes a replica when its lag passes 5 s. During a bulk job, both replicas lag 20 s. The router sends their reads to the primary. Which result is most probable?',
      options: [
        {
          id: 'a',
          text: 'The primary gets all reads plus all writes, and its CPU and write latency rise sharply.',
          correct: true,
          why: 'The replicas carried most of the reads. When they leave, the primary must serve that load in addition to the writes.',
        },
        {
          id: 'b',
          text: 'Nothing visible: the primary was sized for the full load before the replicas existed.',
          correct: false,
          why: 'Teams usually add replicas because the primary could not hold the load. The fallback returns the primary to that overloaded state.',
        },
        {
          id: 'c',
          text: 'Reads fail with errors until the replicas catch up.',
          correct: false,
          why: 'The router in this setup falls back to the primary. Reads succeed, but slowly, and the writes slow down too.',
        },
      ],
      explanation:
        'A fallback moves load, it does not remove it. A review must check if the primary can hold the fallback load, or if the router sheds some reads.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent moved every `SELECT` of the checkout service to two RDS for PostgreSQL read replicas. Primary CPU dropped from 78% to 41%. The change passed all tests.',
    },
    {
      kind: 'p',
      text: 'The next day, support received 340 tickets: "I paid, but my order shows as unpaid." The order page loads 200 ms after the payment write. `ReplicaLag` is 0–2 s at night and 8–15 s at the 18:00 peak.',
    },
  ],
  segments: [
    {
      id: '23.1.s1',
      heading: 'What a replica can serve',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:hot-standby|read replica}} replays the WAL of the primary after each commit. Each read on it can miss the last seconds of writes, as lesson 19.2 shows with {{term:replication-lag|replication lag}}. The lag is not fixed. It grows with the write rate.',
        },
        { kind: 'diagram', diagramId: 'd23-replica-read', caption: 'Step through the payment flow. The read goes to the replica before the replica replays the commit.' },
        {
          kind: 'list',
          items: [
            'A replica can serve reads that accept staleness: reports, search pages, and lists that other users changed.',
            'A replica must not serve a read that decides a write, such as a stock check before a reservation.',
            'A replica must not serve a read that the same user expects to see after a write. This is the {{term:read-your-writes|read-your-writes}} guarantee.',
          ],
        },
        {
          kind: 'ask',
          question: 'Tests passed, but production failed. Why did the test suite not find the stale read?',
          answer:
            'The test database has no replica, or its replica has near-zero lag because there is no write load. The defect appears only when lag is larger than the time between the write and the read. Production at peak has 8–15 s of lag.',
        },
      ],
    },
    {
      id: '23.1.s2',
      heading: 'Routing rules and their cost',
      blocks: [
        {
          kind: 'p',
          text: '{{term:read-routing|Read routing}} decides where each read goes. There are four common rules, from the cheapest to the strictest. Each flow in a service needs its own rule.',
        },
        {
          kind: 'table',
          head: ['Rule', 'Staleness for the writer', 'Primary load', 'Code cost'],
          rows: [
            ['1. Route by endpoint: stale-tolerant endpoints go to replicas', 'Up to the full lag', 'Lowest', 'A flag per endpoint'],
            ['2. {{term:primary-pin-window|Primary pin window}}: after a write, that user reads from the primary for N seconds', 'None, if N > p99 lag', 'Grows with the write rate', 'A timestamp per user session'],
            ['3. {{term:wal-position-check|WAL-position check}}: read a replica only if it replayed the commit', 'None', 'Low: only lagging reads go to the primary', 'Store and compare an LSN'],
            ['4. Primary only: reads inside a write transaction and `SELECT ... FOR UPDATE`', 'None', 'Highest', 'None'],
          ],
        },
        {
          kind: 'p',
          text: 'For rule 3, the service runs `SELECT pg_current_wal_lsn()` after the commit and stores the {{term:lsn|LSN}} in the session. Before a read, it compares that value with `pg_last_wal_replay_lsn()` on the replica, the {{term:replay-lsn|replay position}}. If the replica is behind, the read goes to the primary.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A replica rejects `SELECT ... FOR UPDATE` with `cannot execute SELECT FOR UPDATE in a read-only transaction`. A helper that routes by the first word of the SQL sends this statement to the replica. Reads that take locks or run inside a write transaction must use the primary.',
        },
      ],
    },
    {
      id: '23.1.s3',
      heading: 'Lag is not constant',
      blocks: [
        {
          kind: 'p',
          text: 'Lag grows with the write rate, with large transactions, and with long queries on the replica. A long replica query either gets cancelled or holds back replay. Lesson 10.7 teaches the {{term:replication-conflict|replication conflict}} rules and `hot_standby_feedback`.',
        },
        { kind: 'diagram', diagramId: 'd23-lag-sources', caption: 'A bulk write and a long report both add lag for the user reads on the same replica.' },
        {
          kind: 'p',
          text: 'The review point: a long report on a replica that user flows also read from adds lag to those flows. Give long reports their own replica, or an analytics store. Then set a large `max_standby_streaming_delay` only on that replica.',
        },
      ],
    },
    {
      id: '23.1.s4',
      heading: 'Health checks and fallback',
      blocks: [
        {
          kind: 'p',
          text: 'A read router removes a replica when its lag passes a limit. When all replicas lag, all reads go back to the primary. This is the {{term:replica-fallback|replica fallback}}. The primary must hold that load, or the router must shed the stale-tolerant reads.',
        },
        { kind: 'diagram', diagramId: 'd23-fallback', caption: 'The fallback moves the read load back to the primary. Shed the reads that can wait.' },
        {
          kind: 'p',
          text: 'The Aurora {{term:reader-endpoint|reader endpoint}} balances by DNS, once per new connection. A long-lived {{term:connection-pool|connection pool}} stays on the same replica for hours. A new replica gets no traffic until connections close. Set a maximum connection lifetime, for example `maxLifetimeSeconds: 300` in `pg`.',
        },
        {
          kind: 'ask',
          question: 'All replicas lag 20 s and the primary is at 100% CPU. A teammate wants to restart the replicas. What happens?',
          answer:
            'A restart does not remove the lag. The replica must still replay the same WAL, and it also loses its buffer cache. The lag grows during the restart, and reads stay on the primary longer. Shed the stale-tolerant reads and slow the bulk job instead.',
        },
      ],
    },
    {
      id: '23.1.s5',
      heading: 'How many replicas',
      blocks: [
        {
          kind: 'p',
          text: 'Replicas needed = read QPS for replicas ÷ safe QPS per replica, rounded up, plus one for the loss of a replica. Then check the fallback. Can the primary take the stale-intolerant reads, the writes, and the replica reads when all replicas lag?',
        },
        {
          kind: 'table',
          head: ['Item', 'Value', 'Note'],
          rows: [
            ['Total read QPS', '12,000', 'Peak'],
            ['Share that tolerates staleness', '75% = 9,000 QPS', 'Product list, reports'],
            ['Safe QPS per replica', '4,000', 'Measured at 60% CPU'],
            ['Replicas', '⌈9,000 ÷ 4,000⌉ = 3, plus 1 = 4', 'N+1'],
            ['Fallback load on the primary', '3,000 + 9,000 = 12,000 read QPS', 'Primary is sized for 6,000: shed reads'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Route five checkout flows and size the replicas',
    problem: [
      {
        kind: 'p',
        text: 'A checkout service has five read flows: product list, cart after "add item", order page after payment, admin report, and stock check before a reservation. Peak read load is 12,000 QPS. Replica lag is 1–15 s. Select a rule for each flow and size the replicas.',
      },
    ],
    steps: [
      {
        text: 'Classify each flow. Stale-tolerant: product list and admin report. Not tolerant: cart after "add item", order page after payment, and stock check before a reservation.',
        fade: 0,
      },
      {
        text: 'Send the product list and the admin report to replicas. Give the admin report its own replica, so its long queries do not add lag to user reads.',
        fade: 0,
      },
      {
        text: 'Order page and cart after a write: use the WAL-position check. Store `pg_current_wal_lsn()` after the commit, and read a replica only if its replay LSN is at or past it.',
        fade: 1,
      },
      {
        text: 'Stock check before a reservation: run it on the primary, inside the write transaction, with `SELECT ... FOR UPDATE`.',
        fade: 0,
      },
      {
        text: 'Size: 9,000 QPS go to replicas. At 4,000 safe QPS each, ⌈9,000 ÷ 4,000⌉ = 3 replicas, plus one for a loss: 4 user replicas.',
        fade: 1,
      },
      {
        text: 'Fallback check: when all replicas lag, the primary gets 3,000 + 9,000 = 12,000 read QPS, but it is sized for 6,000. The router must shed product-list reads first.',
        fade: 2,
      },
    ],
    result:
      'Two flows use replicas, two use the WAL-position check, and one stays on the primary. Four user replicas carry the load, plus one report replica. The fallback sheds product-list reads, so the primary survives a lag event.',
  },
  failureModes: [
    {
      title: 'Read-your-writes failure',
      symptom: 'Users see a 404 or the old state right after a successful write. Support tickets say "I paid, but it shows unpaid."',
      signals:
        'The error count rises when `ReplicaLag` rises at peak. The same request against the primary returns the new row. Traces show the write span on the primary and the next read span on a replica within 1 s.',
      fix: 'Use a WAL-position check or a primary pin window for that flow. Add a test that sets a replica delay (for example with `recovery_min_apply_delay = 5s`) and runs write-then-read flows.',
    },
    {
      title: 'Replica query cancels',
      symptom: 'The nightly report fails on some nights and not on others.',
      signals:
        'The report job log shows `ERROR: canceling statement due to conflict with recovery` and `DETAIL: User query might have needed to see row versions that must be removed.` The cancels match bulk updates on the primary.',
      fix: 'Run long reports on a dedicated replica with a larger `max_standby_streaming_delay`, where no user flow reads. Or move the report to an analytics store.',
    },
    {
      title: 'Fallback overload',
      symptom: 'During a bulk job, all API latency rises, including writes that never touch a replica.',
      signals:
        'The router logs `replica removed: lag 21.4s > 5s` for every replica. Primary CPU goes to 100%. Write p99 rises from 12 ms to 140 ms.',
      fix: 'Mitigate first: shed stale-tolerant reads at the router and pause the bulk job. Do not restart the replicas, because a restart adds catch-up time. Later, size the primary for the fallback or define the shed list in the spec.',
    },
  ],
  drill: {
    id: '23.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the data-access module for the checkout service after the move to read replicas. Mark every line that causes a defect under load, concurrency, or attack. Some lines look risky but are correct.',
    artifact: {
      title: 'checkout/db.ts (agent output)',
      language: 'ts',
      lines: [
        "import { Pool, type PoolClient } from 'pg';",
        "import { config } from './config';",
        '',
        'export const primaryPool = new Pool({',
        '  connectionString: config.primaryUrl, // from Secrets Manager at startup',
        '  max: 40,',
        '  maxLifetimeSeconds: 300,',
        '});',
        '',
        'export const replicaPool = new Pool({',
        "  connectionString: 'postgres://postgres:Chk0ut-2026!@orders-ro.c8x1.us-east-1.rds.amazonaws.com:5432/orders',",
        '  max: 80,',
        '  maxLifetimeSeconds: 300,',
        '});',
        '',
        '// Route reads to replicas to cut primary CPU.',
        'export const db = {',
        '  query(sql: string, params: unknown[] = []) {',
        "    const isRead = sql.trimStart().toUpperCase().startsWith('SELECT');",
        '    return (isRead ? replicaPool : primaryPool).query(sql, params);',
        '  },',
        '};',
        '',
        'export async function markPaid(orderId: string, paymentId: string) {',
        '  await db.query(',
        "    \"UPDATE orders SET status = 'paid', payment_id = $2 WHERE id = $1\",",
        '    [orderId, paymentId],',
        '  );',
        '}',
        '',
        'export async function getOrderAfterPayment(orderId: string) {',
        "  const { rows } = await db.query('SELECT id, status, total FROM orders WHERE id = $1', [orderId]);",
        '  return rows[0] ?? null;',
        '}',
        '',
        'export async function reserveStock(sku: string, qty: number) {',
        "  const lockSql = 'SELECT available FROM stock WHERE sku = $1 FOR UPDATE';",
        '  let row;',
        '  try {',
        '    row = (await db.query(lockSql, [sku])).rows[0];',
        '  } catch {',
        '    // Replica rejected the lock. Fall back to a plain read.',
        "    row = (await db.query('SELECT available FROM stock WHERE sku = $1', [sku])).rows[0];",
        '  }',
        "  if (!row || row.available < qty) throw new Error('OUT_OF_STOCK');",
        "  await db.query('UPDATE stock SET available = available - $2 WHERE sku = $1', [sku, qty]);",
        '}',
        '',
        '// Nightly revenue report. Data up to 5 minutes old is acceptable (finance sign-off).',
        'export async function revenueReport(day: string) {',
        '  return db.query(',
        "    'SELECT currency, sum(total) FROM orders WHERE paid_at::date = $1 GROUP BY currency',",
        '    [day],',
        '  );',
        '}',
      ],
    },
    defects: [
      {
        lines: [32],
        title: 'The order page reads a replica right after the payment write',
        why: '`getOrderAfterPayment()` runs about 200 ms after `markPaid()` commits. The helper sends the `SELECT` to a replica with 8–15 s of lag at peak, so the customer sees "unpaid". This is a read-your-writes failure.',
        fix: 'Store `pg_current_wal_lsn()` after `markPaid()` and use a WAL-position check, or read this flow from `primaryPool`. Remove the routing-by-first-word rule.',
      },
      {
        lines: [19, 20, 40, 41, 42, 43, 46],
        title: 'The locking read goes to the replica, and the fallback reads with no lock',
        why: 'The helper sends `SELECT ... FOR UPDATE` to the replica, which rejects it as a read-only transaction. The catch block then reads with no lock, also from the replica. Two parallel reservations both pass the check and oversell the stock. On the primary, the code is still wrong: each `pool.query` is its own transaction, so the lock ends before the `UPDATE`.',
        fix: 'Run the check and the update in one transaction on `primaryPool`: `BEGIN; SELECT ... FOR UPDATE; UPDATE ...; COMMIT`. Or use one conditional `UPDATE stock SET available = available - $2 WHERE sku = $1 AND available >= $2`.',
      },
      {
        lines: [11],
        title: 'The replica connection uses the admin user and a literal password',
        why: 'The `postgres` user is the RDS master user, with rights to read and change every table. The password is in the source code, so every person and tool with repository access has it. A replica is read-only, but the same credential works on the primary.',
        fix: 'Load the replica URL from Secrets Manager like the primary URL. Use a role with `SELECT` on the needed tables only. Rotate the leaked master password.',
      },
    ],
    decoys: [
      {
        lines: [50, 51, 52, 53],
        why: 'The revenue report tolerates 5 minutes of staleness, and finance accepted it. A replica is the correct place for it. It needs a dedicated replica only if it runs long.',
      },
      {
        lines: [7, 13],
        why: '`maxLifetimeSeconds: 300` closes connections after 5 minutes. New connections spread over the replicas, so a new replica gets traffic. This is correct.',
      },
    ],
    explanation:
      'The three defects interact. Routing by the first SQL word sends a fresh-read flow and a locking read to the replica. The catch block hides the lock failure, so the oversell has no error in the logs. The admin credential makes any later mistake more dangerous. The report and the pool lifetime are correct.',
  },
  retrieval: [
    {
      id: '23.1.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 18:05 support reports "order shows unpaid after payment". Payments succeed in the payment provider. Diagnose the cause and select the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Orders replicas and support tickets, 17:30–18:30',
                unit: 's / tickets per 5 min',
                x: ['17:30', '17:40', '17:50', '18:00', '18:10', '18:20', '18:30'],
                series: [
                  { label: 'ReplicaLag replica-1 (s)', points: [1, 2, 4, 9, 14, 12, 6] },
                  { label: 'ReplicaLag replica-2 (s)', points: [1, 2, 5, 10, 15, 11, 5] },
                  { label: '"unpaid" tickets', points: [0, 1, 6, 31, 58, 44, 12] },
                ],
              },
            },
          ],
          prompt: 'What does the chart show?',
          options: [
            {
              id: 'a',
              text: 'The tickets rise and fall with the replica lag. The order page probably reads from a replica that has not replayed the payment.',
              correct: true,
              why: 'Both series follow the same shape. A read-your-writes failure scales with the lag, because more reads land inside the lag window.',
            },
            {
              id: 'b',
              text: 'The payment provider is slow at peak, so the payment webhook arrives late.',
              correct: false,
              why: 'The prompt says the payments succeed and the write is done. The tickets follow the database replica lag, not the provider latency.',
            },
            {
              id: 'c',
              text: 'The replicas are broken and return wrong data.',
              correct: false,
              why: 'The replicas return correct but old data. They catch up later. This is lag, not corruption.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'orders API log, trace 9f1c…',
                language: 'log',
                lines: [
                  '{"time":"2026-11-30T18:07:02.114Z","route":"POST /orders/o_81f2/pay","db":"primary","sql":"UPDATE orders SET status","rows":1,"duration_ms":6}',
                  '{"time":"2026-11-30T18:07:02.331Z","route":"GET /orders/o_81f2","db":"replica-2","sql":"SELECT id, status, total","rows":1,"status_value":"pending","duration_ms":3}',
                  '{"time":"2026-11-30T18:07:02.333Z","route":"GET /orders/o_81f2","msg":"order not paid, show pay button"}',
                ],
              },
            },
          ],
          prompt: 'Which statement does the log prove?',
          options: [
            {
              id: 'a',
              text: 'The read went to replica-2 217 ms after the write committed on the primary, and it returned the old status.',
              correct: true,
              why: 'The `db` field names the node. The times are 217 ms apart, far less than the 14 s lag at 18:10.',
            },
            {
              id: 'b',
              text: 'The `UPDATE` did not commit, because the read shows `pending`.',
              correct: false,
              why: 'The update returned 1 row in 6 ms on the primary. The read came from a different node, so it does not prove anything about the commit.',
            },
            {
              id: 'c',
              text: 'The read query is too slow and timed out.',
              correct: false,
              why: 'The read took 3 ms and returned a row. Speed is not the problem; freshness is.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Primary CPU is 52% now. A bulk price import started at 17:45 and runs for one more hour. The product list, the order page, and the admin report all read from replicas.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Route the order page read to the primary with a config switch, and pause the bulk import. Then plan a WAL-position check as the fix.',
              correct: true,
              why: 'One flow moves to the primary, which has spare CPU. Pausing the import lowers the lag for every other flow. The code fix comes after the impact stops.',
            },
            {
              id: 'b',
              text: 'Restart both replicas to clear the lag.',
              correct: false,
              why: 'A restart does not replay WAL faster. The replica restarts cold and falls further behind, and its reads move to the primary for longer.',
            },
            {
              id: 'c',
              text: 'Route every read to the primary.',
              correct: false,
              why: 'The primary has spare CPU for one flow, not for the full read load. Moving all reads repeats the fallback overload.',
            },
            {
              id: 'd',
              text: 'Add a third replica.',
              correct: false,
              why: 'A new replica takes many minutes to create and lags the same way under the same WAL rate. It does not fix the stale read.',
            },
          ],
        },
      ],
      debrief: [
        'The tickets followed the replica lag, which pointed to a stale read.',
        'The log proved it: the read ran on a replica 217 ms after the commit on the primary.',
        'The first action moved one flow to the primary and removed the lag source. The WAL-position check is the permanent fix.',
      ],
      explanation:
        'When errors follow replica lag, look for a read that runs soon after a write of the same user. Move that flow first. Do not restart replicas to fix lag.',
    },
    {
      id: '23.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A catalog service has 15,000 read QPS at peak. 80% of the reads tolerate staleness. One replica serves 3,500 QPS safely. How many replicas do you need, with one spare for the loss of a replica?',
      unit: 'replicas',
      answer: 5,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Replica reads: 15,000 × 0.8 = 12,000 QPS.',
        'Replicas for the load: 12,000 ÷ 3,500 = 3.43, rounded up to 4.',
        'Add one spare: 4 + 1 = 5 replicas.',
        'Also check the fallback: the primary must hold 3,000 fresh reads plus the writes, and a shed rule for the 12,000.',
      ],
      explanation:
        'Round up, then add the spare. A replica count without a fallback check is only half of the estimate.',
    },
    {
      id: '23.1.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'After a user edits a profile, the next profile page must show the edit. Writes are rare, reads are many. Replica lag p99 is 3 s and spikes to 30 s during bulk jobs. Which read-routing rule do you select for the profile page?',
      options: [
        {
          id: 'a',
          text: 'A WAL-position check: store the commit LSN in the session and read a replica only if it replayed that LSN.',
          correct: true,
          why: 'It is correct at any lag, including the 30 s spikes. Only the reads that hit a lagging replica go to the primary, so primary load stays low.',
        },
        {
          id: 'b',
          text: 'A primary pin window of 5 s after each write.',
          correct: false,
          why: 'The window covers the p99 of 3 s, but not the 30 s spikes. During a bulk job, users see their old profile again. A pin window must be longer than the worst lag you accept.',
        },
        {
          id: 'c',
          text: 'Read every profile page from the primary.',
          correct: false,
          why: 'This is correct, but it sends the large read load to the primary for a flow where most reads can use a replica. It removes the reason for the replicas.',
        },
        {
          id: 'd',
          text: 'Read from the replica and tell users that changes can take a moment.',
          correct: false,
          why: 'It breaks the stated requirement. Users then edit again, which creates duplicate writes and support tickets.',
        },
      ],
      explanation:
        'A pin window is cheap but assumes a lag bound. A WAL-position check measures the actual replay position, so it stays correct during lag spikes.',
    },
    {
      id: '23.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team adds a fourth Aurora replica at 10:00 to relieve three busy replicas. The service connects through the reader endpoint with a pool of long-lived connections and no maximum lifetime. At 10:30, what does the new replica show?',
      options: [
        {
          id: 'a',
          text: 'Almost no connections and almost no queries. The old replicas stay busy.',
          correct: true,
          why: 'The reader endpoint balances by DNS when a connection opens. Existing pooled connections stay on the old replicas until they close.',
        },
        {
          id: 'b',
          text: 'A quarter of the load, because the endpoint balances every query.',
          correct: false,
          why: 'The reader endpoint is a DNS name. It does not see queries, so it cannot move queries from an open connection.',
        },
        {
          id: 'c',
          text: 'More than a quarter of the load, because new replicas get priority.',
          correct: false,
          why: 'DNS rotation has no priority for new replicas. Only new connections can reach it.',
        },
      ],
      explanation:
        'Set a maximum connection lifetime, such as 5 minutes. Then new connections reach new replicas, and load spreads after a scale-out.',
    },
    {
      id: '23.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which reads must not go to an asynchronous read replica? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A stock check that decides if a reservation is allowed.',
          correct: true,
          why: 'A stale stock value lets two reservations pass the check. The check must run on the primary inside the write transaction, with a lock or a conditional update.',
        },
        {
          id: 'b',
          text: '`SELECT ... FOR UPDATE`.',
          correct: true,
          why: 'A replica rejects row locks with a read-only transaction error. Locking reads always need the primary.',
        },
        {
          id: 'c',
          text: 'The order page that a user opens right after payment.',
          correct: true,
          why: 'The user expects to see the own write. Without a WAL-position check, the replica can return the old state.',
        },
        {
          id: 'd',
          text: 'A daily sales report that accepts data up to 10 minutes old.',
          correct: false,
          why: 'The report states a staleness limit far above normal lag. A replica is the correct place for it.',
        },
        {
          id: 'e',
          text: 'A public product list that other users change.',
          correct: false,
          why: 'The reader did not make the change, so a few seconds of staleness is not visible as an error. A replica can serve it.',
        },
      ],
      explanation:
        'Ask two questions for each read. Does it decide a write? Does the same user expect to see an own write? If either answer is yes, the read needs the primary or a WAL-position check.',
    },
  ],
  checklist: [
    'Which reads go to a replica, and does each one tolerate the p99 lag and the lag during bulk jobs?',
    'Does any read inside a write transaction, or any `SELECT ... FOR UPDATE`, reach a replica?',
    'After a user writes, how does the next read of that user avoid a stale replica?',
    'What happens to the primary when the router removes every replica for lag, and which reads does it shed?',
    'Do the pools set a maximum connection lifetime, so new replicas get traffic?',
    'Does the replica connection use a read-only role and a secret from the secret store?',
  ],
  glossary: ['read-routing', 'primary-pin-window', 'wal-position-check', 'reader-endpoint', 'replica-fallback'],
};
