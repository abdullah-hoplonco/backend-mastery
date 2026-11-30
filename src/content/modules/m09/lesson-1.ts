import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'transaction',
    term: 'Transaction',
    definition:
      'A group of database statements that the database applies as one unit. It starts with `BEGIN` and ends with `COMMIT` or `ROLLBACK`. Either all its changes become visible and permanent, or none do.',
  },
  {
    id: 'acid',
    term: 'ACID',
    definition:
      'The four guarantees of a database transaction: atomicity, consistency, isolation, and durability. Each one names a different failure that the database protects against.',
  },
  {
    id: 'atomicity',
    term: 'Atomicity',
    definition:
      'The ACID property that a transaction applies all its changes or none of them. A crash or an error before `COMMIT` undoes every change of the transaction.',
  },
  {
    id: 'consistency-acid',
    term: 'Consistency (ACID)',
    definition:
      'The ACID property that a committed transaction leaves the data valid for every declared rule: keys, foreign keys, `CHECK` constraints, and unique indexes. It is not the "C" of the CAP theorem.',
  },
  {
    id: 'isolation',
    term: 'Isolation',
    definition:
      'The ACID property that controls what one transaction can see of other transactions that run at the same time. The isolation level sets how strong this protection is.',
  },
  {
    id: 'durability',
    term: 'Durability',
    definition:
      'The ACID property that a commit, after the database acknowledges it, survives a crash of the database process, the operating system, or the power.',
  },
  {
    id: 'autocommit',
    term: 'Autocommit',
    definition:
      'The default session mode in PostgreSQL. Without `BEGIN`, each statement runs as its own transaction and commits when it ends.',
  },
  {
    id: 'transaction-rollback',
    term: 'Rollback',
    definition:
      'The end of a transaction that discards all its changes. The `ROLLBACK` statement, an error, a lost connection, or a crash before `COMMIT` causes it.',
  },
  {
    id: 'aborted-transaction',
    term: 'Aborted transaction',
    definition:
      'A transaction in which one statement failed. PostgreSQL rejects every later statement with SQLSTATE `25P02` until the transaction ends. A `COMMIT` in this state does a rollback.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-atomic-unit',
    title: 'One transaction, all statements or none',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'order service', sub: 'createOrder()', col: 0, row: 1 },
      { id: 'st1', kind: 'process', label: 'INSERT orders', sub: 'statement 1', col: 1, row: 0 },
      { id: 'st2', kind: 'process', label: 'INSERT items', sub: 'statement 2', col: 1, row: 1 },
      { id: 'st3', kind: 'process', label: 'COMMIT', sub: 'statement 3', col: 1, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'orders, items', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'st1', kind: 'sync', label: 'after BEGIN' },
      { id: 'e2', from: 'svc', to: 'st2', kind: 'sync' },
      { id: 'e3', from: 'svc', to: 'st3', kind: 'sync' },
      { id: 'w1', from: 'st1', to: 'db', kind: 'sync', label: 'new row' },
      { id: 'w2', from: 'st2', to: 'db', kind: 'sync', label: 'new row' },
      { id: 'w3', from: 'st3', to: 'db', kind: 'sync', label: 'make visible' },
    ],
    groups: [{ id: 'tx', label: 'one transaction', col: 1, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The service sends `BEGIN`, then statement 1. The new `orders` row exists, but only this transaction can see it.',
        active: ['svc', 'st1', 'e1', 'w1', 'db', 'tx'],
        packet: 'w1',
      },
      {
        caption: 'Statement 2 fails, for example on a foreign key. The transaction is now aborted.',
        active: ['svc', 'st2', 'e2', 'tx'],
        failed: ['st2', 'w2'],
        packet: 'e2',
      },
      {
        caption: 'The service sends `ROLLBACK`, or the process crashes. PostgreSQL discards the row from statement 1 too.',
        active: ['svc', 'db', 'tx'],
        failed: ['st1'],
      },
      {
        caption: 'Other sessions never saw a partial order. Without `BEGIN`, statement 1 would commit alone and leave an order with no items.',
        active: ['db'],
      },
    ],
  },
  {
    id: 'd09-pool-begin',
    title: 'BEGIN through a pool can land on another session',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'createOrder()', sub: 'pool.query x3', col: 0, row: 0 },
      { id: 'other', kind: 'service', label: 'other request', sub: 'same pool', col: 0, row: 2 },
      { id: 'pool', kind: 'process', label: 'pg.Pool', sub: 'any free client', col: 1, row: 1 },
      { id: 's1', kind: 'datastore', label: 'session 1', sub: 'BEGIN, still open', col: 2, row: 0 },
      { id: 's2', kind: 'datastore', label: 'session 2', sub: 'autocommit', col: 2, row: 2 },
    ],
    edges: [
      { id: 'q1', from: 'svc', to: 'pool', kind: 'sync', label: 'pool.query' },
      { id: 'q2', from: 'other', to: 'pool', kind: 'sync', label: 'pool.query' },
      { id: 'p1', from: 'pool', to: 's1', kind: 'sync', label: 'BEGIN' },
      { id: 'p2', from: 'pool', to: 's2', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: '`pool.query(\'BEGIN\')` takes a free client, runs `BEGIN` on session 1, and gives the client back to the pool.',
        active: ['svc', 'pool', 's1', 'q1', 'p1'],
        packet: 'p1',
      },
      {
        caption: 'The `INSERT` goes through `pool.query` again. The pool picks session 2, where no transaction is open. The row commits at once.',
        active: ['svc', 'pool', 's2', 'q1', 'p2'],
        packet: 'p2',
      },
      {
        caption: '`COMMIT` can land on session 2. PostgreSQL warns "there is no transaction in progress". Session 1 stays idle in a transaction.',
        active: ['pool', 's1', 's2'],
        failed: ['s1'],
      },
      {
        caption: 'Another request gets session 1. Its writes run inside the open transaction and keep their locks. They commit only when some later `COMMIT` lands on session 1.',
        active: ['other', 'q2', 'pool', 'p1', 's1'],
        failed: ['s1'],
        packet: 'q2',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.1',
  title: 'ACID in practice',
  minutes: 18,
  objectives: [
    'Identify which ACID property each failure scenario violates.',
    'Find a transaction in agent code that does not run on one connection.',
    'Predict the result of `COMMIT` after a statement in the transaction failed.',
  ],
  pretest: [
    {
      id: '09.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service runs `INSERT INTO orders ...` and then `INSERT INTO order_items ...` as two statements with no `BEGIN`. The process crashes between them. What is in the database after the restart?',
      options: [
        {
          id: 'a',
          text: 'The `orders` row exists. The `order_items` row does not.',
          correct: true,
          why: 'Without `BEGIN`, each statement is its own transaction and commits when it ends. The first insert committed before the crash.',
        },
        {
          id: 'b',
          text: 'Neither row exists, because the database undoes the unfinished request.',
          correct: false,
          why: 'The database does not know about requests. It knows only transactions, and here each statement was a complete transaction.',
        },
        {
          id: 'c',
          text: 'Both rows exist, because the driver resends the second statement after the restart.',
          correct: false,
          why: 'The driver lost its process. Nothing resends the statement. A client retry, if any, starts from the beginning.',
        },
      ],
      explanation:
        'Autocommit makes each statement durable on its own. Two writes that must change together need one transaction around them.',
    },
    {
      id: '09.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Inside a transaction, an `INSERT` fails with a unique violation. The code catches the error and sends `COMMIT`. What happens?',
      options: [
        {
          id: 'a',
          text: 'PostgreSQL rolls back the whole transaction. `COMMIT` returns the command tag `ROLLBACK`, with no error.',
          correct: true,
          why: 'After any error, the transaction is aborted. `COMMIT` ends it with a rollback, and many drivers report that as success.',
        },
        {
          id: 'b',
          text: 'PostgreSQL commits the statements that succeeded and skips the failed one.',
          correct: false,
          why: 'This is how some tools behave with savepoints per statement. PostgreSQL itself never commits part of an aborted transaction.',
        },
        {
          id: 'c',
          text: '`COMMIT` fails with an error, so the caller always knows.',
          correct: false,
          why: 'A plain `COMMIT` in an aborted transaction does not raise an error. The caller must check the first error, or the command tag.',
        },
      ],
      explanation:
        'A swallowed error plus `COMMIT` gives a silent rollback. The code then reports success for rows that do not exist.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An order service writes an `orders` row and then an `order_items` row with two separate statements. The process crashes between the two statements about twice a week, during deploys and memory kills.',
    },
    {
      kind: 'p',
      text: 'A reconciliation query finds 41 orders with no items. Support sees "empty" orders, and finance sees card charges for them. The agent that wrote the code says it "uses transactions". You must find out why the database allowed half an order.',
    },
  ],
  segments: [
    {
      id: '09.1.s1',
      heading: 'Atomicity: all statements or none',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:transaction}} groups statements into one unit. {{term:atomicity|Atomicity}} means that either all statements take effect, or none do. A crash or an error before `COMMIT` undoes every change of the transaction.',
        },
        {
          kind: 'p',
          text: 'Without `BEGIN`, PostgreSQL runs in {{term:autocommit}} mode. Each statement is then its own transaction and commits when it ends. Two statements in autocommit are two separate units, so a crash between them leaves half the work.',
        },
        { kind: 'diagram', diagramId: 'd09-atomic-unit', caption: 'Step through a failed second statement and the rollback.' },
        {
          kind: 'p',
          text: 'A {{term:transaction-rollback|rollback}} discards all changes of the transaction. Other sessions never see the uncommitted rows, so nobody reads a partial order.',
        },
      ],
    },
    {
      id: '09.1.s2',
      heading: 'Consistency: the database checks the rules you give it',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:acid|ACID}}, {{term:consistency-acid|consistency}} means that each commit leaves the data valid for the declared rules. The database checks keys, {{term:foreign-key|foreign keys}}, {{term:check-constraint|`CHECK` constraints}}, and unique indexes. A rule that lives only in application code has no such protection.',
        },
        {
          kind: 'table',
          head: ['Rule', 'Where it is enforced', 'What a concurrent bug can do'],
          rows: [
            ['Each order item points to an existing order', '`FOREIGN KEY (order_id) REFERENCES orders`', 'Nothing: the database rejects the orphan item'],
            ['Stock never goes below zero', '`CHECK (stock >= 0)`', 'Nothing: the update fails instead'],
            ['One account per email address', 'Unique index on `lower(email)`', 'Nothing: the second insert fails'],
            ['An order total equals the sum of its items', 'Application code only', 'Two writers can leave a wrong total, and no error appears'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The "C" in ACID is not the "C" in the CAP theorem. CAP consistency is about replicas that agree, and lesson 19.4 teaches it.',
        },
      ],
    },
    {
      id: '09.1.s3',
      heading: 'Isolation and durability: a preview',
      blocks: [
        {
          kind: 'p',
          text: '{{term:isolation|Isolation}} controls what concurrent transactions can see of each other. Lesson 09.3 teaches the levels. {{term:durability|Durability}} means that an acknowledged commit survives a crash. Lesson 09.2 shows how the database keeps that promise, and which settings break it.',
        },
        {
          kind: 'table',
          head: ['Failure', 'Property violated', 'Usual fix'],
          rows: [
            ['Half an order after a crash', 'Atomicity', 'One transaction around both writes'],
            ['Stock count is -3', 'Consistency', 'A `CHECK` constraint'],
            ['Two clerks edit one record, and one edit disappears', 'Isolation', 'A row lock, a version column, or a stronger level (09.5, 09.6)'],
            ['A commit returned OK, then a power loss removed it', 'Durability', 'Keep `synchronous_commit = on` (09.2)'],
          ],
        },
        {
          kind: 'ask',
          question: 'A report shows the stock of one item as 12, but a count of the warehouse events gives 11. No constraint failed. Which property is the first suspect?',
          answer:
            'Isolation. Two concurrent updates each read the old value and wrote back their own result, so one change disappeared. No rule was broken, so consistency checks did not catch it. Lesson 09.6 teaches this lost update.',
        },
      ],
    },
    {
      id: '09.1.s4',
      heading: 'One transaction needs one connection',
      blocks: [
        {
          kind: 'p',
          text: 'A transaction belongs to one database session. A {{term:connection-pool|connection pool}} gives a connection for each call and takes it back after the call. If code sends `BEGIN` and the next statements through the pool, they can run on different sessions.',
        },
        { kind: 'diagram', diagramId: 'd09-pool-begin', caption: 'Step through three `pool.query` calls that look like one transaction.' },
        {
          kind: 'p',
          text: 'The result is worse than no transaction. The `INSERT` commits alone, and a session with an open transaction goes back to the pool. A later request that gets this session runs inside it. Its writes stay uncommitted and hold their locks until some other `COMMIT` or `ROLLBACK` lands on that session.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Correct pattern with node-postgres',
            language: 'ts',
            lines: [
              'const client = await pool.connect();      // one session for the whole transaction',
              'try {',
              "  await client.query('BEGIN');",
              "  await client.query('INSERT INTO orders ...', [...]);",
              "  await client.query('INSERT INTO order_items ...', [...]);",
              "  await client.query('COMMIT');",
              '} catch (err) {',
              "  await client.query('ROLLBACK');",
              '  throw err;                                // stop at the first error',
              '} finally {',
              '  client.release();                         // always give the session back',
              '}',
            ],
          },
        },
      ],
    },
    {
      id: '09.1.s5',
      heading: 'An error aborts the transaction',
      blocks: [
        {
          kind: 'p',
          text: 'After one statement fails, the transaction becomes an {{term:aborted-transaction|aborted transaction}}. PostgreSQL rejects each later statement with SQLSTATE `25P02` until the transaction ends. A later `COMMIT` does a rollback, and the server returns the command tag `ROLLBACK`, not an error.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'psql session',
            language: 'sql',
            lines: [
              'BEGIN;',
              "INSERT INTO orders (id, customer_id) VALUES (9001, 77);",
              'INSERT 0 1',
              "INSERT INTO order_items (order_id, product_id, qty) VALUES (9001, 404, 1);",
              'ERROR:  insert or update on table "order_items" violates foreign key constraint "order_items_product_id_fkey"',
              "UPDATE customers SET last_order_at = now() WHERE id = 77;",
              'ERROR:  current transaction is aborted, commands ignored until end of transaction block',
              'COMMIT;',
              'ROLLBACK',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The code caught the error on line 5 and logged it. What does the client see after `COMMIT` here?',
          answer:
            'Most drivers resolve the `COMMIT` call with no error, and the command tag says `ROLLBACK`. The code then returns HTTP 201 with order 9001. Order 9001 does not exist, because the whole transaction rolled back.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify five incidents by ACID property',
    problem: [
      {
        kind: 'p',
        text: 'The on-call log of the order platform lists five incidents from one quarter. For each one, name the ACID property that failed and the fix.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Orders with no items after a crash between two statements.',
          'A product shows stock of -3 after a burst of sales.',
          'Two support clerks edit one customer address at the same time. One edit disappears.',
          'The API returned 201 for a payment. After a power loss on the database host, the payment row is gone.',
          'A handler caught a foreign-key error, sent `COMMIT`, and returned 201. The order does not exist.',
        ],
      },
    ],
    steps: [
      {
        text: 'Incident 1: atomicity. The two writes ran in autocommit. Fix: put both writes in one transaction on one connection.',
        fade: 0,
      },
      {
        text: 'Incident 2: consistency. The rule "stock ≥ 0" lived only in code. Fix: add `CHECK (stock >= 0)`, so the database rejects the update.',
        fade: 0,
      },
      {
        text: 'Incident 3: isolation. Both clerks read the old row and wrote back their copy. Fix: a version column or a row lock (09.6).',
        fade: 1,
      },
      {
        text: 'Incident 4: durability. The commit was acknowledged before the WAL reached storage. Fix: check `synchronous_commit` and the storage flush settings (09.2).',
        fade: 1,
      },
      {
        text: 'Incident 5: atomicity worked, but the code broke the contract. The `COMMIT` did a rollback. Fix: stop at the first error, roll back, and return an error status.',
        fade: 2,
      },
    ],
    result:
      'Each property names a different failure. Name the property first, then the fix follows: one transaction, a constraint, a lock or version, a durability setting, or correct error handling.',
  },
  failureModes: [
    {
      title: 'Two related writes run in autocommit',
      symptom: 'A reconciliation query finds orphan rows, such as orders with no items.',
      signals:
        'The orphan count grows in steps that match crash and deploy times. `SELECT o.id FROM orders o LEFT JOIN order_items i ON i.order_id = o.id WHERE i.order_id IS NULL` returns rows.',
      fix: 'Wrap both writes in one transaction on one connection. Add a foreign key from items to orders. Clean the existing orphans with a reviewed script.',
    },
    {
      title: '`BEGIN` sent through the pool',
      symptom: 'Writes from unrelated requests disappear. Some requests fail with errors that belong to other requests.',
      signals:
        '`pg_stat_activity` shows sessions with `state = \'idle in transaction\'` and an old `xact_start`. Logs show `25P02` "current transaction is aborted" on requests that had no error of their own.',
      fix: 'Check out one client with `pool.connect()` for the whole transaction. Release it in a `finally` block. Set `idle_in_transaction_session_timeout` as a guard rail (09.7).',
    },
    {
      title: 'A caught error, then `COMMIT`',
      symptom: 'The API returns success, but the row is missing.',
      signals:
        'For the same request ID, the logs show `ERROR: duplicate key value violates unique constraint` and then HTTP 200 or 201. The database log has no commit error.',
      fix: 'Stop at the first error in the transaction. Send `ROLLBACK`, and return an error status. Use a savepoint only when the design names the statement that may fail.',
    },
  ],
  drill: {
    id: '09.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the repository function that creates an order. The pull request says "order and items are written in one transaction". Mark the lines that break that claim.',
    artifact: {
      title: 'orders/repository.ts (agent output)',
      language: 'ts',
      lines: [
        "import { Pool } from 'pg';",
        "import { logger } from '../logger';",
        "import type { NewOrder, OrderResult } from './types';",
        '',
        'export const pool = new Pool({ max: 20, connectionTimeoutMillis: 2000 });',
        '',
        'export async function createOrder(input: NewOrder): Promise<OrderResult> {',
        '  // product names for the confirmation summary only',
        '  const names = await pool.query(',
        "    'SELECT id, name FROM products WHERE id = ANY($1::bigint[])',",
        '    [input.items.map((i) => i.productId)],',
        '  );',
        '',
        "  await pool.query('BEGIN');",
        '  const order = await pool.query(',
        "    'INSERT INTO orders (customer_id, total_cents, status) VALUES ($1, $2, $3) RETURNING id',",
        "    [input.customerId, input.totalCents, 'placed'],",
        '  );',
        '  const orderId: string = order.rows[0].id;',
        '',
        '  for (const item of input.items) {',
        '    try {',
        '      await pool.query(',
        "        'INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) VALUES ($1, $2, $3, $4)',",
        '        [orderId, item.productId, item.qty, item.quotedPriceCents],',
        '      );',
        '    } catch (err) {',
        "      logger.warn({ err, orderId, productId: item.productId }, 'item insert failed, continuing');",
        '    }',
        '  }',
        '',
        "  await pool.query('COMMIT');",
        "  return { orderId, summary: names.rows.map((r) => r.name).join(', ') };",
        '}',
      ],
    },
    defects: [
      {
        lines: [14, 15, 23, 32],
        title: 'The transaction statements go through the pool, so they can run on different sessions',
        why: 'Each `pool.query` takes any free client and releases it after the call. `BEGIN`, the inserts, and `COMMIT` can land on different sessions. The inserts then commit alone in autocommit, and a session with an open transaction returns to the pool for the next request.',
        fix: 'Take one client with `const client = await pool.connect()`. Run `BEGIN`, all inserts, and `COMMIT` on that client. Release it in a `finally` block.',
      },
      {
        lines: [27, 28],
        title: 'The item insert error is caught and the code continues to `COMMIT`',
        why: 'After the first failed insert, the transaction is aborted. The other inserts fail with `25P02`, and `COMMIT` does a rollback with no error. The function returns an order ID for an order that does not exist. Without a real transaction, it returns an order with missing items instead.',
        fix: 'Do not catch errors inside the transaction. On any error, send `ROLLBACK` and throw, so the handler returns an error status.',
      },
    ],
    decoys: [
      {
        lines: [9, 10],
        why: 'This read is outside the transaction, but it is for display only. It changes no data, and the item rows reference products through a foreign key. A plain read here is not an atomicity defect.',
      },
    ],
    explanation:
      'The code looks like a transaction, but the pool splits it across sessions. The caught error then hides the failure. Review two things in every transaction: one dedicated client from `BEGIN` to `COMMIT`, and a stop at the first error.',
  },
  retrieval: [
    {
      id: '09.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each failure to the ACID property it violates.',
      pairs: [
        { id: 'a', left: 'A crash between two inserts leaves an order with no items.', right: 'Atomicity' },
        { id: 'b', left: 'A product has a stock count of -3, and no rule stopped it.', right: 'Consistency' },
        { id: 'c', left: 'Two concurrent edits of one row, and one edit disappears.', right: 'Isolation' },
        { id: 'd', left: 'A commit returned OK, and a power loss then removed it.', right: 'Durability' },
      ],
      explanation:
        'Atomicity is about partial work. Consistency is about declared rules. Isolation is about concurrent transactions. Durability is about acknowledged commits after a crash.',
    },
    {
      id: '09.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A PostgreSQL transaction runs three statements. The second one fails with a check-constraint error. The code ignores the error, runs the third statement, and sends `COMMIT`. What is the final state?',
      options: [
        {
          id: 'a',
          text: 'No change from any of the three statements. The third statement fails with `25P02`, and `COMMIT` does a rollback.',
          correct: true,
          why: 'The first error aborts the transaction. PostgreSQL ignores later statements, and the `COMMIT` ends the transaction with a rollback.',
        },
        {
          id: 'b',
          text: 'Statements 1 and 3 are committed. Statement 2 is skipped.',
          correct: false,
          why: 'PostgreSQL does not skip a failed statement and continue. That needs an explicit savepoint around the statement that may fail.',
        },
        {
          id: 'c',
          text: 'Statement 1 is committed, because it ran before the error.',
          correct: false,
          why: 'Nothing in a transaction is committed until `COMMIT` succeeds. The rollback removes statement 1 too.',
        },
        {
          id: 'd',
          text: 'The `COMMIT` raises an error, so the caller knows that the transaction failed.',
          correct: false,
          why: 'A plain `COMMIT` in an aborted transaction returns the tag `ROLLBACK` and no error. Many drivers report it as success.',
        },
      ],
      explanation:
        'In PostgreSQL, the first error decides the transaction. Code must stop at that error. Do not rely on `COMMIT` to report it.',
    },
    {
      id: '09.1.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        '`pg_stat_activity` shows 6 sessions with `state = \'idle in transaction\'` and `xact_start` values that are 40 minutes old. The service uses node-postgres. Which code pattern is the most probable cause?',
      options: [
        {
          id: 'a',
          text: '`pool.query(\'BEGIN\')` and later statements sent through the pool, not through one checked-out client.',
          correct: true,
          why: 'The session that ran `BEGIN` goes back to the pool with the transaction open. If no later `COMMIT` lands on it, it stays idle in a transaction.',
        },
        {
          id: 'b',
          text: 'Long analytics queries.',
          correct: false,
          why: 'A running query shows `state = \'active\'`, not `idle in transaction`.',
        },
        {
          id: 'c',
          text: 'A pool size that is too small.',
          correct: false,
          why: 'A small pool causes waits in the service. It does not leave transactions open on the server.',
        },
        {
          id: 'd',
          text: 'Autocommit mode in the driver.',
          correct: false,
          why: 'In autocommit, each statement commits when it ends, so no transaction stays open.',
        },
      ],
      explanation:
        'Old `idle in transaction` sessions mean a transaction started and nobody ended it. Look for `BEGIN` without a dedicated client, or a code path that skips `COMMIT` and `ROLLBACK`.',
    },
    {
      id: '09.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt:
        'An agent writes in a pull request: "The service checks that the order total equals the sum of the items. So the database is consistent." Which statements are correct? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'ACID consistency covers only the rules declared in the database.',
          correct: true,
          why: 'The database checks keys, foreign keys, `CHECK` constraints, and unique indexes. It cannot check a rule that it does not know.',
        },
        {
          id: 'b',
          text: 'Two concurrent writers can break a rule that lives only in application code, with no error.',
          correct: true,
          why: 'Each writer checks the rule against the data it read. Both can pass, and together they produce invalid data.',
        },
        {
          id: 'c',
          text: 'A transaction makes application-level checks safe in all cases.',
          correct: false,
          why: 'A transaction gives atomicity. At the default isolation level, it does not stop two transactions from each passing a check that their combined result breaks.',
        },
        {
          id: 'd',
          text: 'The "C" in ACID means that all replicas return the same data.',
          correct: false,
          why: 'That is the "C" in CAP, which is about replicas. The two letters have different meanings.',
        },
      ],
      explanation:
        'Put each rule that the database can express into a constraint. For rules that need several rows, use the methods in 09.6.',
    },
  ],
  checklist: [
    'Do all writes for one business action run inside one transaction?',
    'Does the transaction use one dedicated client from `BEGIN` to `COMMIT`, released in a `finally` block?',
    'Does the code stop and roll back at the first error in the transaction?',
    'Is each data rule enforced by a constraint, not only by application code?',
    'Does the code check the result of `COMMIT`, not only the absence of an exception?',
  ],
  glossary: ['transaction', 'acid', 'atomicity', 'consistency-acid', 'isolation', 'durability', 'autocommit', 'transaction-rollback', 'aborted-transaction'],
};
