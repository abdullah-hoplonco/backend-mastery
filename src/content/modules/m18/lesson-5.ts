import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'wall-clock',
    term: 'Wall clock',
    definition:
      'The clock that tells the time of day (`CLOCK_REALTIME`, `Date.now()` in Node.js). It can jump forward or back when NTP steps it, an operator sets it, or a VM resumes.',
  },
  {
    id: 'monotonic-clock',
    term: 'Monotonic clock',
    definition:
      'A clock that only moves forward (`CLOCK_MONOTONIC`, `performance.now()` and `process.hrtime.bigint()` in Node.js). Use it for durations and timeouts. Its value has no meaning on another host or after a reboot.',
  },
  {
    id: 'clock-skew',
    term: 'Clock skew',
    definition:
      'The difference between the readings of two clocks at the same moment. Two hosts with synced clocks still have some skew.',
  },
  {
    id: 'clock-drift',
    term: 'Clock drift',
    definition:
      'The rate at which a clock moves away from the true time. A quartz clock with a 50 ppm error drifts 4.3 s per day when nothing corrects it.',
  },
  {
    id: 'ntp',
    term: 'NTP',
    definition:
      'Network Time Protocol. A client such as chrony reads time servers and corrects the local wall clock by slewing or stepping it.',
    aws: 'Amazon Time Sync Service (169.254.169.123, fd00:ec2::123; PTP hardware clock on supported Nitro instances)',
    gcp: 'Metadata server NTP (metadata.google.internal)',
    azure: 'Host time through Hyper-V (/dev/ptp_hyperv as a chrony reference)',
  },
  {
    id: 'clock-slew',
    term: 'Clock slew',
    definition:
      'A correction that runs the clock a little faster or slower until the error is gone. Time never jumps, so durations stay almost correct.',
  },
  {
    id: 'clock-step',
    term: 'Clock step',
    definition:
      'A correction that sets the clock to a new value at once. Wall-clock time jumps forward or back, so differences of wall-clock readings become wrong.',
  },
  {
    id: 'leap-smear',
    term: 'Leap smear',
    definition:
      'A method that spreads a leap second over many hours, so clocks never show a 61st second. AWS and Google smear over 24 hours. Smeared and non-smeared sources disagree by up to 0.5 s.',
  },
  {
    id: 'clock-error-bound',
    term: 'Clock error bound',
    definition:
      'An interval that surely contains the true time, such as now ± 0.5 ms. Two timestamps can be ordered only if their intervals do not overlap.',
    aws: 'ClockBound daemon with Amazon Time Sync Service',
    gcp: 'TrueTime (inside Spanner)',
  },
  {
    id: 'lamport-clock',
    term: 'Lamport clock',
    definition:
      'A counter per process. Each event adds 1. On receive, the process sets the counter to max(local, received) + 1. If A happened before B, then L(A) < L(B).',
  },
  {
    id: 'happens-before',
    term: 'Happens-before',
    definition:
      'The order of cause: A happens before B if they are on one process in that order, or if a message links them. Events with no such link are concurrent.',
  },
  {
    id: 'vector-clock',
    term: 'Vector clock',
    definition:
      'A list with one counter per node. It can show that two events are concurrent, which a Lamport clock cannot. Its size grows with the number of nodes.',
  },
  {
    id: 'hybrid-logical-clock',
    term: 'Hybrid logical clock',
    definition:
      'A timestamp made of wall-clock time and a logical counter. It stays close to real time and still respects happens-before. CockroachDB uses it.',
  },
  {
    id: 'commit-order',
    term: 'Commit order',
    definition:
      'The order in which transactions become visible. It differs from the order of their start times, their `now()` values, and their sequence values.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-5-two-clocks',
    title: 'A wall-clock step breaks a duration',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'request handler', col: 1, row: 0 },
      { id: 'w', kind: 'note', label: 'wall clock', sub: 'Date.now()', col: 0, row: 1 },
      { id: 'm', kind: 'note', label: 'monotonic clock', sub: 'performance.now()', col: 2, row: 1 },
    ],
    edges: [
      { id: 'rw', from: 'h', to: 'w', kind: 'link', label: 'reads' },
      { id: 'rm', from: 'h', to: 'm', kind: 'link', label: 'reads' },
    ],
    steps: [
      {
        caption: 'The handler starts. It reads the wall clock (10:00:00.000) and the monotonic clock (5,000.0 ms).',
        active: ['h', 'w', 'm', 'rw', 'rm'],
      },
      {
        caption: 'chrony finds that the wall clock is 2 s fast and steps it back. The monotonic clock does not change.',
        active: ['w'],
        failed: ['w'],
      },
      {
        caption: 'The handler ends 0.6 s later. The wall clock shows 09:59:58.600, so the wall-clock duration is −1.4 s.',
        active: ['h', 'w', 'rw'],
        failed: ['rw'],
      },
      {
        caption: 'The monotonic clock shows 5,600.0 ms, so its duration is the true 600 ms. Durations and timeouts must use it.',
        active: ['h', 'm', 'rm'],
      },
    ],
  },
  {
    id: 'd18-5-clock-skew',
    title: 'Two synced clocks still cannot order close events',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'service', label: 'host A', sub: 'error ±1 ms', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'host B', sub: 'error ±1 ms', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'A .003, B .001', sub: 'order unknown', col: 1, row: 1 },
    ],
    edges: [{ id: 's', from: 'a', to: 'b', kind: 'link', label: 'skew ≤ 2 ms' }],
    steps: [
      {
        caption: 'Each host syncs its clock. Each reading is correct only within ±1 ms, so the two clocks can differ by up to 2 ms.',
        active: ['a', 'b', 's'],
      },
      {
        caption: 'Host A stamps an event at 12:00:00.003. Host B stamps another event at 12:00:00.001.',
        active: ['a', 'b', 'n'],
      },
      {
        caption: 'The difference, 2 ms, is not larger than the combined error. Either event can be first, so the timestamps cannot order them.',
        active: ['n'],
        failed: ['s'],
      },
    ],
  },
  {
    id: 'd18-5-commit-order',
    title: 'A timestamp cursor skips a row that commits late',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'process', label: 'T1', sub: 'starts .000', col: 0, row: 0 },
      { id: 't2', kind: 'process', label: 'T2', sub: 'starts .100', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'outbox table', col: 1, row: 0 },
      { id: 'rl', kind: 'process', label: 'relay', sub: 'created_at > x', col: 2, row: 0 },
    ],
    edges: [
      { id: 'i1', from: 't1', to: 'db', kind: 'sync', label: 'row .000' },
      { id: 'i2', from: 't2', to: 'db', kind: 'sync', label: 'row .100' },
      { id: 'rd', from: 'rl', to: 'db', kind: 'sync', label: 'poll' },
    ],
    steps: [
      {
        caption: 'T1 starts at .000 and inserts a row. `now()` is the start time of the transaction, so `created_at` is .000. T1 does not commit yet.',
        active: ['t1', 'db', 'i1'],
        packet: 'i1',
      },
      {
        caption: 'T2 starts at .100, inserts a row with `created_at` .100, and commits at .150.',
        active: ['t2', 'db', 'i2'],
        packet: 'i2',
      },
      {
        caption: 'The relay polls at .200. It sees only the T2 row, sends it, and moves its cursor to .100.',
        active: ['rl', 'db', 'rd'],
        packet: 'rd',
      },
      {
        caption: 'T1 commits at .900. Its row becomes visible with `created_at` .000, which is below the cursor.',
        active: ['t1', 'db', 'i1'],
      },
      {
        caption: 'The next poll asks for `created_at > .100`. The T1 row is never read, and no error appears anywhere.',
        active: ['rl', 'db', 'rd', 'i1'],
        failed: ['i1'],
        packet: 'rd',
      },
    ],
  },
  {
    id: 'd18-5-lamport',
    title: 'Lamport clocks: max plus one on receive',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'process A', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'process B', col: 1, row: 1 },
      { id: 'c', kind: 'process', label: 'process C', col: 2, row: 0 },
    ],
    edges: [
      { id: 'm1', from: 'a', to: 'b', kind: 'async', label: 'L=2' },
      { id: 'm2', from: 'c', to: 'b', kind: 'async', label: 'L=5' },
      { id: 'm3', from: 'b', to: 'a', kind: 'async', label: 'L=7', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'A has one local event (L=1). It sends a message, which is event 2, stamped L=2.',
        active: ['a', 'b', 'm1'],
        packet: 'm1',
      },
      {
        caption: 'B is at 1. On receive it sets max(1, 2) + 1 = 3.',
        active: ['b'],
      },
      {
        caption: 'C has 4 local events and sends a message stamped L=5.',
        active: ['c', 'b', 'm2'],
        packet: 'm2',
      },
      {
        caption: 'B receives it and sets max(3, 5) + 1 = 6. Then B sends to A, stamped L=7, and A sets max(2, 7) + 1 = 8.',
        active: ['b', 'a', 'm3'],
        packet: 'm3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.5',
  title: 'Clocks: wall, monotonic, skew, logical',
  minutes: 25,
  objectives: [
    'Find a defect that uses wall-clock time to order events or measure durations.',
    'Estimate the error bound of a timestamp comparison between two hosts, from their clock sync source.',
    'Select a monotonic clock, a database order, or a logical clock for four ordering and timing needs.',
  ],
  pretest: [
    {
      id: '18.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler measures its duration as `Date.now() - started`. During the request, chrony steps the clock back by 2 s. The real duration is 600 ms. What does the handler record?',
      options: [
        {
          id: 'a',
          text: '−1,400 ms.',
          correct: true,
          why: '`Date.now()` reads the wall clock. The step back of 2 s is inside the difference: 600 − 2,000 = −1,400 ms.',
        },
        {
          id: 'b',
          text: '600 ms, because `Date.now()` ignores NTP corrections.',
          correct: false,
          why: '`Date.now()` returns the wall-clock time, which is exactly what NTP corrects.',
        },
        {
          id: 'c',
          text: '2,600 ms.',
          correct: false,
          why: 'That would be a step forward of 2 s. A step back makes the difference smaller.',
        },
        {
          id: 'd',
          text: 'Node.js throws an error for a negative duration.',
          correct: false,
          why: 'A subtraction of two numbers gives a negative number. Nothing checks it.',
        },
      ],
      explanation: 'Wall-clock differences are wrong across a clock step. A monotonic clock gives the true duration.',
    },
    {
      id: '18.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A PostgreSQL transaction starts at 10:00:00.000, inserts a row with `created_at DEFAULT now()` at 10:00:01.500, and commits at 10:00:02.000. What is `created_at`?',
      options: [
        {
          id: 'a',
          text: '10:00:00.000, the start time of the transaction.',
          correct: true,
          why: '`now()` returns the same value for the whole transaction: its start time.',
        },
        {
          id: 'b',
          text: '10:00:01.500, the time of the INSERT statement.',
          correct: false,
          why: 'That is `statement_timestamp()` or `clock_timestamp()`, not `now()`.',
        },
        {
          id: 'c',
          text: '10:00:02.000, the commit time.',
          correct: false,
          why: 'PostgreSQL does not stamp rows with the commit time. A row can become visible long after its `created_at`.',
        },
        {
          id: 'd',
          text: 'It depends on the time zone of the session.',
          correct: false,
          why: 'The time zone changes only the display of a `timestamptz`, not the instant it stores.',
        },
      ],
      explanation: 'A cursor on `created_at` assumes that rows become visible in `created_at` order. Long transactions break that assumption.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An outbox relay runs `SELECT ... FROM outbox WHERE created_at > $1 ORDER BY created_at LIMIT 500` every second. The column has `DEFAULT now()`. Some order transactions take 2 s to commit, so a transaction that started later can commit first.',
    },
    {
      kind: 'p',
      text: 'About 0.3% of events never reach the consumers. The logs show no errors, and the relay lag graph is flat. You must find the hidden clock assumption and choose a fix.',
    },
  ],
  segments: [
    {
      id: '18.5.s1',
      heading: 'Two clocks on one host',
      blocks: [
        {
          kind: 'p',
          text: 'Each host has two clocks. The {{term:wall-clock}} tells the time of day and can jump. The {{term:monotonic-clock}} only moves forward, but its value means nothing on another host.',
        },
        {
          kind: 'table',
          head: ['Clock', 'Linux', 'Node.js', 'Use for'],
          rows: [
            ['Wall', '`CLOCK_REALTIME`', '`Date.now()`, `new Date()`', 'Time of day for people, timestamps in records'],
            ['Monotonic', '`CLOCK_MONOTONIC`', '`performance.now()`, `process.hrtime.bigint()`', 'Durations, timeouts, rate limits'],
          ],
        },
        { kind: 'diagram', diagramId: 'd18-5-two-clocks', caption: 'Step through one request while NTP steps the wall clock.' },
        {
          kind: 'notice',
          level: 'note',
          text: 'Node.js timers such as `setTimeout` already use a monotonic clock. The risk is code that subtracts two `Date.now()` values.',
        },
      ],
    },
    {
      id: '18.5.s2',
      heading: 'Sync, skew, and drift',
      blocks: [
        {
          kind: 'p',
          text: 'A clock with no sync has {{term:clock-drift}}. At 50 ppm it drifts 4.3 s per day. An {{term:ntp}} client such as chrony corrects it by {{term:clock-slew|slewing}}, a small rate change, or by {{term:clock-step|stepping}}, a jump.',
        },
        {
          kind: 'table',
          head: ['Source', 'Typical offset'],
          rows: [
            ['Amazon Time Sync Service over NTP (169.254.169.123)', 'Well under 1 ms'],
            ['Amazon Time Sync PTP hardware clock (supported Nitro instances)', 'Microseconds'],
            ['Public NTP servers over the internet', '1–100 ms, depends on the path'],
            ['No sync', 'Seconds per day of drift'],
          ],
        },
        {
          kind: 'p',
          text: '{{term:clock-skew}} is the difference between two clocks at one moment. AWS and Google use a {{term:leap-smear}} over 24 hours. Do not mix smeared and non-smeared sources, because they differ by up to 0.5 s during a smear.',
        },
        { kind: 'diagram', diagramId: 'd18-5-clock-skew', caption: 'Two good clocks, one comparison that the timestamps cannot decide.' },
        {
          kind: 'p',
          text: 'ClockBound (AWS) and TrueTime (Spanner) give a {{term:clock-error-bound}}, not one value. Two timestamps from two hosts can order events only if the gap is larger than the sum of the two bounds.',
        },
      ],
    },
    {
      id: '18.5.s3',
      heading: 'Order across hosts and inside a database',
      blocks: [
        {
          kind: 'p',
          text: 'Inside PostgreSQL, `now()` is the start time of the transaction, not the commit time. A `bigserial` value is taken at insert time, not at commit time. So rows become visible in {{term:commit-order}}, which differs from both.',
        },
        { kind: 'diagram', diagramId: 'd18-5-commit-order', caption: 'Step through two transactions and a relay with a timestamp cursor.' },
        {
          kind: 'list',
          items: [
            'Poll by status, not by position: `WHERE sent_at IS NULL ... FOR UPDATE SKIP LOCKED` (13.4). A row that commits late is still unsent, so a later poll finds it.',
            'Read changes in commit order from the WAL with change data capture (23.6).',
          ],
        },
        {
          kind: 'ask',
          question: 'A team changes the cursor from `created_at` to `id > $1` with a `bigserial` id. Does that fix the gap?',
          answer:
            'No. T1 takes its sequence value at insert time, before T2 takes a larger one. If T2 commits first, the relay moves its cursor past the T1 id, and T1 becomes visible later with a smaller id.',
        },
      ],
    },
    {
      id: '18.5.s4',
      heading: 'Logical clocks',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lamport-clock}} is a counter. Each process adds 1 per event. On receive, it sets its counter to max(local, received) + 1.',
        },
        { kind: 'diagram', diagramId: 'd18-5-lamport', caption: 'Step through three processes that exchange messages.' },
        {
          kind: 'p',
          text: 'If event A {{term:happens-before}} event B, then L(A) < L(B). The reverse is not true: a smaller counter does not prove a cause. A {{term:vector-clock}} keeps one counter per node and can show that two events are concurrent.',
        },
        {
          kind: 'table',
          head: ['Mechanism', 'Gives', 'Cost'],
          rows: [
            ['Version number on one record (10.4)', 'Order of writes to that record', 'One integer; the simplest logical clock'],
            ['Lamport clock', 'An order that respects cause', 'One integer per process'],
            ['Vector clock', 'Cause and concurrency', 'One counter per node, in every message'],
            ['{{term:hybrid-logical-clock|Hybrid logical clock}}', 'Cause order close to real time', 'Wall time plus a counter; CockroachDB uses it'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Fix the outbox relay',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario: a relay with a `created_at` cursor loses 0.3% of events. Find the assumption, prove it wrong, and select a fix.',
      },
    ],
    steps: [
      {
        text: 'State the hidden assumption: rows become visible in `created_at` order. In other words, `created_at` order equals commit order.',
        fade: 0,
      },
      {
        text: 'Build the counterexample: T1 starts at .000 and commits at 2.000, T2 starts at .100 and commits at .150. The relay reads T2 and moves past .000 before T1 is visible.',
        fade: 0,
      },
      {
        text: 'Explain why `id > last_id` has the same gap: the sequence value is taken at insert time, so a later commit can carry a smaller id.',
        fade: 1,
      },
      {
        text: 'Select the fix: poll `WHERE sent_at IS NULL ORDER BY id LIMIT 500 FOR UPDATE SKIP LOCKED`, publish, mark the rows sent, and keep consumers idempotent (12.4).',
        fade: 1,
      },
      {
        text: 'State the order that consumers can still trust: no global order. For one aggregate, a version number in the event gives the order.',
        fade: 2,
      },
    ],
    result:
      'A status poll cannot skip a row that commits late, because the row stays unsent until a relay sends it. The relay can deliver some events twice, so consumers deduplicate by event ID.',
  },
  failureModes: [
    {
      title: 'Negative or huge durations',
      symptom: 'Latency metrics show impossible values, and timeouts fire early or never fire.',
      signals:
        'The latency histogram has values below 0, or a spike near 3,600,000 ms. In the same minute, chrony logs a line that starts with `System clock was stepped by`.',
      fix: 'Measure durations with `performance.now()` or `process.hrtime.bigint()`. Search the code for subtractions of `Date.now()` values.',
    },
    {
      title: 'Rows skipped by a timestamp or id cursor',
      symptom: 'Consumers miss a small share of events, with no errors.',
      signals:
        'Consumer counts are 0.1–1% lower than producer counts. The missing rows belong to transactions that ran longer than the poll interval.',
      fix: 'Poll by status with `FOR UPDATE SKIP LOCKED`, or read the WAL with change data capture.',
    },
    {
      title: 'One host with a bad clock',
      symptom: 'Token checks fail on one host only, and its log timestamps are out of order with the other hosts.',
      signals:
        '`chronyc tracking` shows `System time : 4.200123 seconds slow of NTP time`. JWT checks fail with "token not active yet" (`nbf`) on that host (14.3). `node_timex_sync_status` is 0.',
      fix: 'Alert on `node_timex_offset_seconds` above 100 ms and on `node_timex_sync_status == 0`. Fix the time source of the host.',
    },
  ],
  drill: {
    id: '18.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the device-event ingest service and its export job. Review it. Mark each line that trusts a clock in a way that loses data, breaks a limit, or lets a client bypass a rule.',
    artifact: {
      title: 'migrations/0007_device_events.sql, export/next-batch.sql, ingest/*.ts',
      language: 'ts',
      lines: [
        '-- migrations/0007_device_events.sql',
        'CREATE TABLE device_events (',
        '  id          bigserial PRIMARY KEY,',
        '  device_id   uuid NOT NULL,',
        '  payload     jsonb NOT NULL,',
        "  event_time  timestamptz NOT NULL,  -- device time, stored as UTC, shown in the user's time zone",
        '  created_at  timestamptz NOT NULL DEFAULT now(),',
        '  updated_at  timestamptz',
        ');',
        '',
        '-- export/next-batch.sql (runs every 10 s; $1 = max(created_at) of the previous batch)',
        'SELECT id, device_id, payload, event_time, created_at',
        'FROM device_events',
        'WHERE created_at > $1',
        'ORDER BY created_at',
        'LIMIT 1000;',
        '',
        '// ingest/handler.ts (POST /events, batches of up to 500 events)',
        'export async function ingest(req: Request, res: Response) {',
        '  const started = Date.now();',
        '  const events = parseBatch(req.body);',
        '  await db.tx(async (t) => {',
        '    for (const e of events) {',
        "      if (Date.now() - started > 5000) throw new BudgetExceeded('ingest over 5 s');",
        '      await t.insertEvent(e);',
        '    }',
        '  });',
        '  res.status(202).end();',
        '}',
        '',
        '// ingest/edit.ts (PATCH /events/:id; devices may edit an event for 24 h)',
        'export async function editEvent(req: Request, res: Response) {',
        '  const ev = await db.getEvent(req.params.id, req.auth.deviceId);',
        '  const ageMs = Date.now() - new Date(req.body.timestamp).getTime();',
        "  if (ageMs > 24 * 3600 * 1000) return res.status(409).json({ error: 'edit_window_closed' });",
        '  await db.updatePayload(ev.id, req.body.payload);',
        '  res.status(204).end();',
        '}',
        '',
        '// ingest/retry.ts',
        'export function scheduleRetry(job: WebhookJob) {',
        '  setTimeout(() => queue.push(job), 30_000); // retry a failed webhook after 30 s',
        '}',
      ],
    },
    defects: [
      {
        lines: [20, 24],
        title: 'A wall-clock difference measures the ingest budget',
        why: 'A clock step back makes the difference too small, so a slow batch runs past 5 s by the size of the step. A step forward aborts a healthy batch and rolls it back. The long transactions also widen the gap in the export cursor.',
        fix: 'Use `const started = performance.now()` and compare `performance.now() - started`. Better, give the transaction a server-side `statement_timeout` or `transaction_timeout`.',
      },
      {
        lines: [7, 14],
        title: 'The export cursor assumes that `now()` follows commit order',
        why: '`created_at` is the start time of the ingest transaction, and a batch can run for 5 s before it commits. The export job moves its cursor past rows that are not visible yet and never reads them. All rows of one batch also share one `now()` value, so a `LIMIT` that cuts a batch skips the rest of it.',
        fix: 'Track export state per row, such as `exported_at IS NULL` with `FOR UPDATE SKIP LOCKED`, or read the table with change data capture in commit order.',
      },
      {
        lines: [34, 35],
        title: 'The edit window trusts a client-supplied timestamp',
        why: 'The age comes from `req.body.timestamp`, which the device sends. A device sets a recent time and edits records of any age, so the 24-hour rule does nothing.',
        fix: 'Compute the age from server data: `ev.created_at`, or a database condition such as `created_at > now() - interval \'24 hours\'` in the UPDATE.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'A `timestamptz` stores an instant in UTC and shows it in the session time zone. Storing the device time for display is correct, as long as no rule trusts it.',
      },
      {
        lines: [42],
        why: 'Node.js timers use a monotonic clock, so a clock step does not change the 30 s delay.',
      },
    ],
    explanation:
      'The defects interact. The wall-clock budget lets transactions run long, and long transactions make the export skip rows. The edit check trusts time from outside the trust boundary. Each one passes tests that run on one host with a correct clock.',
  },
  retrieval: [
    {
      id: '18.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'Host A syncs with Amazon Time Sync and has a clock error bound of ±0.5 ms. Host B uses public NTP servers and has a bound of ±40 ms. What is the smallest gap between an A timestamp and a B timestamp that proves their order?',
      unit: 'ms',
      answer: 40.5,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: [
        'Each true time is somewhere in its interval: A ± 0.5 ms and B ± 40 ms.',
        'The intervals do not overlap only if the gap is larger than the sum of the bounds.',
        'Smallest gap: 0.5 + 40 = 40.5 ms.',
      ],
      explanation:
        'The worst clock in the comparison sets the error. Two events closer than the combined bound have no order that the timestamps can prove.',
    },
    {
      id: '18.5.r2',
      type: 'match',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt: 'Match each need to the mechanism that serves it.',
      pairs: [
        { id: 'a', left: 'Measure how long a request handler runs', right: 'Monotonic clock' },
        { id: 'b', left: 'Read every outbox row once, even rows that commit late', right: 'Status poll with SKIP LOCKED, or WAL order' },
        { id: 'c', left: 'Find if two edits from two regions were concurrent', right: 'Vector clock' },
        { id: 'd', left: 'Reject a stale update to one account record', right: 'Version number on the record' },
      ],
      explanation:
        'Use the cheapest mechanism that gives the order you need. A version number covers one record, and a vector clock covers concurrency across nodes. Commit order belongs to the database, and durations belong to the monotonic clock.',
    },
    {
      id: '18.5.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the events in time order for the case where a `created_at` cursor skips a row.',
      items: [
        { id: 'a', text: 'T1 starts. Its row will get `created_at` = this start time.' },
        { id: 'b', text: 'T2 starts later and inserts a row with a larger `created_at`. T1 has not committed yet.' },
        { id: 'c', text: 'T2 commits.' },
        { id: 'd', text: 'The relay reads the T2 row and moves its cursor past it.' },
        { id: 'e', text: 'T1 commits, and its row becomes visible with a smaller `created_at`.' },
        { id: 'f', text: 'The next poll asks for rows after the cursor and never returns the T1 row.' },
      ],
      explanation:
        'The gap needs only two overlapping transactions and a poll between their commits. It appears more often under load, when transactions run longer.',
    },
    {
      id: '18.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Event X has Lamport time 7 and event Y has Lamport time 12. They are on different processes. What can you conclude?',
      options: [
        {
          id: 'a',
          text: 'Y did not happen before X. X possibly happened before Y, or they are concurrent.',
          correct: true,
          why: 'If Y had happened before X, then L(Y) < L(X). Since 12 > 7, that is not possible. A smaller value does not prove a cause, so concurrency is still possible.',
        },
        {
          id: 'b',
          text: 'X happened before Y.',
          correct: false,
          why: 'Lamport clocks give only one direction: a cause has a smaller value. A smaller value can also belong to an unrelated event.',
        },
        {
          id: 'c',
          text: 'X and Y are concurrent.',
          correct: false,
          why: 'A Lamport clock cannot prove concurrency. A vector clock can.',
        },
        {
          id: 'd',
          text: 'X happened 5 ms before Y.',
          correct: false,
          why: 'A Lamport value is a counter of events, not a time. The difference has no unit of time.',
        },
      ],
      explanation:
        'Lamport clocks give a total order that respects cause. To find concurrent events, use a vector clock.',
    },
    {
      id: '18.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['e', 'a'],
      prompt:
        'Only one host of eight rejects valid JWTs with "token not active yet". `node_timex_sync_status` is 0 on that host. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The host clock has drifted behind with no sync, so new tokens look issued in the future.',
          correct: true,
          why: 'A clock behind the issuer sees `nbf` as later than now. A sync status of 0 says that the host has lost its time source.',
        },
        {
          id: 'b',
          text: 'The identity provider rotated its signing key.',
          correct: false,
          why: 'A key rotation fails the signature check on all hosts, with a different error.',
        },
        {
          id: 'c',
          text: 'The tokens have expired.',
          correct: false,
          why: 'An expired token fails with an `exp` error, not "not active yet", and it fails on every host.',
        },
        {
          id: 'd',
          text: 'The host has the wrong time zone.',
          correct: false,
          why: 'JWT times are seconds since the epoch in UTC. The time zone setting does not change them.',
        },
      ],
      explanation:
        'A failure on one host only, with a time check involved, points to that host clock. Alert on clock offset and sync status before the tokens fail.',
    },
  ],
  checklist: [
    'Durations and timeouts use a monotonic clock, not differences of `Date.now()`.',
    'No code orders events from different hosts by wall-clock time unless the gap is larger than the error bounds.',
    'No cursor assumes that `now()` or a sequence value follows commit order.',
    'Every timestamp from a client is untrusted input, and no rule depends on it.',
    'An alert covers clock offset and sync status on every host.',
  ],
  glossary: [
    'wall-clock',
    'monotonic-clock',
    'clock-skew',
    'clock-drift',
    'ntp',
    'clock-slew',
    'clock-step',
    'leap-smear',
    'clock-error-bound',
    'lamport-clock',
    'happens-before',
    'vector-clock',
    'hybrid-logical-clock',
    'commit-order',
  ],
};
