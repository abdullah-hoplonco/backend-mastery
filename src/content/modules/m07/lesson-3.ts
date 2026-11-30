import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'numeric-type',
    term: 'numeric',
    definition:
      'The PostgreSQL exact decimal type, written `numeric(p,s)`. It stores 0.10 exactly, so sums of money do not drift. `pg` returns it to Node.js as a string.',
  },
  {
    id: 'minor-units',
    term: 'Minor units',
    definition:
      'The smallest unit of a currency, such as cents. USD has 2 decimals, JPY has 0, and KWD has 3. Money in minor units fits in a `bigint`.',
  },
  {
    id: 'double-precision',
    term: 'double precision',
    definition:
      'A 64-bit binary floating-point type, also called `float8`. It cannot store most decimal fractions exactly, so it is wrong for money.',
  },
  {
    id: 'timestamptz',
    term: 'timestamptz',
    definition:
      'The PostgreSQL type `timestamp with time zone`. It stores one instant in UTC and converts it with the session `TimeZone` setting on input and output.',
  },
  {
    id: 'iana-time-zone',
    term: 'IANA time zone',
    definition:
      'A zone name from the IANA time zone database, such as `Europe/Berlin`. It includes the daylight-saving rules and their history, unlike a fixed offset such as `+01`.',
  },
  {
    id: 'identity-column',
    term: 'Identity column',
    definition:
      'A column whose value a sequence generates, declared as `GENERATED ALWAYS AS IDENTITY`. It is the standard SQL form that replaces `serial`.',
  },
  {
    id: 'sequence-exhaustion',
    term: 'Sequence exhaustion',
    definition:
      'The state when a sequence reaches the maximum of its type. Every insert that needs a new value then fails, until the type changes.',
  },
  {
    id: 'uuidv4',
    term: 'UUIDv4',
    definition:
      'A 16-byte identifier with 122 random bits. PostgreSQL generates it with `gen_random_uuid()`. New values go to random places in a B-tree index.',
  },
  {
    id: 'uuidv7',
    term: 'UUIDv7',
    definition:
      'A 16-byte identifier that starts with a 48-bit millisecond time stamp, followed by random bits. New values go to the end of a B-tree index. PostgreSQL 18 has `uuidv7()`.',
  },
  {
    id: 'id-enumeration',
    term: 'ID enumeration',
    definition:
      'An attack that requests IDs in sequence to find records of other users, or to count business volume. Sequential IDs in public URLs make it possible.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd07-time-zones',
    title: 'Two sessions write "now" into two column types',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'gu', label: 'TZ=UTC', col: 0, row: 0, w: 1, h: 1 },
      { id: 'gb', label: 'TZ=Europe/Berlin', col: 0, row: 1, w: 1, h: 1 },
    ],
    nodes: [
      { id: 'api', kind: 'service', label: 'billing-api', col: 0, row: 0 },
      { id: 'wrk', kind: 'service', label: 'import worker', col: 0, row: 1 },
      { id: 'ts', kind: 'datastore', label: 'issued_at', sub: 'timestamp', col: 2, row: 0 },
      { id: 'tz', kind: 'datastore', label: 'issued_tz', sub: 'timestamptz', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'api', to: 'ts', kind: 'sync', label: '10:00' },
      { id: 'b1', from: 'wrk', to: 'ts', kind: 'sync', label: '11:00' },
      { id: 'a2', from: 'api', to: 'tz', kind: 'sync', label: '10:00+00' },
      { id: 'b2', from: 'wrk', to: 'tz', kind: 'sync', label: '11:00+01' },
    ],
    steps: [
      {
        caption: 'At the same instant, both services write `now()`. The sessions have different `TimeZone` settings.',
        active: ['api', 'wrk'],
      },
      {
        caption: 'The `timestamp` column stores the wall-clock reading of each session. The two rows are 1 hour apart for one instant.',
        active: ['a1', 'b1', 'ts'],
        packet: 'b1',
        failed: ['ts'],
      },
      {
        caption: 'The `timestamptz` column converts each input to UTC. Both rows hold the same instant, 10:00 UTC.',
        active: ['a2', 'b2', 'tz'],
        packet: 'b2',
      },
    ],
  },
  {
    id: 'd07-key-locality',
    title: 'Where new keys go in the index',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 's1', kind: 'service', label: 'orders API', sub: 'bigint or UUIDv7', col: 0, row: 0 },
      { id: 'i1', kind: 'datastore', label: 'primary key', sub: 'B-tree', col: 1, row: 0 },
      { id: 'n1', kind: 'note', label: 'new keys:', sub: 'right edge only', col: 2, row: 0 },
      { id: 's2', kind: 'service', label: 'orders API', sub: 'UUIDv4', col: 0, row: 1 },
      { id: 'i2', kind: 'datastore', label: 'primary key', sub: 'B-tree', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'new keys:', sub: 'any leaf page', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 's1', to: 'i1', kind: 'sync', label: 'INSERT' },
      { id: 'e2', from: 's2', to: 'i2', kind: 'sync', label: 'INSERT' },
    ],
  },
];

export const lesson: Lesson = {
  id: '07.3',
  title: 'Data types for money, time, and identifiers',
  minutes: 22,
  objectives: [
    'Find type defects in a schema: float for money, time without time zone, and guessable IDs.',
    'Select a key type (`bigint` identity, UUIDv4, UUIDv7) for a table, and state the trade-off.',
    'Estimate the date when a 32-bit key runs out, from its current value and the insert rate.',
  ],
  pretest: [
    {
      id: '07.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A column `amount double precision` holds 10 rows of `0.10`. The service runs `SELECT sum(amount) FROM payments`. Which result can it return?',
      options: [
        {
          id: 'a',
          text: '`0.9999999999999999`',
          correct: true,
          why: '0.10 has no exact binary form. Each row stores a value close to 0.1, and the sum shows the error.',
        },
        {
          id: 'b',
          text: 'Always exactly `1`, because PostgreSQL rounds sums.',
          correct: false,
          why: 'PostgreSQL does not round float sums. The output can look exact for some inputs, but the stored values are not exact.',
        },
        {
          id: 'c',
          text: 'An error, because money needs the `money` type.',
          correct: false,
          why: 'PostgreSQL accepts any numeric type for any data. It does not know that the column is money.',
        },
      ],
      explanation:
        'Binary floats are exact only for fractions such as 0.5 or 0.25. Money needs an exact decimal type or whole minor units.',
    },
    {
      id: '07.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The column is `issued_at timestamp` (without time zone). A service inserts the text `\'2026-03-01 09:00:00+02\'`. What does the column store?',
      options: [
        {
          id: 'a',
          text: '`2026-03-01 09:00:00`. PostgreSQL silently ignores the offset.',
          correct: true,
          why: 'For a `timestamp` value, PostgreSQL drops any zone in the literal. The instant is lost, and only the wall-clock reading stays.',
        },
        {
          id: 'b',
          text: '`2026-03-01 07:00:00`, converted to UTC.',
          correct: false,
          why: 'Only `timestamptz` converts the input to UTC. A `timestamp` column does no conversion.',
        },
        {
          id: 'c',
          text: 'The insert fails, because the literal has an offset.',
          correct: false,
          why: 'PostgreSQL accepts the literal with no error or warning. This is why the defect stays hidden.',
        },
      ],
      explanation:
        'A `timestamp` column cannot tell you which instant a row means. Two writers in different zones store different values for one instant.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The monthly payout report differs from the ledger by $14.27 over 2.1 million rows. The agent stored `amount` as `double precision`.',
    },
    {
      kind: 'p',
      text: 'In the same database, `orders.id` is `serial`, a 32-bit integer. Its value is 1.9 billion, and the service inserts 4 million orders a day. (2,147,483,647 − 1,900,000,000) ÷ 4,000,000 ≈ 62 days until every order insert fails.',
    },
  ],
  segments: [
    {
      id: '07.3.s1',
      heading: 'Money',
      blocks: [
        {
          kind: 'p',
          text: '{{term:double-precision}} is a binary float. It cannot store 0.10 exactly, so sums drift. Use {{term:numeric-type|numeric}} with a fixed scale, or a `bigint` in {{term:minor-units|minor units}}, plus a `currency char(3)` column. Minor units differ per currency: JPY has 0 decimals, USD 2, KWD 3.',
        },
        {
          kind: 'p',
          text: 'Do not use the PostgreSQL `money` type: its output format depends on the `lc_monetary` setting, and it stores no currency. At the service boundary, `pg` returns `numeric` and `bigint` as strings. Code that calls `Number()` or `parseFloat()` on them brings the float error back. A `bigint` above 2^53 also loses digits in a JavaScript `number`.',
        },
        {
          kind: 'table',
          head: ['Type', 'Exact?', 'Range', 'Review risk'],
          rows: [
            ['`real`, `double precision`', 'No', 'About 6 (`real`) or 15 (`double precision`) significant digits', 'Sums drift by cents'],
            ['`money`', 'Yes', '±92 quadrillion', 'Output depends on `lc_monetary`; no currency'],
            ['`numeric(19,4)`', 'Yes', '15 digits before the point', 'Becomes a float if the code calls `Number()`'],
            ['`bigint` minor units', 'Yes', '±9.2 × 10^18', 'Needs the currency to know the decimals'],
          ],
        },
      ],
    },
    {
      id: '07.3.s2',
      heading: 'Time',
      blocks: [
        {
          kind: 'p',
          text: '{{term:timestamptz}} stores an instant. PostgreSQL keeps it in UTC and converts it with the session `TimeZone` on input and output. `timestamp` without time zone stores a wall-clock reading with no zone. In a `timestamp` literal, PostgreSQL silently ignores an offset such as `+02`.',
        },
        { kind: 'diagram', diagramId: 'd07-time-zones', caption: 'Step through two writers in two zones.' },
        {
          kind: 'p',
          text: 'One exception: a future local event, such as "09:00 in Berlin on 3 March", needs a local `timestamp` plus an {{term:iana-time-zone|IANA zone name}}. Zone rules can change before that date, and the event must stay at 09:00 local time. Use `date` for calendar dates such as a due date.',
        },
      ],
    },
    {
      id: '07.3.s3',
      heading: 'Integer key range',
      blocks: [
        {
          kind: 'p',
          text: '`integer` stops at 2,147,483,647, and `serial` is an `integer`. Use `bigint GENERATED ALWAYS AS IDENTITY`, an {{term:identity-column|identity column}} with a maximum of about 9.2 × 10^18. At the limit, {{term:sequence-exhaustion|sequence exhaustion}} makes each insert fail with `nextval: reached maximum value of sequence "orders_id_seq" (2147483647)`.',
        },
        {
          kind: 'p',
          text: 'A change from `integer` to `bigint` rewrites the table and every foreign key column that references it (23.4 teaches the safe method). On a large table, this takes weeks to plan. So pick `bigint` at the start for any table that grows.',
        },
        {
          kind: 'table',
          head: ['Type', 'Maximum', 'Time to the limit at 4 million inserts per day'],
          rows: [
            ['`smallint`', '32,767', 'Less than 1 day'],
            ['`integer`, `serial`', '2,147,483,647', 'About 1.5 years from 0'],
            ['`bigint`, `bigserial`, identity', '9,223,372,036,854,775,807', 'Billions of years'],
          ],
        },
        {
          kind: 'ask',
          question: 'A table uses `bigint` for its key, but a child table stores the reference in an `integer` column. What happens at ID 2,147,483,648?',
          answer:
            'The parent insert works, but the child insert fails with `integer out of range`. The foreign key column must have the same type as the key. Check the child columns in the review, not only the key.',
        },
      ],
    },
    {
      id: '07.3.s4',
      heading: 'Identifier exposure and insert locality',
      blocks: [
        {
          kind: 'p',
          text: 'A sequential ID in a public URL lets a caller guess other IDs and count your orders per day. This is {{term:id-enumeration|ID enumeration}}. A random public ID makes guessing hard, but the handler must still check access (14.5).',
        },
        {
          kind: 'p',
          text: 'A {{term:uuidv4|UUIDv4}} from `gen_random_uuid()` is random, so new keys go to random leaf pages of the index. The whole index becomes the working set, cache hits drop, and WAL volume grows. A {{term:uuidv7|UUIDv7}} starts with a time stamp, so inserts go to the right edge of the index, like `bigint`. It also exposes the creation time.',
        },
        { kind: 'diagram', diagramId: 'd07-key-locality', caption: 'Insert locality of three key types.' },
        {
          kind: 'table',
          head: ['Key design', 'Bytes', 'Guessable', 'Insert locality', 'Leaks creation time'],
          rows: [
            ['`bigint` identity', '8', 'Yes', 'Right edge', 'No, but shows volume'],
            ['UUIDv4', '16', 'No', 'Random', 'No'],
            ['UUIDv7 (`uuidv7()` from PostgreSQL 18; before that, made in the service)', '16', 'Time part yes, random part no', 'Right edge', 'Yes, to the millisecond'],
            ['`bigint` key plus a random public ID', '8 + 16', 'No', 'Right edge for the key', 'No'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Review the types of a payments table',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'migrations/20261130_payments.sql (agent output)',
          language: 'sql',
          lines: [
            'CREATE TABLE payments (',
            '  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
            '  amount      real NOT NULL,',
            '  captured_at timestamp,',
            '  created_at  timestamptz NOT NULL DEFAULT now()',
            ');',
            'CREATE TABLE payment_events (',
            '  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
            '  payment_id bigint NOT NULL REFERENCES payments (id),',
            '  type       text NOT NULL',
            ');',
            '-- payment_events: 1.2 billion rows today, 30 million new rows per day.',
            '-- Public receipt URL: /receipts/{payments.id}',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Amount: `real` is a 32-bit float with about 7 significant digits. It is wrong for money. Use `bigint` minor units.',
        fade: 0,
      },
      {
        text: 'Currency: there is no currency column, so nobody knows how many decimals the amount has. Add `currency char(3) NOT NULL`.',
        fade: 0,
      },
      {
        text: 'Time: `captured_at timestamp` is an instant without a zone, and it is nullable with no rule. Use `timestamptz`, and state when it can be null.',
        fade: 1,
      },
      {
        text: 'Keys: `payments.id` is `bigint`, but it appears in the public receipt URL. A caller can count payments and guess receipts. Add a random public ID, and check access in the handler.',
        fade: 0,
      },
      {
        text: 'Overflow of `payment_events.id`: (2,147,483,647 − 1,200,000,000) ÷ 30,000,000 ≈ 31.6 days.',
        fade: 1,
      },
      {
        text: 'Findings: blocker, the key overflow in about 31 days. Blocker, float money and no currency. Major, the guessable receipt URL. Major, `timestamp` for an instant.',
        fade: 2,
      },
    ],
    result:
      'Four type defects. The overflow has a date, so it goes first: change `payment_events.id` to `bigint` before day 20, with the method of 23.4.',
  },
  failureModes: [
    {
      title: 'Float money',
      symptom: 'The reconcile job reports cent differences between the ledger and the payout report.',
      signals:
        '`SUM(amount)` returns values such as `1049.9999999998`. The service code has `Number(row.amount)` or `parseFloat()` on money fields.',
      fix: 'Change to `numeric` or `bigint` minor units. Remove `Number()` and `parseFloat()` on money at the service boundary. Use a decimal library or integer cents in the code.',
    },
    {
      title: 'Sequence exhaustion',
      symptom: 'All inserts to one table fail. The error rate of that endpoint goes to 100%.',
      signals:
        'The database log shows `ERROR: nextval: reached maximum value of sequence "orders_id_seq" (2147483647)` for every insert.',
      fix: 'Alert at 70% and 85% of the type maximum. Plan the change to `bigint` months before the date. As a short mitigation, some teams restart the sequence at negative values. This gives more time, but it breaks code that expects positive IDs.',
    },
    {
      title: 'Time shift',
      symptom: 'Events appear 1 or 2 hours wrong after a host moves to another `TimeZone`, or at a daylight-saving change.',
      signals: 'The column type is `timestamp`. Rows written by two services for the same event differ by exactly the offset between their zones.',
      fix: 'Change to `timestamptz`. Set `TimeZone = \'UTC\'` on each connection. Convert old rows with the zone of the service that wrote them.',
    },
  ],
  drill: {
    id: '07.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the invoices table, a route, and a row mapper. Review the types and the exposure of the data. Mark each line with a defect.',
    artifact: {
      title: 'invoices: migration, route, and mapper (agent output)',
      language: 'text',
      lines: [
        '-- migrations/20261201_invoices.sql',
        'CREATE TABLE invoices (',
        '  id                serial PRIMARY KEY,',
        '  tenant_id         bigint NOT NULL REFERENCES tenants (id),',
        '  customer_id       bigint NOT NULL,',
        '  total             double precision NOT NULL,',
        '  currency          char(3) NOT NULL,',
        '  issued_at         timestamp NOT NULL,',
        '  appointment_local timestamp,  -- on-site review, local wall-clock time',
        "  appointment_tz    text,       -- IANA zone of the site, e.g. 'Europe/Berlin'",
        '  created_at        timestamptz NOT NULL DEFAULT now(),',
        '  FOREIGN KEY (tenant_id, customer_id) REFERENCES customers (tenant_id, id)',
        ');',
        '-- issued_at is written by billing-api (TZ=UTC) and by import-worker (TZ=America/New_York).',
        '',
        '// invoices/routes.ts: payment page, opened from the email link, no login',
        "router.get('/pay/invoices/:id', async (req, res) => {",
        '  const row = await repo.findById(Number(req.params.id));',
        '  if (!row) return res.status(404).end();',
        '  res.json(toInvoice(row));',
        '});',
        '',
        '// invoices/mapper.ts',
        'export function toInvoice(row: InvoiceRow): Invoice {',
        '  return {',
        '    id: row.id,',
        '    total: row.total,',
        '    currency: row.currency,',
        '    issuedAt: row.issued_at.toISOString(),',
        '  };',
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 27],
        title: 'Float money',
        why: 'A binary float cannot store most cent values exactly. Totals and sums drift, and the mapper sends the inexact float to clients. Reconciliation with the payment provider fails by cents.',
        fix: 'Use `total_cents bigint NOT NULL CHECK (total_cents >= 0)`. Send it as an integer or as a decimal string, never through a float.',
      },
      {
        lines: [8, 29],
        title: 'An instant stored without a time zone, written from two zones',
        why: 'The two writers have different `TimeZone` settings, so one instant gets two different values. Due dates and reports shift by 4 or 5 hours for imported invoices. The mapper adds a third zone: `pg` reads a `timestamp` value as local time of the Node.js process, so `toISOString()` depends on the host zone.',
        fix: 'Use `issued_at timestamptz NOT NULL`. Set `TimeZone = \'UTC\'` on the connection of every writer.',
      },
      {
        lines: [3, 17, 18],
        title: 'Security: a sequential ID in an unauthenticated URL',
        why: 'The page needs no login and the ID is a counter. A caller can request `/pay/invoices/1`, `/2`, `/3` and read the invoices of every tenant. The IDs also show the invoice volume per day.',
        fix: 'Use `bigint` identity for the key. Add a `public_token` with 128 random bits and an expiry, and look up the page by token only. Rate-limit the route.',
      },
    ],
    decoys: [
      {
        lines: [9, 10],
        why: 'A future appointment at a site is a local event. The local wall-clock time plus the IANA zone keeps it at the right local hour if the zone rules change. This is the correct pattern.',
      },
      {
        lines: [11],
        why: '`timestamptz` with `now()` stores the instant of the insert correctly in any session zone.',
      },
    ],
    explanation:
      'Read each column type against its meaning: money, instant, local event, or identifier. Then follow the identifier to where it leaves the service. The URL decides how guessable it may be.',
  },
  retrieval: [
    {
      id: '07.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        '`events.id` is `integer`. Its current value is 1,600,000,000. The service inserts 2.5 million events per day. In how many days do inserts fail?',
      unit: 'days',
      answer: 219,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'The maximum of `integer` is 2,147,483,647.',
        'Values left: 2,147,483,647 − 1,600,000,000 = 547,483,647.',
        'Days: 547,483,647 ÷ 2,500,000 ≈ 219 days.',
        'An alert at 85% of the maximum fires at about 1.83 billion. That is about 90 days from now and about 129 days before the failure.',
      ],
      explanation:
        'Divide the values left by the daily insert rate. Use the peak growth trend, not the average of last year, because insert rates usually grow.',
    },
    {
      id: '07.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A new `orders` table will get 50 million rows per year. Order pages have public URLs that customers share. The team wants small indexes and fast inserts. The database is PostgreSQL 16. Which key design do you select?',
      options: [
        {
          id: 'a',
          text: '`bigint` identity primary key, plus a `public_id` with random bits and a unique index. URLs use only `public_id`.',
          correct: true,
          why: 'The 8-byte key keeps all foreign keys and indexes small, with inserts at the right edge. Only the `public_id` index gets random inserts. The random public ID makes URLs unguessable and leaks no volume.',
        },
        {
          id: 'b',
          text: 'UUIDv4 primary key from `gen_random_uuid()`, used in URLs and foreign keys.',
          correct: false,
          why: 'This is safe in URLs, but each insert goes to a random leaf page. At 50 million rows, the index no longer fits in cache, and every foreign key doubles in size.',
        },
        {
          id: 'c',
          text: '`bigint` identity primary key, used in URLs.',
          correct: false,
          why: 'Inserts are fast, but a caller can enumerate orders and count the daily volume from shared URLs.',
        },
        {
          id: 'd',
          text: 'UUIDv7 primary key, used in URLs.',
          correct: false,
          why: 'This is a fair option with good insert locality. But the URL exposes the creation time of each order, and on PostgreSQL 16 the service must generate the value.',
        },
      ],
      explanation:
        'Separate the internal key from the public identifier. The internal key serves joins and indexes. The public ID serves the URL and must be hard to guess.',
    },
    {
      id: '07.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A ledger table has `amount numeric(20,2)`. The Node.js service reads rows with `pg` and runs `const total = rows.reduce((s, r) => s + Number(r.amount), 0)`. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'The total can be off by fractions of a cent, because `Number()` turns each exact decimal into a binary float.',
          correct: true,
          why: '`pg` returns `numeric` as a string to keep it exact. `Number()` throws that away, so the sum drifts as with a float column.',
        },
        {
          id: 'b',
          text: 'The total is exact, because the column is `numeric`.',
          correct: false,
          why: 'The column is exact, but the code converts each value to a float before it adds them.',
        },
        {
          id: 'c',
          text: 'The code fails, because `pg` returns `numeric` as a JavaScript `bigint`.',
          correct: false,
          why: '`pg` returns `numeric` as a string by default. The code runs and gives a slightly wrong result.',
        },
      ],
      explanation:
        'Exact storage is not enough. Sum money in SQL (`SELECT sum(amount)`), or use integer cents or a decimal library in the service.',
    },
    {
      id: '07.3.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A clinic books an appointment for 09:00 on 3 March next year in `Europe/Berlin`. Which storage keeps the appointment at 09:00 local time, even if the zone rules change before that date?',
      options: [
        {
          id: 'a',
          text: 'A local `timestamp` `2027-03-03 09:00` plus the zone name `Europe/Berlin`.',
          correct: true,
          why: 'The intent is a local wall-clock time. The service converts it to an instant only when it needs one, with the rules that are current then.',
        },
        {
          id: 'b',
          text: 'A `timestamptz` computed today with the current Berlin offset.',
          correct: false,
          why: 'If the zone rules change, the stored instant no longer equals 09:00 local time. The appointment moves by an hour.',
        },
        {
          id: 'c',
          text: 'A `timestamp` plus a fixed offset such as `+01`.',
          correct: false,
          why: 'A fixed offset does not follow daylight-saving or rule changes. The name of the zone carries the rules; the offset does not.',
        },
      ],
      explanation:
        'Past and present events are instants: `timestamptz`. Future local events are wall-clock times in a named zone.',
    },
    {
      id: '07.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A table of 400 million rows has a UUIDv4 primary key. The index is 17 GB, and the database has 8 GB of memory. Inserts run at 5,000 per second. What do you predict for insert cost?',
      options: [
        {
          id: 'a',
          text: 'Many inserts must read a leaf page from disk first, and WAL volume is high, because each insert touches a random page.',
          correct: true,
          why: 'Random keys spread inserts over all leaf pages. The index does not fit in memory, so many inserts wait for disk reads. Random page changes also add full-page images to the WAL after each checkpoint.',
        },
        {
          id: 'b',
          text: 'The insert cost is the same as with a `bigint` key, because a B-tree is balanced.',
          correct: false,
          why: 'The tree depth is the same, but a `bigint` key keeps the hot pages at the right edge in memory. UUIDv4 makes every leaf page hot.',
        },
        {
          id: 'c',
          text: 'Inserts fail when the index is larger than memory.',
          correct: false,
          why: 'An index can be much larger than memory. It gets slower, but it does not fail.',
        },
      ],
      explanation:
        'Key order decides the working set of the index. Sequential keys and UUIDv7 keep inserts on a few pages; UUIDv4 uses the whole index.',
    },
  ],
  checklist: [
    'No money column is `real`, `double precision`, or `money`, and each money column has a currency.',
    'Every instant is `timestamptz`. Each `timestamp` without zone has a zone column and a reason.',
    'Keys and foreign keys of high-growth tables are `bigint` or UUID, not `serial` or `integer`.',
    'IDs in public URLs are hard to guess, and the handler still checks access.',
    'The data-access code keeps `numeric` and `bigint` values out of a JavaScript `number`.',
  ],
  glossary: [
    'numeric-type',
    'minor-units',
    'double-precision',
    'timestamptz',
    'iana-time-zone',
    'identity-column',
    'sequence-exhaustion',
    'uuidv4',
    'uuidv7',
    'id-enumeration',
  ],
};
