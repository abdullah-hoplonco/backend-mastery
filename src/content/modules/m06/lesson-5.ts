import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'idempotency-key-scope',
    term: 'Key scope (idempotency)',
    definition:
      'The namespace in which an idempotency key must be unique, usually the client account plus the operation. Two clients can then use the same key value without a collision.',
  },
  {
    id: 'request-fingerprint',
    term: 'Request fingerprint',
    definition:
      'A hash of the parts of a request that define the operation: the method, the path, and a canonical form of the body. The server stores it with the key to detect a key reused for a different request.',
  },
  {
    id: 'idempotent-replay',
    term: 'Replay (idempotency)',
    definition:
      'The response that a server sends for a repeated key whose first request is complete: the stored status code and body of the first response. The operation does not run again.',
  },
  {
    id: 'idempotency-record',
    term: 'Idempotency record',
    definition:
      'The row that the server stores for each key. It holds the scope, the key, the fingerprint, the status, the stored response, and the lease and expiry times.',
  },
  {
    id: 'idempotency-key-expiry',
    term: 'Key expiry',
    definition:
      'The time after which the server deletes an idempotency record. A retry after the expiry runs the operation again, so the expiry must be longer than the longest client retry window.',
  },
  {
    id: 'in-progress-lease',
    term: 'In-progress lease',
    definition:
      'A time limit on the "in progress" state of an idempotency record. If the service crashes during the work, the lease ends, and a later retry can take over the record instead of getting 409 forever.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-5-duplicate-charge',
    title: 'A timeout and a retry without a key',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Shop backend', sub: 'timeout 10 s', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'limit 29 s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Payments svc', col: 2, row: 0 },
      { id: 'pp', kind: 'external', label: 'Processor', sub: 'slow: 12 s', col: 3, row: 0 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'gw', kind: 'sync', label: 'POST /payments' },
      { id: 'f', from: 'gw', to: 'svc', kind: 'sync', label: 'forward' },
      { id: 'ch', from: 'svc', to: 'pp', kind: 'sync', label: 'charge' },
    ],
    steps: [
      {
        caption: 'The client sends `POST /v1/payments` with no idempotency key.',
        active: ['cl', 'gw', 'svc', 'q', 'f'],
        packet: 'q',
      },
      {
        caption: 'The service calls the processor. Today the processor needs 12 s.',
        active: ['svc', 'pp', 'ch'],
        packet: 'ch',
      },
      {
        caption: 'The client stops waiting at 10 s. For the client, the outcome is unknown.',
        active: ['cl', 'q'],
        failed: ['q'],
      },
      {
        caption: 'At 12 s, the processor completes the charge. The response goes to a client that has left.',
        active: ['svc', 'pp', 'ch'],
      },
      {
        caption: 'The client retries. The service sees a new request and charges again. The customer pays twice.',
        active: ['cl', 'gw', 'svc', 'pp', 'q', 'f', 'ch'],
        packet: 'ch',
        failed: ['pp'],
      },
    ],
  },
  {
    id: 'd06-5-idempotency-states',
    title: 'States of an idempotency record',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'abs', kind: 'note', label: 'absent', sub: 'no record', col: 0, row: 0 },
      { id: 'run', kind: 'note', label: 'in progress', sub: 'lease 60 s', col: 1, row: 0 },
      { id: 'done', kind: 'note', label: 'completed', sub: 'response stored', col: 2, row: 0 },
      { id: 'exp', kind: 'note', label: 'expired', sub: 'deleted', col: 3, row: 0 },
    ],
    edges: [
      { id: 'ins', from: 'abs', to: 'run', kind: 'link', label: 'insert' },
      { id: 'lease', from: 'run', to: 'abs', kind: 'link', label: 'lease ends', labelSide: 'b' },
      { id: 'fin', from: 'run', to: 'done', kind: 'link', label: 'done' },
      { id: 'ttl', from: 'done', to: 'exp', kind: 'link', label: 'expiry' },
    ],
    steps: [
      {
        caption: 'The first request inserts the record as "in progress". A retry now gets 409.',
        active: ['abs', 'run', 'ins'],
      },
      {
        caption: 'The work finishes. The record stores the status code and the body, and becomes "completed". A retry now gets the replay.',
        active: ['run', 'done', 'fin'],
      },
      {
        caption: 'After the expiry, the record is deleted. A retry after this point runs the operation again.',
        active: ['done', 'exp', 'ttl'],
      },
      {
        caption: 'If the service crashes during the work, the lease ends. A retry can take over the record and continue.',
        active: ['run', 'abs', 'lease'],
        failed: ['run'],
      },
    ],
  },
  {
    id: 'd06-5-idempotency-server',
    title: 'Server steps for a keyed request',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'Idempotency-Key', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'Payments svc', col: 1, row: 0 },
      { id: 'kr', kind: 'datastore', label: 'Key records', sub: 'same DB, payments', col: 1, row: 1 },
      { id: 'pp', kind: 'external', label: 'Processor', sub: 'gets derived key', col: 2, row: 0 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'svc', kind: 'sync', label: 'POST + key' },
      { id: 'ins', from: 'svc', to: 'kr', kind: 'sync', label: 'insert record' },
      { id: 'ch', from: 'svc', to: 'pp', kind: 'sync', label: 'charge + key' },
      { id: 'r', from: 'svc', to: 'cl', kind: 'reply', label: 'response', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The service checks the key header, validates the body, and computes the fingerprint of the request.',
        active: ['cl', 'svc', 'q'],
        packet: 'q',
      },
      {
        caption: 'It inserts the record as "in progress" in one atomic step. If the key exists, it replays, or returns 409 or 422.',
        active: ['svc', 'kr', 'ins'],
        packet: 'ins',
      },
      {
        caption: 'It does the work. The call to the processor carries a key made from the same key, so a takeover cannot charge twice.',
        active: ['svc', 'pp', 'ch'],
        packet: 'ch',
      },
      {
        caption: 'In one transaction, it writes the payment, stores the response in the record, and marks it completed.',
        active: ['svc', 'kr', 'ins'],
        packet: 'ins',
      },
      {
        caption: 'It returns the response. A later retry with the same key gets the same status and body.',
        active: ['svc', 'cl', 'r'],
        packet: 'r',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.5',
  title: 'Idempotency keys: the contract',
  minutes: 25,
  objectives: [
    'Specify the replay response, key scope, and expiry for an idempotency key, and order the server steps.',
    'Predict the server response for a retry that arrives while the first request still runs, and for a retry with a changed body.',
    'Estimate the storage for idempotency records from request rate, expiry, and record size.',
  ],
  pretest: [
    {
      id: '06.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client sends `POST /v1/payments` with an idempotency key. It times out at 10 s and retries with the same key at 11 s. The first request is still waiting for the processor. What should the server return to the retry?',
      options: [
        {
          id: 'a',
          text: '409 Conflict: a request with this key is in progress. The client waits and retries later.',
          correct: true,
          why: 'The first request has no result yet, so the server cannot replay one. Running the work a second time is the duplicate that the key must stop.',
        },
        {
          id: 'b',
          text: 'Run the payment again, because the first request has no result yet.',
          correct: false,
          why: 'This is exactly the duplicate charge. The record of the first request exists, so the server must not start the work again.',
        },
        {
          id: 'c',
          text: 'Wait until the first request finishes, then replay its result.',
          correct: false,
          why: 'It can work, but each waiting retry holds a connection and a worker. Under a slow processor, the waits pile up. The common contract is 409 with a short `Retry-After`.',
        },
        {
          id: 'd',
          text: '201 with an empty body.',
          correct: false,
          why: 'The payment is not created yet. A 201 makes the client believe that it succeeded.',
        },
      ],
      explanation:
        'A key has three states for the server: absent, in progress, and completed. The in-progress state needs its own response.',
    },
    {
      id: '06.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client sends a payment of 50.00 EUR with key `k1`. It completes. Later the client sends a payment of 500.00 EUR with the same key `k1`. What should the server do?',
      options: [
        {
          id: 'a',
          text: 'Reject it with 422: the key was used for a different request.',
          correct: true,
          why: 'The fingerprint of the body differs. The client has a bug: it reused a key for a new operation. A replay would hide the bug, and a new charge would break the key rule.',
        },
        {
          id: 'b',
          text: 'Replay the stored 50.00 EUR response.',
          correct: false,
          why: 'The client asked for 500.00 EUR and gets a success for 50.00 EUR. It may record a payment that never happened.',
        },
        {
          id: 'c',
          text: 'Charge 500.00 EUR and overwrite the stored record.',
          correct: false,
          why: 'Then a retry of the first request would get the 500.00 EUR response. The key no longer identifies one operation.',
        },
        {
          id: 'd',
          text: 'Return 409 Conflict.',
          correct: false,
          why: '409 is the response for a request that is still in progress. Here the first request is complete, and the bodies differ.',
        },
      ],
      explanation:
        'Same key and same fingerprint: replay. Same key and a different fingerprint: 422. The fingerprint turns a client bug into a visible error.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A shop backend creates a payment. The payment processor is slow, and the client times out at 10 s. The service completes the charge at 12 s.',
    },
    {
      kind: 'p',
      text: 'The client retries with no key, and the customer pays twice. In one week, 0.3% of payments are duplicates, and support refunds them by hand. The agent proposes "add an idempotency key". You must specify what the key means.',
    },
  ],
  segments: [
    {
      id: '06.5.s1',
      heading: 'Why a key',
      blocks: [
        {
          kind: 'p',
          text: 'A timeout gives an {{term:unknown-outcome|unknown outcome}}: the work may have finished. A retry of `POST` can repeat the effect. The client makes one {{term:idempotency-key|idempotency key}} per logical operation and sends it on each retry.',
        },
        { kind: 'diagram', diagramId: 'd06-5-duplicate-charge', caption: 'Step through the scenario without a key.' },
        {
          kind: 'p',
          text: 'Lesson 05.7 showed the client side: make the key once, outside the retry loop. This lesson writes the server contract. It answers four questions: where the key is unique, what a repeat returns, how long the key lives, and in which order the server works.',
        },
      ],
    },
    {
      id: '06.5.s2',
      heading: 'Key scope and request fingerprint',
      blocks: [
        {
          kind: 'p',
          text: 'The key is unique within a {{term:idempotency-key-scope|key scope}}: the client account and the operation. A key with no scope lets two clients collide. One client can then get the stored response of the other client, with its payment data.',
        },
        {
          kind: 'p',
          text: 'The server stores a {{term:request-fingerprint|request fingerprint}}: a hash of the method, the path, and the body. Hash a canonical form of the body, for example sorted fields. Otherwise a client that sends the same fields in a different order gets a false mismatch.',
        },
        {
          kind: 'table',
          head: ['Case', 'Server response'],
          rows: [
            ['New key in this scope', 'Run the operation'],
            ['Same key, same fingerprint, completed', 'Replay the stored status and body'],
            ['Same key, same fingerprint, in progress', '409, type `request-in-progress`, `Retry-After: 1`'],
            ['Same key, different fingerprint', '422, type `idempotency-key-reused`'],
            ['Same key value from another account', 'A different scope: a new key'],
            ['No key on an endpoint that requires one', '400, type `idempotency-key-missing`'],
          ],
        },
      ],
    },
    {
      id: '06.5.s3',
      heading: 'Replay rules',
      blocks: [
        {
          kind: 'p',
          text: 'A completed key gets an {{term:idempotent-replay|replay}}: the stored status and body of the first response. Stripe also sends `Idempotent-Replayed: true`. The 400, 409, and 422 codes match the IETF draft for the `Idempotency-Key` header.',
        },
        { kind: 'diagram', diagramId: 'd06-5-idempotency-states', caption: 'Step through the states of one record.' },
        {
          kind: 'p',
          text: 'A request that fails validation before the work starts is not stored. The client can fix the body and retry with the same key. A 5xx after the side effect started needs a stated rule. The server stores it and replays it, or it releases the key after it checks the side effect.',
        },
        {
          kind: 'ask',
          question: 'Why must a replay return the stored body, and not read the current payment again?',
          answer:
            'The client asked "what happened to my request?". The stored body answers that. The current state may differ, for example after a refund. A client that gets a different body for the same key cannot match it to its first attempt.',
        },
      ],
    },
    {
      id: '06.5.s4',
      heading: 'Expiry and stuck records',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:idempotency-key-expiry|key expiry}} is longer than the longest client retry window. After the expiry, a retry runs the operation again, so the contract states the expiry. Stripe removes keys only after they are at least 24 hours old.',
        },
        {
          kind: 'p',
          text: 'An {{term:idempotency-record|idempotency record}} in progress has an {{term:in-progress-lease|in-progress lease}}, for example 60 s. The lease is longer than the service deadline. If the service crashes, the lease ends, and a retry can take over the record.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A takeover after a crash runs the work again, and the first charge may already exist. Send a key made from the same idempotency key to the processor. Then the processor also returns its first result instead of a second charge.',
        },
      ],
    },
    {
      id: '06.5.s5',
      heading: 'Server step order',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Check the key header. No key on a required endpoint: 400.',
            'Validate the body. An invalid body gets 400 or 422, and the server stores no record.',
            'Compute the fingerprint.',
            'Insert the record as "in progress" in one atomic step, for example `INSERT ... ON CONFLICT DO NOTHING`.',
            'On a conflict, read the record: replay, or return 409 or 422.',
            'Do the work. Pass a derived key to each external call that has side effects.',
            'Store the response and mark the record completed, in the same transaction as the business write.',
            'Return the response.',
          ],
        },
        { kind: 'diagram', diagramId: 'd06-5-idempotency-server', caption: 'Step through one keyed request.' },
        {
          kind: 'notice',
          level: 'note',
          text: 'Step 4 must be atomic. A read, then an insert, lets two concurrent retries both start the work: lesson 09.6 shows this race. Step 7 needs one transaction: lessons 09.1 and 12.7 show the mechanism.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the idempotency section of the payments spec',
    problem: [
      {
        kind: 'p',
        text: 'Write the idempotency section for `POST /v1/payments`. Facts: the client SDK retries for at most 1 hour. The service deadline is 25 s. Each account makes its own keys. The service writes payments to PostgreSQL.',
      },
    ],
    steps: [
      {
        text: 'Header and format: `Idempotency-Key`, required, max 255 characters. The client makes a UUID v4 once per payment and sends it on every retry.',
        fade: 0,
      },
      {
        text: 'Scope: `(account_id, "POST /v1/payments", key)`. The same key value from two accounts is two different keys.',
        fade: 1,
      },
      {
        text: 'Fingerprint: SHA-256 of the method, the path, and the canonical JSON body. A mismatch returns 422 with type `idempotency-key-reused`.',
        fade: 1,
      },
      {
        text: 'In progress: 409 with type `request-in-progress` and `Retry-After: 1`. The lease is 60 s, longer than the 25 s deadline.',
        fade: 0,
      },
      {
        text: 'Expiry: 24 hours, which is more than the 1-hour retry window with a margin. The contract states that a retry after 24 hours runs as a new payment.',
        fade: 2,
      },
      {
        text: 'Server order: check the header, validate the body, fingerprint, atomic insert, then replay or 409 or 422. Charge with a derived key, store the response with the payment in one transaction, and return.',
        fade: 2,
      },
    ],
    result:
      'The section answers the four questions: scope, repeat response, lifetime, and step order. At 3 million keyed requests per day and 1.5 KB per record, a 24-hour expiry keeps about 4.5 GB of live records.',
  },
  failureModes: [
    {
      title: 'Key not scoped by client',
      symptom: 'Two clients send the same key. Client B gets the payment response of client A.',
      signals:
        'One key value appears with several API keys in the record table. A support report shows the payment ID of another customer.',
      fix: 'Scope the key by `(account, operation, key)`. Make the unique constraint cover all three columns.',
    },
    {
      title: 'Expiry shorter than the retry window',
      symptom: 'The client retries after 2 hours. The key expired after 1 hour, so the server charges again.',
      signals:
        'Duplicate payments with the same key value, where the gap between them is larger than the expiry. No duplicates have a shorter gap.',
      fix: 'Set the expiry longer than the longest client retry window, and write both values in the contract.',
    },
    {
      title: 'Stuck in-progress record',
      symptom: 'The service crashes after the insert and before completion. Every retry gets 409, and the payment never completes.',
      signals:
        'After a pod restart, the 409 rate stays high for the same keys. Records with `status = in_progress` are older than the service deadline.',
      fix: 'Add a lease to the in-progress record. State what a retry does after the lease ends, and pass a derived key downstream.',
    },
  ],
  drill: {
    id: '06.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent wrote this design note for idempotent payments. Review it. Mark each line that has a defect.',
    artifact: {
      title: 'docs/design/payments-idempotency.md (agent output)',
      language: 'markdown',
      lines: [
        '# Design note: idempotent payment creation',
        '',
        '## Header',
        'Clients send Idempotency-Key on POST /v1/payments. The SDK makes a UUID v4 once per payment and reuses it on every retry.',
        '',
        '## Storage (PostgreSQL, same database as payments)',
        'CREATE TABLE idempotency_keys (',
        '  key          text PRIMARY KEY,',
        '  fingerprint  bytea NOT NULL,        -- sha256(method, path, canonical body)',
        "  status       text NOT NULL,         -- 'in_progress' | 'completed'",
        '  locked_until timestamptz NOT NULL,  -- lease: now() + 60 s',
        '  response     jsonb,',
        '  created_at   timestamptz NOT NULL DEFAULT now()',
        ');',
        '',
        '## Behavior',
        "1. INSERT (key, fingerprint, 'in_progress', now() + 60 s) ON CONFLICT (key) DO NOTHING.",
        '2. Existing row, other fingerprint: return 422.',
        '3. Existing row, in_progress: 409 with Retry-After: 1 while locked_until > now(); after that, take over the row.',
        '4. Existing row, completed: run the payment again and return the new result, so the client gets fresh data.',
        '5. Else: charge with processor key = key. In one transaction, insert the payment and store the response.',
        '',
        '## Expiry',
        'A job deletes rows older than 10 minutes, to keep the table small.',
        '',
        '## Client SDK (no change)',
        'Retries timeouts, 429, 502, 503 and 504 with exponential backoff and jitter, for up to 24 hours.',
      ],
    },
    defects: [
      {
        lines: [8],
        title: 'The key has no account scope',
        why: 'The key is unique across all clients. Two accounts that use the same value collide, and the second one gets the stored response of the first, with another customer payment data. A client can also probe for the keys of others.',
        fix: 'Add `account_id` and the operation, and use `PRIMARY KEY (account_id, operation, key)`. Use the same columns in the `ON CONFLICT` target.',
      },
      {
        lines: [20],
        title: 'A completed key runs the payment again',
        why: 'This removes the purpose of the key. The retry of a payment that succeeded charges the customer a second time. The client also gets a different response for the same key.',
        fix: 'Replay: return the stored status and body. Add `Idempotent-Replayed: true`. Never run the operation again for a completed key.',
      },
      {
        lines: [24, 27],
        title: 'Expiry is shorter than the client retry window',
        why: 'The SDK retries for up to 24 hours, but the record lives 10 minutes. A retry after 10 minutes finds no record and charges again. The duplicates move to slow retries, which are the ones that follow long outages.',
        fix: 'Keep records for more than the retry window, for example 48 hours. State both values in the contract. Size the table for it: about 1.5 KB per record.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A UUID v4 made once per payment by the client is a correct key. It is unique with very high probability, and the client reuses it on each retry.',
      },
      {
        lines: [17],
        why: '`INSERT ... ON CONFLICT DO NOTHING` is the atomic first step. Only one of two concurrent requests can insert the row.',
      },
      {
        lines: [19],
        why: '409 with `Retry-After` for a live in-progress record is the correct contract. After the lease ends, a retry can take over, and the processor key stops a second charge.',
      },
    ],
    explanation:
      'The note has the right parts: an atomic insert, a fingerprint, a lease, and a processor key. The defects are in the rules around them: the scope of the key, the response to a completed key, and its lifetime. Each one brings the duplicate charge back.',
  },
  retrieval: [
    {
      id: '06.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the idempotency section of the spec for `POST /v1/transfers`. The client SDK retries for up to 6 hours. The service deadline is 20 s. Transfers call a bank API that accepts its own idempotency key.',
      modelAnswer: [
        'Header: `Idempotency-Key`, required, max 255 characters. The client makes a UUID v4 once per transfer.',
        'Scope: (account, `POST /v1/transfers`, key). Fingerprint: SHA-256 of method, path, and canonical body. Mismatch → 422 `idempotency-key-reused`.',
        'Completed → replay the stored status and body with `Idempotent-Replayed: true`. Never run the transfer again.',
        'In progress → 409 `request-in-progress` with `Retry-After: 1`. Lease 60 s (longer than the 20 s deadline). After the lease, a retry takes over.',
        'Expiry 24 hours (more than the 6-hour retry window). A retry after the expiry is a new transfer.',
        'The bank call carries a key derived from ours. The response is stored with the transfer row in one transaction.',
      ],
      rubric: [
        { id: 'r1', text: 'The scope includes the client account and the operation.' },
        { id: 'r2', text: 'A completed key returns the stored response and does not run the transfer again.' },
        { id: 'r3', text: 'A changed body returns 422, and a concurrent retry returns 409.' },
        { id: 'r4', text: 'The expiry is a number that is longer than 6 hours, and the contract states it.' },
        { id: 'r5', text: 'The in-progress record has a lease longer than the deadline, with a takeover rule.' },
        { id: 'r6', text: 'The bank call carries a derived key, so a takeover cannot transfer twice.' },
      ],
      passCount: 4,
      explanation:
        'A key contract answers scope, repeat response, lifetime, and recovery. The downstream key closes the gap that a crash in the middle of the work leaves.',
    },
    {
      id: '06.5.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the server steps for a request with an idempotency key in order.',
      items: [
        { id: 'a', text: 'Check the `Idempotency-Key` header and validate the body. On an error, return 400 or 422 and store no record.' },
        { id: 'b', text: 'Compute the request fingerprint.' },
        { id: 'c', text: 'Insert the record as "in progress" in one atomic step.' },
        { id: 'd', text: 'On a conflict, replay the stored response, or return 409 or 422.' },
        { id: 'e', text: 'Do the work, with a derived key on each external call.' },
        { id: 'f', text: 'Store the response and mark the record completed, with the business write in one transaction.' },
        { id: 'g', text: 'Return the response.' },
      ],
      explanation:
        'The record exists before the work starts, so a concurrent retry finds it. The response is stored with the business write, so a replay never contradicts the data.',
    },
    {
      id: '06.5.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The first request with key `k9` waits for the processor. A retry with `k9` arrives at 11 s and gets 409 with `Retry-After: 1`. The first request completes with 201 at 12 s. The client retries again at 13 s. What does it get?',
      options: [
        {
          id: 'a',
          text: 'The stored 201 and body of the first request, with `Idempotent-Replayed: true`.',
          correct: true,
          why: 'The record is now completed. The server replays the stored response and does not charge again.',
        },
        {
          id: 'b',
          text: 'Another 409, because the key was in progress before.',
          correct: false,
          why: '409 is only for the in-progress state. The state changed to completed at 12 s.',
        },
        {
          id: 'c',
          text: 'A new 201 from a second charge.',
          correct: false,
          why: 'That is the duplicate that the key prevents. A completed record is never run again.',
        },
        {
          id: 'd',
          text: '422, because the retry came after a 409.',
          correct: false,
          why: '422 means a different fingerprint. The body is the same, so the fingerprint matches.',
        },
      ],
      explanation:
        'The response to a key depends on the state of the record when the request arrives. In progress gives 409, and completed gives the replay.',
    },
    {
      id: '06.5.r4',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service receives 3 million keyed `POST` requests per day. Each idempotency record is about 1.5 KB (key, fingerprint, status, stored body). The expiry is 7 days. Estimate the size of the live records in GB.',
      unit: 'GB',
      answer: 31.5,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'One day of records: 3,000,000 × 1.5 KB = 4.5 GB.',
        'With a 7-day expiry, 7 days of records are live: 7 × 4.5 GB = 31.5 GB.',
        'Indexes and table bloat in PostgreSQL add more. Plan for about 40 to 50 GB, and a delete job that keeps up with 3 million rows per day.',
      ],
      explanation:
        'Live records = request rate × expiry × record size. A longer expiry protects slow retries, and it costs storage in a straight line.',
    },
    {
      id: '06.5.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'After a pod crash, some payments return 409 on every retry for hours. The records for those keys have `status = in_progress` and were created before the crash. What is missing from the design?',
      options: [
        {
          id: 'a',
          text: 'A lease on the in-progress record, and a rule that lets a retry take over after the lease ends.',
          correct: true,
          why: 'Without a lease, nothing ends the in-progress state after a crash. The record blocks its key until it expires.',
        },
        {
          id: 'b',
          text: 'A shorter expiry, so the records disappear sooner.',
          correct: false,
          why: 'A shorter expiry also removes the protection from completed keys. Slow retries of successful payments then charge twice.',
        },
        {
          id: 'c',
          text: 'Return 500 instead of 409 for these keys.',
          correct: false,
          why: 'The status code does not change the stuck state. Each retry still finds the same record.',
        },
        {
          id: 'd',
          text: 'Delete all in-progress records at each pod start.',
          correct: false,
          why: 'Other pods may still run those requests. Deleting their records lets a retry start a second charge in parallel.',
        },
      ],
      explanation:
        'Each state of the record needs a way out. Completed leaves by expiry. In progress leaves by completion or by the end of its lease.',
    },
    {
      id: '06.5.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A request with key `k3` fails validation (`amount` is negative) and gets 422 before any work starts. The client fixes the amount and retries with the same key `k3`. What should happen under a correct contract?',
      options: [
        {
          id: 'a',
          text: 'The server runs the corrected request, because a validation failure before the work starts is not stored.',
          correct: true,
          why: 'Nothing happened on the server, so there is nothing to protect. Not storing the failure lets the client fix the request.',
        },
        {
          id: 'b',
          text: 'The server replays the stored 422.',
          correct: false,
          why: 'Then the client can never complete the operation with this key. It must make a new key for a fix, which it cannot know.',
        },
        {
          id: 'c',
          text: 'The server returns 422 `idempotency-key-reused`, because the body changed.',
          correct: false,
          why: 'This happens only if the server stored a fingerprint for the failed request. A correct contract stores records only after validation.',
        },
        {
          id: 'd',
          text: 'The server returns 409, because the key was used before.',
          correct: false,
          why: '409 is for a request that is still in progress. The first request ended.',
        },
      ],
      explanation:
        'Store a record only when the work can start. Validation errors before that point leave no record, so the client can correct the request with the same key.',
    },
  ],
  checklist: [
    'The key scope includes the client account and the operation, and the unique constraint covers all of them.',
    'A replay returns the stored status and body. It does not run the operation again.',
    'A changed body with the same key returns 422. A concurrent retry returns 409 with `Retry-After`.',
    'The expiry is longer than the longest client retry window, and the contract states both values.',
    'An in-progress record has a lease longer than the deadline, a takeover rule, and a derived key for downstream calls.',
  ],
  glossary: [
    'idempotency-key-scope',
    'request-fingerprint',
    'idempotent-replay',
    'idempotency-record',
    'idempotency-key-expiry',
    'in-progress-lease',
  ],
};
