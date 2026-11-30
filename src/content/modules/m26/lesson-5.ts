import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'bounded-queue',
    term: 'Bounded queue',
    definition:
      'A queue with a maximum length or size and a stated action when it is full. Its memory use and its wait time have a known upper limit.',
  },
  {
    id: 'unbounded-queue',
    term: 'Unbounded queue',
    definition:
      'A queue with no maximum. Under overload it grows until memory runs out, and every item in it is lost when the process dies.',
  },
  {
    id: 'queue-bound',
    term: 'Queue bound',
    definition: 'The maximum queue length: service rate × maximum acceptable wait. At 2,500 items/s and a 2 s wait, the bound is 5,000 items.',
  },
  {
    id: 'full-queue-action',
    term: 'Full-queue action',
    definition:
      'What a bounded queue does when it is full. It rejects the new item, blocks the producer until space frees, or drops an item by a stated rule.',
  },
  {
    id: 'producer-blocking',
    term: 'Producer blocking',
    definition:
      'A full-queue action in which the producer waits until the queue has space. It fits a producer that can wait, such as a file reader or a stream.',
  },
  {
    id: 'drop-policy',
    term: 'Drop policy',
    definition:
      'A full-queue action that discards items by a rule, such as drop oldest or drop newest, and counts the drops. Use it only where loss is acceptable.',
  },
  {
    id: 'goodput',
    term: 'Goodput',
    definition:
      'The rate of work that finishes successfully and in time for the client. Under overload, throughput can stay high while goodput falls toward zero.',
  },
  {
    id: 'wasted-work',
    term: 'Wasted work',
    definition: 'Work that a server does for a request whose client has already timed out or disconnected. It uses capacity and helps nobody.',
  },
  {
    id: 'expired-deadline-drop',
    term: 'Expired-deadline drop',
    definition:
      'A check before work starts that drops a request whose deadline has passed, for example after a long wait in a queue.',
  },
  {
    id: 'durable-buffer',
    term: 'Durable buffer',
    definition:
      'A broker queue that holds a load spike on disk, so that workers pull at their own rate. The producer acknowledges only after the send succeeds.',
    aws: 'Amazon SQS',
    gcp: 'Pub/Sub',
    azure: 'Azure Service Bus or Azure Queue Storage',
  },
  {
    id: 'stream-backpressure',
    term: 'Stream backpressure (Node.js)',
    definition:
      'The Node.js stream signal for a full buffer: `write()` returns false when the buffer passes `highWaterMark`. The producer waits for the `drain` event before it writes again.',
  },
  {
    id: 'body-size-limit',
    term: 'Body size limit',
    definition:
      'The maximum request body that a server parses into memory. A large limit lets one request use a large part of the heap.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-5-hidden-queues',
    title: 'Queues on one request path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'bl', kind: 'queue', label: 'Accept backlog', sub: 'kernel', col: 1, row: 0 },
      { id: 'h', kind: 'process', label: 'Handler', sub: 'event loop', col: 2, row: 0 },
      { id: 'buf', kind: 'queue', label: 'In-memory buffer', sub: 'array', col: 3, row: 0 },
      { id: 'pw', kind: 'queue', label: 'Pool wait queue', sub: 'pg pool', col: 3, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'c', to: 'bl', kind: 'sync' },
      { id: 'q2', from: 'bl', to: 'h', kind: 'sync' },
      { id: 'q3', from: 'h', to: 'buf', kind: 'async', label: 'push' },
      { id: 'q4', from: 'buf', to: 'pw', kind: 'sync', label: 'flush' },
      { id: 'q5', from: 'pw', to: 'db', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'The kernel holds new connections in the accept backlog. It is bounded, and a full backlog drops new connections.',
        active: ['c', 'bl', 'q1'],
        packet: 'q1',
      },
      {
        caption: 'The handler pushes events into an array. Nothing limits the array, so it is an unbounded queue in the heap.',
        active: ['h', 'buf', 'q3'],
        packet: 'q3',
        failed: ['buf'],
      },
      {
        caption: 'The flush loop asks the pool for connections. Calls that get no connection wait in the pool wait queue, a second unbounded queue.',
        active: ['buf', 'pw', 'q4'],
        packet: 'q4',
        failed: ['pw'],
      },
      {
        caption: 'Only the database applies the real service rate. Every queue before it fills when arrivals are faster than that rate.',
        active: ['pw', 'db', 'q5'],
        packet: 'q5',
      },
    ],
  },
  {
    id: 'd26-5-full-queue-actions',
    title: 'A bounded queue and its full actions',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p', kind: 'service', label: 'Producer', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'Bounded queue', sub: 'cap 5,000', col: 1, row: 0 },
      { id: 'w', kind: 'process', label: 'Consumer', sub: '2,500 items/s', col: 2, row: 0 },
      { id: 'rej', kind: 'note', label: 'reject: 503', col: 0, row: 2 },
      { id: 'blk', kind: 'note', label: 'block producer', col: 1, row: 2 },
      { id: 'drop', kind: 'note', label: 'drop oldest', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'p', to: 'q', kind: 'async', label: 'enqueue' },
      { id: 'a2', from: 'q', to: 'w', kind: 'async', label: 'dequeue' },
      { id: 'a3', from: 'q', to: 'rej', kind: 'link', label: 'sync API' },
      { id: 'a4', from: 'q', to: 'blk', kind: 'link', label: 'can wait' },
      { id: 'a5', from: 'q', to: 'drop', kind: 'link', label: 'loss is ok' },
    ],
    steps: [
      {
        caption: 'Below the bound, the queue absorbs a burst. The maximum wait is 5,000 ÷ 2,500 = 2 s.',
        active: ['p', 'q', 'w', 'a1', 'a2'],
        packet: 'a1',
      },
      {
        caption: 'A synchronous API rejects at once with 503 and `Retry-After`. The client knows, and can retry later.',
        active: ['q', 'rej', 'a3'],
      },
      {
        caption: 'A producer that can wait, such as a stream reader, blocks until space frees. The slowness moves upstream to a place that can hold it.',
        active: ['q', 'blk', 'a4'],
      },
      {
        caption: 'Where loss is acceptable, such as debug samples, the queue drops by a rule and counts the drops.',
        active: ['q', 'drop', 'a5'],
      },
    ],
  },
  {
    id: 'd26-5-durable-buffer',
    title: 'A durable buffer moves the problem to age',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'ingest-api', sub: '202 after send', col: 0, row: 0 },
      { id: 'sqs', kind: 'queue', label: 'SQS', sub: 'retention 4 d', col: 1, row: 0 },
      { id: 'wk', kind: 'process', label: 'Workers', sub: 'pull at own rate', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', col: 3, row: 0 },
      { id: 'age', kind: 'note', label: 'age alarm: 1 d', col: 1, row: 1 },
    ],
    edges: [
      { id: 'd1', from: 'api', to: 'sqs', kind: 'sync', label: 'SendMessage' },
      { id: 'd2', from: 'wk', to: 'sqs', kind: 'sync', label: 'receive' },
      { id: 'd3', from: 'wk', to: 'pg', kind: 'sync', label: 'INSERT' },
      { id: 'd4', from: 'sqs', to: 'age', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The API returns 202 only after `SendMessage` succeeds. An acknowledged event is now on disk in the broker.',
        active: ['api', 'sqs', 'd1'],
        packet: 'd1',
      },
      {
        caption: 'Workers pull only when they have capacity. This is natural backpressure: the database never sees more than the workers send.',
        active: ['wk', 'sqs', 'pg', 'd2', 'd3'],
        packet: 'd3',
      },
      {
        caption: 'SQS is bounded by age, not by count. A message older than the retention is deleted with no error, so alarm on age well before it.',
        active: ['sqs', 'age', 'd4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.5',
  title: 'Backpressure and bounded queues',
  minutes: 22,
  objectives: [
    'Find an unbounded queue. Predict its failure under overload.',
    'Calculate a queue bound from the service rate and the maximum acceptable wait.',
    'Select the full-queue action for three flows: reject, block the producer, or drop.',
  ],
  pretest: [
    {
      id: '26.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An API returns 202, puts each event in an in-memory array, and a loop writes the array to the database. Events arrive faster than the database can take them, for 20 minutes. What happens?',
      options: [
        {
          id: 'a',
          text: 'The array grows until the process runs out of memory. The process dies, and every buffered event is lost after its 202.',
          correct: true,
          why: 'Nothing limits the array, so memory grows with the excess. The 202 told the clients that the events were safe, so they will not resend.',
        },
        {
          id: 'b',
          text: 'The API slows down, so the clients send less.',
          correct: false,
          why: 'The handler returns 202 at once, whatever the array size. The clients get no signal, so they keep sending.',
        },
        {
          id: 'c',
          text: 'The database rejects the excess, and the API returns errors.',
          correct: false,
          why: 'The database sees only the flush rate. The excess waits in the array, where the API never reports it.',
        },
        {
          id: 'd',
          text: 'The events wait in the array and are written later, with no loss.',
          correct: false,
          why: 'This is true only if the spike ends before memory runs out, and the process never restarts. A 20-minute spike can pass the limit.',
        },
      ],
      explanation: 'An unbounded in-memory queue hides overload until it fails all at once. A queue needs a bound and a full action.',
    },
    {
      id: '26.5.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'Events arrive at 4,000/s. The consumer can handle 2,500/s. How many events wait in the queue after 60 s, if it started empty?',
      unit: 'events',
      answer: 90000,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: ['Growth: 4,000 − 2,500 = 1,500 events/s.', 'After 60 s: 1,500 × 60 = 90,000 events.'],
      explanation: 'When arrivals are faster than service, the queue grows by the difference each second, and the wait grows with it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`ingest-api` takes telemetry events at 1,000 events/s. It returns 202, puts each event in an in-process array, and a flush loop writes to PostgreSQL at up to 2,500 events/s. The container has a 2 GiB memory limit.',
    },
    {
      kind: 'p',
      text: 'A customer backfill sends 4,000 events/s for 20 minutes. After about 9 minutes, the container is OOM-killed and restarts. About 800,000 events are lost, and each of them got a 202. You must predict this, size a bound, and review the agent code.',
    },
  ],
  segments: [
    {
      id: '26.5.s1',
      heading: 'Queues hide at every hop',
      blocks: [
        {
          kind: 'p',
          text: 'Every place where work waits is a queue. Each one needs a bound and a full action. An {{term:unbounded-queue}} hides overload until memory runs out.',
        },
        { kind: 'diagram', diagramId: 'd26-5-hidden-queues', caption: 'Step through the queues on one ingest request.' },
        {
          kind: 'list',
          items: [
            'In-process arrays, maps, and promise chains.',
            '`Promise.all` over input of any length.',
            'Stream buffers and the {{term:pool-wait-queue}} of a connection pool.',
            'The socket {{term:accept-queue|accept backlog}} and broker queues.',
            'A large request body or batch, which is a queue in memory.',
          ],
        },
      ],
    },
    {
      id: '26.5.s2',
      heading: 'Overload math',
      blocks: [
        {
          kind: 'p',
          text: 'When arrival λ is higher than service μ, the queue grows by λ − μ per second. {{term:littles-law|Little’s law}} gives the wait: queue length ÷ μ. Memory is queue length × item size.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'ingest-api heap during the backfill (excess 1,500 events/s)',
            unit: 'MB',
            x: ['0 s', '120 s', '240 s', '360 s', '480 s', '530 s'],
            series: [{ label: 'heap used', points: [400, 760, 1120, 1480, 1840, 1990] }],
            threshold: { value: 2048, label: 'limit 2 GiB' },
          },
        },
        {
          kind: 'table',
          head: ['Time into spike', 'Buffered events', 'Wait before write'],
          rows: [
            ['120 s', '180,000', '72 s'],
            ['240 s', '360,000', '144 s'],
            ['480 s', '720,000', '288 s'],
            ['530 s', '795,000, then OOM kill', 'all lost'],
          ],
        },
        {
          kind: 'p',
          text: 'Past the client timeout, the server does {{term:wasted-work}} for clients that left. Throughput stays high, but {{term:goodput}} falls toward zero (24.3).',
        },
        {
          kind: 'ask',
          question: 'The flush loop writes 2,500 events/s the whole time. Why is that not good news?',
          answer:
            'The loop writes old events, while new ones wait longer and longer. In a synchronous API, the clients of those old requests have already given up. Throughput is at its maximum, and the useful share of it falls.',
        },
      ],
    },
    {
      id: '26.5.s3',
      heading: 'Bound and full action',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:bounded-queue}} has a {{term:queue-bound}}: service rate × maximum acceptable wait. It also has a {{term:full-queue-action}}, chosen from what the producer can do.',
        },
        { kind: 'diagram', diagramId: 'd26-5-full-queue-actions', caption: 'Step through the three full actions.' },
        {
          kind: 'table',
          head: ['Flow', 'Full action', 'Mechanism'],
          rows: [
            ['Synchronous API', 'Reject at once', '429 or 503 with `Retry-After`'],
            ['Stream or file reader', '{{term:producer-blocking|Block the producer}}', '{{term:stream-backpressure|Stream backpressure}}: `write()` returns false, then wait for `drain`'],
            ['Broker consumer', 'Pull only with capacity', 'Receive fewer messages, no local buffer'],
            ['Debug samples, metrics previews', '{{term:drop-policy|Drop by a rule}}', 'Drop oldest or newest, count the drops'],
          ],
        },
        {
          kind: 'p',
          text: 'Before work starts, an {{term:expired-deadline-drop}} removes a request whose deadline has passed. Limit the body size and the batch length at the edge of the process, before parsing.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A {{term:body-size-limit}} of 200 MB lets one request take a large part of a 2 GiB heap. A few such requests at once cause an OOM kill. A body limit is a security control, not only a performance setting.',
        },
      ],
    },
    {
      id: '26.5.s4',
      heading: 'A durable buffer moves the problem to age',
      blocks: [
        {
          kind: 'p',
          text: 'Put the spike in a broker queue, a {{term:durable-buffer}}. Return 202 only after the send succeeds (12.2). Workers pull at their own rate, which is natural {{term:backpressure}}.',
        },
        { kind: 'diagram', diagramId: 'd26-5-durable-buffer', caption: 'Step through the durable path.' },
        {
          kind: 'p',
          text: 'SQS is bounded by age: the default retention is 4 days, and the maximum is 14 days. Alarm on `ApproximateAgeOfOldestMessage` well below the retention, for example at 25% of it.',
        },
        {
          kind: 'ask',
          question: 'Azure Service Bus is bounded by size, and SQS by age. How does a full queue look to the producer in each case?',
          answer:
            'Service Bus rejects the send with a quota error, so the producer knows and can push back. SQS accepts the send, and later deletes the old message with no error. With SQS, only the age alarm shows the loss in time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the ingest-api failure and size a bound',
    problem: [
      {
        kind: 'p',
        text: 'Spike: 4,000 events/s for 20 minutes. Flush rate: 2,500 events/s. Event size in memory: about 2 KB. Container limit 2 GiB, base memory 400 MB. Normal traffic: 1,000 events/s. Maximum acceptable wait: 2 s.',
      },
    ],
    steps: [
      { text: 'Excess: 4,000 − 2,500 = 1,500 events/s.', fade: 0 },
      { text: 'Memory growth: 1,500 × 2 KB = 3 MB/s.', fade: 1 },
      { text: 'Free memory: about 2 GB − 400 MB = 1.6 GB. Time to OOM: 1.6 GB ÷ 3 MB/s ≈ 530 s ≈ 9 minutes.', fade: 1 },
      { text: 'Loss: about 1,500 × 530 ≈ 800,000 events, all acknowledged with 202.', fade: 0 },
      { text: 'Bound: 2,500 events/s × 2 s = 5,000 events, about 10 MB. When full, return 503 with `Retry-After`.', fade: 0 },
      {
        text: 'Durable option: send to SQS before 202. Backlog after the spike: 1,500 × 1,200 s = 1.8 million. Drain at 2,500 − 1,000 = 1,500 events/s: about 20 minutes (12.8).',
        fade: 2,
      },
    ],
    result:
      'The unbounded buffer turns a 20-minute spike into a 9-minute OOM cycle with silent loss. A bound of 5,000 caps memory at about 10 MB and tells the client to slow down. A durable buffer keeps every event and drains in 20 minutes.',
  },
  failureModes: [
    {
      title: 'Heap growth to OOM',
      symptom: 'The service restarts every 9 minutes during a traffic spike. Customers report missing events.',
      signals:
        'Container memory rises in a straight line. {{term:event-loop-lag|Event-loop lag}} rises as garbage collection works harder. Then the container exits with code 137 (`OOMKilled`), and the cycle repeats. If the V8 heap limit is lower than the container limit, the process stops first with `JavaScript heap out of memory` (exit code 134).',
      fix: 'Bound the buffer, reject when it is full, and acknowledge only after a durable write.',
    },
    {
      title: 'Work for clients that left',
      symptom: 'The server is at full throughput, but almost every client sees timeouts.',
      signals:
        'Server p99 is 30 s while the client timeout is 5 s. Logs show writes to closed sockets: `EPIPE` and `ECONNRESET`.',
      fix: 'Drop requests whose deadline has passed before work starts, and cap the queue wait with a bound.',
    },
    {
      title: 'Broker backlog past retention',
      symptom: 'Counts in the warehouse are lower than the producer counts, and no error appears.',
      signals:
        '`ApproximateAgeOfOldestMessage` reached 345,600 s (4 days). The consumer count of processed messages is lower than the producer count of sent messages.',
      fix: 'Alarm on age at a fraction of the retention, scale the consumers, and set the retention to 14 days for this queue.',
    },
  ],
  drill: {
    id: '26.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the ingest handler for `ingest-api` (4 instances, 2 GiB memory limit each, PostgreSQL with 200 `max_connections`). Review it. Mark each line that can lose acknowledged events or let one client exhaust the process.',
    artifact: {
      title: 'ingest-api/server.ts',
      language: 'ts',
      lines: [
        '// ingest-api/server.ts (agent output)',
        "import express from 'express';",
        "import { Pool } from 'pg';",
        '',
        'const app = express();',
        "app.use(express.json({ limit: '200mb' })); // large customer batches",
        'const pool = new Pool({ max: 20 });',
        '',
        'type Event = { tenantId: string; ts: string; name: string; props: Record<string, unknown> };',
        'const buffer: Event[] = [];',
        '',
        "app.post('/v1/events', (req, res) => {",
        '  const events: Event[] = Array.isArray(req.body.events) ? req.body.events : [];',
        '  buffer.push(...events);',
        '  if (buffer.length >= 500) void tick();',
        '  res.status(202).json({ accepted: events.length });',
        '});',
        '',
        'async function insertEvent(e: Event) {',
        "  await pool.query('INSERT INTO events (tenant_id, ts, name, props) VALUES ($1, $2, $3, $4)', [e.tenantId, e.ts, e.name, e.props]);",
        '}',
        '',
        'async function flush() {',
        '  const batch = buffer.splice(0, buffer.length);',
        '  if (batch.length === 0) return;',
        '  await Promise.all(batch.map(insertEvent));',
        '}',
        '',
        'let flushing = false;',
        'async function tick() {',
        '  if (flushing) return;',
        '  flushing = true;',
        '  try { await flush(); } finally { flushing = false; }',
        '}',
        'setInterval(tick, 100); // flush every 100 ms, or at 500 events',
        '',
        'app.listen(8080);',
      ],
    },
    defects: [
      {
        lines: [10, 14, 16],
        title: 'Unbounded buffer, and 202 before any durable write',
        why: 'The array has no cap, so a spike above the flush rate grows the heap until the OOM kill. Every event in the array already got a 202, so the clients never resend it.',
        fix: 'Cap the buffer at about 5,000 events and return 503 with `Retry-After` when it is full. Better: send to a durable queue and return 202 only after the send succeeds.',
      },
      {
        lines: [7, 24, 26],
        title: 'Unbounded fan-out into the pool wait queue',
        why: '`splice` takes the whole buffer, and `Promise.all` starts one insert per event. With 500,000 events, 500,000 queries wait for 20 connections. The pool has no `connectionTimeoutMillis`, so the waits never end and hold memory.',
        fix: 'Take at most one batch, for example 500 events, and write it as one multi-row `INSERT` or `COPY`. Set `connectionTimeoutMillis` on the pool.',
      },
      {
        lines: [6, 13],
        title: 'One request can fill the heap',
        why: 'A 200 MB body limit and no batch-length limit let one request take a large part of the 2 GiB heap. A few such requests at once crash the instance for every tenant.',
        fix: 'Set the body limit to the largest real batch, for example 1 MB, and reject batches above 1,000 events with 413.',
      },
    ],
    decoys: [
      {
        lines: [15, 35],
        why: 'A flush every 100 ms or at 500 events, whichever comes first, is a normal batching rule. The defect is what one flush does, not when it starts.',
      },
      {
        lines: [31],
        why: 'The `flushing` guard stops two flushes from running at once. This is correct, and it limits concurrent flushes to one.',
      },
    ],
    explanation:
      'The defects compound. The large body limit lets one client add a huge batch. The unbounded buffer accepts it with a 202. The unbounded fan-out then turns it into hundreds of thousands of waiting queries. Each layer needs a bound and a full action.',
  },
  retrieval: [
    {
      id: '26.5.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. `ingest-api` (one container, 2 GiB limit) restarts again and again since 14:07. One tenant started a backfill at 13:58. Diagnose and select the actions.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'ingest-api container: memory and write rate',
                unit: 'MB',
                x: ['13:56', '14:00', '14:04', '14:06', '14:08', '14:12', '14:15'],
                series: [
                  { label: 'container memory', points: [430, 760, 1480, 1840, 580, 1300, 1840] },
                  { label: 'PostgreSQL insert rate (×10 events/s)', points: [100, 250, 250, 250, 250, 250, 250] },
                ],
                threshold: { value: 2048, label: 'limit 2 GiB' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'container events and ingest-api log',
                language: 'log',
                lines: [
                  '2026-11-30T14:07:02Z ingest-api container exited: reason=OOMKilled exit_code=137 restarts=1',
                  '{"level":"info","time":"2026-11-30T14:07:13.114Z","msg":"listening","port":8080}',
                  '{"level":"info","time":"2026-11-30T14:12:40.533Z","msg":"accepted","tenant":"t_4471","events":5000,"status":202}',
                  '{"level":"warn","time":"2026-11-30T14:12:40.871Z","msg":"event loop lag","lag_ms":412}',
                ],
              },
            },
          ],
          prompt: 'What causes the restarts?',
          options: [
            {
              id: 'a',
              text: 'Arrivals are above the 2,500 events/s write rate, and the in-memory buffer grows until the OOM kill.',
              correct: true,
              why: 'Memory rises in a straight line while the insert rate is flat at its maximum. The excess can only wait in memory, and exit code 137 confirms the kill.',
            },
            {
              id: 'b',
              text: 'A memory leak in the new release.',
              correct: false,
              why: 'A leak grows with time or with requests at any rate. Here the growth started with the backfill, and the write rate is at its ceiling, which points at the queue.',
            },
            {
              id: 'c',
              text: 'PostgreSQL is down, so writes fail and events stay in memory.',
              correct: false,
              why: 'The insert rate stays at 2,500 events/s. The database is working at full speed.',
            },
            {
              id: 'd',
              text: 'The event-loop lag makes the process crash.',
              correct: false,
              why: 'Lag is a result of the large heap and garbage collection, not the cause. A slow loop does not kill a process.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The gateway has a per-tenant rate limit that you can change in one minute. Tenant `t_4471` sends 3,000 of the 4,000 events/s. The other tenants send 1,000 events/s in total. PostgreSQL CPU is at 95%, so it cannot take more than about 2,500 inserts/s.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Set the gateway limit for `t_4471` to about 1,000 events/s, with 429 and `Retry-After`.',
              correct: true,
              why: 'Total arrivals drop to about 2,000 events/s, below the 2,500 write rate. The buffer stops growing, and the backfill client slows down and retries.',
            },
            {
              id: 'b',
              text: 'Raise the container memory limit to 8 GiB.',
              correct: false,
              why: 'The buffer still grows at 3 MB/s, so a longer spike still ends in an OOM kill, with far more acknowledged events lost at once. The resize also restarts the container and drops the events that are in the buffer now.',
            },
            {
              id: 'c',
              text: 'Restart the `ingest-api` container to clear the memory.',
              correct: false,
              why: 'A restart drops every buffered event, and the buffer fills again at once because the arrivals did not change.',
            },
            {
              id: 'd',
              text: 'Scale `ingest-api` from 1 to 4 containers.',
              correct: false,
              why: 'The bottleneck is the database write rate. More containers accept more events into more buffers, and each one opens 20 more connections to a database at 95% CPU.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'After the limit, memory is flat. The postmortem needs one action that stops the loss of acknowledged events in the next spike, whatever its source.',
            },
          ],
          prompt: 'Which action item do you select?',
          options: [
            {
              id: 'a',
              text: 'Send each batch to SQS and return 202 only after the send succeeds; workers write to PostgreSQL at their own rate.',
              correct: true,
              why: 'An acknowledged event is then on disk. A spike becomes a backlog with an age alarm, not a memory problem.',
            },
            {
              id: 'b',
              text: 'Add an alert on container memory above 80%.',
              correct: false,
              why: 'The alert gives a few minutes of warning but does not stop the loss. Events still get 202 before they are safe.',
            },
            {
              id: 'c',
              text: 'Ask tenants to send backfills at night.',
              correct: false,
              why: 'This depends on every client following a rule. The service must protect itself.',
            },
            {
              id: 'd',
              text: 'Flush the buffer every 10 ms instead of every 100 ms.',
              correct: false,
              why: 'The flush interval does not change the write rate of the database. The buffer grows at the same speed.',
            },
          ],
        },
      ],
      debrief: [
        'A straight memory line with a flat write rate at its ceiling is the shape of an unbounded queue under overload.',
        'The first mitigation lowered the arrivals below the service rate. Memory and restarts do not fix the rate gap.',
        'The lasting fix makes the 202 true: acknowledge after a durable write, and let the queue age, not the heap, absorb the spike.',
      ],
      explanation:
        'Compare arrivals with the service rate first. If arrivals are higher, the only fixes are less arrival, more service, or a bounded place to wait.',
    },
    {
      id: '26.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A service buffers jobs in memory. Arrivals: 3,000 jobs/s. Processing: 2,000 jobs/s. Each job uses 4 KB in memory. Free memory: 1 GB. After how many seconds does the process run out of memory?',
      unit: 's',
      answer: 250,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Excess: 3,000 − 2,000 = 1,000 jobs/s.',
        'Memory growth: 1,000 × 4 KB = 4 MB/s.',
        'Time: 1,000 MB ÷ 4 MB/s = 250 s, about 4 minutes.',
      ],
      explanation: 'The time to OOM is free memory ÷ (excess rate × item size). It is often only minutes, so a spike alert based on daily trends is too slow.',
    },
    {
      id: '26.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A worker processes 800 items/s. The product allows a maximum wait of 0.5 s in the in-process queue. What queue bound do you set?',
      unit: 'items',
      answer: 400,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: ['Bound = service rate × maximum wait.', '800 × 0.5 = 400 items.'],
      explanation: 'A bound from the wait target keeps both memory and latency inside known limits. A larger bound only adds wait time that clients do not accept.',
    },
    {
      id: '26.5.r4',
      type: 'match',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt: 'Match each flow with the full-queue action that fits it.',
      pairs: [
        { id: 'a', left: 'Synchronous checkout API', right: 'Reject at once with 503 and Retry-After' },
        { id: 'b', left: 'Log shipper that reads a local file', right: 'Block the producer until space frees' },
        { id: 'c', left: 'Debug trace samples', right: 'Drop by a rule and count the drops' },
        { id: 'd', left: 'Worker that reads from SQS', right: 'Receive only when it has capacity' },
      ],
      explanation:
        'Select the action from what the producer can do. A user waiting on an API cannot be blocked for long. A file can wait. Samples can be lost. A broker consumer can pull less.',
    },
    {
      id: '26.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Clients time out after 5 s. Under overload, server p99 is 30 s and the server runs at its maximum throughput of 2,000 requests/s. What is the approximate goodput?',
      options: [
        {
          id: 'a',
          text: 'Near zero. Most requests finish after their client has left.',
          correct: true,
          why: 'With a 30 s p99, most requests wait longer than 5 s in the queue. The server completes work, but nobody receives it.',
        },
        {
          id: 'b',
          text: '2,000 requests/s, the full throughput.',
          correct: false,
          why: 'Throughput counts finished work. Goodput counts work that reached the client in time, which excludes the late answers.',
        },
        {
          id: 'c',
          text: 'About 1,000 requests/s, half of the throughput.',
          correct: false,
          why: 'There is no reason for half. The share in time depends on the queue wait, which is far above the timeout for most requests.',
        },
        {
          id: 'd',
          text: 'It cannot be estimated without CPU data.',
          correct: false,
          why: 'The wait and the timeout are enough. CPU only shows that the server is busy.',
        },
      ],
      explanation: 'Drop requests whose deadline has passed before work starts, and bound the queue so that the wait stays under the client timeout.',
    },
    {
      id: '26.5.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'e'],
      prompt: 'An SQS queue has the default retention. The consumer stops for 5 days, and nobody notices. What happens to the messages?',
      options: [
        {
          id: 'a',
          text: 'Messages older than 4 days are deleted with no error to the producer or the consumer.',
          correct: true,
          why: 'The default retention is 4 days. SQS removes older messages, and nothing reports the loss.',
        },
        {
          id: 'b',
          text: 'SQS rejects new sends when the queue is full.',
          correct: false,
          why: 'SQS has no practical count limit for a standard queue. It is bounded by age, not size.',
        },
        {
          id: 'c',
          text: 'The messages move to the dead-letter queue.',
          correct: false,
          why: 'A message moves to the dead-letter queue after too many receives. A message that is never received expires at the end of its retention, with no move.',
        },
        {
          id: 'd',
          text: 'The messages stay until a consumer reads them.',
          correct: false,
          why: 'Every message has a retention limit of at most 14 days.',
        },
      ],
      explanation: 'Alarm on `ApproximateAgeOfOldestMessage` at a fraction of the retention, so that a stopped consumer pages long before data is lost.',
    },
  ],
  checklist: [
    'Every in-process queue, buffer, and fan-out has a bound.',
    'Each bound comes from the service rate and the maximum acceptable wait.',
    'Each full queue rejects, blocks, or drops by a stated rule.',
    'The service returns 202 only after a durable write.',
    'Body size and batch length are limited, and each broker queue has an age alarm below its retention.',
  ],
  glossary: [
    'bounded-queue',
    'unbounded-queue',
    'queue-bound',
    'full-queue-action',
    'producer-blocking',
    'drop-policy',
    'goodput',
    'wasted-work',
    'expired-deadline-drop',
    'durable-buffer',
    'stream-backpressure',
    'body-size-limit',
  ],
};
