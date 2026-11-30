import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'lost-update',
    term: 'Lost update',
    definition:
      'A race in which two transactions read the same value, each computes a new value in code, and each writes it back. The second write erases the first change, with no error.',
  },
  {
    id: 'check-then-act',
    term: 'Check-then-act',
    definition:
      'A code pattern that reads a condition and then acts on it in a separate step, for example "if no row exists, insert one". Two concurrent requests can both pass the check before either one acts.',
  },
  {
    id: 'write-skew',
    term: 'Write skew',
    definition:
      'A race in which two transactions read an overlapping set of rows, and each updates a different row. Each write is valid alone, but together they break a rule that spans the rows.',
  },
  {
    id: 'pessimistic-locking',
    term: 'Pessimistic locking',
    definition:
      'A method that locks a row before it reads and changes it, for example with `SELECT ... FOR UPDATE`. Other writers wait until the transaction ends.',
  },
  {
    id: 'optimistic-locking',
    term: 'Optimistic locking',
    definition:
      'A method that reads with no lock and writes only if the row did not change since the read. A version column or a timestamp detects the change. On a conflict, the caller reloads and retries, or reports the conflict.',
  },
  {
    id: 'version-column',
    term: 'Version column',
    definition:
      'An integer column that each update increases by one. An update with `WHERE id = $1 AND version = $2` changes 0 rows when another writer changed the row first.',
  },
  {
    id: 'exclusion-constraint',
    term: 'Exclusion constraint',
    definition:
      'A PostgreSQL constraint that rejects a row when an operator returns true against an existing row. An example is two bookings of one room with overlapping time ranges. It usually uses a GiST index.',
  },
  {
    id: 'on-conflict',
    term: 'INSERT ... ON CONFLICT',
    definition:
      'A PostgreSQL insert that does nothing or updates the existing row when a unique constraint would fail. It is atomic, so it can replace a check-then-insert race.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-lost-update',
    title: 'Read, compute in code, write back',
    cols: 3,
    rows: 1,
    nodes: [
      { id: 'r1', kind: 'service', label: 'request 1', sub: 'sell 1 unit', col: 0, row: 0 },
      { id: 'row', kind: 'datastore', label: 'stock sku=A7', sub: 'stock 10', col: 1, row: 0 },
      { id: 'r2', kind: 'service', label: 'request 2', sub: 'sell 1 unit', col: 2, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'r1', to: 'row', kind: 'sync', label: 'read, write' },
      { id: 'e2', from: 'r2', to: 'row', kind: 'sync', label: 'read, write' },
    ],
    steps: [
      { caption: 'Request 1 reads `stock = 10`.', active: ['r1', 'row', 'e1'], packet: 'e1' },
      { caption: 'Request 2 reads `stock = 10` before request 1 writes.', active: ['r2', 'row', 'e2'], packet: 'e2' },
      { caption: 'Request 1 computes 10 − 1 in code and writes `stock = 9`.', active: ['r1', 'row', 'e1'], packet: 'e1' },
      {
        caption: 'Request 2 also computes 10 − 1 and writes `stock = 9`. Two units are sold, but the stock fell by one. No error appears.',
        active: ['r2', 'row', 'e2'],
        failed: ['row'],
        packet: 'e2',
      },
    ],
  },
  {
    id: 'd09-write-skew',
    title: 'Two rows, one rule',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'process', label: 'Tx 1 (Alice)', sub: 'goes off call', col: 0, row: 0 },
      { id: 'ra', kind: 'datastore', label: 'row: Alice', sub: 'on_call = true', col: 1, row: 0 },
      { id: 'nt', kind: 'note', label: 'rule', sub: 'on call count >= 1', col: 2, row: 0 },
      { id: 't2', kind: 'process', label: 'Tx 2 (Bob)', sub: 'goes off call', col: 0, row: 1 },
      { id: 'rb', kind: 'datastore', label: 'row: Bob', sub: 'on_call = true', col: 1, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 't1', to: 'ra', kind: 'sync', label: 'UPDATE' },
      { id: 'w2', from: 't2', to: 'rb', kind: 'sync', label: 'UPDATE' },
      { id: 'x1', from: 't1', to: 'rb', kind: 'sync', label: 'reads' },
      { id: 'x2', from: 't2', to: 'ra', kind: 'sync', label: 'reads' },
    ],
    steps: [
      {
        caption: 'Both transactions count the engineers on call for the shift. Each one sees 2, so each one decides it may leave.',
        active: ['t1', 't2', 'ra', 'rb', 'x1', 'x2'],
      },
      { caption: 'Tx 1 sets `on_call = false` on the row of Alice.', active: ['t1', 'ra', 'w1'], packet: 'w1' },
      { caption: 'Tx 2 sets `on_call = false` on the row of Bob. It touches a different row, so no lock conflict happens.', active: ['t2', 'rb', 'w2'], packet: 'w2' },
      {
        caption: 'Both commit, even at REPEATABLE READ. Nobody is on call, and the rule is broken.',
        active: ['nt', 'ra', 'rb'],
        failed: ['nt'],
      },
    ],
  },
  {
    id: 'd09-idem-race',
    title: 'Two retries pass the same key check',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'mobile app', sub: 'timeout 2 s', col: 0, row: 0 },
      { id: 'p1', kind: 'service', label: 'payments pod 1', sub: 'attempt 1', col: 1, row: 0 },
      { id: 'p2', kind: 'service', label: 'payments pod 2', sub: 'attempt 2', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'idempotency_keys', sub: 'no unique key', col: 2, row: 0 },
      { id: 'psp', kind: 'external', label: 'card provider', sub: 'charges', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'cl', to: 'p1', kind: 'sync', label: 'POST, key K' },
      { id: 'c2', from: 'cl', to: 'p2', kind: 'sync', label: 'retry, key K' },
      { id: 'd1', from: 'p1', to: 'db', kind: 'sync', label: 'SELECT K' },
      { id: 'd2', from: 'p2', to: 'db', kind: 'sync', label: 'SELECT K' },
      { id: 'k1', from: 'p1', to: 'psp', kind: 'sync', label: 'charge' },
      { id: 'k2', from: 'p2', to: 'psp', kind: 'sync', label: 'charge' },
    ],
    steps: [
      { caption: 'The app sends `POST /payments` with key K. Pod 1 receives it.', active: ['cl', 'p1', 'c1'], packet: 'c1' },
      { caption: 'Pod 1 reads key K and finds nothing. It starts the charge, which takes 2.3 s today.', active: ['p1', 'db', 'd1'], packet: 'd1' },
      { caption: 'At 2 s the app times out and retries with key K. Pod 2 receives the retry.', active: ['cl', 'p2', 'c2'], packet: 'c2' },
      {
        caption: 'Pod 2 reads key K and also finds nothing, because pod 1 inserts the key only after the charge.',
        active: ['p2', 'db', 'd2'],
        packet: 'd2',
      },
      { caption: 'Pod 1 charges the card.', active: ['p1', 'psp', 'k1'], packet: 'k1' },
      { caption: 'Pod 2 charges the card again. The customer pays twice.', active: ['p2', 'psp', 'k2'], failed: ['k2'], packet: 'k2' },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.6',
  title: 'Lost updates and write skew in application code',
  minutes: 25,
  objectives: [
    'Find a check-then-act race, such as an idempotency check that reads then inserts, and fix it with a row lock, version column, or constraint.',
    'Select the fix for a lost update and for write skew, and give the trade-off.',
    'Find an idempotency-key lookup that is not scoped to the caller.',
  ],
  pretest: [
    {
      id: '09.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two requests run at READ COMMITTED at the same moment. Each one reads `stock = 10` with a `SELECT`, subtracts 1 in code, and runs `UPDATE items SET stock = $2 WHERE sku = $1` with the value 9. What is the final stock?',
      options: [
        {
          id: 'a',
          text: '9, with no error. One sale is lost.',
          correct: true,
          why: 'Both writes set the absolute value 9. The second write erases the first change. READ COMMITTED allows this.',
        },
        {
          id: 'b',
          text: '8, because the second update waits for the first one.',
          correct: false,
          why: 'The second update waits for the row lock, but then it writes the value 9 that its code computed. It does not re-read the stock.',
        },
        {
          id: 'c',
          text: 'One request fails with a serialization error.',
          correct: false,
          why: 'READ COMMITTED never raises a serialization error. That needs REPEATABLE READ or SERIALIZABLE.',
        },
      ],
      explanation:
        'A value computed in code from an earlier read is stale by the time it is written. Let the database compute the new value, or detect the change.',
    },
    {
      id: '09.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler runs `SELECT` on the idempotency key. If no row exists, it charges the card and then inserts the key. Two requests with the same key arrive 100 ms apart, and a charge takes 800 ms. What happens?',
      options: [
        {
          id: 'a',
          text: 'Both requests see no key, and the card is charged twice.',
          correct: true,
          why: 'The second check runs before the first request inserts the key. The check and the insert are separate steps.',
        },
        {
          id: 'b',
          text: 'The second request sees the key and replays the response.',
          correct: false,
          why: 'The key does not exist until the first charge ends, 700 ms after the second check.',
        },
        {
          id: 'c',
          text: 'The database blocks the second `SELECT` until the first request ends.',
          correct: false,
          why: 'A plain `SELECT` takes no lock and never waits for one. It reads the current committed data.',
        },
      ],
      explanation:
        'Any check-then-act on a row that does not exist yet is a race. Only a unique constraint makes the database decide which request wins.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A mobile client retries `POST /payments` after a 2-second timeout (05.5). The agent-written handler checks the idempotency key with `SELECT`, charges the card, and then inserts the key.',
    },
    {
      kind: 'p',
      text: 'In one week, 37 customers are charged twice. In every pair, the two charges are less than 300 ms apart. The logs show no error at all.',
    },
  ],
  segments: [
    {
      id: '09.6.s1',
      heading: 'Lost update: read, compute in code, write back',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lost-update|lost update}} needs three steps: read a value, compute a new value in code, and write it back. Two requests that interleave both compute from the same old value. The second write erases the first change.',
        },
        { kind: 'diagram', diagramId: 'd09-lost-update', caption: 'Step through two sales of the same item.' },
        {
          kind: 'p',
          text: 'READ COMMITTED allows this, and no error appears. The same shape hides in ORM code that loads an object, changes a field, and saves the whole object.',
        },
        {
          kind: 'ask',
          question: 'The stock drift appears only during flash sales, not on normal days with the same total volume. Why?',
          answer:
            'The race needs two requests on the same row inside one read-to-write window. That depends on concurrency per row, not on total volume. Flash sales put many requests on a few hot items at the same moment.',
        },
      ],
    },
    {
      id: '09.6.s2',
      heading: 'Three fixes for one row',
      blocks: [
        {
          kind: 'artifact',
          artifact: {
            title: 'Three correct forms of "sell one unit"',
            language: 'sql',
            lines: [
              '-- 1. Atomic conditional update: the database computes the value. Check the row count.',
              'UPDATE items SET stock = stock - 1 WHERE sku = $1 AND stock >= 1;',
              '',
              '-- 2. Pessimistic lock: other writers wait until COMMIT.',
              'SELECT stock FROM items WHERE sku = $1 FOR UPDATE;',
              'UPDATE items SET stock = $2 WHERE sku = $1;',
              '',
              '-- 3. Optimistic version: 0 rows changed means somebody else wrote first.',
              'UPDATE items SET stock = $2, version = version + 1 WHERE sku = $1 AND version = $3;',
            ],
          },
        },
        {
          kind: 'table',
          head: ['Fix', 'Lock hold time', 'Under high contention', 'What the caller sees on conflict'],
          rows: [
            ['Atomic conditional update', 'One statement', 'Best: writers queue for microseconds', 'Row count 0 means "out of stock"'],
            ['{{term:pessimistic-locking|Pessimistic lock}} (`FOR UPDATE`)', 'From the read to `COMMIT`', 'Writers queue for the whole transaction', 'Nothing; it waits'],
            ['{{term:optimistic-locking|Optimistic lock}} ({{term:version-column|version column}})', 'One statement', 'Many conflicts and retries', 'Row count 0: reload and retry, or HTTP 409'],
          ],
        },
        {
          kind: 'p',
          text: 'Use the atomic update when the new value is a simple function of the old one. Use a row lock when the code must read several fields and decide. Use a version column when a person edits a record for minutes and no lock can stay open that long.',
        },
      ],
    },
    {
      id: '09.6.s3',
      heading: 'Write skew: two rows, one rule',
      blocks: [
        {
          kind: 'p',
          text: 'Some rules span rows, such as "at least one engineer is on call". In {{term:write-skew|write skew}}, two transactions read the same rows, and each updates a different row. No row gets two writers, so no lock conflict happens, and REPEATABLE READ allows it.',
        },
        { kind: 'diagram', diagramId: 'd09-write-skew', caption: 'Step through two engineers who leave the shift at the same moment.' },
        {
          kind: 'list',
          items: [
            'SERIALIZABLE with a retry loop: PostgreSQL detects the read and write dependency and aborts one transaction with `40001`.',
            'A lock on one parent row that represents the rule, for example `SELECT ... FROM shifts WHERE id = $1 FOR UPDATE` before the count.',
            'A constraint, when the rule fits one: a unique {{term:partial-index|partial index}} (07.5) or an {{term:exclusion-constraint|exclusion constraint}}.',
          ],
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Rules that constraints can hold',
            language: 'sql',
            lines: [
              '-- one active subscription per user',
              "CREATE UNIQUE INDEX one_active_sub ON subscriptions (user_id) WHERE status = 'active';",
              '',
              '-- no overlapping bookings of one room',
              'CREATE EXTENSION IF NOT EXISTS btree_gist;',
              'ALTER TABLE bookings ADD CONSTRAINT no_overlap',
              '  EXCLUDE USING gist (room_id WITH =, during WITH &&);',
            ],
          },
        },
      ],
    },
    {
      id: '09.6.s4',
      heading: 'The idempotency race',
      blocks: [
        {
          kind: 'p',
          text: 'The scenario handler is a {{term:check-then-act|check-then-act}} race. It runs `SELECT` on the key, then the charge, then `INSERT` of the key. Two concurrent retries both see "no key", and both charge.',
        },
        { kind: 'diagram', diagramId: 'd09-idem-race', caption: 'Step through a retry that reaches a second pod.' },
        {
          kind: 'p',
          text: 'The fix makes the database the judge. Put a {{term:unique-constraint|unique constraint}} on `(client_id, key)`, and run {{term:on-conflict|`INSERT ... ON CONFLICT DO NOTHING`}} first. Commit this short insert before the charge (09.7). A concurrent insert of the same key waits for the first one to commit, and then inserts nothing.',
        },
        {
          kind: 'list',
          items: [
            'Insert succeeded: this request owns the key. Run the charge, then store the response with `state = \'done\'`.',
            'Insert did nothing, stored state `in_progress`: return 409, and the client retries later.',
            'Insert did nothing, different request hash: return 422, because the key was reused for another request.',
            'Insert did nothing, state `done`: replay the stored status and body (06.5).',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Scope the key to the caller. A lookup by `key` alone can return the stored response of one client to another client. That response can contain payment details or personal data. Use `(client_id, key)` in the constraint and in every query.',
        },
      ],
    },
  ],
  worked: {
    title: 'Fix the decrement and the key check in one handler',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'orders/place.ts (before)',
          language: 'ts',
          lines: [
            "const prior = await db.query('SELECT 1 FROM idempotency_keys WHERE client_id = $1 AND key = $2', [clientId, key]);",
            'if (prior.rowCount > 0) return replay(clientId, key);',
            "const { rows } = await db.query('SELECT stock FROM items WHERE sku = $1', [sku]);",
            "if (rows[0].stock < qty) return res.status(409).json({ error: 'out_of_stock' });",
            "await db.query('UPDATE items SET stock = $2 WHERE sku = $1', [sku, rows[0].stock - qty]);",
            '// ... create order, then insert the idempotency key',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Name the race in lines 3 to 5: a lost update. Two requests read the same stock and both write `stock - qty`.',
        fade: 0,
      },
      {
        text: 'Replace lines 3 to 5 with `UPDATE items SET stock = stock - $2 WHERE sku = $1 AND stock >= $2`. A row count of 0 means out of stock: return 409.',
        fade: 1,
      },
      {
        text: 'Name the race in lines 1 and 2: check-then-act. The key insert comes too late to stop a concurrent retry.',
        fade: 0,
      },
      {
        text: "Move the key insert first: `INSERT INTO idempotency_keys (client_id, key, request_hash, state) VALUES ($1, $2, $3, 'in_progress') ON CONFLICT (client_id, key) DO NOTHING RETURNING key`.",
        fade: 2,
      },
      {
        text: 'Map the outcomes: inserted → run; `in_progress` → 409; hash mismatch → 422; `done` → replay the stored response.',
        fade: 1,
      },
      {
        text: 'State the test: send two identical requests at the same moment, 50 times. Expect exactly one order and one stock decrement for each pair.',
        fade: 0,
      },
    ],
    result:
      'Both races move into the database: the stock check into a conditional update, and the key check into a unique constraint. A concurrency test proves both.',
  },
  failureModes: [
    {
      title: 'Lost update',
      symptom: 'Stock or a balance drifts from the sum of the event records, with no error in any log.',
      signals:
        'A reconciliation query shows a gap. The gap grows with peak concurrency on hot rows, not with total volume. Code reads a value and writes back an absolute value.',
      fix: 'Use an atomic conditional update, or a version column with a retry. Rebuild the value from the event records.',
    },
    {
      title: 'Duplicate side effects from the idempotency race',
      symptom: 'Customers are charged twice for one purchase.',
      signals:
        'Pairs of charges with the same idempotency key, less than one request latency apart. No unique violation in the logs, because no unique constraint exists.',
      fix: 'Add the unique constraint on `(client_id, key)`, insert the key first, and reconcile the duplicates with the provider records. Refund the second charges.',
    },
    {
      title: 'Version-column conflicts with no retry',
      symptom: 'Users of one shared record get frequent "conflict" errors.',
      signals:
        'HTTP 409 rises on one hot record, for example a shared team settings row. The 409 rate grows with the number of concurrent editors.',
      fix: 'Retry a small number of times with a reload, or change the design so that writes touch separate rows, such as one row per setting.',
    },
  ],
  drill: {
    id: '09.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote idempotency middleware for `POST /payments` and its table. The contract (06.5) says: replay the stored response for a repeated key, and expire keys after 24 hours. Mark the defects.',
    artifact: {
      title: 'migrations/0061.sql, middleware/idempotency.ts, jobs/cleanup.sql (agent output)',
      language: 'text',
      lines: [
        '-- migrations/0061_idempotency_keys.sql',
        'CREATE TABLE idempotency_keys (',
        '  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,',
        '  client_id     text        NOT NULL,',
        '  key           text        NOT NULL,',
        '  request_hash  text        NOT NULL,',
        '  status_code   int         NOT NULL,',
        '  response_body jsonb       NOT NULL,',
        '  created_at    timestamptz NOT NULL DEFAULT now()',
        ');',
        'CREATE INDEX idempotency_keys_key_idx ON idempotency_keys (key);',
        '',
        '// middleware/idempotency.ts',
        'export function idempotency(handler: Handler): Handler {',
        '  return async (req, res) => {',
        "    const key = req.header('Idempotency-Key');",
        "    if (!key) return res.status(400).json({ error: 'missing_idempotency_key' });",
        '    const clientId = req.auth.clientId;',
        '    const hash = sha256(canonicalJson(req.body));',
        '',
        '    const prior = await pool.query(',
        "      'SELECT request_hash, status_code, response_body FROM idempotency_keys WHERE key = $1',",
        '      [key],',
        '    );',
        '    if (prior.rowCount > 0) {',
        '      const p = prior.rows[0];',
        "      if (p.request_hash !== hash) return res.status(422).json({ error: 'key_reused' });",
        '      return res.status(p.status_code).json(p.response_body);',
        '    }',
        '',
        '    const result = await handler(req); // charges the card',
        '    await pool.query(',
        "      'INSERT INTO idempotency_keys (client_id, key, request_hash, status_code, response_body) VALUES ($1, $2, $3, $4, $5)',",
        '      [clientId, key, hash, result.status, result.body],',
        '    );',
        '    return res.status(result.status).json(result.body);',
        '  };',
        '}',
        '',
        '-- jobs/cleanup.sql (runs daily)',
        "DELETE FROM idempotency_keys WHERE created_at < now() - interval '24 hours';",
      ],
    },
    defects: [
      {
        lines: [11, 31, 33],
        title: 'Check-then-act race: the key is inserted after the charge, with no unique constraint',
        why: 'Two concurrent requests with the same key both pass the `SELECT`, and both run the handler. The index on `key` is not unique, so even the late insert succeeds twice. Each retry under load can charge the card again.',
        fix: "Add `UNIQUE (client_id, key)`. Insert the key first with `state = 'in_progress'` and `ON CONFLICT (client_id, key) DO NOTHING`. Run the handler only when the insert returned a row.",
      },
      {
        lines: [22],
        title: 'The lookup is not scoped to the caller',
        why: 'The query filters by `key` only. If two clients use the same key value, client B receives the stored response of client A, which holds the payment data of A. A client can also probe keys of other clients.',
        fix: 'Use `WHERE client_id = $1 AND key = $2` in every query, and make `(client_id, key)` the unique key.',
      },
    ],
    decoys: [
      {
        lines: [41],
        why: 'Deleting keys older than 24 hours matches the 06.5 contract. After expiry, a repeated key is treated as a new request, as the contract states.',
      },
      {
        lines: [27],
        why: 'Returning 422 when the same key arrives with a different request body is the contract behavior. It stops a client from reusing a key for another payment.',
      },
    ],
    explanation:
      'The middleware works in a test with one request at a time. Under concurrent retries, the check and the insert are too far apart. The missing caller scope is a data leak between clients. Ask for a test with two identical concurrent requests.',
  },
  retrieval: [
    {
      id: '09.6.r1',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A second agent rewrote the idempotency middleware. Review it. Mark each defect, or approve it if it has none.',
      artifact: {
        title: 'middleware/idempotency.ts, version 2 (agent output)',
        language: 'ts',
        lines: [
          '// table: PRIMARY KEY (client_id, key); a sweeper deletes in_progress rows older than 60 s; 24 h expiry',
          'export function idempotency(handler: Handler): Handler {',
          '  return async (req, res) => {',
          "    const key = req.header('Idempotency-Key');",
          "    if (!key) return res.status(400).json({ error: 'missing_idempotency_key' });",
          '    const clientId = req.auth.clientId;',
          '    const hash = sha256(canonicalJson(req.body));',
          '',
          '    // autocommit: this insert commits before the handler runs',
          '    const claimed = await pool.query(',
          '      `INSERT INTO idempotency_keys (client_id, key, request_hash, state)',
          "       VALUES ($1, $2, $3, 'in_progress')",
          '       ON CONFLICT (client_id, key) DO NOTHING',
          '       RETURNING key`,',
          '      [clientId, key, hash],',
          '    );',
          '    if (claimed.rowCount === 0) {',
          '      const { rows } = await pool.query(',
          "        'SELECT request_hash, state, status_code, response_body FROM idempotency_keys WHERE client_id = $1 AND key = $2',",
          '        [clientId, key],',
          '      );',
          '      const p = rows[0];',
          "      if (!p) return res.status(409).json({ error: 'request_in_progress' }); // expired between the two queries",
          "      if (p.request_hash !== hash) return res.status(422).json({ error: 'key_reused' });",
          "      if (p.state === 'in_progress') return res.status(409).json({ error: 'request_in_progress' });",
          '      return res.status(p.status_code).json(p.response_body);',
          '    }',
          '',
          '    try {',
          '      const result = await handler(req, { providerKey: `${clientId}:${key}` });',
          '      await pool.query(',
          "        `UPDATE idempotency_keys SET state = 'done', status_code = $3, response_body = $4",
          '         WHERE client_id = $1 AND key = $2`,',
          '        [clientId, key, result.status, result.body],',
          '      );',
          '      return res.status(result.status).json(result.body);',
          '    } catch (err) {',
          '      // release the claim; the provider key makes a later retry safe',
          "      await pool.query(\"DELETE FROM idempotency_keys WHERE client_id = $1 AND key = $2 AND state = 'in_progress'\", [clientId, key]);",
          '      throw err;',
          '    }',
          '  };',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The insert under the primary key `(client_id, key)` runs first and commits at once, so exactly one request owns the key. Every query is scoped to the caller. Lines that look suspicious are correct: line 23 handles a key that expired between the two queries, and line 39 deletes the claim on error. That delete is safe because the charge uses the provider idempotency key on line 30, so a later retry cannot charge twice. The sweeper on line 1 frees a claim when a pod crashes during the charge.',
    },
    {
      id: '09.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        'A ticket sale sells seats from one counter row per event. At the start of a sale, about 2,000 requests per second hit the same row. The current code reads the counter and writes back the new value. Which fix do you approve?',
      options: [
        {
          id: 'a',
          text: 'An atomic conditional update: `UPDATE events SET seats_left = seats_left - 1 WHERE id = $1 AND seats_left >= 1`, and check the row count.',
          correct: true,
          why: 'Each writer holds the row lock for one short statement, and nobody retries. A row count of 0 gives a clear "sold out".',
        },
        {
          id: 'b',
          text: 'A version column with optimistic retries.',
          correct: false,
          why: 'At 2,000 requests per second on one row, most attempts lose the race and retry. Retries multiply the load at the worst moment.',
        },
        {
          id: 'c',
          text: '`SELECT ... FOR UPDATE`, then the update in a second statement.',
          correct: false,
          why: 'It is correct, but each writer holds the lock across two round trips. The queue on the hot row grows, and throughput falls.',
        },
        {
          id: 'd',
          text: 'Keep the code, and run it at SERIALIZABLE with a retry loop.',
          correct: false,
          why: 'It prevents the lost update with `40001` aborts. On one hot row, most transactions abort and retry, as with optimistic locking.',
        },
      ],
      explanation:
        'Under high contention on one row, the shortest lock wins: let the database compute the new value in one statement. For more load, split the counter across several rows.',
    },
    {
      id: '09.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A shift has two engineers on call. At REPEATABLE READ, two transactions each run `SELECT count(*) FROM on_call WHERE shift_id = 9 AND active`, see 2, and each set a different engineer to inactive. Both commit at the same moment. What is the result?',
      options: [
        {
          id: 'a',
          text: 'Both commits succeed, and nobody is on call.',
          correct: true,
          why: 'This is write skew. Each transaction writes a row that the other one did not write, so REPEATABLE READ sees no conflict.',
        },
        {
          id: 'b',
          text: 'The second commit fails with `40001`.',
          correct: false,
          why: 'REPEATABLE READ detects only concurrent writes to the same row. SERIALIZABLE would detect this read and write dependency.',
        },
        {
          id: 'c',
          text: 'The second transaction waits for the first, then sees 1 and stops.',
          correct: false,
          why: 'The count takes no lock, and the updates touch different rows. Nothing makes the second transaction wait.',
        },
      ],
      explanation:
        'For a rule across rows, use SERIALIZABLE with a retry, lock one parent row such as the shift, or express the rule as a constraint.',
    },
    {
      id: '09.6.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt:
        'The rule is "a user has at most one active subscription". The agent checks it with a `SELECT` before the `INSERT`. Which fix gives a guarantee under concurrency?',
      options: [
        {
          id: 'a',
          text: "`CREATE UNIQUE INDEX ON subscriptions (user_id) WHERE status = 'active'`, and handle the unique violation `23505`.",
          correct: true,
          why: 'The partial unique index makes the database reject the second active row, whatever the timing of the requests.',
        },
        {
          id: 'b',
          text: 'Run the `SELECT` and the `INSERT` in one transaction at READ COMMITTED.',
          correct: false,
          why: 'The transaction does not lock rows that do not exist yet. Two transactions can both see "none" and both insert.',
        },
        {
          id: 'c',
          text: 'Add `FOR UPDATE` to the `SELECT`.',
          correct: false,
          why: 'When no active row exists, the `SELECT` returns nothing, so it locks nothing. Both requests still insert.',
        },
        {
          id: 'd',
          text: 'Add a short sleep before the insert to let the other request finish.',
          correct: false,
          why: 'A sleep only moves the race window. It adds latency and gives no guarantee.',
        },
      ],
      explanation:
        'A check for a row that does not exist cannot lock anything. A unique constraint is the only simple guard for "at most one".',
    },
    {
      id: '09.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A profile editor loads `version = 7`. While the user types, another user saves the profile, so the row now has `version = 8`. The editor runs `UPDATE profiles SET bio = $2, version = version + 1 WHERE id = $1 AND version = 7`. What happens, and what must the code do?',
      options: [
        {
          id: 'a',
          text: 'The update changes 0 rows. The code must detect the row count of 0 and return a conflict or reload the profile.',
          correct: true,
          why: 'The version check fails, so the statement matches no row. Without a row-count check, the code reports success for a save that did not happen.',
        },
        {
          id: 'b',
          text: 'The update fails with an error, so the code needs no extra check.',
          correct: false,
          why: 'An `UPDATE` that matches no row is not an error. The driver returns a row count of 0.',
        },
        {
          id: 'c',
          text: 'The update overwrites the other save and sets version 9.',
          correct: false,
          why: 'The `WHERE` clause requires version 7. The row has version 8, so it does not match.',
        },
      ],
      explanation:
        'Optimistic locking works only when the code checks the row count. Review every conditional update for that check.',
    },
  ],
  checklist: [
    'Does any handler read a value, change it in code, and write it back with no lock, condition, or version?',
    'Does each rule across rows have a constraint, a parent-row lock, or SERIALIZABLE with a retry?',
    'Does the idempotency record insert first, under a unique constraint that includes the caller scope?',
    'Does every conditional update check the row count?',
    'Is there a concurrency test that sends two identical requests at the same moment?',
  ],
  glossary: ['lost-update', 'check-then-act', 'write-skew', 'pessimistic-locking', 'optimistic-locking', 'version-column', 'exclusion-constraint', 'on-conflict'],
};
