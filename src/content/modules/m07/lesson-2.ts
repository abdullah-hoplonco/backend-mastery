import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'normal-form',
    term: 'Normal form',
    definition:
      'A rule set for table design. In practice: each column states a fact about the key, the whole key, and nothing but the key. Then each fact has one place.',
  },
  {
    id: 'update-anomaly',
    term: 'Update anomaly',
    definition:
      'A fault in a design where one fact has two copies. An update changes one copy and not the other, so two reads give two different answers.',
  },
  {
    id: 'insert-anomaly',
    term: 'Insert anomaly',
    definition:
      'A fault in a design where you cannot store a fact until an unrelated row exists. Example: a new product price that needs an order row.',
  },
  {
    id: 'delete-anomaly',
    term: 'Delete anomaly',
    definition:
      'A fault in a design where the delete of one row also removes a fact that you still need. Example: the last order row holds the only copy of an address.',
  },
  {
    id: 'denormalization',
    term: 'Denormalization',
    definition:
      'A deliberate copy of data into a second place, to make a read faster. Each copy adds a write path and a risk that the copy drifts from the source.',
  },
  {
    id: 'snapshot-column',
    term: 'Snapshot column',
    definition:
      'A copied value that records history, such as the unit price at order time. It must not change when the source changes, so it is not denormalization.',
  },
  {
    id: 'derived-copy',
    term: 'Derived copy',
    definition:
      'A copied or computed value that must follow its source, such as a counter or a copied email. It needs a sync path, a rebuild job, and a staleness limit.',
  },
  {
    id: 'hot-row',
    term: 'Hot row',
    definition:
      'One row that many concurrent transactions update. The database lets one transaction change a row at a time, so writers wait in line for it.',
  },
  {
    id: 'materialized-view',
    term: 'Materialized view',
    definition:
      'A query result that the database stores as a table. It is stale until `REFRESH MATERIALIZED VIEW` runs again.',
    aws: 'Same in RDS and Aurora PostgreSQL',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-normalize-split',
    title: 'One wide table becomes three',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'flat', kind: 'datastore', label: 'orders_flat', sub: 'customer + items', col: 0, row: 0 },
      { id: 'ord', kind: 'datastore', label: 'orders', sub: 'facts of an order', col: 2, row: 0 },
      { id: 'cus', kind: 'datastore', label: 'customers', sub: 'one email here', col: 3, row: 0 },
      { id: 'itm', kind: 'datastore', label: 'order_items', sub: 'one row per line', col: 2, row: 1 },
    ],
    edges: [
      { id: 'sp', from: 'flat', to: 'ord', kind: 'sync', label: 'split' },
      { id: 'f1', from: 'ord', to: 'cus', kind: 'link', label: 'FK' },
      { id: 'f2', from: 'itm', to: 'ord', kind: 'link', label: 'FK' },
    ],
  },
  {
    id: 'd07-update-anomaly',
    title: 'One fact, two copies, two answers',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'profile API', col: 0, row: 0 },
      { id: 'cus', kind: 'datastore', label: 'customers row', sub: 'email = new', col: 1, row: 0 },
      { id: 'ord', kind: 'datastore', label: 'orders row', sub: 'email = old', col: 1, row: 1 },
      { id: 'shp', kind: 'service', label: 'shipping service', col: 2, row: 1 },
    ],
    edges: [
      { id: 'up', from: 'api', to: 'cus', kind: 'sync', label: 'UPDATE email' },
      { id: 'cp', from: 'cus', to: 'ord', kind: 'link', label: 'copy' },
      { id: 'rd', from: 'shp', to: 'ord', kind: 'sync', label: 'read email' },
    ],
    steps: [
      {
        caption: 'The customer changes the email. The profile API updates the `customers` row.',
        active: ['api', 'up', 'cus'],
        packet: 'up',
      },
      {
        caption: 'The `orders` row has a copy of the email. No code path updates the copy, so it keeps the old value.',
        active: ['cus', 'cp', 'ord'],
        failed: ['ord'],
      },
      {
        caption: 'The shipping service reads the copy and sends the notice to the old address. The profile page shows the new one.',
        active: ['shp', 'rd', 'ord'],
        packet: 'rd',
        failed: ['ord'],
      },
    ],
  },
  {
    id: 'd07-derived-copy',
    title: 'A derived copy with one owner and a rebuild path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'orders API', sub: 'only writer', col: 0, row: 0 },
      { id: 'src', kind: 'datastore', label: 'orders', sub: 'source of truth', col: 1, row: 0 },
      { id: 'job', kind: 'process', label: 'rebuild job', sub: 'every 60 s', col: 2, row: 0 },
      { id: 'cpy', kind: 'datastore', label: 'customer_stats', sub: 'derived copy', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'staleness', sub: 'max 5 min', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w', from: 'api', to: 'src', kind: 'sync', label: 'INSERT' },
      { id: 'ev', from: 'src', to: 'job', kind: 'async', label: 'changed rows' },
      { id: 'rb', from: 'job', to: 'cpy', kind: 'sync', label: 'UPSERT' },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.2',
  title: 'Normalization and deliberate denormalization',
  minutes: 20,
  objectives: [
    'Identify an update anomaly in a schema, and decide when a denormalization is acceptable.',
    'Classify a copied column as a snapshot (history that must not change) or a derived copy (a copy that can drift).',
    'Write a decision note for one denormalization with its write path, its rebuild path, and its staleness limit.',
  ],
  pretest: [
    {
      id: '07.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The `orders` table has a `customer_email` column, copied from `customers` at order time. The shipping service sends delivery notices to `orders.customer_email`. A customer changes the email in the profile. What happens to the notices of the customer\'s 3 open orders?',
      options: [
        {
          id: 'a',
          text: 'They go to the old email, because nothing updates the copy in `orders`.',
          correct: true,
          why: 'The fact "email of this customer" now has two copies. The profile update changes one of them. This is an update anomaly.',
        },
        {
          id: 'b',
          text: 'They go to the new email, because the foreign key links the order to the customer.',
          correct: false,
          why: 'A foreign key checks that the customer exists. It does not copy or sync any other column.',
        },
        {
          id: 'c',
          text: 'The profile update fails, because open orders reference the customer.',
          correct: false,
          why: 'The update changes `email`, not the key. A foreign key blocks only a delete or a key change of the parent.',
        },
      ],
      explanation:
        'A copy of a fact that must follow its source needs a sync path. Without one, the copy drifts at the first change.',
    },
    {
      id: '07.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`order_items.unit_price_cents` is copied from `products.price_cents` when the order is placed. Next month, the product price rises by 10%. What must happen to old order items?',
      options: [
        {
          id: 'a',
          text: 'Nothing. The copy records the price that the customer paid. It must not change.',
          correct: true,
          why: 'This copy is a snapshot. Invoices, refunds, and tax reports need the historical price.',
        },
        {
          id: 'b',
          text: 'A job must update the old items to the new price, or the data is inconsistent.',
          correct: false,
          why: 'This would change invoices that the customer already received. The copy is history, not a cache of the current price.',
        },
        {
          id: 'c',
          text: 'The design is wrong. Read the price from `products` with a join instead.',
          correct: false,
          why: 'A join returns the current price, not the price at order time. The join gives the wrong answer for old orders.',
        },
      ],
      explanation:
        'Ask one question about each copy: if the source changes, must this copy change? Here the answer is no, so the copy is correct.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `orders` table has a `customer_email` column. The agent copied it from `customers` "to save a join". The shipping service sends notices to `orders.customer_email`. A customer changes the email address, and 1,200 open orders still send notices to the old address.',
    },
    {
      kind: 'p',
      text: 'In the same service, `products.order_count` is 3% lower than `count(*)` after a failed batch job. Nobody knows which value is correct. You must decide which copies stay, and what each one needs.',
    },
  ],
  segments: [
    {
      id: '07.2.s1',
      heading: 'One fact in one place',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:normal-form|normal forms}} say, in practical terms: each column states a fact about the key, the whole key, and nothing but the key. Then each fact has exactly one place. A change writes one row, and every read sees the change.',
        },
        {
          kind: 'list',
          items: [
            'A comma-separated list in one column, such as `tags = \'red,blue\'`.',
            'Repeated columns: `phone1`, `phone2`, `phone3`.',
            'An array of IDs with no foreign key, such as `member_ids bigint[]`.',
            'A customer attribute in the orders table, such as `customer_email`.',
          ],
        },
        { kind: 'diagram', diagramId: 'd07-normalize-split', caption: 'Each table holds the facts of its own key.' },
      ],
    },
    {
      id: '07.2.s2',
      heading: 'The three anomalies',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:update-anomaly|update anomaly}} happens when one fact has two copies and an update changes only one. An {{term:insert-anomaly|insert anomaly}} happens when you cannot store a fact until an unrelated row exists. A {{term:delete-anomaly|delete anomaly}} happens when a delete removes a fact that you still need.',
        },
        { kind: 'diagram', diagramId: 'd07-update-anomaly', caption: 'Step through an update anomaly.' },
        {
          kind: 'p',
          text: 'Of the three, the update anomaly is the common defect in agent output. It does not fail a test, because the test data never changes the source after the copy.',
        },
      ],
    },
    {
      id: '07.2.s3',
      heading: 'A snapshot is not denormalization',
      blocks: [
        {
          kind: 'p',
          text: 'Some copies record history. The unit price on an order item and the shipping address at shipment time must not change later. Such a {{term:snapshot-column|snapshot column}} is correct. A {{term:derived-copy|derived copy}} is different: it must follow its source, so it can drift.',
        },
        {
          kind: 'p',
          text: 'Use one test question for each copy. If the source changes, must this copy change? If yes, it is a derived copy and needs a sync path. If no, it is a snapshot. The business rule decides the answer, not the column name.',
        },
        {
          kind: 'table',
          head: ['Copied column', 'Source', 'Class', 'Reason'],
          rows: [
            ['`order_items.unit_price_cents`', '`products.price_cents`', 'Snapshot', 'The customer paid this price'],
            ['`invoices.billing_address`', '`customers.address`', 'Snapshot', 'An issued invoice must not change'],
            ['`shipments.ship_to`', 'order address at dispatch', 'Snapshot', 'The parcel went there'],
            ['`orders.customer_email` for notices', '`customers.email`', 'Derived copy', 'Notices must reach the current address'],
            ['`posts.comment_count`', '`count(*)` of comments', 'Derived copy', 'Must follow inserts and deletes'],
            ['`orders.customer_name` in a list view', '`customers.name`', 'Derived copy', 'The list must show the current name'],
          ],
        },
        {
          kind: 'ask',
          question: 'Is `orders.customer_email` a snapshot or a derived copy, if the shipping service sends notices to it?',
          answer:
            'A derived copy. The notices must reach the address that the customer uses now. If the column only recorded "the email on the order receipt", it would be a snapshot. The use of the column decides.',
        },
      ],
    },
    {
      id: '07.2.s4',
      heading: 'Deliberate denormalization and its write cost',
      blocks: [
        {
          kind: 'p',
          text: '{{term:denormalization|Denormalization}} copies data on purpose to make reads faster. Each technique adds a write path and a drift risk. A counter on a parent row is a {{term:hot-row|hot row}}: every child insert updates the same row. The database lets one transaction change a row at a time, so writers wait in line (09.5 explains row locks).',
        },
        {
          kind: 'p',
          text: 'A {{term:materialized-view|materialized view}} stores a query result. It is stale until `REFRESH`. `REFRESH MATERIALIZED VIEW CONCURRENTLY` keeps reads open during the refresh, but it needs a unique index on the view.',
        },
        {
          kind: 'table',
          head: ['Technique', 'Read gain', 'Write cost', 'Drift risk', 'Rebuild path'],
          rows: [
            ['Counter column on the parent', 'No `count(*)`', 'One update of the same row per child write', 'High: a failed job or a missed path', 'Recount with `count(*)`'],
            ['Copied name for a list view', 'No join', 'Update every copy when the name changes', 'High: many rows to update', 'Batch `UPDATE ... FROM`'],
            ['JSONB document column', 'One row read', 'Rewrite the whole document', 'Medium: shape varies per writer', 'Rebuild from the source tables'],
            ['Materialized view', 'Precomputed query', 'Full recompute per refresh', 'Stale between refreshes', '`REFRESH MATERIALIZED VIEW`'],
          ],
        },
      ],
    },
    {
      id: '07.2.s5',
      heading: 'The decision rule',
      blocks: [
        {
          kind: 'p',
          text: 'Accept a denormalization only when all four conditions are true. Write it as a {{term:decision-note|decision note}} (00.3), so that the next reviewer can check it.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A measured read problem that an index or a query rewrite (07.4 to 07.6) cannot fix.',
            'One owner of the write path: one service, one function.',
            'A rebuild or reconcile job that can recompute the copy from the source.',
            'A stated staleness limit, such as "at most 5 minutes behind".',
          ],
        },
        { kind: 'diagram', diagramId: 'd07-derived-copy', caption: 'One writer, an asynchronous rebuild, and a stated limit.' },
      ],
    },
  ],
  worked: {
    title: 'Decide on a comment counter for a busy feed',
    problem: [
      {
        kind: 'p',
        text: 'A feed reads 20,000 posts per second and shows the comment count of each. The whole service writes 50 comments per second on average. An agent proposes a `posts.comment_count` column, updated in the same transaction as each comment insert.',
      },
    ],
    steps: [
      {
        text: 'Measure the read cost first. With an index on `comments (post_id)`, `count(*)` for a post with 40 comments is an index-only scan of about 0.05 ms. A post with 200,000 comments needs about 20 ms per count.',
        fade: 0,
      },
      {
        text: 'List every write path: the comment API, comment deletion, moderation removal, and the account-deletion job. Four paths must all keep the counter correct.',
        fade: 0,
      },
      {
        text: 'Find the peak rate on one row. The average is 50 comments per second, but a viral post gets 400 comments per second, all on the same `posts` row.',
        fade: 1,
      },
      {
        text: 'Select the update method. Each transaction holds the row lock until commit, about 3 ms. One row then takes about 330 updates per second, which is below 400. So "update in the same write" fails for viral posts. Select a periodic recount.',
        fade: 1,
      },
      {
        text: 'Define the reconcile path: a job every 5 seconds recounts the posts that got comments since its last run. A nightly check compares the counters with `count(*)` and alerts when any differ.',
        fade: 0,
      },
      {
        text: 'Write the decision note. Give the measured problem (20 ms counts on large posts) and the owner (the recount job). Add the rebuild (recount), the staleness limit (10 s), and the reopen trigger.',
        fade: 2,
      },
    ],
    result:
      'Accept `comment_count`, but written only by the recount job. Comment inserts never touch the `posts` row, so a viral post creates no hot row. The feed shows counts up to 10 seconds old.',
  },
  failureModes: [
    {
      title: 'A derived copy drifts',
      symptom: 'Customers complain that notices, invoices, or lists show old data.',
      signals:
        'A reconcile query, the source joined to the copy where the values differ, returns a count that grows each day. Support tickets name old email addresses.',
      fix: 'Give the column one write path. Run a reconcile job, and alert when the mismatch count is above 0.',
    },
    {
      title: 'A counter on a hot row',
      symptom: 'During a viral post, comment inserts become slow and some time out.',
      signals:
        'The p99 of the comment insert goes from 8 ms to 900 ms. `pg_stat_activity` shows many sessions with `wait_event_type = \'Lock\'` and `wait_event = \'transactionid\'`, all waiting for the same `posts` row.',
      fix: 'Use several counter rows per post and sum them on read, aggregate asynchronously, or count on read with an index.',
    },
    {
      title: 'A JSONB column with no rules',
      symptom: 'A report returns `NULL` for 7% of rows.',
      signals:
        'Some rows use the key `customerId` and others `customer_id`. `SELECT count(*) FROM orders WHERE data ? \'customerId\'` and the same query for `customer_id` both return rows.',
      fix: 'Move fields that are used in `WHERE`, `JOIN`, or constraints to typed columns. Validate the shape in one write path, or add a `CHECK` on the key.',
    },
  ],
  drill: {
    id: '07.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent designed an "order history" read model. Review the design note and the DDL. Mark each line that will give wrong data or fail under the stated load.',
    artifact: {
      title: 'design/order-history.sql (agent output)',
      language: 'sql',
      lines: [
        '-- Design note: order history read model',
        '-- Goal: the order history page reads one table with no joins. p99 target: 50 ms.',
        '-- Product rule: a customer can change the default address at any time.',
        '--   Orders that are not shipped yet must ship to the new address.',
        '-- The shipping worker reads ship_to_* from orders when it prints the label.',
        '-- The tenant dashboard shows a live revenue total per tenant.',
        '-- Peak: 1,100 orders/s in total. The largest tenant writes 300 orders/s.',
        '-- products is a global catalog that all tenants share.',
        '',
        'CREATE TABLE orders (',
        '  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  tenant_id        bigint NOT NULL REFERENCES tenants (id),',
        '  customer_id      bigint NOT NULL,',
        "  status           text NOT NULL CHECK (status IN ('open', 'shipped', 'cancelled')),",
        '  ship_to_line1    text NOT NULL,  -- copied from customers.default_address at insert',
        '  ship_to_city     text NOT NULL,  -- copied from customers.default_address at insert',
        '  ship_to_postcode text NOT NULL,  -- copied from customers.default_address at insert',
        '  total_cents      bigint NOT NULL CHECK (total_cents >= 0),',
        '  created_at       timestamptz NOT NULL DEFAULT now(),',
        '  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)',
        ');',
        'CREATE INDEX orders_history_idx ON orders (tenant_id, customer_id, created_at);',
        '',
        'CREATE TABLE order_items (',
        '  order_id         bigint NOT NULL REFERENCES orders (id),',
        '  product_id       bigint NOT NULL REFERENCES products (id),',
        '  quantity         integer NOT NULL CHECK (quantity > 0),',
        '  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0),  -- copied from products',
        '  PRIMARY KEY (order_id, product_id)',
        ');',
        '',
        '-- Order insert, one transaction (repository/orders.ts):',
        '--   BEGIN;',
        '--   UPDATE tenants SET order_total_cents = order_total_cents + $2 WHERE id = $1;',
        '--   INSERT INTO orders (...) VALUES (...) RETURNING id;',
        '--   INSERT INTO order_items (...) SELECT ... FROM products WHERE id = ANY($3);',
        '--   COMMIT;  -- about 4 ms from BEGIN to COMMIT',
      ],
    },
    defects: [
      {
        lines: [15, 16, 17],
        title: 'Update anomaly: the address copy is a derived copy with no sync path',
        why: 'The product rule says open orders follow the new address, and the worker reads the copy. So the copy must change when the source changes. Nothing updates it, so parcels go to the old address.',
        fix: 'For open orders, read the address from `customers` at label time, then copy it into `shipments` as a snapshot. Or add one sync path that updates open orders when the default address changes.',
      },
      {
        lines: [34],
        title: 'Hot row: one tenant row is updated by every order of that tenant',
        why: 'Each transaction locks the tenant row at its first statement and holds it for about 4 ms, until commit. One row then takes about 250 updates per second. The largest tenant sends 300, so its orders wait in line and time out.',
        fix: 'Remove the update from the order path. Compute the dashboard total from `orders` with an index, or with a job that adds new orders every few seconds, and state the staleness limit.',
      },
    ],
    decoys: [
      {
        lines: [28],
        why: 'The unit price at order time is a snapshot. Invoices and refunds need the price that the customer paid, so the copy must not follow `products`.',
      },
      {
        lines: [26],
        why: 'The note says `products` is a global catalog. A single-column foreign key to a global table cannot cross a tenant boundary.',
      },
    ],
    explanation:
      'Classify each copy with the test question, using the product rule, not the column name. Then compute the write rate on each row that many transactions update. Both defects pass a functional test and fail with real changes or real load.',
  },
  retrieval: [
    {
      id: '07.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The customer list endpoint joins `customers` to `orders` to show "last order date". It runs 300 times per second. With an index on `orders (customer_id, created_at)`, the query p99 is 6 ms. An agent wants a `customers.last_order_at` column, updated in each order insert. Which decision do you make?',
      options: [
        {
          id: 'a',
          text: 'Reject the column. The read is already fast with the index, so the copy adds a write path and drift risk for no measured gain.',
          correct: true,
          why: 'Condition 1 of the decision rule fails: there is no read problem that an index cannot fix. Every denormalization must pay for its write cost.',
        },
        {
          id: 'b',
          text: 'Accept the column, because a join is always slower than a column read.',
          correct: false,
          why: 'An index-backed join of one row per customer costs microseconds. "Joins are slow" is a belief, not a measurement.',
        },
        {
          id: 'c',
          text: 'Accept the column and add a trigger, so all paths keep it correct.',
          correct: false,
          why: 'A trigger solves the many-writers problem, but it does not solve the missing reason. It also adds a write to `customers` on every order.',
        },
        {
          id: 'd',
          text: 'Replace the query with a materialized view that refreshes every hour.',
          correct: false,
          why: 'This makes the data up to an hour stale to fix a 6 ms query. It adds a refresh job and a stale-read risk for no gain.',
        },
      ],
      explanation:
        'A denormalization needs a measured read problem first. Here the index already gives a 6 ms p99, so the copy has only costs.',
    },
    {
      id: '07.2.r2',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent wrote this decision note: "Add `products.review_avg` for the catalog page. Measured: the average query takes 180 ms for top products. The review service updates the column after each new review. Rebuild: none needed, the update always runs." What is the most important gap?',
      options: [
        {
          id: 'a',
          text: 'It has no rebuild or reconcile path, and no staleness limit. One failed update leaves the value wrong forever.',
          correct: true,
          why: 'Updates fail: deploys, timeouts, crashes between two writes. Without a recompute job, nobody can repair or even detect the drift.',
        },
        {
          id: 'b',
          text: 'It should use a trigger instead of the review service.',
          correct: false,
          why: 'The note already names one owner of the write path. A trigger is an option, not the main gap.',
        },
        {
          id: 'c',
          text: 'Averages must never be stored. Always compute them on read.',
          correct: false,
          why: 'A stored aggregate is acceptable when the four conditions hold. A 180 ms read for each catalog view is a real problem.',
        },
        {
          id: 'd',
          text: 'The note should measure the p99 instead of the average.',
          correct: false,
          why: 'A percentile is a better measurement, but the decision would not change. The missing rebuild path is the risk to the data.',
        },
      ],
      explanation:
        'Check the four conditions in order: measured problem, one owner, rebuild path, staleness limit. "The update always runs" is an assumption, not a rebuild path.',
    },
    {
      id: '07.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Each new order runs `UPDATE stores SET order_count = order_count + 1 WHERE id = $1` as the first statement of a transaction. The transaction takes 5 ms until commit. One store gets 300 orders per second during a sale. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Transactions for that store wait for the row lock. The row takes about 200 updates per second, so the wait queue grows and inserts time out.',
          correct: true,
          why: 'Each transaction holds the row lock for 5 ms, so the row allows about 1 ÷ 0.005 = 200 updates per second. An arrival rate of 300 per second makes the queue grow without limit.',
        },
        {
          id: 'b',
          text: 'The updates run in parallel, because PostgreSQL uses MVCC.',
          correct: false,
          why: 'MVCC lets readers and writers run together. Two writers to the same row still wait for each other.',
        },
        {
          id: 'c',
          text: 'Some increments are lost, but the latency stays normal.',
          correct: false,
          why: '`SET order_count = order_count + 1` reads the current value after the lock wait, so no increment is lost. The cost is the wait, not wrong data.',
        },
        {
          id: 'd',
          text: 'Database CPU reaches 100% and all stores slow down equally.',
          correct: false,
          why: 'Lock waits use almost no CPU. Other stores update other rows and are not affected, until the waiting sessions fill the connection pool.',
        },
      ],
      explanation:
        'The capacity of one hot row is about 1 ÷ lock hold time. Compare it with the peak rate on that row, not with the average rate of the table.',
    },
    {
      id: '07.2.r4',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which of these copied columns are derived copies that need a sync path? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`tickets.assignee_name`, shown in the ticket list as the current name of the agent.',
          correct: true,
          why: 'The list must show the current name. A rename must reach every copy, so the column can drift.',
        },
        {
          id: 'b',
          text: '`invoices.tax_rate`, copied from the tax table when the invoice is issued.',
          correct: false,
          why: 'An issued invoice must keep the rate that applied on that day. It is a snapshot.',
        },
        {
          id: 'c',
          text: '`projects.open_task_count`, shown on the project page.',
          correct: true,
          why: 'Every task create, close, reopen, and delete must change it. It is a derived count.',
        },
        {
          id: 'd',
          text: '`shipments.address`, the address printed on the parcel label.',
          correct: false,
          why: 'The parcel went to that address. Later profile changes must not change the record.',
        },
      ],
      explanation:
        'A derived copy must follow its source. A snapshot records what was true at one time. The business use of the column decides which one it is.',
    },
    {
      id: '07.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An agent adds `REFRESH MATERIALIZED VIEW CONCURRENTLY tenant_revenue` to a cron job. The migration created the view with no index. What happens at the first run?',
      options: [
        {
          id: 'a',
          text: 'The refresh fails. `CONCURRENTLY` needs a unique index on the materialized view.',
          correct: true,
          why: 'The concurrent refresh compares old and new rows by a unique key. Without a unique index that covers all rows, PostgreSQL rejects the command.',
        },
        {
          id: 'b',
          text: 'The refresh runs, but it blocks reads of the view until it ends.',
          correct: false,
          why: 'That is the behavior of a refresh without `CONCURRENTLY`. With the option and no unique index, the command does not run at all.',
        },
        {
          id: 'c',
          text: 'The refresh runs and keeps reads open. Indexes only change the speed.',
          correct: false,
          why: 'The unique index is a requirement of the concurrent refresh, not a speed option.',
        },
      ],
      explanation:
        'Review materialized views for three things: the unique index for concurrent refresh, the refresh schedule, and the staleness that the readers accept.',
    },
  ],
  checklist: [
    'For each copied column: is it a snapshot or a derived copy? Each derived copy has a sync path and a rebuild job.',
    'Only one code path writes each copied value.',
    'For counters and totals on a parent row, the peak write rate to one row is below about 1 ÷ lock hold time.',
    'JSONB fields used in `WHERE`, `JOIN`, or constraints have typed columns.',
    'The decision note gives the measured read problem and the staleness limit.',
  ],
  glossary: [
    'normal-form',
    'update-anomaly',
    'insert-anomaly',
    'delete-anomaly',
    'denormalization',
    'snapshot-column',
    'derived-copy',
    'hot-row',
    'materialized-view',
  ],
};
