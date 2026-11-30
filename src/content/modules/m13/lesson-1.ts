import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'background-job',
    term: 'Background job',
    definition:
      'A unit of work that a service records now and a separate worker runs later, outside the request path. The client does not wait for its result.',
    aws: 'Amazon SQS message processed by a worker; AWS Batch job',
    gcp: 'Cloud Tasks task',
    azure: 'Azure Queue Storage message; Service Bus message',
  },
  {
    id: 'job-queue',
    term: 'Job queue',
    definition:
      'A store of jobs that wait for a worker. It can be a broker queue such as SQS, or a table in the application database that workers claim rows from.',
    aws: 'Amazon SQS',
    gcp: 'Cloud Tasks',
    azure: 'Azure Queue Storage; Service Bus queues',
  },
  {
    id: 'job-worker',
    term: 'Worker (job worker)',
    definition:
      'A process that claims jobs from a job queue, runs them, and records the result. It runs apart from the processes that serve requests, so a slow job does not hold a request.',
  },
  {
    id: 'job-payload',
    term: 'Job payload',
    definition:
      'The data stored with a job. A good payload holds ids and a schema version. It does not hold copies of rows, secrets, or personal data.',
  },
  {
    id: 'job-status',
    term: 'Job status',
    definition:
      'The lifecycle state of a job: queued, running, succeeded, retry-wait, or dead. Workers change it, and dashboards and alerts read it.',
  },
  {
    id: 'worker-concurrency',
    term: 'Worker concurrency',
    definition:
      'The number of jobs that the workers run at the same time. Size it from Little’s Law: job rate times job duration, plus headroom.',
  },
  {
    id: 'transactional-enqueue',
    term: 'Transactional enqueue',
    definition:
      'An enqueue that commits in the same database transaction as the business write, for example a row in a job table. The job exists only if the write exists.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-1-request-vs-job',
    title: 'Request path and job path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'mobile app', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'signup API', sub: 'budget 2 s', col: 1, row: 0 },
      { id: 'crm', kind: 'external', label: 'CRM API', sub: 'p99 9 s today', col: 2, row: 0 },
      { id: 'mail', kind: 'external', label: 'Email provider', col: 3, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'users + jobs', col: 1, row: 1 },
      { id: 'wk', kind: 'process', label: 'worker', sub: 'job path', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-req', from: 'cl', to: 'api', kind: 'sync', label: 'POST /signup' },
      { id: 'e-inline', from: 'api', to: 'crm', kind: 'sync', label: 'inline' },
      { id: 'e-write', from: 'api', to: 'pg', kind: 'sync', label: 'user + job row' },
      { id: 'e-claim', from: 'pg', to: 'wk', kind: 'async', label: 'claim job' },
      { id: 'e-later', from: 'wk', to: 'crm', kind: 'sync', label: 'later', labelSide: 'b' },
      { id: 'e-mail', from: 'wk', to: 'mail', kind: 'sync', label: 'later' },
    ],
    steps: [
      {
        caption: 'Old design: the handler calls the CRM inline. The CRM takes 9 s, so the signup request takes 9 s.',
        active: ['cl', 'api', 'crm', 'e-req', 'e-inline'],
        failed: ['crm'],
        packet: 'e-inline',
      },
      {
        caption: 'New design: the handler writes the user and a job row in one transaction, then returns.',
        active: ['cl', 'api', 'pg', 'e-req', 'e-write'],
        packet: 'e-write',
      },
      {
        caption: 'A worker claims the job. The client already has its response.',
        active: ['pg', 'wk', 'e-claim'],
        packet: 'e-claim',
      },
      {
        caption: 'The worker calls the CRM and the email provider. A slow CRM now delays only the job, and the job can retry.',
        active: ['wk', 'crm', 'mail', 'e-later', 'e-mail'],
        packet: 'e-later',
      },
    ],
  },
  {
    id: 'd13-1-job-lifecycle',
    title: 'Job lifecycle',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'note', label: 'queued', sub: 'run_at <= now()', col: 0, row: 0 },
      { id: 'r', kind: 'note', label: 'running', sub: 'attempt += 1', col: 1, row: 0 },
      { id: 's', kind: 'note', label: 'succeeded', col: 2, row: 0 },
      { id: 'w', kind: 'note', label: 'retry-wait', sub: 'run_at = backoff', col: 1, row: 1 },
      { id: 'd', kind: 'note', label: 'dead', sub: 'alert + replay', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l-claim', from: 'q', to: 'r', kind: 'link', label: 'claim' },
      { id: 'l-ok', from: 'r', to: 's', kind: 'link', label: 'ok' },
      { id: 'l-err', from: 'r', to: 'w', kind: 'link', label: 'error' },
      { id: 'l-due', from: 'w', to: 'q', kind: 'link', label: 'run_at due' },
      { id: 'l-dead', from: 'r', to: 'd', kind: 'link', label: 'limit hit' },
    ],
  },
  {
    id: 'd13-1-lifecycle-markers',
    title: 'Job lifecycle with hidden names',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'note', label: 'State A', col: 0, row: 0 },
      { id: 'b', kind: 'note', label: 'State B', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: 'State C', col: 2, row: 0 },
      { id: 'd', kind: 'note', label: 'State D', col: 1, row: 1 },
      { id: 'e', kind: 'note', label: 'State E', col: 2, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'a', to: 'b', kind: 'link', label: 'claim' },
      { id: 'm2', from: 'b', to: 'c', kind: 'link', label: 'ok' },
      { id: 'm3', from: 'b', to: 'd', kind: 'link', label: 'error' },
      { id: 'm4', from: 'd', to: 'a', kind: 'link', label: 'time due' },
      { id: 'm5', from: 'b', to: 'e', kind: 'link', label: 'limit hit' },
    ],
  },
  {
    id: 'd13-1-enqueue-order',
    title: 'Enqueue before commit',
    cols: 2,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'signup API', col: 0, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'users', col: 1, row: 0 },
      { id: 'q', kind: 'queue', label: 'SQS queue', sub: 'welcome jobs', col: 0, row: 1 },
      { id: 'wk', kind: 'process', label: 'worker', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e-tx', from: 'api', to: 'pg', kind: 'sync', label: 'INSERT, COMMIT' },
      { id: 'e-send', from: 'api', to: 'q', kind: 'async', label: 'send job' },
      { id: 'e-recv', from: 'q', to: 'wk', kind: 'async', label: 'receive' },
      { id: 'e-read', from: 'wk', to: 'pg', kind: 'sync', label: 'SELECT user' },
    ],
    steps: [
      {
        caption: 'The handler runs `BEGIN` and inserts user 812. Only this transaction can see the row.',
        active: ['api', 'pg', 'e-tx'],
        packet: 'e-tx',
      },
      {
        caption: 'The handler sends the job to SQS before `COMMIT`. The message is visible to workers at once.',
        active: ['api', 'q', 'e-send'],
        packet: 'e-send',
      },
      {
        caption: 'A worker receives the job within a few milliseconds.',
        active: ['q', 'wk', 'e-recv'],
        packet: 'e-recv',
      },
      {
        caption: 'The worker reads user 812 and gets 0 rows. It logs `user 812 not found` and fails the attempt.',
        active: ['wk', 'pg', 'e-read'],
        failed: ['e-read'],
        packet: 'e-read',
      },
      {
        caption: 'The handler commits. The row is visible now, but the job already failed. If the transaction rolls back instead, the job points to a row that never existed.',
        active: ['api', 'pg', 'e-tx'],
        packet: 'e-tx',
      },
    ],
  },
  {
    id: 'd13-1-worker-capacity',
    title: 'Worker slots and the database pool',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'q', kind: 'queue', label: 'job queue', sub: '30 jobs/s', col: 0, row: 1 },
      { id: 'w1', kind: 'process', label: 'worker pod 1', sub: '20 slots', col: 1, row: 0 },
      { id: 'w2', kind: 'process', label: 'worker pod 2', sub: '20 slots', col: 1, row: 1 },
      { id: 'w3', kind: 'process', label: 'worker pod 3', sub: '20 slots', col: 1, row: 2 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'max 100 conns', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'q', to: 'w1', kind: 'async' },
      { id: 'c2', from: 'q', to: 'w2', kind: 'async' },
      { id: 'c3', from: 'q', to: 'w3', kind: 'async' },
      { id: 'p1', from: 'w1', to: 'pg', kind: 'sync', label: 'pool 20' },
      { id: 'p2', from: 'w2', to: 'pg', kind: 'sync', label: 'pool 20' },
      { id: 'p3', from: 'w3', to: 'pg', kind: 'sync', label: 'pool 20' },
    ],
  },
  {
    id: 'd13-1-queue-isolation',
    title: 'One shared queue or one queue per job class',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'sq', kind: 'queue', label: 'shared queue', sub: 'all job types', col: 0, row: 0 },
      { id: 'sw', kind: 'process', label: 'workers', sub: '40 of 40 busy', col: 1, row: 0 },
      { id: 'sn', kind: 'note', label: 'reset waits', sub: '20 min', col: 2, row: 0 },
      { id: 'eq', kind: 'queue', label: 'email queue', col: 0, row: 1 },
      { id: 'ew', kind: 'process', label: 'email workers', sub: 'cap 10', col: 1, row: 1 },
      { id: 'rq', kind: 'queue', label: 'reports queue', col: 0, row: 2 },
      { id: 'rw', kind: 'process', label: 'report workers', sub: 'cap 30', col: 1, row: 2 },
    ],
    edges: [
      { id: 'i1', from: 'sq', to: 'sw', kind: 'async', label: 'reports first' },
      { id: 'i2', from: 'eq', to: 'ew', kind: 'async' },
      { id: 'i3', from: 'rq', to: 'rw', kind: 'async' },
    ],
    groups: [
      { id: 'g-before', label: 'before', col: 0, row: 0, w: 3, h: 1 },
      { id: 'g-after', label: 'after', col: 0, row: 1, w: 2, h: 2 },
    ],
    failures: ['i1'],
  },
];

export const lesson: Lesson = {
  id: '13.1',
  title: 'Job queues and workers',
  minutes: 20,
  objectives: [
    'Identify which work must move to a background job, and why.',
    'Calculate the worker concurrency for a job type from its rate and duration, and check the database pool against it.',
    'Find an enqueue that can run before the business write commits, and select a transactional enqueue or an outbox.',
  ],
  pretest: [
    {
      id: '13.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`POST /signup` inserts the user row, commits, and then calls a CRM API inline. The CRM slows from 150 ms to 9 s. The client timeout is 5 s. What do clients see?',
      options: [
        {
          id: 'a',
          text: 'Signups time out at 5 s, but the user rows exist. A client retry gets "email already registered".',
          correct: true,
          why: 'The commit happens before the slow call. The client gives up at 5 s and never sees the success, so its retry hits the unique email constraint.',
        },
        {
          id: 'b',
          text: 'Signups are slow but succeed, because the server waits for the CRM.',
          correct: false,
          why: 'The server can wait, but the client stops at 5 s. The client sees a timeout, not a slow success.',
        },
        {
          id: 'c',
          text: 'The signup transaction rolls back, so the client can retry safely.',
          correct: false,
          why: 'The commit ran before the CRM call. A later failure does not undo a committed row.',
        },
        {
          id: 'd',
          text: 'Nothing changes for clients, because the CRM call runs after the response.',
          correct: false,
          why: 'An inline `await` runs before the response. Only a background job moves the call out of the request path.',
        },
      ],
      explanation:
        'An inline call to a slow dependency puts its latency into the request. The work that the client does not need belongs in a background job.',
    },
    {
      id: '13.1.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt: 'A checkout handler does four things. Which one must stay in the request path?',
      options: [
        {
          id: 'a',
          text: 'The card charge, because the response must tell the client if the payment succeeded.',
          correct: true,
          why: 'The client needs this result to show the next step. Work whose result is in the response stays inline, with a timeout.',
        },
        {
          id: 'b',
          text: 'The receipt email.',
          correct: false,
          why: 'The client does not need the email result in the response. The email provider can be slow, and the job can retry it for minutes.',
        },
        {
          id: 'c',
          text: 'The search index update.',
          correct: false,
          why: 'A search index is eventually consistent by design. A job can update it a few seconds later.',
        },
        {
          id: 'd',
          text: 'The invoice PDF render.',
          correct: false,
          why: 'Rendering a PDF is CPU-heavy and slow. In Node.js it can block the event loop for every other request in the process.',
        },
      ],
      explanation: 'Keep work inline only when the response depends on its result. Move the rest to jobs.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`POST /signup` writes the user row, then calls the email provider and the CRM inline. During a CRM incident, CRM calls take 9 s. The signup p99 rises from 180 ms to 9.4 s.',
    },
    {
      kind: 'p',
      text: 'Of all signups, 18% return 504 from the gateway, but the user rows are committed. Clients retry and get "email already registered". Support gets 600 tickets in two hours. You must decide what moves out of the request, and review the agent change that does it.',
    },
  ],
  segments: [
    {
      id: '13.1.s1',
      heading: 'Request path or job path',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:background-job|background job}} records work now and runs it later in a separate process. The request returns without its result. A {{term:job-worker|worker}} takes the job from a {{term:job-queue|job queue}} and runs it.',
        },
        {
          kind: 'list',
          items: [
            'Move work to a job when it can exceed the request {{term:latency-budget|latency budget}}.',
            'Move work to a job when it calls a slow or unreliable external system.',
            'Move work to a job when the client does not need its result in the response.',
            'Move work to a job when it is {{term:cpu-bound|CPU-bound}} and blocks the event loop, such as a PDF render.',
            'Move work to a job when it needs retries over minutes or hours.',
            'Keep work inline when the response depends on it, such as the result of a card charge.',
          ],
        },
        { kind: 'diagram', diagramId: 'd13-1-request-vs-job', caption: 'Step through the inline design and the job design.' },
        {
          kind: 'ask',
          question: 'The CRM is down for 30 minutes. What happens to signups in each design?',
          answer:
            'Inline: every signup waits for the CRM timeout, and many fail. Job design: signups stay at about 180 ms. The CRM jobs fail and retry, and they finish after the CRM recovers.',
        },
      ],
    },
    {
      id: '13.1.s2',
      heading: 'Job anatomy and lifecycle',
      blocks: [
        {
          kind: 'p',
          text: 'A job record has an id, a type, a {{term:job-payload|payload}}, an attempt count, a `run_at` time, and a {{term:job-status|status}}. The worker changes the status at each step. Dashboards and alerts read it.',
        },
        { kind: 'diagram', diagramId: 'd13-1-job-lifecycle', caption: 'A failed attempt waits, then runs again. After the attempt limit, the job is dead.' },
        {
          kind: 'p',
          text: 'The payload holds ids and a schema version, not copies of data. A copy goes stale when the row changes. A large copy can exceed the queue message size limit. A copy also puts personal data or secrets into the queue, its logs, and its dashboard.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Job dashboards, dead-letter tools, and queue consoles show payloads to many people. A secret or token in a payload is exposed to everyone with that access.',
        },
      ],
    },
    {
      id: '13.1.s3',
      heading: 'Enqueue and commit',
      blocks: [
        {
          kind: 'p',
          text: 'A row is visible to other sessions only after `COMMIT`. If the handler enqueues before `COMMIT`, a worker can read the job before the row exists for it. If the transaction rolls back, the job points to a row that never existed.',
        },
        { kind: 'diagram', diagramId: 'd13-1-enqueue-order', caption: 'Step through the race between the commit and the worker.' },
        {
          kind: 'p',
          text: 'A send after `COMMIT` has the opposite problem. A crash between the commit and the send loses the job with no error. Two designs close both gaps:',
        },
        {
          kind: 'list',
          items: [
            '{{term:transactional-enqueue|Transactional enqueue}}: insert the job row into a job table in the same transaction. Workers claim rows from that table.',
            '{{term:transactional-outbox|Outbox}} (lesson 12.7): insert an outbox row in the same transaction. A relay sends it to the broker after the commit.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does the defect "worker reads before commit" appear more often when the database is slow?',
          answer:
            'The window between the send and the commit is the time of the rest of the transaction. Slow writes make the window longer. The worker receives the message in milliseconds, so more jobs fall into the window.',
        },
      ],
    },
    {
      id: '13.1.s4',
      heading: 'Worker capacity',
      blocks: [
        {
          kind: 'p',
          text: 'Use {{term:littles-law|Little’s Law}} for {{term:worker-concurrency|worker concurrency}}: jobs in progress = job rate × job duration. For 30 jobs per second at 1.2 s each, 36 jobs run at the same time on average.',
        },
        {
          kind: 'p',
          text: 'Keep worker utilization at or below about 70%. Lesson 24.3 explains the queueing reason. So 36 ÷ 0.7 = 52 slots or more. Three pods with 20 slots each give 60 slots.',
        },
        { kind: 'diagram', diagramId: 'd13-1-worker-capacity', caption: 'Each slot that uses the database needs a pool connection.' },
        {
          kind: 'p',
          text: 'Each slot that holds a database connection needs a slot in the {{term:connection-pool|connection pool}}. Three pods with a pool of 20 use 60 of the 100 server connections. Check that the API pods fit in the other 40.',
        },
      ],
    },
    {
      id: '13.1.s5',
      heading: 'Separate queues by job class',
      blocks: [
        {
          kind: 'p',
          text: 'In one shared queue, one slow job type can fill all worker slots. Fast, important jobs then wait behind it. This is {{term:head-of-line-blocking|head-of-line blocking}}. Give each job class its own queue and its own concurrency cap.',
        },
        { kind: 'diagram', diagramId: 'd13-1-queue-isolation', caption: 'Report jobs fill the shared pool. Separate pools keep email jobs moving.' },
        {
          kind: 'ask',
          question: 'Total throughput is normal, but password-reset emails arrive 20 minutes late. Which metric shows the cause?',
          answer:
            'The age of the oldest queued job per job type, and the busy slots per job type. Throughput hides the problem, because the workers are busy with long report jobs.',
        },
      ],
    },
  ],
  worked: {
    title: 'Split an inline checkout into inline work and jobs',
    problem: [
      {
        kind: 'p',
        text: 'An agent checkout handler does five things inline. It writes the order, charges the card, sends the receipt email, updates the search index, and renders an invoice PDF. The PDF job takes 3 s, and checkout peaks at 8 orders per second. Decide what moves to jobs.',
      },
    ],
    steps: [
      { text: 'Mark the results that the response needs: the order id and the charge result.', fade: 0 },
      { text: 'Keep the order write and the card charge inline. The charge has a timeout and an idempotency key.', fade: 0 },
      {
        text: 'Move the email, the search index update, and the PDF render to jobs. Each payload holds `orderId` and a version, not the order data.',
        fade: 1,
      },
      { text: 'Insert the three job rows in the order transaction, so a job exists only if the order commits.', fade: 0 },
      { text: 'Size the PDF workers: 8 jobs/s × 3 s = 24 in progress. At 70% utilization, give 24 ÷ 0.7 = 35 slots.', fade: 1 },
      {
        text: 'Write the decision: reject "all inline", because the PDF render and the email provider add seconds to the checkout p99 and block the event loop.',
        fade: 2,
      },
    ],
    result:
      'The response holds the order id and the charge result. Three jobs commit with the order. The PDF job class gets its own queue with 35 slots.',
  },
  failureModes: [
    {
      title: 'Job runs before commit',
      symptom: 'Some welcome emails fail on the first attempt and succeed on the second.',
      signals:
        'Worker logs show `job=welcome user_id=812 attempt=1 error="user 812 not found"`, then success on attempt 2. The error rate rises when database write latency rises.',
      fix: 'Insert the job row in the same transaction, or write an outbox row that a relay sends after the commit.',
    },
    {
      title: 'Stale payload',
      symptom: 'Users change their email address, but some emails go to the old address.',
      signals:
        'The job payload holds the full user object. Its `updated_at` is older than the `updated_at` of the current row.',
      fix: 'Put the user id in the payload. The worker reads the current row when it runs.',
    },
    {
      title: 'Shared queue starvation',
      symptom: 'Password-reset emails arrive 20 minutes late, but total job throughput is normal.',
      signals:
        'The oldest-job age for `password_reset` rises to 20 min. Busy slots by job type show `reports` jobs in all 40 slots.',
      fix: 'Give each job class its own queue and a concurrency cap. Alert on the oldest-job age per class.',
    },
  ],
  drill: {
    id: '13.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent moved the CRM call and the welcome email out of signup into a job. Support staff can see job payloads in the jobs dashboard. Review the change. Mark every line with a defect.',
    artifact: {
      title: 'signup/handler.ts and signup/jobs.ts (agent output)',
      language: 'ts',
      lines: [
        '// signup/handler.ts',
        "import type { Request, Response } from 'express';",
        "import { pool } from '../db';",
        "import { createPasswordSetupToken } from '../auth/tokens';",
        "import { enqueueWelcome } from './jobs';",
        '',
        'export async function signup(req: Request, res: Response) {',
        '  const { email, name } = req.body;',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    const user = await client.query(',
        "      'INSERT INTO users (email, name) VALUES ($1, $2) RETURNING id',",
        '      [email, name],',
        '    );',
        '    const userId = user.rows[0].id;',
        '    const op = await client.query(',
        "      \"INSERT INTO operations (kind, user_id, status) VALUES ('signup', $1, 'pending') RETURNING id\",",
        '      [userId],',
        '    );',
        '    const setupToken = await createPasswordSetupToken(client, userId);',
        '    await enqueueWelcome({ userId, setupToken });',
        "    await client.query('COMMIT');",
        '    const opId = op.rows[0].id;',
        '    res.status(202).location(`/v1/operations/${opId}`).json({ operationId: opId });',
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
        '',
        '// signup/jobs.ts',
        "import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';",
        'const sqs = new SQSClient({});',
        '',
        'export async function enqueueWelcome(p: { userId: string; setupToken: string }) {',
        '  await sqs.send(new SendMessageCommand({',
        '    QueueUrl: process.env.WELCOME_QUEUE_URL,',
        '    MessageBody: JSON.stringify({',
        "      type: 'welcome',",
        '      version: 1,',
        '      userId: p.userId,',
        '      passwordSetupToken: p.setupToken,',
        "      crm: { apiKey: process.env.CRM_API_KEY, listId: 'new-users' },",
        '    }),',
        '  }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [22],
        title: 'The job is sent before the transaction commits',
        why: 'SQS makes the message visible at once, but the user row is not visible until line 23 commits. A fast worker reads 0 rows and fails. If the commit fails, the job points to a user that does not exist.',
        fix: 'Insert a job row (or an outbox row) inside the transaction, and let a relay or the job table deliver it after the commit.',
      },
      {
        lines: [45, 46],
        title: 'Secrets in the job payload',
        why: 'The password setup token lets anyone set the user password. The CRM API key gives access to all customer data in the CRM. Both go into SQS, the dashboard, and any dead-letter tool that support staff can read.',
        fix: 'Put only `userId` and `version` in the payload. The worker creates the setup token when it sends the email and stores only its hash. The worker reads the CRM key from the secret store.',
      },
    ],
    decoys: [
      {
        lines: [25],
        why: 'The 202 status with a `Location` header to the operation resource is correct. The client polls the operation for the result of the background work.',
      },
      {
        lines: [27],
        why: 'The rollback on error is correct. It ends the transaction before the connection goes back to the pool.',
      },
    ],
    explanation:
      'The visible change looks clean: a job, a 202, and a version in the payload. The defects are in what the job carries and when it becomes visible. Check every enqueue against the commit, and read every payload field as if the whole support team can see it.',
  },
  retrieval: [
    {
      id: '13.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd13-1-lifecycle-markers',
      prompt: 'The diagram shows a job lifecycle with hidden state names. Match each state to its meaning.',
      pairs: [
        { id: 'a', left: 'State A', right: 'Queued: waits for its run time and a free worker' },
        { id: 'b', left: 'State B', right: 'Running: a worker holds the job' },
        { id: 'c', left: 'State C', right: 'Succeeded: the work is done and recorded' },
        { id: 'd', left: 'State D', right: 'Retry-wait: failed once, waits for the backoff time' },
        { id: 'e', left: 'State E', right: 'Dead: hit the attempt limit, needs an alert and a replay' },
      ],
      explanation:
        'Each state needs a metric. Queued age shows a backlog. Running count shows worker use. Dead count shows jobs that need a person.',
    },
    {
      id: '13.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'An order service writes to PostgreSQL. Its jobs must go to an SQS queue that another team operates. An agent sends the SQS message after `COMMIT`. Which design do you approve?',
      options: [
        {
          id: 'a',
          text: 'Write an outbox row in the order transaction. A relay sends outbox rows to SQS and marks them sent.',
          correct: true,
          why: 'The job exists if and only if the order commits. A crash before the send leaves the outbox row, and the relay sends it later. The relay can send twice, so the consumer must be idempotent.',
        },
        {
          id: 'b',
          text: 'Keep the send after `COMMIT`. It is rare that the process crashes between the two calls.',
          correct: false,
          why: 'Deploys, OOM kills, and SQS errors all happen between the two calls. Each one loses a job with no error and no record to repair.',
        },
        {
          id: 'c',
          text: 'Send the message before `COMMIT`, so the job is never lost.',
          correct: false,
          why: 'The worker can run before the row is visible, and a rollback leaves a job for an order that does not exist.',
        },
        {
          id: 'd',
          text: 'Use a two-phase commit between PostgreSQL and SQS.',
          correct: false,
          why: 'SQS does not take part in a distributed transaction. The design is not possible, and the outbox gives the same result with local transactions.',
        },
      ],
      explanation:
        'When the queue is outside the database, the outbox makes the enqueue commit with the business write. When the job table is in the same database, a transactional enqueue does the same with no relay.',
    },
    {
      id: '13.1.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A thumbnail job arrives at 120 jobs per second and takes 0.5 s on average. Keep worker utilization at about 70%. How many worker slots do you give this job class?',
      unit: 'slots',
      answer: 86,
      tolerance: { kind: 'abs', value: 3 },
      steps: [
        'Jobs in progress = rate × duration = 120 × 0.5 = 60.',
        'Add headroom for 70% utilization: 60 ÷ 0.7 = 85.7.',
        'Round up: 86 slots. If each slot holds a database connection, the pools need 86 connections too.',
      ],
      explanation:
        'Little’s Law gives the average concurrency. Headroom absorbs bursts and slow jobs. Then check every resource that each slot holds, such as database connections.',
    },
    {
      id: '13.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'One queue holds password-reset emails (200 ms each) and monthly reports (4 min each). There are 40 slots. At 09:00, 300 report jobs arrive. What happens to password-reset emails?',
      options: [
        {
          id: 'a',
          text: 'They wait behind the reports. With 40 slots and 4-minute jobs, a reset can wait about 30 minutes.',
          correct: true,
          why: 'The reports fill all 40 slots. 300 jobs ÷ 40 slots × 4 min ≈ 30 min before the queue clears. Each reset waits in line behind them.',
        },
        {
          id: 'b',
          text: 'They run as normal, because each email job is short.',
          correct: false,
          why: 'A short job still needs a free slot. The queue does not know that one job type is more urgent.',
        },
        {
          id: 'c',
          text: 'The queue gives the reset emails priority automatically.',
          correct: false,
          why: 'A standard queue has no priority by job type. Priority needs separate queues or explicit priority support.',
        },
        {
          id: 'd',
          text: 'The reports fail, because they take longer than the queue allows.',
          correct: false,
          why: 'Long jobs can fail on a visibility timeout, but that is a separate problem. Here they run and occupy every slot.',
        },
      ],
      explanation: 'Separate queues, or a concurrency cap per job class, keep slow jobs from blocking urgent ones.',
    },
    {
      id: '13.1.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'Which job payload for an "email changed" notification do you approve?',
      options: [
        {
          id: 'a',
          text: '`{ "type": "email_changed", "version": 2, "userId": "u_812", "changeId": "chg_4471" }`',
          correct: true,
          why: 'Ids and a version only. The worker reads the current user and the change record when it runs, so the data is current and nothing sensitive is in the queue.',
        },
        {
          id: 'b',
          text: '`{ "type": "email_changed", "user": { "id": "u_812", "email": "new@example.com", "name": "Ana Silva" } }`',
          correct: false,
          why: 'A copy of the user goes stale and puts personal data in the queue and its tools. It also has no version for schema changes.',
        },
        {
          id: 'c',
          text: '`{ "type": "email_changed", "userId": "u_812", "confirmUrl": "https://example.com/confirm?token=9f2c..." }`',
          correct: false,
          why: 'The confirmation token is a secret. Anyone who reads the queue can confirm the change. The worker must create it at send time.',
        },
        {
          id: 'd',
          text: '`{ "type": "email_changed", "userId": "u_812", "smtpPassword": "<from env>" }`',
          correct: false,
          why: 'Credentials never travel in a payload. The worker reads them from its own secret store.',
        },
      ],
      explanation: 'A payload is a pointer, not a copy. Ids and a version keep it small, current, and safe to show.',
    },
  ],
  checklist: [
    'Does the response need the result of this work? If not, is it a background job?',
    'Does the enqueue commit with the business write, through a job row or an outbox?',
    'Does the payload hold ids and a version, with no data copies, secrets, or personal data?',
    'Is worker concurrency sized from rate × duration with headroom, and does the database pool cover every slot?',
    'Does each job class have its own queue or concurrency cap, and an alert on its oldest-job age?',
  ],
  glossary: [
    'background-job',
    'job-queue',
    'job-worker',
    'job-payload',
    'job-status',
    'worker-concurrency',
    'transactional-enqueue',
  ],
};
