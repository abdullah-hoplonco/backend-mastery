import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'primary-key',
    term: 'Primary key',
    definition:
      'The column or columns that identify one row of a table. PostgreSQL makes them `NOT NULL` and unique, and builds a unique B-tree index on them.',
  },
  {
    id: 'surrogate-key',
    term: 'Surrogate key',
    definition:
      'A generated identifier with no business meaning, such as a `bigint` identity or a UUID. It does not change when business data changes.',
  },
  {
    id: 'natural-key',
    term: 'Natural key',
    definition:
      'A value from the business domain that identifies a row, such as an email, a SKU, or an invoice number. It can change, so use it with a `UNIQUE` constraint, not as the primary key.',
  },
  {
    id: 'unique-constraint',
    term: 'Unique constraint',
    definition:
      'A rule that no two rows have the same values in the given columns. PostgreSQL enforces it with a unique B-tree index on every write, from every client.',
  },
  {
    id: 'nulls-not-distinct',
    term: 'NULLS NOT DISTINCT',
    definition:
      'An option of a unique constraint or index, from PostgreSQL 15. It treats `NULL` values as equal. Two rows with `NULL` in the same unique column and equal other key values then conflict.',
  },
  {
    id: 'foreign-key',
    term: 'Foreign key',
    definition:
      'A constraint that makes sure a value in the child table exists as a key in the parent table. PostgreSQL does not create an index on the child columns.',
  },
  {
    id: 'referential-action',
    term: 'Referential action',
    definition:
      'What happens to child rows when the parent row is deleted or its key changes: `NO ACTION` (the default), `RESTRICT`, `CASCADE`, `SET NULL`, or `SET DEFAULT`.',
  },
  {
    id: 'check-constraint',
    term: 'Check constraint',
    definition:
      'A Boolean expression that each row must satisfy, such as `amount_cents > 0` or `ends_at > starts_at`. A row that makes it false is rejected.',
  },
  {
    id: 'composite-foreign-key',
    term: 'Composite foreign key',
    definition:
      'A foreign key on two or more columns, such as `(tenant_id, customer_id)`. In a multi-tenant table it makes sure the parent row belongs to the same tenant.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-write-paths',
    title: 'Every write path reaches the same table',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'signup API', sub: 'checks in code', col: 0, row: 0 },
      { id: 'job', kind: 'process', label: 'backfill job', sub: 'no check', col: 1, row: 0 },
      { id: 'adm', kind: 'client', label: 'admin session', sub: 'psql', col: 2, row: 0 },
      { id: 'bill', kind: 'service', label: 'billing service', sub: 'own code', col: 3, row: 0 },
      { id: 'users', kind: 'datastore', label: 'users', sub: 'PostgreSQL', col: 1, row: 1 },
      { id: 'n', kind: 'note', label: 'constraints', sub: 'run here', col: 2, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'api', to: 'users', kind: 'sync', label: 'INSERT' },
      { id: 'w2', from: 'job', to: 'users', kind: 'sync', label: 'INSERT' },
      { id: 'w3', from: 'adm', to: 'users', kind: 'sync', label: 'UPDATE' },
      { id: 'w4', from: 'bill', to: 'users', kind: 'sync', label: 'UPDATE' },
    ],
    steps: [
      {
        caption: 'The signup handler runs a `SELECT` before its `INSERT`. This check protects only this one path.',
        active: ['api', 'w1', 'users'],
        packet: 'w1',
      },
      {
        caption: 'A backfill job imports old accounts. It does not run the handler code, so the check does not run.',
        active: ['job', 'w2', 'users'],
        packet: 'w2',
      },
      {
        caption: 'An admin and a second service also write. Each path has its own code, or no check at all.',
        active: ['adm', 'bill', 'w3', 'w4', 'users'],
        packet: 'w3',
      },
      {
        caption: 'A constraint runs inside the database on every write, from every path. It is the only check that sees all writes.',
        active: ['users', 'n'],
      },
    ],
  },
  {
    id: 'd07-fk-cascade',
    title: 'One DELETE with ON DELETE CASCADE',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'adm', kind: 'service', label: 'admin API', col: 0, row: 0 },
      { id: 'cus', kind: 'datastore', label: 'customers', col: 1, row: 0 },
      { id: 'ord', kind: 'datastore', label: 'orders', col: 2, row: 0 },
      { id: 'itm', kind: 'datastore', label: 'order_items', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: '1 row', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: '1,200 rows', col: 2, row: 1 },
      { id: 'n3', kind: 'note', label: '40,000 rows', col: 3, row: 1 },
    ],
    edges: [
      { id: 'del', from: 'adm', to: 'cus', kind: 'sync', label: 'DELETE' },
      { id: 'c1', from: 'cus', to: 'ord', kind: 'link', label: 'CASCADE' },
      { id: 'c2', from: 'ord', to: 'itm', kind: 'link', label: 'CASCADE' },
    ],
    steps: [
      {
        caption: 'The admin API deletes one customer row. The application log shows one `DELETE` statement.',
        active: ['adm', 'del', 'cus', 'n1'],
        packet: 'del',
      },
      {
        caption: 'The foreign key on `orders` has `ON DELETE CASCADE`. The database deletes the 1,200 orders of that customer.',
        active: ['cus', 'c1', 'ord', 'n2'],
        packet: 'c1',
      },
      {
        caption: 'The foreign key on `order_items` also cascades. The database deletes 40,000 more rows in the same statement.',
        active: ['ord', 'c2', 'itm', 'n3'],
        packet: 'c2',
      },
      {
        caption: 'One statement removed 41,201 rows and wrote WAL for each of them. Order history that finance needs is gone.',
        failed: ['c1', 'c2'],
      },
    ],
  },
  {
    id: 'd07-tenant-fk',
    title: 'A foreign key that crosses tenants',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'ga', label: 'tenant A', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gb', label: 'tenant B', col: 2, row: 0, w: 1, h: 2 },
    ],
    nodes: [
      { id: 'ca', kind: 'datastore', label: 'customers', sub: 'tenant_id = A', col: 0, row: 0 },
      { id: 'ia', kind: 'datastore', label: 'invoices', sub: 'tenant_id = A', col: 0, row: 1 },
      { id: 'cb', kind: 'datastore', label: 'customers', sub: 'tenant_id = B', col: 2, row: 0 },
      { id: 'ib', kind: 'datastore', label: 'invoices', sub: 'tenant_id = B', col: 2, row: 1 },
    ],
    edges: [
      { id: 'fa', from: 'ia', to: 'ca', kind: 'link', label: 'FK' },
      { id: 'fb', from: 'ib', to: 'cb', kind: 'link', label: 'FK' },
      { id: 'fx', from: 'ib', to: 'ca', kind: 'link', label: 'customer_id=17' },
    ],
    failures: ['fx'],
  },
];

export const lesson: Lesson = {
  id: '07.1',
  title: 'Tables, keys, and constraints',
  minutes: 22,
  objectives: [
    'Find missing constraints in an agent-written schema, and state the data risk of each one.',
    'Select a constraint (`PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY`, `CHECK`, `NOT NULL`) for each business rule.',
    'Fill the data invariants part of a schema spec: the rule, the constraint, and the API error when the rule fails.',
  ],
  pretest: [
    {
      id: '07.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A signup handler runs `SELECT 1 FROM users WHERE email = $1`. If no row comes back, it runs `INSERT`. The `users` table has no unique constraint on `email`. Two signup requests for the same email arrive 3 ms apart. What happens?',
      options: [
        {
          id: 'a',
          text: 'Both requests can see no row, and both insert. The table now has two rows with the same email.',
          correct: true,
          why: 'Each `SELECT` runs before the other `INSERT` commits. Nothing in the database stops the second row. Lesson 09.6 shows this race in detail.',
        },
        {
          id: 'b',
          text: 'The second `INSERT` fails, because the first one is still in progress.',
          correct: false,
          why: 'Only a unique index makes the second insert wait and then fail. Without it, the two inserts do not conflict.',
        },
        {
          id: 'c',
          text: 'The second `SELECT` waits for the first `INSERT`, so it sees the row.',
          correct: false,
          why: 'A plain `SELECT` never waits for an insert by another session. It reads committed data and continues.',
        },
        {
          id: 'd',
          text: 'The database merges the two rows, because they have the same email.',
          correct: false,
          why: 'PostgreSQL never merges rows. It stores what the statements tell it to store.',
        },
      ],
      explanation:
        'A check in application code cannot see a concurrent write. A unique constraint can, because the database checks it at insert time for every session.',
    },
    {
      id: '07.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The column is `email text NOT NULL UNIQUE`. A user signs up as `Ann@Example.com`. A week later, someone inserts `ann@example.com`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The insert succeeds. The two values differ in letter case, so the constraint sees two different values.',
          correct: true,
          why: 'Text comparison in PostgreSQL is case-sensitive with the usual collations. The unique index compares the exact bytes.',
        },
        {
          id: 'b',
          text: 'The insert fails with a unique violation.',
          correct: false,
          why: 'This needs a unique index on `lower(email)`, the `citext` type, or a nondeterministic collation. A plain `UNIQUE` does not ignore case.',
        },
        {
          id: 'c',
          text: 'PostgreSQL stores the email in lower case, so the two rows are equal.',
          correct: false,
          why: 'PostgreSQL stores text exactly as it receives it. It never changes the case.',
        },
      ],
      explanation:
        'Each uniqueness rule has a scope and a case rule. The constraint must state both, or the database enforces a different rule from the business rule.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent built signup for a B2B SaaS service. The handler checks "email already exists" with a `SELECT`. The `users` table has no unique constraint on email.',
    },
    {
      kind: 'p',
      text: 'After three months, 312 people have two rows each, with the same email in different letter case. Login reads the first row that the query returns. Password reset writes to the other row. Support gets about 40 tickets a week, and you must decide what the agent fixes first.',
    },
  ],
  segments: [
    {
      id: '07.1.s1',
      heading: 'The database is the only place that sees every write',
      blocks: [
        {
          kind: 'p',
          text: 'Many paths write to one table: a service, a backfill job, an admin session, and a second service. A check in one handler protects only that path. It also does not see a concurrent write from the same handler.',
        },
        { kind: 'diagram', diagramId: 'd07-write-paths', caption: 'Step through the four write paths.' },
        {
          kind: 'p',
          text: 'A constraint runs inside the database on every write, from every client. So a business rule that must always be true belongs in a constraint. The handler check is still useful, because it can return a clear error early. It is not the guarantee.',
        },
      ],
    },
    {
      id: '07.1.s2',
      heading: 'Keys: primary, surrogate, natural',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:primary-key|primary key}} is unique and not null. Prefer a {{term:surrogate-key|surrogate key}}, such as a generated `bigint`. Add a {{term:unique-constraint|unique constraint}} on the {{term:natural-key|natural key}}, such as the email or the SKU. Then a change of email does not change the key that other tables reference.',
        },
        {
          kind: 'p',
          text: 'A `UNIQUE` constraint creates a unique B-tree index (07.4). By default, `NULL` values are distinct, so many rows can have `NULL` in a unique column. From PostgreSQL 15, `UNIQUE NULLS NOT DISTINCT` allows only one `NULL`, see {{term:nulls-not-distinct}}. A case-insensitive rule needs a unique index on `lower(email)`, or the `citext` type.',
        },
        {
          kind: 'table',
          head: ['Business rule', 'Constraint', 'Example DDL'],
          rows: [
            ['Each row has a stable ID', 'Primary key on a surrogate', '`id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`'],
            ['A SKU is unique', 'Unique on the natural key', '`sku text NOT NULL UNIQUE`'],
            ['An email is unique in any letter case', 'Unique index on an expression', '`CREATE UNIQUE INDEX ON users (lower(email))`'],
            ['One default address per customer', 'Partial unique index', '`CREATE UNIQUE INDEX ON addresses (customer_id) WHERE is_default`'],
            ['One setting per tenant and region, and one tenant-wide setting with no region', 'Unique with NULLS NOT DISTINCT', '`UNIQUE NULLS NOT DISTINCT (tenant_id, region)`'],
          ],
        },
      ],
    },
    {
      id: '07.1.s3',
      heading: 'Foreign keys and delete actions',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:foreign-key|foreign key}} makes sure that the referenced parent row exists. Its {{term:referential-action|referential action}} says what a parent delete does. The default `NO ACTION` makes the delete fail while child rows exist. `CASCADE` deletes the child rows. `SET NULL` clears the reference.',
        },
        { kind: 'diagram', diagramId: 'd07-fk-cascade', caption: 'Step through one delete that cascades over two tables.' },
        {
          kind: 'p',
          text: 'PostgreSQL does not create an index on the referencing column. Without one, each parent delete or key update scans the whole child table to find children. On a child table of 50 million rows, one parent delete then takes seconds. Create the index in the same migration as the foreign key.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: '`ON DELETE CASCADE` on a parent that people delete can remove business history in one statement. Use it only when the child has no meaning without the parent, and the parent is not deleted in normal use.',
        },
      ],
    },
    {
      id: '07.1.s4',
      heading: 'CHECK and NOT NULL for domain rules',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:check-constraint|check constraint}} rejects a row that breaks a rule on its own columns. Examples: `amount_cents > 0`, `ends_at > starts_at`, `status IN (\'draft\', \'sent\', \'paid\')`. `NOT NULL` makes a value required. A `CHECK` rejects a row only when the result is false. A `NULL` amount gives a `NULL` result for `amount_cents > 0`, so the row passes.',
        },
        {
          kind: 'table',
          head: ['Status option', 'Add a value', 'Remove a value', 'Extra data per value'],
          rows: [
            ['`CHECK (status IN (...))`', 'Replace the constraint', 'Replace the constraint, after data cleanup', 'No'],
            ['Enum type', '`ALTER TYPE ... ADD VALUE`', 'No command: re-create the type', 'No'],
            ['Lookup table with a foreign key', '`INSERT` a row', '`DELETE` the row, if no rows use it', 'Yes: label, order, flags'],
          ],
        },
        {
          kind: 'ask',
          question: 'Which option fits a status set that product changes every quarter?',
          answer:
            'A lookup table, or a `CHECK` list. A lookup table changes with a normal `INSERT` and can hold a label and an order. A `CHECK` list is a small migration. An enum type is a poor fit, because PostgreSQL has no command to remove an enum value.',
        },
      ],
    },
    {
      id: '07.1.s5',
      heading: 'Keys in a shared multi-tenant table',
      blocks: [
        {
          kind: 'p',
          text: 'In a table that many tenants share, uniqueness is usually per tenant: a unique index on `(tenant_id, lower(email))`. A foreign key on `customer_id` alone checks only that some customer with that ID exists. So an invoice of tenant B can point to a customer of tenant A.',
        },
        { kind: 'diagram', diagramId: 'd07-tenant-fk', caption: 'The crossing edge is a reference that a single-column foreign key allows.' },
        {
          kind: 'p',
          text: 'A {{term:composite-foreign-key|composite foreign key}} blocks it: `FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)`. The parent needs `UNIQUE (tenant_id, id)` for this. The child row and the parent row must then have the same tenant.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A cross-tenant reference is a data leak path. A join from the invoice to its customer returns the name and address of another tenant. Handler checks on `tenant_id` do not see it, because the invoice row itself belongs to the right tenant.',
        },
      ],
    },
  ],
  worked: {
    title: 'Review an invoicing migration against its business rules',
    problem: [
      {
        kind: 'p',
        text: 'An agent wrote a migration for invoicing. The feature request has five rules. Check the migration rule by rule.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'A customer email is unique per tenant, in any letter case.',
          'Each invoice belongs to one customer of the same tenant.',
          'An invoice number is unique per tenant.',
          'Invoice status is draft, sent, paid, or void.',
          'Invoice totals are zero or more, in cents, with a currency.',
        ],
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'migrations/20261130_invoices.sql (excerpt)',
          language: 'sql',
          lines: [
            'CREATE TABLE customers (',
            '  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
            '  tenant_id bigint NOT NULL REFERENCES tenants (id),',
            '  email     text NOT NULL',
            ');',
            'CREATE TABLE invoices (',
            '  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
            '  tenant_id   bigint NOT NULL REFERENCES tenants (id),',
            '  customer_id bigint REFERENCES customers (id) ON DELETE CASCADE,',
            '  number      text NOT NULL,',
            '  status      text NOT NULL,',
            '  total_cents bigint NOT NULL,',
            '  currency    char(3) NOT NULL',
            ');',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List the five rules. Each rule must map to a constraint, or to a written reason why it cannot.',
        fade: 0,
      },
      {
        text: 'Map the rules. Rule 1: unique index on `(tenant_id, lower(email))`. Rule 2: composite foreign key. Rule 3: `UNIQUE (tenant_id, number)`. Rule 4: `CHECK` on status. Rule 5: `CHECK (total_cents >= 0)`.',
        fade: 0,
      },
      {
        text: 'Check the keys. Both tables have a surrogate primary key. `customers` has no unique rule on email at all, and `invoices` has no unique rule on `number`.',
        fade: 0,
      },
      {
        text: 'Check the foreign key on `invoices.customer_id`. It is nullable, it has no tenant column, it has no index, and it cascades. A customer delete removes the invoice history.',
        fade: 1,
      },
      {
        text: 'Check the money and status columns. `status` accepts any text, and `total_cents` accepts negative values.',
        fade: 1,
      },
      {
        text: 'Write each finding with its data risk. Blockers: the cross-tenant reference (leak), the cascade (history loss), and the missing email rule (duplicate accounts). Major: missing `CHECK` and `UNIQUE` on number.',
        fade: 2,
      },
    ],
    result:
      'Each of the five rules gives at least one finding, and three findings are blockers. The fix adds `UNIQUE (tenant_id, id)` to `customers`, a composite foreign key with `NOT NULL` and `NO ACTION`, an index on it, and the missing `UNIQUE` and `CHECK` rules.',
  },
  failureModes: [
    {
      title: 'Uniqueness only in application code',
      symptom: 'Some users have two accounts. Login and password reset act on different rows.',
      signals:
        '`SELECT lower(email), count(*) FROM users GROUP BY 1 HAVING count(*) > 1` returns rows. The login log shows `expected 1 row, got 2` for some users.',
      fix: 'Merge the duplicate rows first. Then add a unique index on `lower(email)`. On a large live table, build it with `CREATE INDEX CONCURRENTLY` (07.5).',
    },
    {
      title: '`ON DELETE CASCADE` on a parent that people delete',
      symptom: 'An admin deletes one customer. Finance reports lose a year of orders for that customer.',
      signals:
        'The app log shows one `DELETE`, but the row counts of two child tables drop by 41,000. The statement runs for minutes, and WAL volume spikes on the database metrics.',
      fix: 'Use `NO ACTION` or `RESTRICT`. Archive old data with an explicit job. Index the foreign key columns.',
    },
    {
      title: 'No foreign key',
      symptom: 'Reports show orders with no customer.',
      signals:
        '`SELECT count(*) FROM orders o LEFT JOIN customers c ON c.id = o.customer_id WHERE c.id IS NULL` returns a count that grows each week.',
      fix: 'Remove or repair the orphan rows. Then add the foreign key with `NOT VALID`, and run `VALIDATE CONSTRAINT` later (23.4 explains the lock levels).',
    },
  ],
  drill: {
    id: '07.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote this migration for an invoicing feature in a shared multi-tenant database. Review it against the design note. Mark each line that breaks a business rule or puts data at risk.',
    artifact: {
      title: 'migrations/20261130_invoicing.sql (agent output)',
      language: 'sql',
      lines: [
        '-- Design note: (1) customer email is unique per tenant, any letter case.',
        '-- (2) every payment belongs to exactly one invoice of the same tenant.',
        '-- (3) drafts can be deleted with their lines; sent invoices are never deleted.',
        '-- (4) a tenant must never see data of another tenant.',
        '-- (5) amounts are in cents; invoice totals >= 0, prices and payments > 0.',
        'CREATE TABLE customers (',
        '  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  tenant_id  bigint NOT NULL REFERENCES tenants (id),',
        '  email      text NOT NULL UNIQUE,',
        '  name       text NOT NULL,',
        '  created_at timestamptz NOT NULL DEFAULT now()',
        ');',
        'CREATE INDEX customers_tenant_idx ON customers (tenant_id);',
        '',
        'CREATE TABLE invoices (',
        '  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  tenant_id   bigint NOT NULL REFERENCES tenants (id),',
        '  customer_id bigint NOT NULL REFERENCES customers (id),',
        '  number      text NOT NULL,',
        "  status      text NOT NULL DEFAULT 'draft'",
        "              CHECK (status IN ('draft', 'sent', 'paid', 'void')),",
        '  total_cents bigint NOT NULL CHECK (total_cents >= 0),',
        '  currency    char(3) NOT NULL,',
        '  UNIQUE (tenant_id, id),',
        '  UNIQUE (tenant_id, number)',
        ');',
        'CREATE INDEX invoices_customer_idx ON invoices (customer_id);',
        '',
        'CREATE TABLE invoice_lines (',
        '  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  invoice_id       bigint NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,',
        '  description      text NOT NULL,',
        '  quantity         integer NOT NULL CHECK (quantity > 0),',
        '  unit_price_cents bigint NOT NULL CHECK (unit_price_cents > 0)',
        ');',
        'CREATE INDEX invoice_lines_invoice_idx ON invoice_lines (invoice_id);',
        '',
        'CREATE TABLE payments (',
        '  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  tenant_id    bigint NOT NULL REFERENCES tenants (id),',
        '  invoice_id   bigint,',
        '  amount_cents bigint NOT NULL CHECK (amount_cents > 0),',
        '  received_at  timestamptz NOT NULL',
        ');',
        'CREATE INDEX payments_invoice_idx ON payments (invoice_id);',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'Email uniqueness is global and case-sensitive',
        why: 'The rule is "unique per tenant, any letter case". `UNIQUE` on `email` blocks the same person in two tenants, and it allows `Ann@x.io` and `ann@x.io` in one tenant. Users get duplicate accounts, and other tenants get false conflicts.',
        fix: 'Remove `UNIQUE` from the column. Add `CREATE UNIQUE INDEX customers_tenant_email_key ON customers (tenant_id, lower(email))`.',
      },
      {
        lines: [18],
        title: 'Security: the customer reference can cross tenants',
        why: 'The foreign key checks only that some customer has this `id`. An invoice of tenant B can reference a customer of tenant A. A join then shows tenant A data to tenant B, and handler checks on `invoices.tenant_id` do not see it.',
        fix: 'Add `UNIQUE (tenant_id, id)` to `customers`. Use `FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)`, and index `(tenant_id, customer_id)`.',
      },
      {
        lines: [41],
        title: 'A payment can exist without a valid invoice',
        why: 'Rule 2 says each payment belongs to exactly one invoice. The column has no `NOT NULL` and no foreign key. A payment can point to no invoice or to an ID that does not exist, so money becomes unaccounted for in reconciliation.',
        fix: 'Use `invoice_id bigint NOT NULL` with `FOREIGN KEY (tenant_id, invoice_id) REFERENCES invoices (tenant_id, id)`. The default `NO ACTION` then blocks deletes of paid invoices.',
      },
    ],
    decoys: [
      {
        lines: [31],
        why: 'A line has no meaning without its invoice, and rule 3 says only drafts are deleted. The cascade removes the lines of a deleted draft. The line has no `tenant_id` of its own, so it cannot disagree with its invoice. The index on line 36 serves the cascade.',
      },
      {
        lines: [24],
        why: '`UNIQUE (tenant_id, id)` looks redundant, because `id` is already unique. It is needed: a composite foreign key from another table, such as `payments`, must reference a unique key on exactly these columns.',
      },
    ],
    explanation:
      'Read the design note first, then map each rule to a line. Two defects break a stated rule. The security defect is a reference that looks correct, because it names the right table. Only the key columns show that it ignores the tenant.',
  },
  retrieval: [
    {
      id: '07.1.r1',
      type: 'match',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Match each business rule to the constraint that enforces it.',
      pairs: [
        { id: 'a', left: 'An order total is never negative.', right: '`CHECK (total_cents >= 0)`' },
        { id: 'b', left: 'Every order has a customer that exists.', right: '`customer_id bigint NOT NULL REFERENCES customers (id)`' },
        { id: 'c', left: 'A SKU appears at most once.', right: '`UNIQUE (sku)`' },
        { id: 'd', left: 'A username is unique in any letter case.', right: 'Unique index on `lower(username)`' },
        { id: 'e', left: 'A booking ends after it starts.', right: '`CHECK (ends_at > starts_at)`' },
        { id: 'f', left: 'Each tenant has at most one default address.', right: 'Unique index on `(tenant_id) WHERE is_default`' },
      ],
      explanation:
        'Each rule has a scope (the whole table, one tenant, a subset) and a type (exists, unique, range). The constraint must match both. A partial unique index enforces a rule on a subset of rows.',
    },
    {
      id: '07.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd07-tenant-fk',
      prompt: 'The diagram shows two tenants in one shared database. Match each element to its meaning.',
      pairs: [
        { id: 'a', left: 'The edge from tenant B invoices to tenant A customers', right: 'A reference that a foreign key on `customer_id` alone allows' },
        { id: 'b', left: 'The dashed boxes', right: 'The tenant scope that each row belongs to' },
        { id: 'c', left: 'The edge inside tenant A', right: 'A valid reference from an invoice to a customer of the same tenant' },
        { id: 'd', left: 'The fix for the crossing edge', right: 'A foreign key on `(tenant_id, customer_id)` to `customers (tenant_id, id)`' },
      ],
      explanation:
        'A single-column foreign key checks existence, not ownership. Put `tenant_id` into the key so that the database enforces the tenant boundary on every write.',
    },
    {
      id: '07.1.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The column `external_ref text UNIQUE` is nullable. An import job inserts 5,000 rows with `external_ref = NULL`. The database is PostgreSQL 16. What happens?',
      options: [
        {
          id: 'a',
          text: 'All 5,000 rows are inserted. By default, `NULL` values are distinct in a unique constraint.',
          correct: true,
          why: 'A `NULL` is not equal to another `NULL`, so the unique index allows many of them. Only `NULLS NOT DISTINCT` changes this.',
        },
        {
          id: 'b',
          text: 'The first row is inserted, and the next 4,999 fail with a unique violation.',
          correct: false,
          why: 'This is the behavior of `UNIQUE NULLS NOT DISTINCT`, which is not the default.',
        },
        {
          id: 'c',
          text: 'All rows fail, because a unique column cannot contain `NULL`.',
          correct: false,
          why: 'Only a primary key forbids `NULL`. A unique column is nullable unless it also has `NOT NULL`.',
        },
        {
          id: 'd',
          text: 'The behavior depends on the collation of the column.',
          correct: false,
          why: 'Collation decides how two non-null text values compare. It does not change how a unique index treats `NULL`.',
        },
      ],
      explanation:
        'If the rule is "unique when present", the default is correct. If the rule is "at most one missing value", use `NULLS NOT DISTINCT`. If the value is required, add `NOT NULL`.',
    },
    {
      id: '07.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        '`order_items` has 60 million rows and a foreign key `order_id REFERENCES orders (id)`. The migration has no index on `order_items.order_id`. A cleanup job deletes 10,000 cancelled draft orders, one statement per order. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Each delete scans `order_items` to check for children. The job takes hours and reads the whole table 10,000 times.',
          correct: true,
          why: 'The foreign key check must find child rows of the deleted order. With no index on the child column, the only way is a scan of the child table.',
        },
        {
          id: 'b',
          text: 'The deletes are fast, because the primary key of `orders` has an index.',
          correct: false,
          why: 'The primary key index finds the parent row fast. The check for children runs on the child table, which has no index on `order_id`.',
        },
        {
          id: 'c',
          text: 'PostgreSQL created an index on `order_id` with the foreign key, so the deletes are fast.',
          correct: false,
          why: 'PostgreSQL creates an index for a primary key or a unique constraint. It never creates one for the referencing side of a foreign key.',
        },
      ],
      explanation:
        'Index each foreign key column on the child side, unless the parent is never deleted or updated. The index also serves the usual join from parent to children.',
    },
    {
      id: '07.1.r5',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill the "Data invariants" part of a spec for an agent. The feature stores team memberships: a user joins a team in the same tenant once, with a role of `owner`, `admin`, or `member`. Fill the blanks: for each rule, give the constraint, and the HTTP status and error code that the API returns when the rule fails.',
      modelAnswer: [
        'Rule 1, one membership per user and team: `UNIQUE (team_id, user_id)`. SQLSTATE 23505 → 409, code `membership_exists`.',
        'Rule 2, team and user in the same tenant: composite foreign keys `(tenant_id, team_id)` and `(tenant_id, user_id)` to `(tenant_id, id)` on each parent. SQLSTATE 23503 → 404, code `team_not_found` or `user_not_found`, so the API does not confirm IDs of other tenants.',
        'Rule 3, a valid role: `role text NOT NULL CHECK (role IN (\'owner\', \'admin\', \'member\'))`. SQLSTATE 23514 → 422, code `invalid_role`.',
        'All columns are `NOT NULL`. Each foreign key column has an index. The API maps constraint names to error codes and never returns the raw database message.',
      ],
      rubric: [
        { id: 'r1', text: 'Uniqueness is on the pair `(team_id, user_id)`, not on one column.' },
        { id: 'r2', text: 'The tenant rule uses a foreign key that includes `tenant_id`.' },
        { id: 'r3', text: 'The role rule uses a `CHECK` list or a lookup table, with `NOT NULL`.' },
        { id: 'r4', text: 'Each rule maps a SQLSTATE or constraint name to an HTTP status and a stable error code.' },
        { id: 'r5', text: 'The answer says that raw database error text does not go to the client.' },
      ],
      passCount: 4,
      explanation:
        'A data invariants section gives the agent three things per rule: the rule, the constraint, and the API error. The agent cannot then skip the constraint or return a 500 when it fires.',
    },
  ],
  checklist: [
    'Each business rule in the request maps to a constraint, or the note says why not.',
    'Each uniqueness rule states its scope (tenant) and its letter-case rule.',
    'Each foreign key has an index on the referencing columns and a deliberate delete action.',
    'In shared multi-tenant tables, keys and foreign keys include `tenant_id`.',
    'Required columns are `NOT NULL`, and status and money columns have a `CHECK`.',
  ],
  glossary: [
    'primary-key',
    'surrogate-key',
    'natural-key',
    'unique-constraint',
    'nulls-not-distinct',
    'foreign-key',
    'referential-action',
    'check-constraint',
    'composite-foreign-key',
  ],
};
