import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'transaction-scope',
    term: 'Transaction scope',
    definition:
      'The code and the statements between `BEGIN` and `COMMIT`. A good scope holds the writes that must change together, and nothing that waits on another system.',
  },
  {
    id: 'idle-in-transaction',
    term: 'Idle in transaction',
    definition:
      'The `pg_stat_activity` state of a session that has an open transaction and runs no statement. The session keeps its locks and its connection while it waits for the client. At REPEATABLE READ, or with an open cursor, it also keeps its snapshot.',
  },
  {
    id: 'lock-hold-time',
    term: 'Lock hold time',
    definition:
      'The time from when a transaction takes a lock until it commits or rolls back. Other writers of the same rows wait for all of it, so every wait inside the transaction adds to it.',
  },
  {
    id: 'intent-record',
    term: 'Intent record',
    definition:
      'A row that a short transaction commits before an external call, for example a payment with `status = \'pending\'` and its idempotency key. It records what the service is about to do, so a later step can finish or repair it.',
  },
  {
    id: 'reconcile-job',
    term: 'Reconcile job',
    definition:
      'A scheduled job that finds intent records that stayed pending too long, asks the external system for the real result, and records it.',
  },
  {
    id: 'transaction-timeout',
    term: 'transaction_timeout',
    definition:
      'A PostgreSQL 17+ setting that ends a session whose transaction runs longer than the limit, idle time included. Earlier versions have only `statement_timeout` and `idle_in_transaction_session_timeout`.',
    aws: 'DB parameter group parameter (RDS for PostgreSQL 17+)',
    gcp: 'Cloud SQL database flag (PostgreSQL 17+)',
    azure: 'Server parameter (PostgreSQL 17+)',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-scope-wide',
    title: 'A network call inside the transaction',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'stock rows locked', col: 1, row: 0 },
      { id: 'oc', kind: 'service', label: 'other checkout', sub: 'same SKU', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'checkout', sub: 'pool of 30', col: 0, row: 1 },
      { id: 'psp', kind: 'external', label: 'payment API', sub: 'p99 now 4 s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'db', kind: 'sync', label: 'BEGIN, lock' },
      { id: 'e2', from: 'svc', to: 'psp', kind: 'sync', label: 'charge' },
      { id: 'e3', from: 'oc', to: 'db', kind: 'sync', label: 'waits' },
    ],
    groups: [{ id: 'g', label: 'transaction open', col: 0, row: 1, w: 3, h: 1 }],
    steps: [
      {
        caption: 'The handler takes a pool connection, runs `BEGIN`, and locks the stock rows with `FOR UPDATE`.',
        active: ['svc', 'db', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'It calls the payment API inside the transaction. For 4 s the session is idle in transaction: it keeps the connection and the row locks.',
        active: ['svc', 'psp', 'e2', 'g'],
        packet: 'e2',
      },
      {
        caption: 'Another checkout for the same SKU waits for the row lock for the full 4 s, while it holds a pool connection too.',
        active: ['oc', 'db', 'e3'],
        failed: ['e3'],
      },
      {
        caption: 'At 60 checkouts per second, the handlers need about 240 connections. The pool has 30, so new requests wait and time out.',
        active: ['svc', 'g'],
        failed: ['svc'],
      },
      {
        caption: '`COMMIT` releases the locks and the connection only after the call returns. Database CPU stays low the whole time.',
        active: ['svc', 'db', 'e1'],
        packet: 'e1',
      },
    ],
  },
  {
    id: 'd09-scope-narrow',
    title: 'Two short transactions around the call',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'datastore', label: 'tx 1: intent', sub: 'pending + key', col: 1, row: 0 },
      { id: 't2', kind: 'datastore', label: 'tx 2: result', sub: 'paid or failed', col: 3, row: 0 },
      { id: 'svc', kind: 'service', label: 'checkout', sub: 'no tx during call', col: 0, row: 1 },
      { id: 'psp', kind: 'external', label: 'payment API', sub: 'timeout 3 s', col: 2, row: 1 },
      { id: 'rec', kind: 'process', label: 'reconcile job', sub: 'pending > 15 min', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 't1', kind: 'sync', label: 'BEGIN..COMMIT' },
      { id: 'e2', from: 'svc', to: 'psp', kind: 'sync', label: 'charge + key' },
      { id: 'e3', from: 'svc', to: 't2', kind: 'sync', label: 'BEGIN..COMMIT' },
      { id: 'e4', from: 'rec', to: 'psp', kind: 'sync', label: 'status by key' },
    ],
    groups: [
      { id: 'g1', label: 'short tx', col: 1, row: 0, w: 1, h: 1 },
      { id: 'g2', label: 'short tx', col: 3, row: 0, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'Transaction 1 decrements stock with a conditional update, inserts the order as `pending` with the idempotency key, and commits. It lasts milliseconds.',
        active: ['svc', 't1', 'e1', 'g1'],
        packet: 'e1',
      },
      {
        caption: 'The charge runs with no transaction open, with a 3 s timeout and the idempotency key. No lock and no connection waits for it.',
        active: ['svc', 'psp', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Transaction 2 records the result: `paid` with the charge ID, or `failed` and the stock given back.',
        active: ['svc', 't2', 'e3', 'g2'],
        packet: 'e3',
      },
      {
        caption: 'If the service crashes or the call times out, the order stays `pending`. The reconcile job asks the provider by key and records the real result.',
        active: ['rec', 'psp', 'e4', 't2'],
        packet: 'e4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.7',
  title: 'Transaction scope',
  minutes: 22,
  objectives: [
    'Find a network call inside a transaction. State its effect on locks and connections.',
    "Estimate the connections and lock-hold time that a network call in a transaction uses, with Little's Law.",
    'Write the transaction-scope constraints of an agent spec.',
  ],
  pretest: [
    {
      id: '09.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler calls a payment API between `BEGIN` and `COMMIT`. The API slows from 300 ms to 4 s. Database CPU stays at 15%. What happens to the connection pool of the service?',
      options: [
        {
          id: 'a',
          text: 'It fills up. Each connection stays checked out for the whole call, so the pool runs out while the database does almost nothing.',
          correct: true,
          why: 'The connection belongs to the open transaction until `COMMIT`. Connections in use = rate × duration, and the duration grew more than ten times.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because the database does not work during the call.',
          correct: false,
          why: 'The database is idle, but the connection is not free. The pool counts it as in use until the transaction ends.',
        },
        {
          id: 'c',
          text: 'The database CPU rises, so the database becomes the bottleneck.',
          correct: false,
          why: 'An idle session uses no CPU. The limit is the pool size, not database work.',
        },
      ],
      explanation:
        'A transaction costs a connection and its locks for its whole duration. Waits on other systems inside it are the most expensive part.',
    },
    {
      id: '09.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Inside a transaction, the code charges the card through the provider. The next `INSERT` then fails, and the transaction rolls back. What is the state?',
      options: [
        {
          id: 'a',
          text: 'The card is charged, and the database has no record of it.',
          correct: true,
          why: 'The rollback undoes only database changes. The provider committed the charge in its own system.',
        },
        {
          id: 'b',
          text: 'The rollback also cancels the charge.',
          correct: false,
          why: 'The provider does not take part in the database transaction. Nothing tells it to undo the charge.',
        },
        {
          id: 'c',
          text: 'The charge waits until the transaction commits.',
          correct: false,
          why: 'The provider processes the charge when it receives the call. It does not know about the transaction.',
        },
      ],
      explanation:
        'A database transaction is atomic only for the database. Side effects in other systems need their own record and a repair path.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The checkout handler locks the stock rows with `FOR UPDATE`, calls the payment provider, and then commits. At 20:10, the provider p99 goes from 300 ms to 4 s.',
    },
    {
      kind: 'p',
      text: 'Database CPU stays at 15%. All 30 pool connections are busy. Checkout p99 goes to 9 s, and other routes that use the same pool start to fail with acquire timeouts.',
    },
  ],
  segments: [
    {
      id: '09.7.s1',
      heading: 'A transaction holds locks and a connection until it ends',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:transaction-scope|transaction scope}} is everything between `BEGIN` and `COMMIT`. Each `await` on a network call inside it adds the call latency to the {{term:lock-hold-time|lock hold time}} and to the connection time. While it waits, the session shows the state {{term:idle-in-transaction|idle in transaction}}.',
        },
        { kind: 'diagram', diagramId: 'd09-scope-wide', caption: 'Step through one checkout with a slow payment call inside the transaction.' },
        {
          kind: 'p',
          text: 'The database does no work during the call, so its CPU stays low. The cost appears in the service pool and in the lock queues of the locked rows. Dashboards that watch only database CPU miss it.',
        },
      ],
    },
    {
      id: '09.7.s2',
      heading: "Little's Law on held connections",
      blocks: [
        {
          kind: 'p',
          text: "Connections in use = transaction rate × transaction duration. This is {{term:littles-law|Little's Law}} (01.3) applied to the pool. A transaction that contains a network call lasts at least as long as the call.",
        },
        {
          kind: 'list',
          items: [
            'Normal: 60 checkouts/s × 0.35 s = 21 connections. The pool of 30 is enough.',
            'Provider at 4 s: 60 × 4 = 240 connections against a pool of 30. The pool is short by 210.',
            'Waiters queue, the {{term:acquire-timeout|acquire timeout}} fires (07.7), and every route that shares the pool fails too. With a 2 s acquire timeout, about 60 × 2 = 120 requests wait at any moment.',
            'The stock rows stay locked for the same 4 s, so other checkouts of the same items wait on locks as well.',
          ],
        },
        {
          kind: 'metric',
          chart: {
            title: 'checkout pool and provider latency',
            unit: 'connections / ms',
            x: ['20:05', '20:10', '20:15', '20:20', '20:25'],
            series: [
              { label: 'pool in use', points: [21, 30, 30, 30, 30] },
              { label: 'pool waiting', points: [0, 104, 118, 115, 120] },
              { label: 'provider p99 (ms)', points: [300, 4000, 4100, 3900, 4000] },
            ],
            threshold: { value: 30, label: 'pool size' },
          },
        },
        {
          kind: 'ask',
          question: 'Why does a larger pool, for example 300 connections, not fix this?',
          answer:
            'It moves the queue to the row locks and to the database. 300 connections cost memory on the database and still hold the stock rows for 4 s each. The next slowdown of the provider needs an even larger pool. The cause is the call inside the transaction.',
        },
      ],
    },
    {
      id: '09.7.s3',
      heading: 'The rollback does not undo the outside world',
      blocks: [
        {
          kind: 'p',
          text: 'A rollback after the provider charged the card leaves the charge in place. The opposite also happens: the commit can fail after a successful call. A timeout gives the third case, the {{term:unknown-outcome|unknown outcome}} from 05.5.',
        },
        {
          kind: 'table',
          head: ['External call', 'Commit', 'Result', 'Required repair'],
          rows: [
            ['Succeeded', 'Succeeded', 'Correct', 'None'],
            ['Succeeded', 'Failed or rolled back', 'Card charged, no order', 'Refund, or record the charge from the provider'],
            ['Failed', 'Succeeded', 'Order saved as paid, no charge', 'Never commit "paid" before the call result'],
            ['Timed out', 'Any', 'Unknown', 'Ask the provider by idempotency key'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Messages to a queue have the same problem. Lesson 12.7 teaches the outbox pattern for them.',
        },
      ],
    },
    {
      id: '09.7.s4',
      heading: 'Narrow the scope: short transactions around the call',
      blocks: [
        {
          kind: 'p',
          text: 'Split the work into a short transaction before the call, the call with no transaction open, and a short transaction after it. The first transaction commits an {{term:intent-record|intent record}}. A {{term:reconcile-job|reconcile job}} repairs the records that stay pending.',
        },
        { kind: 'diagram', diagramId: 'd09-scope-narrow', caption: 'Step through the narrow design and its repair path.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            "Transaction 1: atomic stock decrement (09.6), order insert with `status = 'pending'` and the idempotency key. Commit.",
            'Call the provider with a timeout shorter than the request timeout, and with the idempotency key.',
            "Transaction 2: set `status = 'paid'` with the charge ID, or `'failed'` and give the stock back. Commit.",
            "The reconcile job finds `pending` orders older than 15 minutes and asks the provider by key.",
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Do not make the scope too narrow. Writes that must change together stay in one transaction, such as the order and its items. Only the waits on other systems move out.',
        },
      ],
    },
    {
      id: '09.7.s5',
      heading: 'Guard rails in config and spec',
      blocks: [
        {
          kind: 'p',
          text: '`idle_in_transaction_session_timeout` ends a session that waits too long inside a transaction. On PostgreSQL 17 and later, {{term:transaction-timeout|`transaction_timeout`}} limits the whole transaction. Set both per role, so that batch roles can get other values.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Guard rails for the API role',
            language: 'sql',
            lines: [
              "ALTER ROLE checkout_api SET idle_in_transaction_session_timeout = '5s';",
              "ALTER ROLE checkout_api SET statement_timeout = '3s';",
              "ALTER ROLE checkout_api SET transaction_timeout = '8s';   -- PostgreSQL 17+",
            ],
          },
        },
        {
          kind: 'p',
          text: 'The spec states the rule for the agent: no network call, file upload, or queue publish between `BEGIN` and `COMMIT`. A guard rail limits the damage. The spec rule prevents it.',
        },
        {
          kind: 'ask',
          question: 'In the scenario, the pool acquire timeout is 2 s, the request timeout is 10 s, and the idle-in-transaction timeout is 5 s. Which limit fires first?',
          answer:
            'The pool acquire timeout, after 2 s of waiting for a connection. The handlers that hold connections wait 4 s on the provider, below the 5 s idle limit, so that limit does not fire. New requests fail at the pool long before the 10 s request timeout.',
        },
      ],
    },
  ],
  worked: {
    title: 'Refactor a checkout that charges inside the transaction',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'checkout/handler.ts (before)',
          language: 'ts',
          lines: [
            "await client.query('BEGIN');",
            "await client.query('SELECT sku FROM stock WHERE sku = ANY($1) ORDER BY sku FOR UPDATE', [skus]);",
            'const charge = await paymentClient.charge({ token, amountCents: total });',
            "const order = await client.query(\"INSERT INTO orders (cart_id, total_cents, charge_id, status) VALUES ($1, $2, $3, 'paid') RETURNING id\", [cartId, total, charge.id]);",
            "for (const i of items) await client.query('INSERT INTO order_items ...', [order.rows[0].id, i.sku, i.qty]);",
            "for (const i of items) await client.query('UPDATE stock SET on_hand = on_hand - $2 WHERE sku = $1', [i.sku, i.qty]);",
            "await client.query('COMMIT');",
          ],
        },
      },
      {
        kind: 'p',
        text: 'Traffic is 60 checkouts per second. The provider p99 is 4 s on a bad day. The pool has 30 connections.',
      },
    ],
    steps: [
      {
        text: 'Mark the scope: between `BEGIN` and `COMMIT`, lines 2, 4, 5, and 6 are queries, and line 3 is a network call. The stock rows are locked before the call.',
        fade: 0,
      },
      {
        text: 'Calculate the held connections at the provider p99: 60/s × about 4 s = 240, against a pool of 30.',
        fade: 1,
      },
      {
        text: 'Split: transaction 1 writes the intent, the charge runs with no transaction, transaction 2 records the result.',
        fade: 2,
      },
      {
        text: "Keep together in transaction 1: the conditional stock decrement (`on_hand >= $2`, check the row count), the order insert as `pending`, and the item inserts.",
        fade: 1,
      },
      {
        text: 'Add a 3 s timeout to the charge, below the request timeout, and pass the idempotency key so a retry cannot charge twice.',
        fade: 0,
      },
      {
        text: 'Add the reconcile rule: `pending` orders older than 15 minutes are checked with the provider by key, then marked `paid` or `failed`.',
        fade: 0,
      },
    ],
    result:
      'The transactions now last milliseconds, and the provider latency no longer reaches the pool or the row locks. The intent record and the reconcile job cover every case of the four-case table.',
  },
  failureModes: [
    {
      title: 'Network call inside a transaction',
      symptom: 'Many routes fail at once when one external dependency slows down. The database looks healthy.',
      signals:
        'Pool wait count and acquire-timeout errors rise with the external call p99. Database CPU stays low. `pg_stat_activity` shows many `idle in transaction` sessions from one application.',
      fix: 'Move the call outside the transaction with an intent record. Add a timeout on the call. Set `idle_in_transaction_session_timeout` for the role.',
    },
    {
      title: 'One very large transaction',
      symptom: 'A batch job that updates 5 million rows makes other writers slow, and the job cannot resume after a failure.',
      signals:
        'Lock waits for other writers on the same rows, a spike in WAL volume, and dead tuples that vacuum cannot remove (09.4). One session with a transaction age of hours.',
      fix: 'Use batches of a few thousand rows, each in its own transaction, with a stored checkpoint so the job can resume.',
    },
    {
      title: 'Scope too narrow',
      symptom: 'After errors, the database has partial records, such as orders with no items.',
      signals:
        'A reconciliation query finds orphan rows (09.1). Their count matches error and crash times. The code commits each insert on its own "to keep transactions short".',
      fix: 'Put writes that must change together in one transaction. Move only the network calls outside.',
    },
  ],
  drill: {
    id: '09.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the checkout handler and a short design note. Traffic is 60 checkouts per second, and the pool has 30 connections. Mark the defects.',
    artifact: {
      title: 'checkout/handler.ts and checkout/clients.ts (agent output)',
      language: 'ts',
      lines: [
        '// Design note: all checkout work runs in one transaction, so a failure leaves no partial state.',
        '// The payment and the receipt are part of the same unit of work.',
        'export async function checkout(req: Request, res: Response) {',
        '  const { cartId, paymentToken } = req.body;',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    const items = await client.query(',
        "      'SELECT sku, qty, price_cents FROM cart_items WHERE cart_id = $1 ORDER BY sku',",
        '      [cartId],',
        '    );',
        "    await client.query('SELECT sku FROM stock WHERE sku = ANY($1) ORDER BY sku FOR UPDATE', [items.rows.map((i) => i.sku)]);",
        '    const total = items.rows.reduce((s, i) => s + i.qty * i.price_cents, 0);',
        '    const charge = await paymentClient.charge({ token: paymentToken, amountCents: total, idempotencyKey: cartId });',
        '    const order = await client.query(',
        "      \"INSERT INTO orders (cart_id, total_cents, charge_id, status) VALUES ($1, $2, $3, 'paid') RETURNING id\",",
        '      [cartId, total, charge.id],',
        '    );',
        '    for (const i of items.rows) {',
        "      await client.query('INSERT INTO order_items (order_id, sku, qty, price_cents) VALUES ($1, $2, $3, $4)', [order.rows[0].id, i.sku, i.qty, i.price_cents]);",
        "      const upd = await client.query('UPDATE stock SET on_hand = on_hand - $2 WHERE sku = $1 AND on_hand >= $2', [i.sku, i.qty]);",
        '      if (upd.rowCount === 0) throw new OutOfStock(i.sku);',
        '    }',
        '    await emailClient.sendReceipt(req.auth.email, order.rows[0].id);',
        "    await client.query('COMMIT');",
        '    return res.status(201).json({ orderId: order.rows[0].id });',
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        '// checkout/clients.ts',
        "export const paymentClient = new PaymentClient({ baseUrl: process.env.PSP_URL!, retries: 2 });",
        "export const emailClient = new EmailClient({ baseUrl: process.env.MAIL_URL!, timeoutMs: 10_000 });",
      ],
    },
    defects: [
      {
        lines: [14],
        title: 'The payment call runs inside the transaction while the stock rows are locked',
        why: 'Each checkout holds a pool connection and the stock row locks for the whole call. At a provider p99 of 4 s, the service needs about 240 connections against 30. If a later statement fails, the rollback leaves a charge with no order.',
        fix: 'Commit an intent record first (stock decrement and `pending` order). Call the provider with no transaction open. Record the result in a second short transaction.',
      },
      {
        lines: [24],
        title: 'The receipt email is sent before `COMMIT`',
        why: 'A slow mail service holds the transaction and its locks for up to 10 s. If `COMMIT` then fails, the customer gets a receipt for an order that does not exist.',
        fix: 'Send the receipt after `COMMIT`, through a queue or an outbox (12.7), so mail latency and failures do not touch the transaction.',
      },
      {
        lines: [36],
        title: 'The payment client has no timeout',
        why: 'With no timeout, a stuck provider holds each checkout, its connection, and its row locks for as long as the socket stays open. The two retries multiply the wait.',
        fix: 'Set a timeout below the request timeout, for example `timeoutMs: 3000`, and keep the idempotency key so a retry after a timeout cannot charge twice.',
      },
    ],
    decoys: [
      {
        lines: [19, 20, 21, 22],
        why: 'The item inserts and the stock decrements run in the same transaction as the order. They must change together, so this scope is correct. The conditional update with the row-count check prevents overselling.',
      },
      {
        lines: [12],
        why: 'The stock rows are locked in sorted SKU order, so two checkouts cannot deadlock on them.',
      },
    ],
    explanation:
      'The design note mixes two ideas. One transaction for the database writes is correct. One "unit of work" across other systems is something no database transaction can give. Find every `await` between `BEGIN` and `COMMIT` that is not a query.',
  },
  retrieval: [
    {
      id: '09.7.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a'],
      prompt:
        'A service handles 45 orders per second. Each order transaction makes one call to a fraud API inside the transaction. Normally the transaction lasts 0.2 s. The fraud API p99 rises to 3 s. About how many pool connections does the service need at that latency?',
      unit: 'connections',
      answer: 140,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'The transaction lasts about as long as the call plus the queries: about 3 s + 0.1 s = 3.1 s.',
        "Little's Law: connections in use = 45/s × 3.1 s ≈ 140.",
        'At the normal 0.2 s: 45 × 0.2 = 9 connections. The slow call multiplies the need by about 15.',
      ],
      explanation:
        'The pool need follows the slowest wait inside the transaction. Move the call out, and the need returns to about 9 connections at any fraud API latency.',
    },
    {
      id: '09.7.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the transaction-scope section of a spec for an agent who will build `POST /orders`. The handler writes an order with items, decrements stock, and charges a card through an external provider. Write 4 to 6 constraints.',
      modelAnswer: [
        'No network call, file upload, or queue publish runs between `BEGIN` and `COMMIT`.',
        "Transaction 1 commits together: the stock decrement with `on_hand >= qty` and a row-count check, the order as `pending` with the idempotency key, and the items.",
        'The charge runs after transaction 1, with a 3 s timeout and the idempotency key. Transaction 2 sets `paid` or `failed` and gives back the stock on failure.',
        'A reconcile job checks `pending` orders older than 15 minutes with the provider by key.',
        "The role sets `idle_in_transaction_session_timeout = '5s'` and `statement_timeout = '3s'`.",
        'Acceptance check: with the provider stub at 5 s latency and 60 requests per second, the pool wait count stays at 0 for other routes.',
      ],
      rubric: [
        { id: 'a', text: 'Forbids network calls, uploads, and publishes between `BEGIN` and `COMMIT`.' },
        { id: 'b', text: 'Keeps the writes that must change together (order, items, stock) in one transaction.' },
        { id: 'c', text: 'Gives the external call a timeout below the request timeout, and an idempotency key.' },
        { id: 'd', text: 'Names a repair path for pending records, such as a reconcile job with an age limit.' },
        { id: 'e', text: 'Sets a database guard rail, such as `idle_in_transaction_session_timeout`, or gives a testable acceptance check with numbers.' },
      ],
      passCount: 4,
      explanation:
        'A scope spec states what stays inside, what must stay outside, and how the system repairs the gap between the two transactions.',
    },
    {
      id: '09.7.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of the narrow checkout design in order.',
      items: [
        { id: 'a', text: "Transaction 1: decrement stock with a conditional update, insert the order as `pending` with the idempotency key, commit." },
        { id: 'b', text: 'Call the payment provider with no transaction open, with a timeout and the idempotency key.' },
        { id: 'c', text: "Transaction 2: set the order to `paid` with the charge ID, or to `failed` and give the stock back, commit." },
        { id: 'd', text: 'Send the receipt after the commit, through a queue.' },
        { id: 'e', text: 'Later, the reconcile job resolves orders that stayed `pending` for more than 15 minutes.' },
      ],
      explanation:
        'The intent commits first, so every later failure leaves a record that the reconcile job can find. Side effects that need the final result come after transaction 2.',
    },
    {
      id: '09.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'In the narrow design, the provider charges the card, but the service crashes before transaction 2. What is the state, and what repairs it?',
      options: [
        {
          id: 'a',
          text: 'The card is charged, and the order is still `pending`. The reconcile job asks the provider by key and marks the order `paid`.',
          correct: true,
          why: 'The intent record from transaction 1 survives the crash. The idempotency key lets the job find the charge.',
        },
        {
          id: 'b',
          text: 'Nothing is charged, because the crash rolls back the charge.',
          correct: false,
          why: 'The charge happened in the provider system. A crash of the service cannot undo it.',
        },
        {
          id: 'c',
          text: 'The order is lost, and only a manual search can find the charge.',
          correct: false,
          why: 'Transaction 1 committed the order as `pending` before the call. That is the purpose of the intent record.',
        },
        {
          id: 'd',
          text: 'The client retry charges the card a second time.',
          correct: false,
          why: 'The retry sends the same idempotency key, so the provider returns the first charge instead of a new one.',
        },
      ],
      explanation:
        'Each case of the four-case table needs a stored state and a repair path. The intent record and the reconcile job give both.',
    },
    {
      id: '09.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'To "keep transactions short", an agent commits the `orders` insert and each `order_items` insert in separate transactions. No network call is involved. What is your review finding?',
      options: [
        {
          id: 'a',
          text: 'Reject it. The scope is too narrow: a crash or error between commits leaves orders with missing items.',
          correct: true,
          why: 'These writes must change together. A few inserts in one transaction take milliseconds, so the split gains nothing.',
        },
        {
          id: 'b',
          text: 'Approve it. Shorter transactions always reduce lock contention.',
          correct: false,
          why: 'Short is good only for waits on other systems. Splitting related writes breaks atomicity for almost no gain.',
        },
        {
          id: 'c',
          text: 'Approve it if a reconcile job deletes orders with no items.',
          correct: false,
          why: 'The repair job hides a defect that one transaction prevents at no cost. Customers can see the partial order before the job runs.',
        },
      ],
      explanation:
        'Narrow the scope only around waits on other systems. Keep related database writes in one transaction.',
    },
  ],
  checklist: [
    'Is there any network call, file upload, or queue publish between `BEGIN` and `COMMIT`?',
    'Does every external call have a timeout shorter than the request timeout?',
    'Does the design state what happens in each of the four call and commit outcomes, with a repair path?',
    'Is `idle_in_transaction_session_timeout` set for the application role?',
    'Are writes that must change together still in one transaction?',
  ],
  glossary: ['transaction-scope', 'idle-in-transaction', 'lock-hold-time', 'intent-record', 'reconcile-job', 'transaction-timeout'],
};
