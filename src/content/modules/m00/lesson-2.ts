import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

/* ------------------------------------------------------------------ */
/* Diagrams                                                             */
/* ------------------------------------------------------------------ */

export const diagrams: Diagram[] = [
  {
    id: 'd00-blast-radius',
    title: 'Blast radius of an unbounded query',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'clients', kind: 'client', label: 'API clients', sub: 'retry on timeout', col: 0, row: 1 },
      { id: 'orders', kind: 'service', label: 'orders-api', sub: 'new: no LIMIT', col: 1, row: 0 },
      { id: 'inv', kind: 'service', label: 'inventory-svc', sub: 'no change', col: 1, row: 1 },
      { id: 'bill', kind: 'service', label: 'billing-svc', sub: 'no change', col: 1, row: 2 },
      { id: 'pgb', kind: 'balancer', label: 'PgBouncer', sub: 'pool 20, one user', col: 2, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'shared primary', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-c-o', from: 'clients', to: 'orders', kind: 'sync', label: 'GET /orders' },
      { id: 'e-c-i', from: 'clients', to: 'inv', kind: 'sync' },
      { id: 'e-c-b', from: 'clients', to: 'bill', kind: 'sync', labelSide: 'b' },
      { id: 'e-o-p', from: 'orders', to: 'pgb', kind: 'sync', label: 'no LIMIT' },
      { id: 'e-i-p', from: 'inv', to: 'pgb', kind: 'sync' },
      { id: 'e-b-p', from: 'bill', to: 'pgb', kind: 'sync' },
      { id: 'e-p-d', from: 'pgb', to: 'db', kind: 'sync', label: '20 server conns' },
    ],
    steps: [
      {
        caption: 'orders-api ships `GET /orders` with no `LIMIT`. Test customers have 20 orders each, so the tests pass.',
        active: ['clients', 'orders', 'e-c-o', 'e-o-p'],
        packet: 'e-o-p',
      },
      {
        caption: 'A large customer has 3 million orders. Each call reads every row and holds one pooled connection for about 40 s.',
        active: ['orders', 'pgb', 'db', 'e-o-p', 'e-p-d'],
        packet: 'e-p-d',
      },
      {
        caption: 'The client times out and retries. The first query still runs. The repeated calls soon hold all 20 server connections of the shared pool.',
        active: ['clients', 'orders', 'pgb', 'e-c-o', 'e-o-p'],
        failed: ['pgb'],
        packet: 'e-c-o',
      },
      {
        caption: 'inventory-svc and billing-svc wait for a free connection and time out. They did not change, but they are inside the blast radius.',
        active: ['inv', 'bill', 'pgb', 'e-i-p', 'e-b-p'],
        failed: ['inv', 'bill', 'e-i-p', 'e-b-p'],
      },
      {
        caption: 'Class: blocker. A normal trigger causes an outage, and the blast radius is three services.',
        active: ['orders', 'inv', 'bill', 'pgb', 'db'],
        failed: ['pgb'],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Glossary                                                             */
/* ------------------------------------------------------------------ */

export const glossary: GlossaryTerm[] = [
  {
    id: 'severity',
    term: 'Severity (defect)',
    definition:
      'A class that states how much harm a defect causes in production if it ships. Impact, trigger, and blast radius decide it. The effort to fix it does not.',
  },
  {
    id: 'defect-trigger',
    term: 'Trigger (defect)',
    definition:
      'The condition that makes a defect show in production, for example a retry, a deploy, peak traffic, two concurrent requests, or a slow dependency.',
  },
  {
    id: 'blast-radius',
    term: 'Blast radius',
    definition: 'The set of users, data, and services that one failure or one defect can reach.',
  },
  {
    id: 'blocker',
    term: 'Blocker',
    definition:
      'A defect that causes data loss, data exposure, a money error, or an outage, with a normal or common trigger. The change does not merge until the fix is in.',
  },
  {
    id: 'major-defect',
    term: 'Major defect',
    definition:
      'A defect that changes production behavior in a harmful way but is not a blocker. Examples: wrong results, degraded service, or serious harm that needs a rare trigger. Fix it before release, or accept the risk in writing.',
  },
  {
    id: 'minor-defect',
    term: 'Minor defect',
    definition:
      'A defect that does not change production behavior, for example a poor name or an old comment. It never stops a merge.',
  },
  {
    id: 'defect-report',
    term: 'Defect report',
    definition:
      'A written finding with severity, location, trigger, impact, evidence, fix, and a verify step. One report contains one defect.',
  },
  {
    id: 'race-condition',
    term: 'Race condition',
    definition:
      'A defect where the result depends on the timing of two concurrent operations. A common form: two requests read the same value, then both write a new value from it.',
  },
  {
    id: 'connection-pool',
    term: 'Connection pool',
    definition:
      'A set of open database connections, with a maximum size, that a process or a proxy reuses. When all connections are in use, new work waits for a free one.',
    aws: 'Amazon RDS Proxy',
    azure: 'Built-in PgBouncer in Azure Database for PostgreSQL flexible server',
  },
];

/* ------------------------------------------------------------------ */
/* Lesson                                                               */
/* ------------------------------------------------------------------ */

export const lesson: Lesson = {
  id: '00.2',
  title: 'Severity and the defect report',
  minutes: 25,
  objectives: [
    'Classify a defect as blocker, major, or minor. Write a report with location, impact, and fix.',
    'Separate the severity of a defect from the effort to fix it.',
    'Write a fix that removes the cause and that a test or a measurement can verify.',
  ],
  pretest: [
    {
      id: '00.2.p1',
      type: 'choice',
      exercise: 'review',
      prompt:
        'An agent-written handler logs the full request body at INFO level. The body of `POST /payments` contains the card number. Which severity is correct?',
      options: [
        {
          id: 'a',
          text: 'Minor. It is a logging style issue.',
          correct: false,
          why: 'The defect changes production behavior: card numbers go to the log system on every request. Log systems have wide read access and long retention, so this is a data exposure.',
        },
        {
          id: 'b',
          text: 'Major. Only engineers can read the logs.',
          correct: false,
          why: 'Many people and tools read logs, and copies go to backups and vendors. PCI DSS does not allow readable card numbers in logs. The trigger is every request, not a rare one.',
        },
        {
          id: 'c',
          text: 'Blocker. It exposes card data, and every payment request triggers it.',
          correct: true,
          why: 'Data exposure with a normal trigger is a blocker. The change must not merge until the log removes or masks the card number.',
        },
        {
          id: 'd',
          text: 'No defect. Logs are internal, and the body helps debugging.',
          correct: false,
          why: '"Internal" is a hidden assumption. Logs often reach more people and systems than the database does, and the exposure stays for the full retention period.',
        },
      ],
      explanation:
        'Severity follows impact and trigger. A data exposure that every request triggers is a blocker, even when the fix is one line.',
    },
    {
      id: '00.2.p2',
      type: 'choice',
      exercise: 'review',
      prompt: 'Which review comment gives an agent the best chance to fix the real cause?',
      options: [
        {
          id: 'a',
          text: '"The retry logic looks wrong. Please check it."',
          correct: false,
          why: 'It has no location, no trigger, and no impact. The agent must guess the defect, and it often changes code that was correct.',
        },
        {
          id: 'b',
          text: '"charge.ts:42 retries the charge with no idempotency key. When the reply is late, the card is charged twice, about 860 times a day. Fix: create one idempotency key per charge and send it on every retry. Test: delayed reply gives one charge."',
          correct: true,
          why: 'It gives the location, the trigger, the impact with a number, a cause-level fix, and a test. The agent can act on it, and you can verify the result.',
        },
        {
          id: 'c',
          text: '"Add better error handling to the payment code."',
          correct: false,
          why: 'This asks for a symptom-level change. Agents often answer with a catch block that hides the error, so the duplicate charges continue.',
        },
        {
          id: 'd',
          text: '"BLOCKER: payment code is not safe. Do not merge."',
          correct: false,
          why: 'The severity can be right, but without location, impact, and fix, nobody can check the claim or fix the defect.',
        },
      ],
      explanation:
        'A useful report lets a person or an agent find the defect, understand its effect, and verify the fix. Location, impact, and fix are the minimum.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent opens a pull request for `inventory-service`. In 20 minutes, you find 7 issues. They include a query with no `LIMIT`, a poor variable name, a call with no timeout, and a connection that is not released.',
    },
    {
      kind: 'p',
      text: 'The release is in 2 hours. The agent fixes the findings in the order you send them. You must decide which findings stop the merge. You must write each one so that the agent fixes the cause, not the symptom.',
    },
  ],
  segments: [
    {
      id: '00.2.s1',
      heading: 'Severity measures harm, not effort',
      blocks: [
        {
          kind: 'p',
          text: '{{term:severity|Severity}} states how much harm a defect causes in production if it ships. Three inputs decide it: the impact, the {{term:defect-trigger|trigger}}, and the {{term:blast-radius}}. The effort to fix the defect is not an input.',
        },
        {
          kind: 'table',
          head: ['Input', 'Question', 'Example'],
          rows: [
            ['Impact', 'What breaks, and how badly?', 'A card is charged twice'],
            ['Trigger', 'What event makes it happen?', 'A late reply from the provider'],
            ['Blast radius', 'Which users, data, and services does it reach?', 'Every customer who pays'],
          ],
        },
        {
          kind: 'ask',
          question: 'A fix of one line can close a blocker. Why is the size of the fix not part of severity?',
          answer: 'Severity describes the effect in production. An `UPDATE accounts SET status = \'closed\'` with no `WHERE` clause closes every account. The fix is one line, but the impact is total. Size of fix helps you plan, not classify.',
        },
      ],
    },
    {
      id: '00.2.s2',
      heading: 'The three classes',
      blocks: [
        {
          kind: 'p',
          text: 'Use three classes. Ask the questions in order, and stop at the first answer that is yes. Normal triggers include a retry, a deploy, a restart, peak traffic, a slow dependency, and two concurrent requests.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Can it lose or corrupt data, expose data or secrets, make a money error, or cause an outage, with a normal trigger? Then it is a {{term:blocker}}.',
            'Can it change production behavior in any other harmful way? Examples are wrong results, degraded service, or serious harm with only a rare trigger. Then it is a {{term:major-defect|major defect}}.',
            'Does it leave production behavior unchanged? Then it is a {{term:minor-defect|minor defect}}.',
          ],
        },
        {
          kind: 'table',
          head: ['Class', 'Merge decision', 'Examples'],
          rows: [
            ['Blocker', 'Do not merge until fixed', 'Duplicate charge on retry; lost update on stock; secret in logs'],
            ['Major', 'Fix before release, or the lead accepts the risk in writing with an owner and a date', 'Slow export for one large tenant; wrong sort order in an internal report'],
            ['Minor', 'Fix when cheap; never blocks', 'Poor name; old comment; small duplication'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'When you cannot choose between two classes, use the higher one. Then ask for the evidence that can lower it. A guess in the low direction is the one that ships a defect.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Defect severity is not incident severity. Levels such as SEV1 describe a live incident. Lessons 25.8 and 32.1 teach them.',
        },
      ],
    },
    {
      id: '00.2.s3',
      heading: 'Blast radius reaches past the change',
      blocks: [
        {
          kind: 'p',
          text: 'The blast radius often includes services that did not change. Shared resources carry the defect to them: a database, a {{term:connection-pool}}, a queue, a cache, or the {{term:rate-limit|rate limit}} of a vendor. In review, ask which shared resource the changed code uses.',
        },
        {
          kind: 'diagram',
          diagramId: 'd00-blast-radius',
          caption: 'Step through the diagram. Only orders-api changed.',
        },
        {
          kind: 'ask',
          question: 'Why does a defect in orders-api cause timeouts in billing-svc?',
          answer: 'PgBouncer keeps one pool for each database and user pair. All three services connect with the same user, so they share one pool of 20 server connections. The slow, repeated queries of orders-api hold all 20, and billing-svc waits for a connection that does not come free in time.',
        },
      ],
    },
    {
      id: '00.2.s4',
      heading: 'The defect report',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:defect-report}} turns a finding into work that someone can do and check. Write one defect per report, so that the team can fix, test, and close each one alone. Give the impact as a number when you can.',
        },
        {
          kind: 'table',
          head: ['Field', 'Content'],
          rows: [
            ['Severity', 'Blocker, major, or minor, with the reason in a few words'],
            ['Location', 'File and line, or document and section'],
            ['Trigger', 'The event that makes the defect happen'],
            ['Impact', 'What breaks, for whom, how often or how much'],
            ['Evidence', 'The line, the query plan, the test, or the calculation that proves it'],
            ['Fix', 'The change that removes the cause'],
            ['Verify', 'The test or measurement that fails before the fix and passes after it'],
          ],
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'defect report: orders-api PR #219',
            language: 'markdown',
            lines: [
              '## D2  BLOCKER  Unbounded query holds shared DB connections',
              '- Location: orders/list.ts:18  SELECT * FROM orders WHERE customer_id = $1',
              '- Trigger:  any call for a large customer. The largest has 3.1 million orders.',
              '- Impact:   each call holds a connection for about 40 s. Twenty calls fill the',
              '            shared PgBouncer pool. inventory-svc and billing-svc then time out.',
              '- Evidence: EXPLAIN ANALYZE on a production copy: 41,870 ms, rows=3104552.',
              '- Fix:      keyset pagination, index on (customer_id, id):',
              '            WHERE customer_id = $1 AND id < $2 ORDER BY id DESC LIMIT 100.',
              "            Also limit each query: SET LOCAL statement_timeout = '5s'.",
              '- Verify:   test with 3 million rows: at most 100 rows, p99 < 200 ms.',
            ],
          },
        },
      ],
    },
    {
      id: '00.2.s5',
      heading: 'Write a fix that removes the cause',
      blocks: [
        {
          kind: 'p',
          text: 'Agents often fix a symptom. They catch and ignore the error, increase the timeout, or add more retries. The error disappears from the logs, but the cause stays. A strong fix names the cause and a test that fails before the fix.',
        },
        {
          kind: 'table',
          head: ['Defect', 'Weak fix (hides the symptom)', 'Strong fix (removes the cause)'],
          rows: [
            ['Duplicate charge on {{term:retry}}', 'Retry only once', 'One {{term:idempotency-key|idempotency key}} per charge, sent on every retry'],
            ['{{term:timeout|Timeout}} to a slow dependency', 'Increase the timeout to 30 s', 'Short timeout, fallback, and a limit on concurrent calls'],
            ['Connection leak', 'Increase the pool size', 'Release the connection in `finally`'],
            ['Lost update on stock', 'A lock in process memory (one replica only)', 'One atomic conditional `UPDATE`'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A fix that catches an error and continues can hide data loss. Check that each catch block returns an error, retries safely, or records the failure for later work.',
        },
        {
          kind: 'ask',
          question: 'Why is "increase the timeout from 2 s to 30 s" a weak fix for a timeout defect?',
          answer: 'The dependency is still slow. Each waiting request now holds a connection and memory up to 15 times longer. Under load, the service fills its pools and fails for all callers, not only for this dependency.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify a defect and write the report',
    problem: [
      {
        kind: 'p',
        text: 'checkout makes an average of 10 charges per second. In about 0.1% of calls, PayCo completes the charge but replies after more than 5 s. Classify the defect in this agent code and write the report.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'payments/charge.ts (agent output, PR #507)',
          language: 'ts',
          lines: [
            "import { payco } from './payco-client';",
            "import { withRetry } from '../lib/retry';",
            '',
            'export async function chargeOrder(order: Order): Promise<Charge> {',
            '  return withRetry(',
            '    () =>',
            '      payco.charges.create(',
            "        { amount: order.totalCents, currency: 'eur', source: order.paymentToken },",
            '        { timeoutMs: 5_000 },',
            '      ),',
            "    { attempts: 3, backoffMs: 200, retryOn: ['ETIMEDOUT', '5xx'] },",
            '  );',
            '}',
          ],
        },
      },
    ],
    steps: [
      {
        text: '**Location and finding.** Lines 5 to 11: `withRetry` calls `charges.create` up to 3 times. No attempt sends an idempotency key.',
        fade: 0,
      },
      {
        text: '**Trigger.** PayCo completes the charge but replies after the 5 s timeout. `ETIMEDOUT` is in `retryOn`, so the code charges again. A late reply is a normal event, not a rare one.',
        fade: 0,
      },
      {
        text: '**Impact.** 10 × 86,400 = 864,000 charges per day. 0.1% of them are late, so about 864 customers per day pay at least twice.',
        fade: 1,
      },
      {
        text: '**Class.** The blast radius is every paying customer. A money error with a normal trigger is a blocker.',
        fade: 1,
      },
      {
        text: '**Fix.** Create one idempotency key per charge before the first attempt, for example from `order.id`. Send the same key on every retry, so PayCo returns the first charge. The retries are then safe.',
        fade: 2,
      },
      {
        text: '**Verify.** Use a fake PayCo that stores charges by idempotency key and replies after 6 s. Assert one charge and one paid order after all retries.',
        fade: 2,
      },
    ],
    result:
      'Report: BLOCKER at payments/charge.ts lines 5 to 11. Trigger: a late reply. Impact: about 864 duplicate charges per day. Fix: one idempotency key per charge, sent on every retry. Verify: a delayed fake provider gives one charge.',
  },
  failureModes: [
    {
      title: 'Severity inflation',
      symptom:
        'The reviewer marks most findings as blockers. The team stops reading the labels, and a real blocker merges with the rest.',
      signals:
        'Review data for one quarter: 70% of findings are marked blocker, and 45% close as "won\'t fix". The median time from review to merge goes from 1 day to 4 days.',
      fix: 'Use the three ordered questions. Mark a blocker only with a stated money, data, security, or outage effect and a normal trigger. Lesson 00.4 adds the proof each blocker needs.',
    },
    {
      title: 'Severity set by the size of the fix',
      symptom:
        'A one-line defect is marked as a nit because the fix is small. It merges, and an incident follows two weeks later.',
      signals:
        'The review thread says `nit: add idempotency key?`. Later, `payco_charges_total` is 0.1% higher than `orders_paid_total`, and refund tickets increase each day.',
      fix: 'Classify by impact, trigger, and blast radius first. Write the effort in a separate note when it helps the release plan.',
    },
    {
      title: 'A report with no impact or cause',
      symptom:
        'The report says "charge errors in logs". The agent wraps the call in a catch block that logs a warning. The error rate falls to zero, but orders stay unpaid.',
      signals:
        'Logs show `WARN charge failed, continuing err=ETIMEDOUT order=ord_9921` about 40 times per minute. The 5xx rate is 0%, but the gauge `orders_pending_payment` increases every hour.',
      fix: 'Write the trigger, the impact, and a cause-level fix in the report. Add a verify step that fails when the error is hidden.',
    },
  ],
  drill: {
    id: '00.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Find the defects in this agent handler. For each defect, decide the class before you read the feedback. The pool is a node-postgres `Pool` with `max: 10` and default timeouts.',
    artifact: {
      title: 'inventory/reserve.ts (agent output, PR #482)',
      language: 'ts',
      lines: [
        "import type { Request, Response } from 'express';",
        "import { pool } from '../db'; // pg Pool, max: 10",
        '',
        'const MAX_QTY = 50;',
        '',
        'export async function reserve(req: Request, res: Response) {',
        '  const { sku, qty } = req.body as { sku: string; qty: number };',
        '  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {',
        "    return res.status(400).json({ error: 'invalid qty' });",
        '  }',
        '',
        '  const client = await pool.connect();',
        '  const { rows } = await client.query(',
        "    'SELECT available FROM stock WHERE sku = $1',",
        '    [sku],',
        '  );',
        '  if (rows.length === 0) {',
        '    client.release();',
        "    return res.status(404).json({ error: 'unknown sku' });",
        '  }',
        '  if (rows[0].available < qty) {',
        "    return res.status(409).json({ error: 'not enough stock' });",
        '  }',
        '  await client.query(',
        "    'UPDATE stock SET available = $1 WHERE sku = $2',",
        '    [rows[0].available - qty, sku],',
        '  );',
        '  client.release();',
        '  return res.status(201).json({ sku, qty });',
        '}',
      ],
    },
    defects: [
      {
        lines: [14, 24, 25, 26],
        title: 'Blocker: lost update when two requests reserve at the same time',
        why: 'This is a {{term:race-condition}}. Two requests read `available = 3`, and each writes `3 - qty`. Both succeed, so the shop sells stock it does not have. Concurrent requests are a normal trigger in a sale.',
        fix: 'Use one atomic statement: `UPDATE stock SET available = available - $1 WHERE sku = $2 AND available >= $1 RETURNING available`. Zero rows returned means not enough stock.',
      },
      {
        lines: [21, 22],
        title: 'Blocker: the 409 path never releases the connection',
        why: 'Each "not enough stock" reply keeps one pool connection forever. After 10 such replies, `pool.connect()` waits with no timeout, and every request hangs. A sold-out item in a sale triggers this in minutes.',
        fix: 'Put the work in `try` and call `client.release()` in `finally`. This also covers a query that throws. Set `connectionTimeoutMillis` so a full pool fails fast.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'This is correct. It rejects non-integer, zero, negative, and too-large quantities before the handler takes a connection.',
      },
      {
        lines: [18],
        why: 'This is correct. The 404 path releases the connection before it returns. Compare it with the 409 path, which does not.',
      },
    ],
    explanation:
      'Both defects are blockers. Each has a normal trigger in a sale: concurrent requests and sold-out items. One corrupts stock data, and the other stops the whole service.',
  },
  retrieval: [
    {
      id: '00.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'b'],
      justify: true,
      prompt:
        'The release is in 1 hour. You found a major defect: the admin export has no pagination. For the largest tenant it takes 90 s and times out. Four staff users run it once a week and can export by date range. The fix takes one day. What do you decide?',
      options: [
        {
          id: 'a',
          text: 'Block the release until the fix is in.',
          correct: false,
          why: 'The trigger is rare, the blast radius is four internal users, and a safe workaround exists. Blocking delays every other change in the release for a defect with limited harm.',
        },
        {
          id: 'b',
          text: 'Ship. Record the risk in writing, with an owner, a fix date, and the workaround sent to the four users.',
          correct: true,
          why: 'This is the major-defect rule. The lead accepts a limited, known risk in writing, and the owner and the date make sure the fix happens.',
        },
        {
          id: 'c',
          text: 'Ship, and fix the export when the team has time.',
          correct: false,
          why: 'A risk with no owner and no date usually stays in production. The next change to the export can also make the defect worse with nobody watching.',
        },
        {
          id: 'd',
          text: 'Change the class to minor so the release can go ahead.',
          correct: false,
          why: 'The export fails for a real user, so production behavior changes. Lowering the class to fit the schedule hides the risk from everyone who reads the report later.',
        },
      ],
      explanation:
        'A major defect does not block by default. The lead makes an explicit, written decision: fix now, or accept the risk with an owner and a date.',
    },
    {
      id: '00.2.r2',
      type: 'match',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Match each defect to its severity class.',
      pairs: [
        { id: 'a', left: 'Two concurrent requests can both reserve the last item in stock.', right: 'Blocker' },
        {
          id: 'b',
          left: 'The monthly export for the largest tenant times out. Four staff users run it, and they can export by date range.',
          right: 'Major',
        },
        { id: 'c', left: 'A variable is named `data2`, and a comment describes old behavior.', right: 'Minor' },
      ],
      explanation:
        'The race corrupts stock data with a normal trigger. The export fails, but with a small blast radius and a workaround. The name and the comment do not change production behavior.',
    },
    {
      id: '00.2.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd00-blast-radius',
      prompt:
        'In the diagram, orders-api ships a query with no `LIMIT`. Match each element to its role in the blast radius.',
      pairs: [
        { id: 'a', left: 'orders-api', right: 'Changed service that contains the defect' },
        { id: 'b', left: 'PgBouncer', right: 'Shared resource that the defect exhausts' },
        { id: 'c', left: 'billing-svc', right: 'Unchanged service inside the blast radius' },
        { id: 'd', left: 'API clients', right: 'Source of the retries that add load' },
      ],
      explanation:
        'The defect starts in orders-api, but the shared pool carries it to services that did not change. Client retries make it worse. A review asks which shared resource the changed code uses.',
    },
    {
      id: '00.2.r4',
      type: 'written',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Write a defect report for this agent handler. User ids are sequential integers, and the service has 2 million users. Give severity, location, trigger, impact, fix, and verify.',
      artifact: {
        title: 'users/get.ts (agent output)',
        language: 'ts',
        lines: [
          "router.get('/users/:id', requireLogin, async (req, res) => {",
          '  const user = await db.oneOrNone(',
          "    'SELECT id, email, name, address FROM users WHERE id = $1',",
          '    [req.params.id],',
          '  );',
          '  if (!user) return res.status(404).end();',
          '  res.json(user);',
          '});',
        ],
      },
      modelAnswer: [
        'Severity: BLOCKER. It is a data exposure with a normal trigger.',
        'Location: users/get.ts lines 1 to 4. The query uses the id from the path and never checks who asks.',
        'Trigger and impact: any logged-in user requests another id. Because ids are sequential, one script can read the email and address of all 2 million users.',
        'Fix: allow the read only when `req.params.id` equals `req.user.id` or the caller has an admin role. Otherwise return 404.',
        'Verify: a test where user A requests user B gets 404, and user A requests user A gets 200.',
      ],
      rubric: [
        { id: 'sev', text: 'Classifies it as a blocker, with data exposure as the reason.' },
        { id: 'loc', text: 'Gives the file and the lines of the query.' },
        { id: 'trig', text: 'States the trigger: a logged-in user requests an id that is not their own.' },
        { id: 'imp', text: 'States the impact: all users can be read, because ids are sequential.' },
        { id: 'fix', text: 'Gives a cause-level fix: an ownership or role check on the server.' },
        { id: 'ver', text: 'Gives a test for user A reading user B.' },
      ],
      passCount: 4,
      explanation:
        'Login proves who the caller is, not what the caller can read. The report must name the missing ownership check and give a test that proves the fix.',
    },
    {
      id: '00.2.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'A service times out when it calls a slow tax service. The agent fixes it by changing the timeout from 2 s to 30 s. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'The fix is good. Fewer calls fail, so users see fewer errors.',
          correct: false,
          why: 'Fewer errors appear only while load is low. Each slow call holds resources 15 times longer, so under load the whole service fails.',
        },
        {
          id: 'b',
          text: 'The fix hides the symptom. Each waiting request now holds a connection and memory up to 15 times longer, so the service fills its pools under load.',
          correct: true,
          why: 'The cause is the slow dependency. A strong fix keeps a short timeout and adds a fallback and a limit on concurrent calls.',
        },
        {
          id: 'c',
          text: 'The fix is good if the agent also adds 3 retries.',
          correct: false,
          why: 'Retries add more load to a dependency that is already slow. With a 30 s timeout, one request can wait for more than 90 s.',
        },
        {
          id: 'd',
          text: 'The timeout value does not matter, because Node.js handles many requests at once.',
          correct: false,
          why: 'Concurrency does not remove limits. Each waiting request still holds a socket, memory, and often a pooled connection.',
        },
      ],
      explanation:
        'A longer timeout moves the failure from one call to the whole service. Report the cause, and ask for a fix that fails fast and limits the damage.',
    },
    {
      id: '00.2.r6',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['b'],
      prompt:
        'A service runs 6 pods. Each pod has a database pool with a maximum of 10 connections. The service gets 30 requests per second, spread evenly. 2% of requests never release their connection. How many seconds pass until every pool is full?',
      unit: 's',
      answer: 100,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'Requests per pod: 30 / 6 = 5 per second.',
        'Leaks per pod: 5 × 0.02 = 0.1 connections per second.',
        'Time to fill one pool: 10 / 0.1 = 100 s. All pods fill at about the same time.',
      ],
      explanation:
        'A small leak rate causes a full outage in under 2 minutes. This number turns a "small" leak into a clear blocker in the report.',
    },
  ],
  checklist: [
    'Classify each finding by impact, trigger, and blast radius, not by the size of the fix.',
    'Mark as blocker any data loss, data exposure, money error, or outage with a normal trigger.',
    'Give each report a location, a trigger, an impact with a number, a fix, and a verify step.',
    'Check that each fix removes the cause and has a test that fails before the fix.',
    'Reject fixes that hide the symptom: ignored errors, longer timeouts, more retries, bigger pools.',
    'Send blockers first, with one defect per report.',
  ],
  glossary: [
    'severity',
    'defect-trigger',
    'blast-radius',
    'blocker',
    'major-defect',
    'minor-defect',
    'defect-report',
    'race-condition',
    'connection-pool',
  ],
};
