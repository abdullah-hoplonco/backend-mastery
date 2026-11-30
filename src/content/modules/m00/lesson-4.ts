import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

/* ------------------------------------------------------------------ */
/* Diagrams                                                             */
/* ------------------------------------------------------------------ */

export const diagrams: Diagram[] = [
  {
    id: 'd00-4-lock-removed',
    title: 'A false blocker removes a guard',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'reqa', kind: 'client', label: 'Request A', sub: 'reserve 1 x sku-42', col: 0, row: 0 },
      { id: 'reqb', kind: 'client', label: 'Request B', sub: 'reserve 1 x sku-42', col: 0, row: 2 },
      { id: 'inv', kind: 'service', label: 'inventory-svc', sub: 'reserve handler', col: 1, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'sku-42: 1 left', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-a', from: 'reqa', to: 'inv', kind: 'sync', label: 'POST /reserve' },
      { id: 'e-b', from: 'reqb', to: 'inv', kind: 'sync', label: 'POST /reserve', labelSide: 'b' },
      { id: 'e-lock', from: 'inv', to: 'db', kind: 'sync', label: 'FOR UPDATE' },
      { id: 'e-row', from: 'db', to: 'inv', kind: 'reply', label: 'available', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Request A starts a transaction. `SELECT ... FOR UPDATE` locks the row of sku-42 and reads `available = 1`.',
        active: ['reqa', 'inv', 'db', 'e-a', 'e-lock'],
        packet: 'e-lock',
      },
      {
        caption: 'Request B runs the same statement and waits for the lock. There is one row and one lock, so no wait cycle and no deadlock.',
        active: ['reqb', 'inv', 'db', 'e-b', 'e-lock'],
        packet: 'e-b',
      },
      {
        caption: 'A subtracts 1 and commits. B gets the lock, reads `available = 0`, and returns 409. The stock is correct.',
        active: ['inv', 'db', 'e-row'],
        packet: 'e-row',
      },
      {
        caption: 'A reviewer marks `FOR UPDATE` as a blocker: "deadlock risk". The finding names no second lock. The agent removes the lock.',
        active: ['inv', 'e-lock'],
        failed: ['e-lock'],
      },
      {
        caption: 'Now A and B both read `available = 1`, both pass the check, and both subtract 1. The row shows -1. One item is sold twice.',
        active: ['reqa', 'reqb', 'inv', 'db', 'e-a', 'e-b'],
        failed: ['db'],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Glossary                                                             */
/* ------------------------------------------------------------------ */

export const glossary: GlossaryTerm[] = [
  {
    id: 'false-positive',
    term: 'False positive (review)',
    definition:
      'A finding that reports a defect that does not exist. It costs review time, and it can make an agent change correct code.',
  },
  {
    id: 'false-blocker',
    term: 'False blocker',
    definition:
      'A false positive marked as a blocker. It stops a correct change. On a clean artifact in this course, one false blocker scores the item 0.',
  },
  {
    id: 'evidence-threshold',
    term: 'Evidence threshold',
    definition:
      'The minimum proof a finding needs before you send it as a defect. It has three parts: a trigger in this system, a mechanism through specific lines, and no guard elsewhere.',
  },
  {
    id: 'clean-artifact',
    term: 'Clean artifact',
    definition:
      'Agent output with no blocking defect. The correct review result is "Approve", with a list of what the reviewer checked.',
  },
  {
    id: 'review-recall',
    term: 'Recall (review)',
    definition:
      'Real defects found, divided by real defects present. It falls when a review misses defects.',
  },
  {
    id: 'review-precision',
    term: 'Precision (review)',
    definition:
      'Correct findings, divided by all findings sent. It falls when a review reports defects that do not exist.',
  },
];

/* ------------------------------------------------------------------ */
/* Lesson                                                               */
/* ------------------------------------------------------------------ */

export const lesson: Lesson = {
  id: '00.4',
  title: 'Approve clean work: false positives and evidence thresholds',
  minutes: 25,
  objectives: [
    'Judge four short agent artifacts. Approve the two clean ones, and report the defects in the other two with no false blocker.',
    'Apply an evidence threshold before you send a finding. Send a question when a fact is missing.',
    'Calculate the cost of false blockers, and explain how review precision and recall are scored.',
  ],
  pretest: [
    {
      id: '00.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An artifact has 2 real defects. Reviewer A marks 10 lines and finds both defects. Reviewer B marks 1 line, and it is one of the defects. The item score is the lower of recall and precision. Which reviewer scores higher?',
      options: [
        {
          id: 'a',
          text: 'Reviewer A. A found every defect.',
          correct: false,
          why: 'A has 100% recall, but only 2 of 10 findings are correct: 20% precision. The score is the lower number, 20%.',
        },
        {
          id: 'b',
          text: 'Reviewer B. B scores 50% and A scores 20%.',
          correct: true,
          why: 'B has 50% recall and 100% precision, so the score is 50%. A has 100% recall and 20% precision, so the score is 20%.',
        },
        {
          id: 'c',
          text: 'Both score the same, because each found at least one defect.',
          correct: false,
          why: 'The score counts the wrong findings too. Eight false findings cost A more than one missed defect costs B.',
        },
        {
          id: 'd',
          text: 'Neither scores, because neither has 100% on both numbers.',
          correct: false,
          why: 'The item score is a number from 0% to 100%. It is the lower of the two values, not a pass or fail on both.',
        },
      ],
      explanation:
        'Marking many lines does not help. Each wrong finding lowers precision, and the lower of the two numbers is the score.',
    },
    {
      id: '00.4.p2',
      type: 'choice',
      exercise: 'review',
      prompt:
        'A transaction runs `SELECT available FROM stock WHERE sku = $1 FOR UPDATE`, then one `UPDATE` of the same row, then `COMMIT`. A reviewer writes: "BLOCKER: FOR UPDATE can deadlock under load." What is correct?',
      options: [
        {
          id: 'a',
          text: 'The finding is correct. Row locks cause deadlocks under load.',
          correct: false,
          why: 'A deadlock needs two transactions that each hold a lock the other one wants. This transaction takes one lock, so no wait cycle can form.',
        },
        {
          id: 'b',
          text: 'The finding is a false blocker. The transaction locks one row, so it can wait but cannot deadlock.',
          correct: true,
          why: 'A second request for the same row waits until the first one commits. That wait is the purpose of the lock: it stops two requests from selling the same item.',
        },
        {
          id: 'c',
          text: 'The finding is correct, but as a minor defect.',
          correct: false,
          why: 'There is no defect to classify. A lower class still asks the agent to change code that protects the stock count.',
        },
        {
          id: 'd',
          text: 'Ask the agent to remove `FOR UPDATE` to be safe.',
          correct: false,
          why: 'This removes the guard. Two requests can then both read `available = 1` and both sell the last item.',
        },
      ],
      explanation:
        'A finding needs a mechanism. "Can deadlock" with no second lock in the same transaction has no mechanism, so it does not pass the evidence threshold.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Before the release freeze at 17:00, four agent pull requests wait for your review. Last month you marked 24 blockers. Nine of them were not defects.',
    },
    {
      kind: 'p',
      text: 'Each of those nine cost a day of rework. In two cases, the agent "fixed" correct code. It removed a row lock and a unique constraint, and one of those changes sold stock twice in a sale.',
    },
    {
      kind: 'p',
      text: 'The team now asks if your blockers are real. Today you must stop the real defects, approve the clean work, and show the evidence for each decision.',
    },
  ],
  segments: [
    {
      id: '00.4.s1',
      heading: 'The cost of a false blocker',
      blocks: [
        {
          kind: 'p',
          text: 'A review can fail in two ways. It can miss a real defect, or it can report a defect that does not exist. The second error is a {{term:false-positive}}. When you mark it as a {{term:blocker}}, it is a {{term:false-blocker}}, and it stops a correct change.',
        },
        {
          kind: 'table',
          head: ['Cost', 'What happens'],
          rows: [
            ['Delay', 'The merge waits one more review cycle, often one day.'],
            ['Wrong fix', 'The agent changes correct code to satisfy the finding. It can remove a guard.'],
            ['Lost trust', 'The team learns that your blockers are often wrong, and starts to ignore them.'],
            ['Lost attention', 'Time on a false finding is time not spent on the paths with real defects.'],
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd00-4-lock-removed',
          caption: 'Step through the diagram. Steps 1 to 3 are correct. Step 4 is the false blocker.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An agent applies a finding literally. A false blocker on a lock, a constraint, or a check can make the agent remove a guard that prevents data corruption.',
        },
        {
          kind: 'ask',
          question: 'Why is the wrong fix the most expensive cost of a false blocker?',
          answer: 'A delay costs hours. A removed guard ships a real defect to production. The review that should stop the defect is the review that caused it.',
        },
      ],
    },
    {
      id: '00.4.s2',
      heading: 'Precision and recall',
      blocks: [
        {
          kind: 'p',
          text: 'Two numbers measure a review. {{term:review-recall|Recall}} is the real defects found, divided by the real defects present. {{term:review-precision|Precision}} is the correct findings, divided by all findings sent.',
        },
        {
          kind: 'p',
          text: 'This course scores a defect item with the lower of the two numbers. A reviewer who marks every line gets full recall and low precision, so the score stays low. A blocker on a {{term:clean-artifact}} scores the item 0.',
        },
        {
          kind: 'table',
          head: ['Reviewer', 'Lines marked', 'Real defects found', 'Recall', 'Precision', 'Score'],
          rows: [
            ['A', '10', '2 of 2', '100%', '20%', '20%'],
            ['B', '1', '1 of 2', '50%', '100%', '50%'],
            ['C', '2', '2 of 2', '100%', '100%', '100%'],
          ],
        },
      ],
    },
    {
      id: '00.4.s3',
      heading: 'The evidence threshold',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:evidence-threshold}} is the minimum proof a {{term:finding}} needs before you send it as a defect. Use three tests. A blocker must pass all three.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            '**Trigger**: name an event that occurs in this system, with a fact. Example: `replicas: 3` in the manifest.',
            '**Mechanism**: trace the path from the trigger to the impact through specific lines.',
            '**No guard**: confirm that no guard exists elsewhere. Read the caller, the migrations, the config, and the rest of the function.',
          ],
        },
        {
          kind: 'table',
          head: ['Result of the tests', 'What you send'],
          rows: [
            ['All three pass', 'A defect report with a severity (lesson 00.2)'],
            ['Trigger and mechanism pass, one fact is missing', 'A non-blocking question that names the missing fact'],
            ['No trigger, or no mechanism', 'Nothing, or a minor note marked non-blocking'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Lesson 00.2 says: when you cannot choose between two classes, use the higher one. That rule applies after the defect is proven. The evidence threshold decides if the defect exists.',
        },
        {
          kind: 'ask',
          question: 'A handler calls a vendor API with no timeout in the function. You do not know if a shared HTTP client sets one. What do you send?',
          answer: 'Read the shared client setup first. If you cannot read it, send a non-blocking question: "Which timeout applies to this call? I found none in the function." If the setup has no timeout, the finding passes all three tests and becomes a defect report.',
        },
      ],
    },
    {
      id: '00.4.s4',
      heading: 'Patterns that look wrong but are correct',
      blocks: [
        {
          kind: 'p',
          text: 'Some patterns look like defects at a quick read. Before you mark one, check the condition that makes it safe. These patterns are the usual decoys in drills, and the usual false blockers in real reviews.',
        },
        {
          kind: 'table',
          head: ['Pattern', 'Looks like', 'Safe when', 'Check'],
          rows: [
            ['`SELECT ... FOR UPDATE`', 'Deadlock', 'One lock per transaction, or locks in a fixed order', 'Count the locks in the transaction'],
            ['{{term:retry|Retry}} of a `POST`', 'Duplicate action', 'The same {{term:idempotency-key}} goes with every attempt', 'Find where the key is made'],
            ['`ON CONFLICT DO NOTHING`', 'Lost data', 'A conflict means "already processed"', 'Compare the unique key with the dedupe rule'],
            ['`return` inside `try`', 'Connection leak', 'A `finally` block releases the resource', 'Read the whole `try` statement'],
            ['`404` for the record of another user', 'Wrong status code', 'The spec hides which ids exist', 'Read the spec'],
            ['30 s {{term:timeout}}', 'Too long', 'Nobody waits on the call, for example a nightly job', 'Find who waits'],
          ],
        },
      ],
    },
    {
      id: '00.4.s5',
      heading: 'What an approval states',
      blocks: [
        {
          kind: 'p',
          text: 'An approval is also a finding. It states the paths you checked, so the next reader knows its scope. "LGTM" gives no scope, and nobody can tell what it covers.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'review result: inventory/reserve.ts (PR #531)',
            language: 'text',
            lines: [
              'APPROVE',
              'Checked:',
              '- Concurrency: two reserves for the last item. FOR UPDATE orders them; one gets 409.',
              '- Failure: a query error after BEGIN. catch runs ROLLBACK; finally releases the client.',
              '- Retry: the caller retries once. Unique (order_id, sku) stops a second reservation.',
              'Not checked: load at 10x peak. This PR has no load test.',
              'Non-blocking: rename `r` to `reservation` (minor).',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Why does the approval list what you did not check?',
          answer: 'It shows the risk that the approval does not cover. If an incident comes from that gap, the team sees a known gap, not a false claim of safety.',
        },
      ],
    },
  ],
  worked: {
    title: 'Judge four short agent artifacts',
    problem: [
      {
        kind: 'p',
        text: 'Four agent pull requests wait before the freeze. The billing Deployment has `replicas: 3`. The checkout path gets 40 requests per second. Judge each artifact: approve it, or report the defect with a severity.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'W1  payments/refund.ts (PR #601)',
          language: 'ts',
          lines: [
            'const key = `refund-${refund.id}`; // made once, before the first attempt',
            'return withRetry(',
            '  () => payco.refunds.create(',
            '    { charge: refund.chargeId, amountCents: refund.amountCents },',
            '    { idempotencyKey: key, timeoutMs: 3_000 },',
            '  ),',
            "  { attempts: 3, backoffMs: 200, retryOn: ['ETIMEDOUT', '5xx'] },",
            ');',
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'W2  orders/list.ts (PR #602)',
          language: 'ts',
          lines: [
            "const n = Number.parseInt(String(req.query.limit ?? ''), 10);",
            'const limit = Number.isNaN(n) ? 50 : Math.min(Math.max(n, 1), 100);',
            'const { rows } = await pool.query(',
            "  'SELECT id, total_cents, created_at FROM orders WHERE customer_id = $1 ORDER BY id DESC LIMIT $2',",
            '  [req.user.id, limit],',
            ');',
            'res.json(rows);',
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'W3  billing/index.ts (PR #603)',
          language: 'ts',
          lines: [
            "import cron from 'node-cron';",
            "import { sendMonthlyInvoices } from './invoices';",
            '',
            "cron.schedule('0 2 1 * *', () => sendMonthlyInvoices(), { timezone: 'UTC' });",
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'W4  tax/quote.ts (PR #604)',
          language: 'ts',
          lines: [
            'export async function getTaxQuote(cart: Cart): Promise<TaxQuote> {',
            "  const res = await fetch('https://api.taxco.example/v1/quotes', {",
            "    method: 'POST',",
            "    headers: { 'content-type': 'application/json', authorization: `Bearer ${env.TAXCO_KEY}` },",
            '    body: JSON.stringify({ lines: cart.lines, country: cart.country }),',
            '  });',
            '  if (!res.ok) throw new Error(`taxco ${res.status}`);',
            '  return (await res.json()) as TaxQuote;',
            '}',
          ],
        },
      },
    ],
    steps: [
      {
        text: '**W1.** The suspicious part is a retry of a money call. Guard check: line 1 makes the key once, and line 5 sends it on every attempt. PayCo returns the first refund for a repeated key. No mechanism, so approve.',
        fade: 0,
      },
      {
        text: '**W2.** The suspicious part is user input in a query. `$1` and `$2` are parameters, so the input never becomes SQL text. The limit stays from 1 to 100, and the owner comes from `req.user.id`. Approve.',
        fade: 1,
      },
      {
        text: '**W3.** Trigger: `replicas: 3`. Mechanism: each replica starts its own timer and runs the job at 02:00 on day 1. Guard check: `invoices.ts` has no lock and no run record. Blocker: every customer gets three invoices.',
        fade: 1,
      },
      {
        text: '**W4.** Trigger: TaxCo becomes slow, which is a normal event. Mechanism: the call has no `signal`, and the built-in `fetch` of Node.js waits up to 300 s for response headers by default. New requests arrive at 40 per second and do not finish.',
        fade: 2,
      },
      {
        text: '**W4, guard and report.** Guard check: `src/http.ts` sets no global timeout. Blocker: a slow vendor stops checkout. Fix: `signal: AbortSignal.timeout(800)` and a defined error. Verify: a fake TaxCo that waits 5 s.',
        fade: 2,
      },
    ],
    result:
      'Two approvals and two blockers. W1 and W2 each get an approval that names the checked paths. The retry in W1 and the input in W2 get no finding, because neither has a mechanism.',
  },
  failureModes: [
    {
      title: 'A false blocker removes a guard',
      symptom:
        'A reviewer marks `FOR UPDATE` as a deadlock blocker. The agent removes the lock. In the next sale, the shop sells 37 items that it does not have.',
      signals:
        'Logs show `INFO reserve ok sku=sku-42 qty=1 available_after=-1`. The query `SELECT sum(-available) FROM stock WHERE available < 0` returns 37.',
      fix: 'Apply the evidence threshold. Name the second lock before you claim a deadlock. Ask the agent to state what a guard protects before it removes one.',
    },
    {
      title: 'A missing guard claimed without a check',
      symptom:
        'A blocker says "no unique constraint on reservations". The constraint exists in an older migration. The agent adds a second one, and every insert now updates two identical indexes.',
      signals:
        'The output of `\\d reservations` shows `"reservations_order_id_sku_key" UNIQUE CONSTRAINT, btree (order_id, sku)` and the new `"reservations_order_sku_uniq" UNIQUE CONSTRAINT, btree (order_id, sku)`.',
      fix: 'Read the migrations and the live schema before you say that a guard is missing. When you cannot read them, send a question, not a blocker.',
    },
    {
      title: 'An approval with no scope',
      symptom:
        'Under release pressure, a change of 412 lines gets "LGTM" in 2 minutes. It contains a vendor call with no timeout. The vendor slows down, and checkout stops.',
      signals:
        'The review record shows `approved 2m14s after open, 412 lines changed, 0 comments`. Later, the gauge `checkout_requests_in_flight` climbs from 30 to 4,000 in 3 minutes.',
      fix: 'Trace the same paths for an approval as for a blocker. Write what you checked and what you did not check.',
    },
  ],
  drill: {
    id: '00.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Review this agent handler and its context lines. Mark only the lines that pass the evidence threshold. Some lines look like common defects but are correct.',
    artifact: {
      title: 'inventory/reserve.ts (agent output, PR #530)',
      language: 'ts',
      lines: [
        '// pg Pool, max: 10, default settings. PostgreSQL 16, default lock_timeout (none).',
        '// Migration 0042: reservations (id uuid PRIMARY KEY, order_id uuid NOT NULL REFERENCES orders (id), sku text, qty int)',
        '// checkout-service retries POST /reservations once after a 2 s timeout.',
        "import type { Request, Response } from 'express';",
        "import { randomUUID } from 'node:crypto';",
        "import { pool } from '../db';",
        "import { logger } from '../logger';",
        '',
        'export async function reserve(req: Request, res: Response) {',
        '  const { orderId, sku, qty } = req.body as { orderId: string; sku: string; qty: number };',
        "  if (!Number.isInteger(qty) || qty < 1 || qty > 50) return res.status(400).json({ error: 'invalid qty' });",
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    const { rows } = await client.query(',
        "      'SELECT available FROM stock WHERE sku = $1 FOR UPDATE',",
        '      [sku],',
        '    );',
        '    if (rows.length === 0) {',
        "      await client.query('ROLLBACK');",
        "      return res.status(404).json({ error: 'unknown sku' });",
        '    }',
        '    if (rows[0].available < qty) {',
        "      await client.query('ROLLBACK');",
        "      return res.status(409).json({ error: 'not enough stock' });",
        '    }',
        "    await client.query('UPDATE stock SET available = available - $1 WHERE sku = $2', [qty, sku]);",
        '    await client.query(',
        "      'INSERT INTO reservations (id, order_id, sku, qty) VALUES ($1, $2, $3, $4)',",
        '      [randomUUID(), orderId, sku, qty],',
        '    );',
        "    await client.query('COMMIT');",
        '    return res.status(201).json({ orderId, sku, qty });',
        '  } catch (err) {',
        "    logger.error({ err, orderId, sku }, 'reserve failed');",
        "    return res.status(500).json({ error: 'internal' });",
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [34, 35, 36, 38],
        title: 'Blocker: the error path returns the connection inside an open transaction',
        why: 'Trigger: any query error after `BEGIN`, for example an unknown `orderId`. The insert on line 29 then fails the foreign key. Mechanism: the catch block sends no `ROLLBACK`, and line 38 puts the client back in the pool. The aborted transaction keeps its row lock on the sku until the pool closes the client. Under load the pool reuses the client before its 10 s idle timeout, so the lock stays. Every later reserve of that sku waits at line 16, with no lock timeout. Each request that gets this client fails with `current transaction is aborted`.',
        fix: "In the catch block, run `await client.query('ROLLBACK')` before the reply, or call `client.release(err)` so the pool destroys the client. Set `idle_in_transaction_session_timeout` as a second guard.",
      },
      {
        lines: [2, 27, 29, 30],
        title: 'Blocker: a retry reserves the stock twice',
        why: 'Trigger: line 3, the caller retries after 2 s. A 2 s timeout is a normal event, for example a lock wait on a hot sku in a sale. Mechanism: the first attempt still commits. The retry subtracts `qty` again on line 27 and inserts a row with a new random id. Guard check: line 2 shows no unique key on `(order_id, sku)`.',
        fix: 'Add a unique constraint on `(order_id, sku)`. Insert the reservation first with `ON CONFLICT (order_id, sku) DO NOTHING`, and subtract stock only when the insert adds a row.',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: 'This is correct. The transaction takes one row lock, so it cannot form a wait cycle. The lock makes two reserves of the last item run one after the other.',
      },
      {
        lines: [21],
        why: 'This is correct. The `finally` block runs after a `return` inside `try`, so the client is released. The `ROLLBACK` on line 20 ends the transaction first.',
      },
    ],
    explanation:
      'Both defects pass all three tests: a trigger stated in the context lines, a mechanism through specific lines, and no guard. The lock on line 16 and the early return on line 21 look like defects, but each has a guard. A blocker on either one is a false blocker.',
  },
  retrieval: [
    {
      id: '00.4.r1',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent webhook handler. Mark each line that has a defect. If you find no defect, approve the artifact.',
      artifact: {
        title: 'webhooks/payco.ts (agent output, PR #544)',
        language: 'ts',
        lines: [
          '// PayCo retries each event until it gets a 2xx reply.',
          '// Migration 0051: processed_events (event_id text PRIMARY KEY, received_at timestamptz NOT NULL DEFAULT now())',
          'export async function handlePayco(req: RawBodyRequest, res: Response) {',
          "  const sig = req.header('payco-signature');",
          '  if (!verifySignature(req.rawBody, sig, await signingSecret())) return res.status(400).end();',
          "  const event = JSON.parse(req.rawBody.toString('utf8')) as PaycoEvent;",
          "  if (event.type !== 'payment.succeeded') return res.status(200).end();",
          '  const client = await pool.connect();',
          '  try {',
          "    await client.query('BEGIN');",
          '    const ins = await client.query(',
          "      'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT (event_id) DO NOTHING',",
          '      [event.id],',
          '    );',
          '    if (ins.rowCount === 0) {',
          "      await client.query('ROLLBACK');",
          '      return res.status(200).end(); // duplicate delivery: already processed',
          '    }',
          "    const upd = await client.query(\"UPDATE orders SET status = 'paid' WHERE id = $1\", [event.orderId]);",
          '    if (upd.rowCount !== 1) throw new Error(`unknown order ${event.orderId}`);',
          "    await client.query('INSERT INTO outbox (topic, payload) VALUES ($1, $2)', [",
          "      'shipment.requested',",
          '      JSON.stringify({ orderId: event.orderId }),',
          '    ]);',
          "    await client.query('COMMIT');",
          '    return res.status(200).end();',
          '  } catch (err) {',
          "    await client.query('ROLLBACK').catch(() => undefined);",
          "    logger.error({ err, eventId: event.id }, 'payco webhook failed');",
          '    return res.status(500).end();',
          '  } finally {',
          '    client.release();',
          '  }',
          '}',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [12],
          why: 'This is correct. The conflict on `event_id` means that this event was already processed. Doing nothing is the dedupe rule.',
        },
        {
          lines: [17],
          why: 'This is correct. A duplicate delivery gets 200, so PayCo stops sending it. A 4xx or 5xx reply would make PayCo send it again.',
        },
        {
          lines: [28],
          why: 'This is correct. The catch block ends the transaction before the release. It ignores an error from the `ROLLBACK` itself, because the original error is already logged and returned as 500.',
        },
      ],
      explanation:
        'Approve. The handler checks the signature on the raw body and removes duplicates by event id. One transaction writes the status and the outbox row, and an error returns 500 so PayCo retries. Two concurrent copies of one event cannot both insert, because the primary key makes the second insert wait and then conflict.',
    },
    {
      id: '00.4.r2',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent fix for an access-control report. Mark each line that has a defect. If you find no defect, approve the artifact.',
      artifact: {
        title: 'users/get.ts (agent output, PR #561)',
        language: 'ts',
        lines: [
          '// Fix for report D4: a logged-in user could read any user record.',
          '// requireLogin sets req.user from the verified session: { id: number, roles: string[] }.',
          "router.get('/users/:id', requireLogin, async (req, res) => {",
          '  const id = Number.parseInt(req.params.id, 10);',
          '  if (!Number.isSafeInteger(id) || id < 1) return res.status(404).end();',
          "  const isAdmin = req.user.roles.includes('support-admin');",
          '  if (id !== req.user.id && !isAdmin) {',
          '    return res.status(404).end(); // do not show that the id exists',
          '  }',
          '  const user = await db.oneOrNone(',
          "    'SELECT id, email, name, address FROM users WHERE id = $1',",
          '    [id],',
          '  );',
          '  if (!user) return res.status(404).end();',
          '  res.json(user);',
          '});',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [8],
          why: 'This is correct. A 404 for the record of another user hides which ids exist. A 403 would confirm that the id is a real account.',
        },
        {
          lines: [6],
          why: 'This is correct. The roles come from the verified session on the server, not from the request, so a caller cannot add a role.',
        },
      ],
      explanation:
        'Approve. The ownership check runs on the server before the query, and admin access comes from the session. The `address` column on line 11 looks like exposure, but only the owner or a support admin can reach it.',
    },
    {
      id: '00.4.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this agent wallet transfer. Mark each line that has a defect. If you find no defect, approve the artifact.',
      artifact: {
        title: 'wallet/transfer.ts (agent output, PR #575)',
        language: 'ts',
        lines: [
          '// pg Pool, max: 20. Service runs 4 replicas; each deploy stops pods with SIGTERM.',
          'export async function transfer(fromId: string, toId: string, amountCents: number) {',
          "  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new BadRequest('amount');",
          '  const debit = await pool.query(',
          "    'UPDATE wallets SET balance_cents = balance_cents - $1 WHERE id = $2 AND balance_cents >= $1',",
          '    [amountCents, fromId],',
          '  );',
          "  if (debit.rowCount === 0) throw new Conflict('insufficient funds');",
          '  await pool.query(',
          "    'UPDATE wallets SET balance_cents = balance_cents + $1 WHERE id = $2',",
          '    [amountCents, toId],',
          '  );',
          '  await pool.query(',
          "    'INSERT INTO ledger (from_id, to_id, amount_cents) VALUES ($1, $2, $3)',",
          '    [fromId, toId, amountCents],',
          '  );',
          '}',
        ],
      },
      defects: [
        {
          lines: [4, 13, 14],
          title: 'Blocker: three statements commit one at a time',
          why: 'Each `pool.query` runs and commits alone. Trigger: a deploy, a crash, or a query error after line 8. Mechanism: the debit is committed, and the credit and the ledger row never run. Money leaves one wallet and reaches no wallet.',
          fix: 'Run all three statements on one client inside `BEGIN` and `COMMIT`, with `ROLLBACK` on error. Lock the two wallets in id order, so two opposite transfers cannot deadlock.',
        },
        {
          lines: [9, 10, 11],
          title: 'Blocker: the credit does not check that the target wallet exists',
          why: 'Trigger: a `toId` that does not exist, for example from a client bug. Mechanism: the credit updates 0 rows, and nothing checks `rowCount`. The debit stays, so the money is lost, also inside a transaction.',
          fix: 'Check `rowCount === 1` on the credit. If it is 0, roll back and return an error. A foreign key from the ledger to the wallets adds a second guard.',
        },
      ],
      decoys: [
        {
          lines: [5],
          why: 'This is correct. The condition `balance_cents >= $1` is in the same atomic `UPDATE`, so two concurrent debits cannot both take the last funds.',
        },
        {
          lines: [3],
          why: 'This is correct. It rejects zero, negative, and non-integer amounts before any write.',
        },
      ],
      explanation:
        'Both defects pass the evidence threshold: deploys happen every day, and a bad id is a normal input error. Each one loses money. The atomic balance check on line 5 is the guard that a quick read often marks by mistake.',
    },
    {
      id: '00.4.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Which draft finding passes the evidence threshold for a blocker?',
      options: [
        {
          id: 'a',
          text: '"orders.ts:40 uses `SELECT *`. This can be slow."',
          correct: false,
          why: 'It has no trigger and no mechanism. At most it is a minor note, unless you show a large column and a measured cost.',
        },
        {
          id: 'b',
          text: '"cleanup.ts:12 runs in each of the 4 replicas (`replicas: 4`). It deletes expired sessions."',
          correct: false,
          why: 'The trigger and the mechanism are real, but the impact is none. The second run deletes nothing, because the first run already deleted the rows.',
        },
        {
          id: 'c',
          text: '"charge.ts:31 retries on `ETIMEDOUT`. Line 29 makes a new idempotency key inside the retry callback. After a late PayCo reply, the card is charged twice."',
          correct: true,
          why: 'It names the trigger and traces the mechanism through two lines. It also shows that the guard is broken: a new key on each attempt is no key.',
        },
        {
          id: 'd',
          text: '"reserve.ts:15 uses `FOR UPDATE`. This can deadlock under load."',
          correct: false,
          why: 'A deadlock needs a second lock in a different order. The finding names none, so it has no mechanism.',
        },
      ],
      explanation:
        'A blocker needs a trigger in this system, a mechanism through specific lines, a harmful impact, and proof that no guard stops it. Only one draft has all of them.',
    },
    {
      id: '00.4.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['b'],
      prompt:
        'In one month, you send 30 blocker findings. Your precision on blockers is 70%. Each false blocker costs about 3 engineer-hours for the rework, the review, and the discussion. How many engineer-hours per month do false blockers cost?',
      unit: 'hours',
      answer: 27,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'False blockers: 30 × (1 - 0.7) = 9 per month.',
        'Cost: 9 × 3 hours = 27 engineer-hours per month.',
        'This excludes the largest cost: a wrong fix that removes a guard and ships a real defect.',
      ],
      explanation:
        'About 27 hours is more than three working days each month. Raising precision to 90% cuts it to about 9 hours.',
    },
    {
      id: '00.4.r6',
      type: 'drill',
      exercise: 'drill',
      proofs: ['b'],
      prompt:
        'You review a pull request that adds a retry to the inventory client. Your draft finding says: "BLOCKER: the retry causes a retry storm when inventory-svc is slow." Test the finding against the evidence.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout/inventory-client.ts (agent output, PR #588)',
                language: 'ts',
                lines: [
                  'export const inventory = createHttpClient({',
                  '  baseUrl: env.INVENTORY_URL,',
                  '  timeoutMs: 800,',
                  "  retry: { retries: 1, on: [503], backoffMs: 100, methods: ['GET'] },",
                  '});',
                ],
              },
            },
            {
              kind: 'p',
              text: 'Hint: a retry storm needs many retries per failed call, or retries on every error.',
            },
          ],
          prompt: 'Before you send the finding, what do you check first?',
          options: [
            {
              id: 'a',
              text: 'How many retries each call can make, and which errors and methods it retries.',
              correct: true,
              why: 'This is the mechanism test. One retry on `503` only adds at most one call per failed call, which is not a storm.',
            },
            {
              id: 'b',
              text: 'Restart the inventory pods in staging and watch if a storm starts.',
              correct: false,
              why: 'A restart clears the state that you want to observe and tests nothing about the retry rule. It also adds noise to the evidence.',
            },
            {
              id: 'c',
              text: 'Send the blocker now. The agent can remove the retry in minutes.',
              correct: false,
              why: 'This skips the evidence threshold. If the finding is false, the agent removes a useful retry, and the team learns to ignore your blockers.',
            },
            {
              id: 'd',
              text: 'Ask the agent if the retry is safe.',
              correct: false,
              why: 'An agent statement is not evidence. You need the config, a test, or a measurement.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'A staging load test injects 10% `503` errors into inventory-svc from 10:42 to 10:44.',
            },
            {
              kind: 'metric',
              chart: {
                title: 'inventory-svc, staging load test',
                unit: 'req/s',
                x: ['10:40', '10:41', '10:42', '10:43', '10:44', '10:45'],
                series: [
                  { label: 'requests received', points: [400, 401, 440, 439, 441, 400] },
                  { label: '503 responses', points: [0, 0, 44, 44, 44, 0] },
                ],
              },
            },
          ],
          prompt: 'What do you do with the retry-storm finding?',
          options: [
            {
              id: 'a',
              text: 'Withdraw it. The request rate rises about 10%, which matches one retry for each failed call.',
              correct: true,
              why: 'The evidence shows bounded extra load: 400 to about 440 requests per second. The finding fails the mechanism test.',
            },
            {
              id: 'b',
              text: 'Keep it as a blocker. Any retry can cause a storm.',
              correct: false,
              why: 'This ignores the measurement. A storm shows as a rate that grows far beyond the failure share, not a steady 10%.',
            },
            {
              id: 'c',
              text: 'Lower it to major, to be safe.',
              correct: false,
              why: 'A defect that does not exist has no class. A lower class still asks the agent to change correct code.',
            },
            {
              id: 'd',
              text: 'Ask for zero retries, because retries add load.',
              correct: false,
              why: 'One bounded retry on a short `503` improves success at a small cost. Removing it makes more checkouts fail.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'You read the client logs from the same load test. `POST /reservations` takes no idempotency key, and the reservations table has no unique key on the order.',
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout logs, 10:42',
                language: 'log',
                lines: [
                  '10:42:01.207 WARN inventory-client retry attempt=1 method=GET path=/stock/sku-42 status=503',
                  '10:42:01.388 WARN inventory-client retry attempt=1 method=POST path=/reservations status=503 order=ord_51c2',
                  '10:42:01.611 INFO inventory-client response method=POST path=/reservations status=201 order=ord_51c2',
                ],
              },
            },
          ],
          prompt: 'The config says `methods: [\'GET\']`. What is the correct finding now?',
          options: [
            {
              id: 'a',
              text: 'Blocker: the client also retries `POST /reservations` with no idempotency key. Evidence: log line 2.',
              correct: true,
              why: 'The log proves the mechanism. A proxy can return `503` after the handler has committed, so the retry can reserve the stock twice.',
            },
            {
              id: 'b',
              text: 'No finding. The retried request got 201, so the retry worked.',
              correct: false,
              why: 'The 201 shows that the second attempt worked, not that the first one failed. Both can commit.',
            },
            {
              id: 'c',
              text: 'Roll back to the old client config and restart the checkout pods.',
              correct: false,
              why: 'This is an action in a review, not a finding. The defect stays unreported, and the agent repeats it in the next change.',
            },
            {
              id: 'd',
              text: 'Minor: the log lines are noisy.',
              correct: false,
              why: 'The log lines are the evidence, not the defect. They show a retry of a non-idempotent call.',
            },
          ],
        },
      ],
      debrief: [
        'The evidence removed a false blocker and found a real one. The first finding failed the mechanism test. The logs then showed a mechanism that the config hid.',
        'The cause: the in-house `createHttpClient` reads the option `retryMethods` and ignores the unknown key `methods` with no error. Ask for a test that a `POST` is never retried.',
      ],
      explanation:
        'Test each draft finding against the config, a measurement, and the logs. Evidence can lower a finding and raise another one in the same review.',
    },
  ],
  checklist: [
    'Before you mark a blocker, name the trigger with a fact from this system.',
    'Trace the mechanism through specific lines, from the trigger to the impact.',
    'Search the caller, the migrations, and the config for a guard before you say one is missing.',
    'Send a finding with a missing fact as a non-blocking question that names the fact.',
    'For each suspicious line, write why it is safe, or which test would prove it unsafe.',
    'In each approval, list what you checked and what you did not check.',
  ],
  glossary: [
    'false-positive',
    'false-blocker',
    'evidence-threshold',
    'clean-artifact',
    'review-recall',
    'review-precision',
  ],
};
