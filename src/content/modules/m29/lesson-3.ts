import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'data-ownership',
    term: 'Data ownership',
    definition:
      'The rule that one service owns the writes and the schema of a dataset. Other services get the data only through the owner: an API, an event, or a published view.',
  },
  {
    id: 'owner-service',
    term: 'Owner service',
    definition:
      'The one service that writes a dataset and changes its schema. It is responsible for the invariants of that data and for the contracts that expose it.',
  },
  {
    id: 'shared-database',
    term: 'Shared database (integration database)',
    definition:
      'One database whose tables several services read or write directly. The tables become a contract with no version and no owner, so a change by one service can break the others.',
  },
  {
    id: 'hidden-contract',
    term: 'Hidden contract',
    definition:
      'A dependency that nobody declared, such as another service that reads your table or parses your log line. The owner cannot see it, so a normal change breaks it.',
  },
  {
    id: 'schema-per-service',
    term: 'Schema per service',
    definition:
      'One database cluster with a separate schema and a separate role for each service, and no grants across schemas. It keeps ownership at a lower cost than one cluster per service.',
    aws: 'One Aurora PostgreSQL cluster, one schema and one role per service',
  },
  {
    id: 'local-data-copy',
    term: 'Local copy (of another service\'s data)',
    definition:
      'A table in a consumer service that holds the fields it needs from another service, updated by state-carrying events. It removes runtime coupling, but it is stale by the event lag.',
  },
  {
    id: 'published-read-view',
    term: 'Published read view',
    definition:
      'A view or replica table that the owner service publishes for other readers and keeps compatible across its own schema changes. It is a versioned contract, not direct table access.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-3-ownership',
    title: 'One owner per dataset',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'os', kind: 'service', label: 'orders-service', sub: 'owner', col: 0, row: 0 },
      { id: 'od', kind: 'datastore', label: 'orders data', sub: 'schema orders', col: 0, row: 1 },
      { id: 'bs', kind: 'service', label: 'billing-service', col: 2, row: 0 },
      { id: 'bd', kind: 'datastore', label: 'billing data', sub: 'schema billing', col: 2, row: 1 },
    ],
    edges: [
      { id: 'o-own', from: 'os', to: 'od', kind: 'sync', label: 'reads, writes' },
      { id: 'b-own', from: 'bs', to: 'bd', kind: 'sync', label: 'reads, writes' },
      { id: 'b-api', from: 'bs', to: 'os', kind: 'sync', label: 'POST /payment' },
      { id: 'b-tbl', from: 'bs', to: 'od', kind: 'sync', label: 'UPDATE status' },
    ],
    groups: [
      { id: 'g-o', label: 'orders boundary', col: 0, row: 0, w: 1, h: 2 },
      { id: 'g-b', label: 'billing boundary', col: 2, row: 0, w: 1, h: 2 },
    ],
    failures: ['b-tbl'],
  },
  {
    id: 'd29-3-shared-db',
    title: 'Four defects of a shared database',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'os', kind: 'service', label: 'orders-service', col: 0, row: 0 },
      { id: 'bs', kind: 'service', label: 'billing-service', col: 2, row: 0 },
      { id: 'n1', kind: 'note', label: '1 migration', sub: 'breaks reader', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'Aurora', sub: 'user app', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: '2 two writers', sub: 'orders.status', col: 0, row: 2 },
      { id: 'n3', kind: 'note', label: '3 pool budget', sub: 'one limit', col: 1, row: 2 },
      { id: 'n4', kind: 'note', label: '4 one user', sub: 'one secret', col: 2, row: 2 },
    ],
    edges: [
      { id: 'o-db', from: 'os', to: 'db', kind: 'sync', label: 'user app' },
      { id: 'b-db', from: 'bs', to: 'db', kind: 'sync', label: 'user app' },
    ],
    failures: ['b-db'],
  },
  {
    id: 'd29-3-schema-per-service',
    title: 'One cluster, a schema and a role per service',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'os', kind: 'service', label: 'orders-service', sub: 'role orders_rw', col: 0, row: 0 },
      { id: 'bs', kind: 'service', label: 'billing-service', sub: 'role billing_rw', col: 2, row: 0 },
      { id: 'so', kind: 'datastore', label: 'orders', sub: 'schema', col: 0, row: 1 },
      { id: 'n', kind: 'note', label: 'no grants', sub: 'across schemas', col: 1, row: 1 },
      { id: 'sb', kind: 'datastore', label: 'billing', sub: 'schema', col: 2, row: 1 },
    ],
    edges: [
      { id: 'o-s', from: 'os', to: 'so', kind: 'sync' },
      { id: 'b-s', from: 'bs', to: 'sb', kind: 'sync' },
      { id: 'b-x', from: 'bs', to: 'so', kind: 'sync', label: 'denied' },
    ],
    groups: [{ id: 'g-c', label: 'one Aurora cluster', col: 0, row: 1, w: 3, h: 1 }],
    failures: ['b-x'],
  },
];

export const lesson: Lesson = {
  id: '29.3',
  title: 'Service boundaries and data ownership',
  minutes: 23,
  objectives: [
    'Find a shared-database defect between services.',
    'Select how a service gets data it does not own: an API call, a state-carrying event into a local copy, or a published read view.',
    'Predict the failure that a schema change by one owner causes in a service that reads the table directly.',
  ],
  pretest: [
    {
      id: '29.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`orders-service` runs `ALTER TABLE orders RENAME COLUMN total_cents TO amount_cents` and deploys code that uses the new name. `billing-service` reads `orders.total_cents` directly. What happens to billing?',
      options: [
        {
          id: 'a',
          text: 'Every billing query that names `total_cents` fails at once with `column "total_cents" does not exist`.',
          correct: true,
          why: 'A rename is instant and breaks every reader that uses the old name. Billing did not change, so all its queries on that column fail.',
        },
        {
          id: 'b',
          text: 'Billing keeps working until its next deploy, because its prepared statements are cached.',
          correct: false,
          why: 'PostgreSQL checks a cached plan again after a schema change. The statement then fails with the missing column.',
        },
        {
          id: 'c',
          text: 'PostgreSQL keeps an alias for the old column name for one release.',
          correct: false,
          why: 'PostgreSQL has no column alias after a rename. Only a view or a second column can keep the old name alive.',
        },
        {
          id: 'd',
          text: 'Nothing, because the migration passed the `orders` CI tests.',
          correct: false,
          why: 'The `orders` tests do not know about billing. That is why the dependency is a hidden contract.',
        },
      ],
      explanation:
        'A table that two services use is a contract with no version and no owner. The owner cannot see the reader, so a normal change breaks it.',
    },
    {
      id: '29.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Two services must keep data ownership. Which database layout is acceptable?',
      options: [
        {
          id: 'a',
          text: 'One cluster with a schema and a role per service, and no grants across schemas.',
          correct: true,
          why: 'The database enforces ownership at run time. The cluster is shared only as a cost decision.',
        },
        {
          id: 'b',
          text: 'One cluster and one database user, with a team rule that each service uses only its tables.',
          correct: false,
          why: 'Nothing enforces the rule. One query in a hurry crosses the boundary, and nobody sees it until a migration breaks.',
        },
        {
          id: 'c',
          text: 'Only one separate cluster per service.',
          correct: false,
          why: 'Separate clusters also work, but they are not required. They cost more and are a blast-radius and scaling decision.',
        },
        {
          id: 'd',
          text: 'One cluster where each service may read all tables but write only its own.',
          correct: false,
          why: 'Reads also make a contract. A rename or a long read by another service still breaks or blocks the owner.',
        },
      ],
      explanation: 'Ownership is the rule. The cluster count is a cost and blast-radius decision.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-service` and `billing-service` share one Aurora PostgreSQL database. An `orders` migration renamed `total_cents` to `amount_cents`. `billing-service` failed every request for 35 minutes.',
    },
    {
      kind: 'p',
      text: 'Both services connect as one database user, `app`, with full rights. Billing writes `orders.status = \'PAID\'`, and orders writes `status = \'CANCELLED\'`. An agent now proposes the fix. You must check that it gives each dataset one owner.',
    },
  ],
  segments: [
    {
      id: '29.3.s1',
      heading: 'One owner per dataset',
      blocks: [
        {
          kind: 'p',
          text: '{{term:data-ownership|Data ownership}} means one {{term:owner-service}} writes a dataset and changes its schema. Other services never read or write its tables. They ask the owner instead.',
        },
        { kind: 'diagram', diagramId: 'd29-3-ownership', caption: 'Billing asks orders to record the payment. The direct `UPDATE` is the violation.' },
        {
          kind: 'p',
          text: 'An invariant that two services must keep together belongs inside one boundary. If it cannot, it needs a {{term:saga}} with compensations (13.6). Two writers of one column always race.',
        },
      ],
    },
    {
      id: '29.3.s2',
      heading: 'Four shared-database defects',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:shared-database}} creates four separate defects. Each one shows in a different signal during an incident.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A {{term:hidden-contract}}: the owner\'s migration breaks the reader.',
            'Two writers: an invariant is split across services, and lost updates follow (09.6).',
            'Resource coupling: one service\'s report holds locks, or its pools use the {{term:connection-budget}} of the other.',
            'A shared credential: one leaked secret opens all data, and the audit trail cannot tell the services apart.',
          ],
        },
        { kind: 'diagram', diagramId: 'd29-3-shared-db', caption: 'One database user and one connection limit for two services.' },
        {
          kind: 'ask',
          question: 'The audit log shows `UPDATE orders SET status = \'CANCELLED\'` by user `app`. Which service did it?',
          answer:
            'You cannot tell. Both services connect as `app`. A role per service makes the audit trail, `pg_stat_activity`, and the grants show which service did what.',
        },
      ],
    },
    {
      id: '29.3.s3',
      heading: 'Logical and physical separation',
      blocks: [
        {
          kind: 'p',
          text: 'One cluster with a {{term:schema-per-service}}, a role per service, and no cross-schema grants is acceptable. It costs less than one cluster per service. Separate clusters give a smaller blast radius and separate scaling.',
        },
        { kind: 'diagram', diagramId: 'd29-3-schema-per-service', caption: 'The cluster is shared. The grants are not.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A shared cluster still shares CPU, I/O, and `max_connections`. Give each service a connection budget, and watch the top queries per role.',
        },
      ],
    },
    {
      id: '29.3.s4',
      heading: 'How a non-owner gets the data',
      blocks: [
        {
          kind: 'p',
          text: 'A service that needs data it does not own has three options. Each one has a freshness cost, a coupling cost, and a duty for the owner.',
        },
        {
          kind: 'table',
          head: ['Option', 'Freshness', 'Coupling', 'Owner duty'],
          rows: [
            ['Synchronous API call', 'Current', 'Runtime: the owner must be up; adds latency', 'Keep the API compatible'],
            ['State-carrying event into a {{term:local-data-copy|local copy}} (29.4)', 'Stale by the event lag', 'Schema only; works when the owner is down', 'Publish versioned events'],
            ['{{term:published-read-view|Published read view}}', 'Current or replica lag', 'Schema of the view only', 'Keep the view compatible across migrations'],
          ],
        },
        {
          kind: 'ask',
          question: 'Billing needs the order total as it was when the order was placed, and must invoice while `orders-service` is down. Which option fits?',
          answer:
            'A state-carrying `OrderPlaced` event into a local billing copy. It holds the total at order time, and billing does not need `orders-service` to be up.',
        },
      ],
    },
  ],
  worked: {
    title: 'Assign owners and fix each cross-service access',
    problem: [
      {
        kind: 'p',
        text: 'Three services share one cluster with `max_connections = 2000`. The tables are `orders`, `order_lines`, `invoices`, `payments`, `report_runs`, and `report_schedules`. All three services connect as one user, `app`. Pool sizes at maximum scale: orders 30 Pods × 20, billing 40 Pods × 25, reporting 10 Pods × 50.',
      },
    ],
    steps: [
      {
        text: 'List the writers of each table. All services use one user, so search each codebase for `INSERT`, `UPDATE`, and `DELETE`. Billing writes `invoices`, `payments`, and `orders.status`. Orders writes `orders` and `order_lines`.',
        fade: 0,
      },
      {
        text: 'Give each table one owner by business capability. Orders owns `orders` and `order_lines`. Billing owns `invoices` and `payments`. Reporting owns `report_runs` and `report_schedules`.',
        fade: 0,
      },
      {
        text: 'Find the second writer: billing updates `orders.status`. Replace it with a call to `POST /orders/{id}/payment-confirmed`. Orders then decides the status and rejects payment on a cancelled order.',
        fade: 1,
      },
      {
        text: 'Find the reader: billing reads `orders.total_cents`. Select a state-carrying `OrderPlaced` event into a local billing copy, because the invoice needs the total at order time.',
        fade: 2,
      },
      {
        text: 'Connection budget: 30 × 20 + 40 × 25 + 10 × 50 = 600 + 1,000 + 500 = 2,100. This is above 2,000. Give each service a pool size that fits its budget at its maximum Pod count, or add a pooler.',
        fade: 1,
      },
    ],
    result:
      'Each table has one owner and one writer role. Billing sends a request for the status change and keeps a local copy of the total. The pools fit under `max_connections` at full scale.',
  },
  failureModes: [
    {
      title: 'An owner\'s migration breaks a reader',
      symptom: 'Billing fails every request for 35 minutes after an `orders` deploy.',
      signals:
        'Billing logs show `ERROR:  column "total_cents" does not exist` one minute after the orders deploy. Billing 5xx rate is 100%. Orders metrics are normal.',
      fix: 'No direct reads of another service\'s tables. Until they are gone, the owner uses expand and contract (23.4) and checks `pg_stat_statements` for other readers first.',
    },
    {
      title: 'Connection exhaustion across services',
      symptom: 'Orders fails to open connections while billing scales out for a month-end run.',
      signals:
        'Orders logs show `FATAL:  sorry, too many clients already`. `numbackends` for the cluster is at 2,000, and billing Pods rose from 12 to 40.',
      fix: 'A connection budget per service, enforced by pool size and maximum Pods. Or a pooler such as RDS Proxy, or separate clusters.',
    },
    {
      title: 'Two writers race',
      symptom: 'Customers get charged for cancelled orders, and refunds fail.',
      signals:
        'The audit history shows `PAID` after `CANCELLED` on 140 orders. Both updates came from user `app` within 200 ms of each other.',
      fix: 'One writer for `status`. Other services send a request to the owner, and the owner checks the current state in one transaction.',
    },
  ],
  drill: {
    id: '29.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent prepared the database setup for `orders-service` and `billing-service`, an `orders` migration, and a billing query. Mark the defects. Some defects only show when you read two files together.',
    artifact: {
      title: 'infra/db.tf, orders/migrations/0031.sql, billing/src/invoiceQuery.ts',
      language: 'hcl',
      lines: [
        '# infra/db.tf: one Aurora cluster for orders and billing, one schema each',
        'resource "aws_rds_cluster" "shop" {',
        '  cluster_identifier          = "shop-main"',
        '  engine                      = "aurora-postgresql"',
        '  engine_version              = "16.4"',
        '  master_username             = "app"',
        '  manage_master_user_password = true',
        '  storage_encrypted           = true',
        '  deletion_protection         = true',
        '}',
        '',
        'data "aws_iam_policy_document" "db_secret_read" {',
        '  statement {',
        '    actions   = ["secretsmanager:GetSecretValue"]',
        '    resources = [aws_rds_cluster.shop.master_user_secret[0].secret_arn]',
        '  }',
        '}',
        'resource "aws_iam_role_policy" "orders_db" {',
        '  role   = aws_iam_role.orders_task.id',
        '  policy = data.aws_iam_policy_document.db_secret_read.json',
        '}',
        'resource "aws_iam_role_policy" "billing_db" {',
        '  role   = aws_iam_role.billing_task.id',
        '  policy = data.aws_iam_policy_document.db_secret_read.json',
        '}',
        '',
        '-- orders/migrations/0031.sql',
        "SET lock_timeout = '5s';",
        'ALTER TABLE orders.orders RENAME COLUMN total_cents TO amount_cents;',
        '',
        '// billing/src/invoiceQuery.ts',
        'export async function loadForInvoice(db: Pool, orderId: string) {',
        '  const { rows } = await db.query(',
        "    'SELECT id, customer_id, total_cents FROM orders.orders WHERE id = $1', [orderId]);",
        '  return rows[0];',
        '}',
        'export async function markPaid(db: Pool, orderId: string) {',
        "  await db.query(\"UPDATE orders.orders SET status = 'PAID' WHERE id = $1\", [orderId]);",
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 15, 19, 23],
        title: 'Security: both services use the master user secret',
        why: 'The policy gives both task roles the secret of `app`, the master user. Each service can read, change, or drop every schema. One leaked task credential opens all data, and the audit trail cannot tell the services apart.',
        fix: 'Create `orders_rw` and `billing_rw` roles with grants on their own schema. Store one secret per role, and let each task role read only its own secret. Keep the master secret for break-glass use.',
      },
      {
        lines: [29, 34],
        title: 'The rename breaks the billing query that reads `total_cents`',
        why: 'The rename is one step with no compatibility period. Billing reads the old column name, so every invoice query fails as soon as the migration runs.',
        fix: 'Billing stops reading `orders` tables and uses an `OrderPlaced` event copy or an API. Until then, orders uses expand and contract: add `amount_cents`, write both, move readers, drop later.',
      },
      {
        lines: [38],
        title: 'Billing writes the `status` of an order that orders owns',
        why: 'Two services now write one column with no shared check. A cancel and a payment can land in any order, so a cancelled order becomes `PAID`.',
        fix: 'Billing calls `POST /orders/{id}/payment-confirmed`. Orders checks the current status in one transaction and decides.',
      },
    ],
    decoys: [
      {
        lines: [1],
        why: 'One cluster for both services is a valid cost choice. It is correct when each service has its own schema, its own role, and no cross-schema grants.',
      },
      {
        lines: [28],
        why: 'A short `lock_timeout` makes the migration fail fast instead of blocking all queries behind its lock. It is good practice.',
      },
    ],
    explanation:
      'All three defects come from one cause: no enforced owner per dataset. Role per service would have made the `UPDATE` and the cross-schema read fail in the first test. It would also have kept the master credential out of the services.',
  },
  retrieval: [
    {
      id: '29.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'One Aurora cluster serves three services. At maximum scale, orders runs 30 Pods with a pool of 20 each. Billing runs 40 Pods with a pool of 25. Reporting runs 10 Pods with a pool of 50. How many connections can they open in total?',
      unit: 'connections',
      answer: 2100,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Orders: 30 × 20 = 600.',
        'Billing: 40 × 25 = 1,000.',
        'Reporting: 10 × 50 = 500.',
        'Total: 2,100. With `max_connections = 2000`, the cluster refuses connections before all services reach full scale.',
      ],
      explanation:
        'Calculate the budget at the maximum Pod count, not at the normal count. Scale-out events happen during peaks, when a connection error hurts most.',
    },
    {
      id: '29.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Shipping needs the delivery address and items as they were when the order was placed. Shipping must keep working when `orders-service` is down for 30 minutes. How does shipping get the data?',
      options: [
        {
          id: 'a',
          text: 'A state-carrying `OrderPlaced` event that shipping stores in a local copy.',
          correct: true,
          why: 'The event holds the data at order time, and shipping has it locally. An outage of orders does not stop shipping.',
        },
        {
          id: 'b',
          text: 'A synchronous call to `GET /orders/{id}` for each shipment.',
          correct: false,
          why: 'It gives current data, not data at order time, and it fails while orders is down. Shipping then stops with orders.',
        },
        {
          id: 'c',
          text: 'A read-only query on the `orders` tables.',
          correct: false,
          why: 'It creates a hidden contract and fails during the orders outage if the database is part of it. A migration can also break it.',
        },
        {
          id: 'd',
          text: 'A nightly export of all orders to a shipping table.',
          correct: false,
          why: 'Orders placed today wait until the next night. That breaks a same-day shipping promise.',
        },
      ],
      explanation:
        'Select by freshness need and failure behavior. A local copy trades staleness and one more data copy for independence from the owner at run time.',
    },
    {
      id: '29.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Billing runs `UPDATE orders SET status = \'PAID\'` and orders runs `UPDATE orders SET status = \'CANCELLED\'` for the same order, 50 ms apart, at READ COMMITTED. Neither checks the old status. What is the result?',
      options: [
        {
          id: 'a',
          text: 'The last update wins. The order can end `PAID` after a cancel, or `CANCELLED` after a charge.',
          correct: true,
          why: 'Row locks serialize the two writes, but neither write checks the state it replaces. The second one overwrites the first.',
        },
        {
          id: 'b',
          text: 'PostgreSQL detects the conflict and rejects the second update.',
          correct: false,
          why: 'At READ COMMITTED, the second update waits for the row lock and then applies. It does not fail.',
        },
        {
          id: 'c',
          text: 'A deadlock error, because two services update one row.',
          correct: false,
          why: 'A deadlock needs two transactions that each wait for a lock the other holds. One row and one statement each do not cause that.',
        },
        {
          id: 'd',
          text: 'The order keeps the first status, because the first lock wins.',
          correct: false,
          why: 'The first writer commits first, then the second writer applies its value on top.',
        },
      ],
      explanation:
        'Two writers of one field split one invariant across two services. One owner must make the decision with a check of the current state.',
    },
    {
      id: '29.3.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A reviewer finds that `reporting-service` reads `orders.order_lines` with a read-only role. Why is this still a defect?',
      options: [
        {
          id: 'a',
          text: 'The table layout is now a contract that `orders` cannot see, and a long report can block `orders` migrations.',
          correct: true,
          why: 'Reads create a hidden contract and resource coupling. The read-only grant prevents only bad writes.',
        },
        {
          id: 'b',
          text: 'It is not a defect, because a read-only role cannot change data.',
          correct: false,
          why: 'The risk is not data change. It is a broken reader after a migration, and locks or load on the owner\'s tables.',
        },
        {
          id: 'c',
          text: 'Read-only roles are slower than read-write roles.',
          correct: false,
          why: 'Role privileges do not change query speed.',
        },
        {
          id: 'd',
          text: 'Reporting must always use its own cluster.',
          correct: false,
          why: 'A separate cluster is one option. A published read view or a replica that `orders` owns also works.',
        },
      ],
      explanation:
        'For reporting, ask the owner to publish a read view or a replica table, and to keep it compatible. Then the contract has an owner and a version.',
    },
  ],
  checklist: [
    'Each table has one owner service, and only that service writes it.',
    'No service reads another service\'s tables or schema directly.',
    'Each service has its own database role and secret, with grants on its own schema only.',
    'The connection pools of all services fit under `max_connections` at their maximum Pod counts.',
    'Each cross-service read states its choice (API, event copy, or read view) and its staleness.',
  ],
  glossary: [
    'data-ownership',
    'owner-service',
    'shared-database',
    'hidden-contract',
    'schema-per-service',
    'local-data-copy',
    'published-read-view',
  ],
};
