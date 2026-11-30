import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'delivery-attempt',
    term: 'Delivery attempt',
    definition:
      'One try to send one webhook event to one endpoint. The sender records its time, status code or error, and duration, and plans the next attempt if it failed.',
    aws: 'EventBridge API destinations (retry policy)',
    gcp: 'Cloud Tasks (HTTP targets)',
    azure: 'Event Grid (webhook handlers)',
  },
  {
    id: 'retry-class',
    term: 'Retry class',
    definition:
      'A group of results that get the same retry decision. For webhooks: retry on connect errors, timeouts, 408, 429, and 5xx. Stop on other 4xx.',
  },
  {
    id: 'webhook-signature',
    term: 'Webhook signature',
    definition:
      'An HMAC that the sender computes over the event id, a timestamp, and the exact body bytes, with a secret per endpoint. The receiver computes it again to prove the sender and the body.',
  },
  {
    id: 'replay-window',
    term: 'Replay window',
    definition:
      'The time range, for example 5 minutes, in which a receiver accepts a signed timestamp. An attacker who copies an old delivery cannot send it again later.',
  },
  {
    id: 'per-endpoint-concurrency-cap',
    term: 'Per-endpoint concurrency cap',
    definition:
      'A maximum number of sends in flight to one endpoint at the same time. It stops one slow endpoint from taking all the workers of a shared pool.',
  },
  {
    id: 'endpoint-auto-disable',
    term: 'Endpoint auto-disable',
    definition:
      'A sender rule that stops deliveries to an endpoint after it fails for a long time, for example 5 days, and notifies its owner. The events stay stored for a manual replay.',
  },
  {
    id: 'signing-secret-rotation',
    term: 'Signing secret rotation',
    definition:
      'A change from an old signing secret to a new one with no failed deliveries. During an overlap period, the sender sends two signatures, one per secret.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd08-3-webhook-flow',
    title: 'Store first, then send from workers',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'bi', kind: 'service', label: 'billing', sub: 'invoice.paid', col: 0, row: 0 },
      { id: 'st', kind: 'datastore', label: 'deliveries', sub: '1 row per endpoint', col: 1, row: 0 },
      { id: 'wk', kind: 'process', label: 'workers', sub: 'claim due rows', col: 2, row: 0 },
      { id: 'ep', kind: 'external', label: 'customer', sub: 'endpoint', col: 3, row: 0 },
      { id: 'nt', kind: 'note', label: 'next_attempt_at', sub: 'backoff + jitter', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'bi', to: 'st', kind: 'async', label: 'event + rows' },
      { id: 'a2', from: 'wk', to: 'st', kind: 'sync', label: 'claim', labelSide: 'b' },
      { id: 'a3', from: 'wk', to: 'ep', kind: 'sync', label: 'signed POST' },
      { id: 'a4', from: 'ep', to: 'wk', kind: 'reply', label: 'status', labelSide: 'b' },
      { id: 'a5', from: 'wk', to: 'nt', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Billing stores the event and one delivery row per subscribed endpoint. The API request of the user ends here.',
        active: ['bi', 'st', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'A worker claims a row whose next attempt time has come.',
        active: ['wk', 'st', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'The worker sends a signed `POST` with a short timeout.',
        active: ['wk', 'ep', 'a3'],
        packet: 'a3',
      },
      {
        caption: 'A `2xx` marks the row as delivered. The worker records the status and duration of every attempt.',
        active: ['ep', 'wk', 'a4'],
        packet: 'a4',
      },
      {
        caption: 'A timeout or `503` sets the next attempt time with backoff and jitter. The row stays in the store until it succeeds or stops.',
        active: ['wk', 'nt', 'a5'],
        failed: ['a3'],
      },
    ],
  },
  {
    id: 'd08-3-retry-classes',
    title: 'Response classes and the retry decision',
    cols: 3,
    rows: 6,
    nodes: [
      { id: 'c2', kind: 'note', label: '2xx', col: 0, row: 0 },
      { id: 'ct', kind: 'note', label: 'timeout, reset', sub: 'connect error', col: 0, row: 1 },
      { id: 'c4r', kind: 'note', label: '408, 429', sub: 'obey Retry-After', col: 0, row: 2 },
      { id: 'c5', kind: 'note', label: '5xx', col: 0, row: 3 },
      { id: 'c4', kind: 'note', label: 'other 4xx', sub: '400, 401, 404, 410', col: 0, row: 4 },
      { id: 'c3', kind: 'note', label: '3xx', sub: 'not followed', col: 0, row: 5 },
      { id: 'ok', kind: 'note', label: 'delivered', col: 2, row: 0 },
      { id: 'rt', kind: 'note', label: 'retry later', sub: 'backoff + jitter', col: 2, row: 2 },
      { id: 'sp', kind: 'note', label: 'stop', sub: 'alert the owner', col: 2, row: 4 },
    ],
    edges: [
      { id: 'e1', from: 'c2', to: 'ok', kind: 'link' },
      { id: 'e2', from: 'ct', to: 'rt', kind: 'link' },
      { id: 'e3', from: 'c4r', to: 'rt', kind: 'link' },
      { id: 'e4', from: 'c5', to: 'rt', kind: 'link' },
      { id: 'e5', from: 'c4', to: 'sp', kind: 'link' },
      { id: 'e6', from: 'c3', to: 'sp', kind: 'link' },
    ],
  },
  {
    id: 'd08-3-hol-workers',
    title: 'One slow endpoint takes the shared pool',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'w1', kind: 'process', label: 'worker 1', col: 0, row: 0 },
      { id: 'w2', kind: 'process', label: 'worker 2', col: 0, row: 1 },
      { id: 'w3', kind: 'process', label: 'worker 3', col: 0, row: 2 },
      { id: 'w64', kind: 'process', label: 'worker 64', col: 0, row: 3 },
      { id: 'nt', kind: 'note', label: '64 of 64 busy', sub: 'all on one host', col: 2, row: 0 },
      { id: 'sl', kind: 'external', label: 'big customer', sub: '30 s per send', col: 2, row: 1 },
      { id: 'h1', kind: 'external', label: 'customer B', sub: 'healthy, waits', col: 2, row: 2 },
      { id: 'h2', kind: 'external', label: 'customer C', sub: 'healthy, waits', col: 2, row: 3 },
    ],
    edges: [
      { id: 'x1', from: 'w1', to: 'sl', kind: 'sync' },
      { id: 'x2', from: 'w2', to: 'sl', kind: 'sync' },
      { id: 'x3', from: 'w3', to: 'sl', kind: 'sync' },
      { id: 'x4', from: 'w64', to: 'sl', kind: 'sync' },
    ],
    failures: ['sl'],
  },
  {
    id: 'd08-3-webhook-sign',
    title: 'Sign and verify one delivery',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'sd', kind: 'service', label: 'sender', sub: 'webhook worker', col: 0, row: 0 },
      { id: 'sc', kind: 'note', label: 'whsec_ secret', sub: 'one per endpoint', col: 0, row: 1 },
      { id: 'rc', kind: 'external', label: 'receiver', sub: 'customer endpoint', col: 2, row: 0 },
      { id: 'rn', kind: 'note', label: 'checks', sub: 'window, HMAC, id', col: 2, row: 1 },
    ],
    edges: [
      { id: 'k', from: 'sc', to: 'sd', kind: 'link' },
      { id: 'h', from: 'sd', to: 'rc', kind: 'sync', label: 'POST + headers' },
      { id: 'v', from: 'rc', to: 'rn', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The sender builds the signed string `id.timestamp.body` from the exact body bytes that it will send.',
        active: ['sd'],
      },
      {
        caption: 'The sender computes HMAC-SHA256 over that string with the secret of this endpoint.',
        active: ['sd', 'sc', 'k'],
      },
      {
        caption: 'The sender sends the body with `webhook-id`, `webhook-timestamp`, and `webhook-signature` headers.',
        active: ['sd', 'rc', 'h'],
        packet: 'h',
      },
      {
        caption: 'The receiver rejects a timestamp that is more than 5 minutes from its own clock.',
        active: ['rc', 'rn', 'v'],
      },
      {
        caption: 'The receiver computes the HMAC over the raw body and compares in constant time. Then it drops a duplicate event id.',
        active: ['rc', 'rn'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '08.3',
  title: 'Webhooks: delivery, retries, and signing',
  minutes: 24,
  objectives: [
    'Find the delivery, signing, and retry defects in a webhook sender design.',
    'Specify the retry classes, the retry schedule, the timeouts, and the disable rule for a webhook sender.',
    'State the checks that a receiver does with the signature, the timestamp, and the event id.',
  ],
  pretest: [
    {
      id: '08.3.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt:
        'A webhook sender has 64 shared workers. One customer endpoint hangs for 30 s on each request and gets 10 events per second. How many workers does this endpoint need to keep up with its events?',
      options: [
        {
          id: 'a',
          text: '300, so it takes all 64 workers and the queue for every customer grows.',
          correct: true,
          why: 'Little\'s Law: 10 events per second × 30 s = 300 sends in flight. The pool has 64, so this endpoint takes all of them.',
        },
        {
          id: 'b',
          text: '10, one per event per second.',
          correct: false,
          why: 'This ignores the time per send. Each send holds a worker for 30 s, not 1 s.',
        },
        {
          id: 'c',
          text: '30, one per second of wait.',
          correct: false,
          why: 'This ignores the arrival rate. Ten new events arrive in each of those 30 seconds.',
        },
        {
          id: 'd',
          text: '0 after the first timeout, because the sender stops sending to a failed endpoint.',
          correct: false,
          why: 'A sender stops only if it has a rule for it. Most first designs retry and keep sending.',
        },
      ],
      explanation:
        'Workers in use = send rate × time per send. A slow endpoint costs more workers than a busy fast one.',
    },
    {
      id: '08.3.p2',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'A webhook sender gets these results. Which ones should it retry later? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`503 Service Unavailable`.',
          correct: true,
          why: 'A 5xx is a server-side failure that can be temporary.',
        },
        {
          id: 'b',
          text: '`429 Too Many Requests` with `Retry-After: 120`.',
          correct: true,
          why: 'The receiver asks for a delay. Retry after at least 120 s.',
        },
        {
          id: 'c',
          text: 'A connect timeout.',
          correct: true,
          why: 'The endpoint can be down for a short time. A retry later can succeed.',
        },
        {
          id: 'd',
          text: '`400 Bad Request`.',
          correct: false,
          why: 'The receiver rejected the payload. The same payload fails again, so a retry only adds load.',
        },
        {
          id: 'e',
          text: '`401 Unauthorized`.',
          correct: false,
          why: 'The receiver rejects the signature or the credentials. Retries do not fix this. Stop, and alert the endpoint owner.',
        },
      ],
      explanation: 'Retry the temporary classes: connect errors, timeouts, 408, 429, and 5xx. Stop on other 4xx.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A billing service sends `invoice.paid` webhooks to 4,000 customer endpoints with a shared pool of 64 workers. One large customer\'s endpoint hangs for 30 s per request and gets 10 events per second. By Little\'s Law it needs 300 workers.',
    },
    {
      kind: 'p',
      text: 'In 10 minutes all 64 workers wait on that one endpoint. The oldest undelivered event for every other customer is 45 minutes old. Customers open tickets about invoices that show as unpaid in their own systems.',
    },
  ],
  segments: [
    {
      id: '08.3.s1',
      heading: 'The delivery model',
      blocks: [
        {
          kind: 'p',
          text: 'Do not send a {{term:webhook}} in the request path. Store the event and one delivery row per endpoint in a durable store. Workers send from that store, and the sender records each {{term:delivery-attempt}}.',
        },
        { kind: 'diagram', diagramId: 'd08-3-webhook-flow', caption: 'Step through one event from the store to the customer endpoint.' },
        {
          kind: 'p',
          text: 'Delivery is {{term:at-least-once-delivery|at least once}}: a timeout after the receiver processed the event causes a second send. So each event has a stable event id, and the receiver uses it to drop duplicates, as an {{term:idempotency-key}} does. Webhooks have no order guarantee, so each payload also has a creation time.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Lesson 12.7 shows how to write the business row and the event in one atomic step. This lesson starts after the event is stored.',
        },
      ],
    },
    {
      id: '08.3.s2',
      heading: 'Retry classes and the schedule',
      blocks: [
        {
          kind: 'p',
          text: 'Sort each result into a {{term:retry-class}}. Retry on connect errors, timeouts, `408`, `429`, and `5xx`. For `429`, obey the {{term:retry-after}} header. Do not retry other `4xx`, and do not follow redirects, because lesson 08.4 shows the risk.',
        },
        { kind: 'diagram', diagramId: 'd08-3-retry-classes', caption: 'Each response class leads to one decision.' },
        {
          kind: 'p',
          text: 'Use {{term:exponential-backoff}} with {{term:retry-jitter|jitter}} over hours, as lesson 05.7 shows, then stop. Use short timeouts: about 3 s to connect and 10 s in total.',
        },
        {
          kind: 'table',
          head: ['Attempt', 'Delay after previous', 'Time since event'],
          rows: [
            ['1', '0', '0'],
            ['2', '1 min ± 20%', 'about 1 min'],
            ['3', '5 min ± 20%', 'about 6 min'],
            ['4', '30 min ± 20%', 'about 36 min'],
            ['5', '1 h ± 20%', 'about 1.6 h'],
            ['6', '3 h ± 20%', 'about 4.6 h'],
            ['7', '6 h ± 20%', 'about 10.6 h'],
            ['8', '12 h ± 20%', 'about 22.6 h, then stop'],
          ],
        },
        {
          kind: 'p',
          text: 'After several days of failure, apply {{term:endpoint-auto-disable|auto-disable}}: stop sending and notify the owner. Keep the events, and give the owner a manual replay.',
        },
      ],
    },
    {
      id: '08.3.s3',
      heading: 'Isolate endpoints from each other',
      blocks: [
        {
          kind: 'p',
          text: 'Workers needed = send rate × time per send, by {{term:littles-law}}. A slow endpoint multiplies the time per send, so it can take the full shared pool. Then all other customers wait behind it.',
        },
        { kind: 'diagram', diagramId: 'd08-3-hol-workers', caption: 'Every worker waits on one endpoint. Healthy endpoints get nothing.' },
        {
          kind: 'list',
          items: [
            'A {{term:per-endpoint-concurrency-cap}}, for example 4 sends in flight per endpoint.',
            'A fair scheduler, or one queue per endpoint or per tenant, so a busy endpoint cannot block the others.',
            'A pause of the endpoint after many failures in a row, for example 20.',
            'A send-rate cap per endpoint, so a receiver that recovers does not get all its backlog in one minute.',
          ],
        },
        {
          kind: 'ask',
          question: 'The team adds a 10 s timeout and a cap of 4 per endpoint. How many workers can the slow endpoint now take?',
          answer:
            'At most 4, because of the cap. The other 60 workers serve the other endpoints. The slow endpoint builds its own backlog, which is the correct place for the delay.',
        },
      ],
    },
    {
      id: '08.3.s4',
      heading: 'Sign each delivery',
      blocks: [
        {
          kind: 'p',
          text: 'Compute a {{term:webhook-signature|signature}}: {{term:hmac|HMAC}}-SHA256 over `id.timestamp.body`, with a secret for each endpoint. Sign the exact bytes that you send. The Standard Webhooks format sends `webhook-id`, `webhook-timestamp`, and `webhook-signature` headers.',
        },
        { kind: 'diagram', diagramId: 'd08-3-webhook-sign', caption: 'Step through the signature from the sender to the receiver checks.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'The receiver reads the raw body bytes, before any JSON parse.',
            'It rejects a timestamp outside the {{term:replay-window}} of about 5 minutes.',
            'It computes the HMAC and uses {{term:constant-time-comparison}} against each signature in the header.',
            'It drops a duplicate event id, then processes the event and returns `2xx` fast.',
          ],
        },
        {
          kind: 'p',
          text: 'For {{term:signing-secret-rotation}}, send two signatures during the overlap, one per secret. A static API key header proves the sender, but not the body, and it does not expire. AWS EventBridge API destinations send an API key, Basic, or OAuth credentials, and they do not sign the body.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A signature over the body only, with no timestamp, lets an attacker who copies one delivery send it again at any time. One secret for all customers lets any customer forge deliveries to every other customer.',
        },
      ],
    },
  ],
  worked: {
    title: 'Fix a webhook sender design note',
    problem: [
      {
        kind: 'p',
        text: 'An agent wrote this design note for the billing webhook sender. Review it and fix its delivery, retry, and signing rules.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'design note: billing webhooks (agent draft)',
          language: 'markdown',
          lines: [
            '- The invoice API calls each subscribed endpoint before it returns 200.',
            '- On failure, retry 3 times, 1 s apart.',
            '- One pool of 64 workers; timeout 60 s.',
            '- Header `X-Api-Key: <customer api key>` proves that we sent it.',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Find where the send happens and what is stored first. The send is in the API request path, and nothing is stored. Change it: store the event and one delivery row per endpoint, and send from workers.',
        fade: 0,
      },
      {
        text: 'Classify each response class. Retry on connect errors, timeouts, `408`, `429` with `Retry-After`, and `5xx`. Stop on other `4xx`. Do not follow `3xx`.',
        fade: 1,
      },
      {
        text: 'Check the schedule. Three retries 1 s apart cover only a 3-second outage. Use 8 attempts over about 24 h with exponential backoff and jitter. Disable the endpoint after 5 days of failure and notify the owner.',
        fade: 0,
      },
      {
        text: 'Calculate the workers that one slow endpoint takes: 10 events per second × 30 s = 300, more than the pool. Add a cap of 4 per endpoint and a 10 s total timeout.',
        fade: 0,
      },
      {
        text: 'Write the signature input and headers: HMAC-SHA256 over `webhook-id.webhook-timestamp.body` with a `whsec_` secret per endpoint. Send it as `webhook-signature: v1,<base64>`.',
        fade: 2,
      },
      {
        text: 'Check the receiver contract in the docs: a 5-minute window, a constant-time compare over the raw body, and dedupe by `webhook-id`.',
        fade: 0,
      },
    ],
    result:
      'The fixed design stores first and retries only the temporary classes on a jittered 24-hour schedule. It caps each endpoint, and it signs id, timestamp, and body with a secret per endpoint.',
  },
  failureModes: [
    {
      title: 'One slow endpoint stalls all deliveries',
      symptom: 'Customers report late webhooks. The delay is the same for all customers, not only for the slow one.',
      signals:
        'The oldest-pending-delivery age increases for all tenants. Worker utilization is 100%. In-flight sends are almost all to one host, and each one ends at the full timeout.',
      fix: 'Cap concurrency per endpoint and set a 10 s total timeout. Restarting the workers is the wrong first action: the same endpoint fills the pool again in minutes.',
    },
    {
      title: 'Retry burst on a receiver that recovers',
      symptom: 'The receiver returns `503` for 1 hour. It recovers, then fails again within a minute.',
      signals:
        'About 200,000 retries are due in the same minute after the recovery. The send rate to that host jumps from about 50 per second to more than 3,000 per second.',
      fix: 'Use jittered backoff, so retries spread out. Add a send-rate cap per endpoint that drains the backlog over time.',
    },
    {
      title: 'Every signature fails at receivers',
      symptom: 'After a sender change, all customers reject all deliveries.',
      signals:
        'Receivers log `signature mismatch` for 100% of deliveries. The sender signs `JSON.stringify(event)`, but the HTTP layer adds an `attempt` field and serializes the body again.',
      fix: 'Serialize the body once. Sign those exact bytes, and send the same bytes.',
    },
  ],
  drill: {
    id: '08.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['a', 'b'],
    prompt:
      'An agent wrote the design note and the worker for invoice webhooks. The sender serves 4,000 customer endpoints. Mark the lines that block approval.',
    artifact: {
      title: 'webhooks/DESIGN.md and webhooks/worker.ts',
      language: 'ts',
      lines: [
        '// ## Design note: invoice webhooks (agent draft)',
        '// - billing inserts one row per subscribed endpoint into webhook_deliveries, in the invoice transaction.',
        '// - A pool of 64 workers, shared by all endpoints, claims due rows with FOR UPDATE SKIP LOCKED.',
        '// - Each payload has `id` (evt_ + ULID) and `created_at`. Order is not guaranteed; receivers dedupe by id.',
        '// - Signature: HMAC-SHA256 of the body with WEBHOOK_SECRET, in the X-Signature header.',
        '// - Retry: any non-2xx result is retried after 1 s until it succeeds.',
        '',
        "import { createHmac } from 'node:crypto';",
        "import { db, sleep, type Delivery } from './db';",
        '',
        'const SECRET = process.env.WEBHOOK_SECRET!; // one secret for all endpoints',
        'const WORKERS = 64;',
        '',
        'async function sendOne(d: Delivery): Promise<void> {',
        '  const body = JSON.stringify(d.payload);',
        "  const signature = createHmac('sha256', SECRET).update(body).digest('hex');",
        '  const res = await fetch(d.url, {',
        "    method: 'POST',",
        "    headers: { 'content-type': 'application/json', 'x-signature': signature },",
        '    body,',
        "    redirect: 'manual',",
        '    signal: AbortSignal.timeout(60_000),',
        '  });',
        '  if (res.status >= 200 && res.status < 300) {',
        '    await db.markDelivered(d.id, res.status);',
        '  } else {',
        '    await db.reschedule(d.id, { delayMs: 1_000, lastStatus: res.status });',
        '  }',
        '}',
        '',
        'async function workerLoop(): Promise<never> {',
        '  for (;;) {',
        '    const d = await db.claimNextDue(); // oldest next_attempt_at first, any endpoint',
        '    if (!d) { await sleep(200); continue; }',
        '    await sendOne(d).catch((err) =>',
        '      db.reschedule(d.id, { delayMs: 1_000, lastError: String(err) }));',
        '  }',
        '}',
        '',
        'for (let i = 0; i < WORKERS; i++) void workerLoop();',
      ],
    },
    defects: [
      {
        lines: [6, 27, 36],
        title: 'Retries every non-2xx, every 1 s, with no limit',
        why: 'A `400` or `401` fails the same way forever, so these rows retry every second for the life of the system. A receiver that is down for an hour gets one retry per second per event, all aligned, and a burst when it recovers.',
        fix: 'Retry only connect errors, timeouts, `408`, `429` (obey `Retry-After`), and `5xx`. Use exponential backoff with jitter, about 8 attempts over 24 h, then stop and record the failure.',
      },
      {
        lines: [5, 11, 16],
        title: 'The signature has no timestamp or id, and one secret serves all customers',
        why: 'An attacker who copies one delivery can send it again at any time, and the signature still matches. Every customer knows the shared secret, so any customer can forge deliveries to every other customer.',
        fix: 'Use a secret per endpoint. Sign `id.timestamp.body` and send `webhook-id`, `webhook-timestamp`, and `webhook-signature`. Document a 5-minute window for receivers.',
      },
      {
        lines: [3, 12, 22, 33],
        title: 'A shared pool with no per-endpoint cap and a 60 s timeout',
        why: 'The workers take the oldest rows from any endpoint. An endpoint that hangs takes a worker for 60 s per send, so a few busy slow endpoints hold all 64 workers. Every other customer waits.',
        fix: 'Cap in-flight sends per endpoint, for example 4, and schedule fairly across endpoints. Set about 3 s to connect and 10 s in total.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A stable event id and a creation time, with no sequence number, is correct. The note states that order is not guaranteed, and receivers dedupe by id.',
      },
      {
        lines: [21],
        why: 'A webhook sender must not follow redirects to an address it did not check. `redirect: \'manual\'` stops the redirect, and the `3xx` is recorded as a failure.',
      },
    ],
    explanation:
      'The store-first model on line 2 is correct, so the design looks mature. The defects are in the policy: what to retry, what to sign, and how to share workers. Each one passes a test with one healthy endpoint.',
  },
  retrieval: [
    {
      id: '08.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['a', 'b'],
      prompt:
        'Incident drill. At 09:40, customers report webhooks that are 30 to 45 minutes late. The webhook sender has 64 shared workers. Find the cause and select the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Oldest pending delivery age, three tenants',
                unit: 'min',
                x: ['09:00', '09:10', '09:20', '09:30', '09:40'],
                series: [
                  { label: 'tenant acme', points: [0.2, 3, 14, 26, 38] },
                  { label: 'tenant globex', points: [0.1, 3, 13, 25, 37] },
                  { label: 'tenant initech', points: [0.1, 2, 13, 26, 38] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Worker utilization',
                unit: '%',
                x: ['09:00', '09:10', '09:20', '09:30', '09:40'],
                series: [{ label: 'busy workers / 64', points: [22, 100, 100, 100, 100] }],
                threshold: { value: 90, label: 'saturated' },
              },
            },
            {
              kind: 'ask',
              question: 'Need a hint?',
              answer: 'All tenants are late by the same amount. Ask what all tenants share.',
            },
          ],
          prompt: 'What does this evidence show?',
          options: [
            {
              id: 'a',
              text: 'The shared worker pool is saturated, so every tenant waits in the same queue.',
              correct: true,
              why: 'Utilization went to 100% at 09:10, and the age of all tenants grows at the same rate after that. The shared resource is the pool.',
            },
            {
              id: 'b',
              text: 'The three tenant endpoints are all slow.',
              correct: false,
              why: 'Three unrelated customers failing at the same minute is unlikely. Their equal delay points to a shared cause on the sender side.',
            },
            {
              id: 'c',
              text: 'The deliveries table is slow, so workers cannot claim rows.',
              correct: false,
              why: 'Workers that wait on claim queries are idle in the send path. Here they are busy, which points to the sends.',
            },
            {
              id: 'd',
              text: 'The sender lost events.',
              correct: false,
              why: 'The pending age grows, so the events are stored and waiting. Nothing shows a loss.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'table',
              head: ['Host', 'Events per second', 'In-flight sends', 'p50 send time'],
              rows: [
                ['hooks.bigretail.example', '10', '64', '60.0 s (timeout)'],
                ['api.acme.example', '0.4', '0', '180 ms'],
                ['webhooks.globex.example', '0.3', '0', '240 ms'],
                ['all other 3,997 hosts', '60 in total', '0', '210 ms'],
              ],
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'webhook-worker logs, 09:41',
                language: 'log',
                lines: [
                  '{"level":"warn","time":"2026-11-30T09:41:02.118Z","msg":"delivery attempt failed","endpoint":"hooks.bigretail.example","event_id":"evt_01JDXQ4M7Z","error":"TimeoutError: The operation was aborted due to timeout","duration_ms":60001,"attempt":14}',
                  '{"level":"warn","time":"2026-11-30T09:41:02.904Z","msg":"delivery attempt failed","endpoint":"hooks.bigretail.example","event_id":"evt_01JDXQ4N2K","error":"TimeoutError: The operation was aborted due to timeout","duration_ms":60000,"attempt":9}',
                ],
              },
            },
            {
              kind: 'p',
              text: 'The sender config has a `max_in_flight_per_host` setting and a `send_timeout_ms` setting. Both change at runtime with no deploy. Nobody set the cap, so it is unlimited.',
            },
            {
              kind: 'ask',
              question: 'Need a hint?',
              answer: 'Pick the action that frees workers within one minute and does not let the same host take them again.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Set a concurrency cap of 4 for `hooks.bigretail.example` and lower the total timeout to 10 s.',
              correct: true,
              why: 'The cap frees 60 workers as the current sends end, and the host cannot take them back. The short timeout frees the capped workers faster. The big customer waits in its own backlog.',
            },
            {
              id: 'b',
              text: 'Restart the worker pods to clear the stuck sends.',
              correct: false,
              why: 'Each claimed row for this host holds a worker for 60 s, and other sends take about 200 ms. So the new workers collect on the same host again, and the pool is full within a minute or two. The restart also drops the sends in flight.',
            },
            {
              id: 'c',
              text: 'Scale the pool from 64 to 300 workers.',
              correct: false,
              why: 'By Little\'s Law the host needs about 600 workers at a 60 s timeout. More workers also add database claim load, and the next slow host can take them again.',
            },
            {
              id: 'd',
              text: 'Delete the pending deliveries for `hooks.bigretail.example`.',
              correct: false,
              why: 'This loses events that the customer must receive. A cap gives the same relief and keeps the events.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'At 09:50 the cap is active. The oldest pending age of the other tenants drops to under 1 minute by 10:05. The big customer\'s endpoint is still slow.',
            },
            {
              kind: 'ask',
              question: 'Need a hint?',
              answer: 'Select the change that stops the next slow endpoint without a person on call.',
            },
          ],
          prompt: 'Which change goes into the postmortem as the main action item?',
          options: [
            {
              id: 'a',
              text: 'A default per-endpoint concurrency cap, fair scheduling across endpoints, a 10 s timeout, and an alert on in-flight sends per host.',
              correct: true,
              why: 'This makes isolation the default for all 4,000 endpoints. The alert shows the next slow host before the pool fills.',
            },
            {
              id: 'b',
              text: 'Ask the big customer to make its endpoint faster.',
              correct: false,
              why: 'You do not control customer endpoints. Any other customer can hang tomorrow.',
            },
            {
              id: 'c',
              text: 'A runbook step: restart the workers when the queue age is above 10 minutes.',
              correct: false,
              why: 'A restart does not free the pool, as step 2 showed. The runbook would repeat a wrong action.',
            },
            {
              id: 'd',
              text: 'Increase the pool to 1,000 workers permanently.',
              correct: false,
              why: 'This costs more and still lets one host take the pool, because nothing limits it.',
            },
          ],
        },
      ],
      debrief: [
        'Equal delay across all tenants pointed to a shared resource: the worker pool.',
        'In-flight sends per host found the one endpoint that held all 64 workers at the 60 s timeout.',
        'A per-endpoint cap was the first mitigation. A restart would refill the pool with the same host in about a minute.',
        'The lasting fix makes isolation the default, with an alert on in-flight sends per host.',
      ],
      explanation:
        'In a shared pool, one slow dependency takes all workers. Measure in-flight work per destination, and cap it per destination.',
    },
    {
      id: '08.3.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the blanks of this webhook sender spec. Give a value or a rule for each blank: retry on, do not retry on, redirects, schedule, timeouts, per-endpoint cap, disable rule, and replay.',
      artifact: {
        title: 'spec: webhook sender delivery (template)',
        language: 'markdown',
        lines: [
          '## Webhook sender: delivery rules',
          'Retry on: ____',
          'Do not retry on: ____',
          'Redirects: ____',
          'Schedule: ____ attempts over ____, exponential backoff with ____',
          'Timeouts: connect ____, total ____',
          'Per-endpoint cap: ____ sends in flight',
          'Disable rule: ____',
          'Replay: ____',
        ],
      },
      modelAnswer: [
        'Retry on: connect errors, timeouts, `408`, `429` (wait at least `Retry-After`), and `5xx`.',
        'Do not retry on: other `4xx`. Record the status and stop. Redirects: do not follow; record a `3xx` as a failure.',
        'Schedule: 8 attempts over about 24 h, exponential backoff with ±20% jitter.',
        'Timeouts: connect 3 s, total 10 s. Per-endpoint cap: 4 sends in flight, plus a send-rate cap for backlog drain.',
        'Disable rule: after 5 days of failures, disable the endpoint and notify its owner. Replay: the owner can replay stored events by time range or event id.',
      ],
      rubric: [
        { id: 'a', text: 'Retries only the temporary classes (connect errors, timeouts, 408, 429, 5xx) and stops on other 4xx.' },
        { id: 'b', text: 'Obeys `Retry-After` on 429.' },
        { id: 'c', text: 'Uses a finite number of attempts over hours, with backoff and jitter.' },
        { id: 'd', text: 'Gives a connect timeout of a few seconds and a total timeout of about 10 s.' },
        { id: 'e', text: 'Gives a numeric per-endpoint concurrency cap.' },
        { id: 'f', text: 'Has a disable rule with an owner notice, and a replay path for stored events.' },
      ],
      passCount: 4,
      explanation:
        'Each blank is a number or a rule that a reviewer can check in code. A spec without numbers lets the agent pick 60 s timeouts and endless retries.',
    },
    {
      id: '08.3.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A webhook sender delivers 400 events per second to healthy endpoints, with a mean send time of 250 ms. One dead endpoint also gets 5 events per second, and each send to it waits for the 10 s timeout. How many workers are busy on average?',
      unit: 'workers',
      answer: 150,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Healthy endpoints: 400 per second × 0.25 s = 100 workers.',
        'Dead endpoint: 5 per second × 10 s = 50 workers.',
        'Total: 100 + 50 = 150 workers.',
        'Check against the 03.8 card: Little\'s Law, L = λ × W, applied per destination class.',
      ],
      explanation:
        'One dead endpoint with 1% of the events uses one third of the workers. This is why a per-endpoint cap and a short timeout matter more than the pool size.',
    },
    {
      id: '08.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the checks that a webhook receiver does in order.',
      items: [
        { id: 'a', text: 'Read the raw body bytes and the `webhook-id`, `webhook-timestamp`, and `webhook-signature` headers, before any JSON parse.' },
        { id: 'c', text: 'Reject the request if the timestamp is more than 5 minutes from the current time.' },
        { id: 'd', text: 'Compute HMAC-SHA256 over `id.timestamp.body` with the endpoint secret.' },
        { id: 'e', text: 'Compare with each signature in the header in constant time. Reject if none matches.' },
        { id: 'f', text: 'Drop the event if its id was already processed. Otherwise process it and return `2xx`.' },
      ],
      explanation:
        'The cheap checks come first. The dedupe comes after the signature check, so an attacker cannot fill the dedupe store with forged ids.',
    },
    {
      id: '08.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt:
        'A team proposes a static header `X-Api-Key: <secret>` on every webhook, instead of an HMAC signature. What does the API key not protect?',
      options: [
        {
          id: 'a',
          text: 'The body and the time: a party that sees one delivery can change the body or send it again later with the same key.',
          correct: true,
          why: 'The key is the same on every request and does not depend on the body. An HMAC over id, timestamp, and body proves all three.',
        },
        {
          id: 'b',
          text: 'Nothing: over TLS an API key gives the same protection as an HMAC.',
          correct: false,
          why: 'TLS protects the transport. A log, a proxy, or a debug tool on the receiver side can still expose the key, and then any body passes.',
        },
        {
          id: 'c',
          text: 'The identity of the sender.',
          correct: false,
          why: 'The key does prove the sender, as long as it stays secret. The gap is the body and the replay.',
        },
        {
          id: 'd',
          text: 'Rotation: nobody can change an API key.',
          correct: false,
          why: 'You can rotate a key. The weakness is what it proves, not whether it can change.',
        },
      ],
      explanation:
        'Prove the body and the time, not only the sender. Use a secret per endpoint and support two signatures during a rotation.',
    },
  ],
  checklist: [
    'The delivery is stored before the send, and each event has a stable id and a creation time.',
    'The retry policy stops on non-retryable `4xx`, obeys `Retry-After`, has jitter, and has an attempt limit.',
    'Each endpoint has a concurrency cap, and the send has a short total timeout.',
    'The signature covers id, timestamp, and the exact body bytes, with one secret per endpoint and a rotation path.',
    'An auto-disable rule, an owner notice, and a replay path exist.',
  ],
  glossary: [
    'delivery-attempt',
    'retry-class',
    'webhook-signature',
    'replay-window',
    'per-endpoint-concurrency-cap',
    'endpoint-auto-disable',
    'signing-secret-rotation',
  ],
};
