import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'distributed-lock',
    term: 'Distributed lock',
    definition:
      'A lock that processes on different hosts take through a shared store. It needs an expiry, so that a crashed holder does not block the others forever.',
  },
  {
    id: 'efficiency-lock',
    term: 'Efficiency lock',
    definition:
      'A lock that only prevents duplicate work, such as a cache rebuild. If two processes hold it at once, the cost is extra compute, not wrong data.',
  },
  {
    id: 'correctness-lock',
    term: 'Correctness lock',
    definition:
      'A lock that protects data. If two processes hold it at once, the data becomes wrong, for example two invoices or two charges for one customer.',
  },
  {
    id: 'process-pause',
    term: 'Process pause',
    definition:
      'A time when a process does not run its code. Causes: a blocked event loop, a GC pause, CPU throttling, a long network delay, or a paused VM. The pause has no upper limit.',
  },
  {
    id: 'compare-and-delete',
    term: 'Compare-and-delete',
    definition:
      'A release that deletes the lock key only if it still holds the value of the caller, in one atomic step. In Redis it is a short Lua script.',
  },
  {
    id: 'redlock',
    term: 'Redlock',
    definition:
      'A Redis lock algorithm that takes the lock on a majority of independent Redis nodes. It gives no fencing token, and its safety depends on bounded pauses and clock rates.',
  },
  {
    id: 'etcd-lease',
    term: 'etcd lease',
    definition:
      'A time-limited grant in etcd. Keys attached to the lease are deleted when it expires. The holder keeps it alive with keep-alive requests.',
    aws: 'No managed etcd; use DynamoDB conditional writes as the lease store',
    gcp: 'No managed etcd; Firestore transactions or Cloud Storage preconditions',
    azure: 'Blob Storage leases (15–60 s or infinite)',
  },
  {
    id: 'key-revision',
    term: 'Key revision',
    definition:
      'A counter in etcd that increases with every write in the whole cluster. The revision at which a lock key was created can serve as a fencing token.',
  },
  {
    id: 'lease-row',
    term: 'Lease row',
    definition:
      'A table row that holds a lease: holder, expiry, and a fence counter that increases with each grant. It is a simple correct lock when the protected data is in the same database.',
    aws: 'DynamoDB item with a conditional write and a version number',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-6-lease-pause',
    title: 'A paused holder writes after its lease ends',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'worker A', col: 0, row: 0 },
      { id: 'lk', kind: 'datastore', label: 'Redis lock', sub: 'TTL 30 s', col: 1, row: 0 },
      { id: 'b', kind: 'process', label: 'worker B', col: 2, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'invoices', col: 1, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'a', to: 'lk', kind: 'sync', label: 'SET NX PX' },
      { id: 'b1', from: 'b', to: 'lk', kind: 'sync', label: 'SET NX PX' },
      { id: 'aw', from: 'a', to: 'pg', kind: 'sync', label: 'INSERT' },
      { id: 'bw', from: 'b', to: 'pg', kind: 'sync', label: 'INSERT' },
    ],
    steps: [
      {
        caption: 'Worker A takes the lock with a 30 s TTL and starts the invoice run.',
        active: ['a', 'lk', 'a1'],
        packet: 'a1',
      },
      {
        caption: 'A renders PDFs synchronously and blocks its event loop for 38 s. Its renewal timer cannot run.',
        active: ['a'],
        failed: ['a'],
      },
      {
        caption: 'At 30 s the key expires. Worker B takes the lock and starts the same run.',
        active: ['b', 'lk', 'b1', 'bw'],
        packet: 'b1',
      },
      {
        caption: 'A resumes at 38 s. It does not know that its lease ended, and it writes invoices next to B.',
        active: ['a', 'b', 'pg', 'aw', 'bw'],
        failed: ['aw'],
        packet: 'aw',
      },
    ],
  },
  {
    id: 'd18-6-fencing',
    title: 'The store rejects a write with an old fencing token',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'worker A', sub: 'token 33', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'worker B', sub: 'token 34', col: 0, row: 1 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'last_fence', col: 2, row: 0 },
    ],
    edges: [
      { id: 'aw', from: 'a', to: 'pg', kind: 'sync', label: 'fence 33' },
      { id: 'bw', from: 'b', to: 'pg', kind: 'sync', label: 'fence 34' },
    ],
    steps: [
      {
        caption: 'The lock service grants A the lease with token 33. Then A pauses.',
        active: ['a'],
      },
      {
        caption: 'The lease expires, and the service grants B token 34. B writes with 34, and the store records `last_fence = 34`.',
        active: ['b', 'pg', 'bw'],
        packet: 'bw',
      },
      {
        caption: 'A resumes and writes with 33. The store checks 33 < 34 in the same atomic write and rejects it.',
        active: ['a', 'pg', 'aw'],
        failed: ['aw'],
        packet: 'aw',
      },
    ],
  },
  {
    id: 'd18-6-ttl-timeline',
    title: 'Lease timeline for a 35 s TTL',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'lease holder', sub: 'monotonic timer', col: 0, row: 0 },
      { id: 'r1', kind: 'note', label: 'renew 10 s', col: 0, row: 1 },
      { id: 'r2', kind: 'note', label: 'renew 20 s', col: 1, row: 1 },
      { id: 'st', kind: 'note', label: 'stop work 30 s', col: 2, row: 1 },
      { id: 'ex', kind: 'note', label: 'expire 35 s', col: 3, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'r1', to: 'r2', kind: 'link' },
      { id: 't2', from: 'r2', to: 'st', kind: 'link' },
      { id: 't3', from: 'st', to: 'ex', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The holder renews every 10 s, at about one third of the TTL.',
        active: ['h', 'r1'],
      },
      {
        caption: 'If one renewal fails, the next one at 20 s still extends the lease. The TTL allows 2 missed renewals.',
        active: ['r1', 'r2', 't1'],
      },
      {
        caption: 'If no renewal succeeds, the holder stops its own work at 30 s by its monotonic timer: TTL minus a 5 s margin.',
        active: ['h', 'st', 't2'],
      },
      {
        caption: 'The store expires the lease at 35 s. Another process can take it only after the old holder has stopped, if the holder was not paused.',
        active: ['ex', 't3'],
        failed: ['ex'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.6',
  title: 'Distributed locks, leases, and fencing tokens',
  minutes: 25,
  objectives: [
    'Find the defect in a TTL lock without a fencing token after a process pause, and add the fencing check.',
    'Calculate the minimum lease TTL from the renewal interval, the missed renewals to allow, and a margin, and state why no TTL removes the risk.',
    'Select a lock service for an efficiency lock and a correctness lock, and write the decision note.',
  ],
  pretest: [
    {
      id: '18.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A worker holds a Redis lock with a 30 s TTL. Before each write it runs `GET lock:run` and checks that the value is still its own. Is the write now safe from a second holder?',
      options: [
        {
          id: 'a',
          text: 'No. The worker can pause between the check and the write, and the lease can expire during the pause.',
          correct: true,
          why: 'The check and the write are two separate steps. Any pause between them, such as GC or a blocked event loop, opens the gap.',
        },
        {
          id: 'b',
          text: 'Yes, because the check happens right before the write.',
          correct: false,
          why: '"Right before" has no time guarantee. A pause of any length can come between two lines of code.',
        },
        {
          id: 'c',
          text: 'Yes, if the check uses `PTTL` and requires more than 5 s left.',
          correct: false,
          why: 'A pause longer than 5 s after the check still lets the lease expire. A pause has no upper limit.',
        },
        {
          id: 'd',
          text: 'No, because Redis is single-threaded.',
          correct: false,
          why: 'Redis runs commands one at a time, but the gap is in the worker, between two commands.',
        },
      ],
      explanation: 'Only a check inside the protected store, in the same atomic write, closes the gap.',
    },
    {
      id: '18.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which lock gives a number that a database can use to reject a write from an old holder?',
      options: [
        {
          id: 'a',
          text: 'An etcd lock: the revision of the lock key increases with each grant.',
          correct: true,
          why: 'etcd revisions are global and increase with every write. A new holder always has a higher revision, so it can be a fencing token.',
        },
        {
          id: 'b',
          text: 'Redis `SET key <uuid> NX PX 30000`.',
          correct: false,
          why: 'A random UUID identifies the owner, but it does not increase. A store cannot tell an old holder from a new one by comparing UUIDs.',
        },
        {
          id: 'c',
          text: 'Redlock across five Redis nodes.',
          correct: false,
          why: 'Redlock also returns a random value, not an increasing number.',
        },
        {
          id: 'd',
          text: 'A file lock with `flock` on a shared NFS volume.',
          correct: false,
          why: 'A file lock gives no number, and its behavior over a network file system depends on the server and the client.',
        },
      ],
      explanation: 'A fencing token must increase with each grant. Owner identity and ordering are different properties.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A billing worker takes `SET lock:invoice-run <uuid> NX PX 30000` in Redis, then writes invoices to PostgreSQL. A synchronous PDF render blocks its event loop for 38 s (01.5). The renewal `setInterval` cannot run, and the lock expires.',
    },
    {
      kind: 'p',
      text: 'A second worker takes the lock and starts the run. The first worker resumes and keeps writing. 1,840 customers get two invoices and two emails. You must find why the lock did not protect the data.',
    },
  ],
  segments: [
    {
      id: '18.6.s1',
      heading: 'Lock, lease, and lock purpose',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:distributed-lock}} needs an expiry, so that a crashed holder frees it. A lock with an expiry is a {{term:lease}}. The first review question is the purpose of the lock.',
        },
        {
          kind: 'table',
          head: ['Purpose', 'Cost of two holders', 'Example', 'Minimum mechanism'],
          rows: [
            ['{{term:efficiency-lock|Efficiency}}', 'Duplicate compute', 'Cache rebuild (11.4), report pre-render', '{{term:lock-with-ttl|TTL lock}} with an owner value'],
            ['{{term:correctness-lock|Correctness}}', 'Wrong data: double invoices, double charges', 'Invoice run, balance update, leader writes', 'Lease plus a {{term:fencing-token}} checked by the store'],
          ],
        },
        {
          kind: 'p',
          text: 'Agent designs often use one Redis lock for both purposes. For an efficiency lock that is fine. For a correctness lock it is a defect, as the next segment shows.',
        },
      ],
    },
    {
      id: '18.6.s2',
      heading: 'The pause problem',
      blocks: [
        {
          kind: 'p',
          text: 'The holder can stop running for longer than the TTL. This is a {{term:process-pause}}. The lease ends, a second process takes it, and the first one resumes and writes.',
        },
        {
          kind: 'list',
          items: [
            'A blocked event loop: synchronous CPU work such as PDF rendering or a large JSON parse (01.5).',
            'A long garbage-collection pause, or {{term:cpu-throttling}} by the CFS quota (15.4).',
            'A network delay: the write was sent before the expiry but arrives after it.',
            'A paused or migrated VM.',
          ],
        },
        { kind: 'diagram', diagramId: 'd18-6-lease-pause', caption: 'Step through the invoice run with a 38 s pause.' },
        {
          kind: 'ask',
          question: 'The renewal runs in `setInterval` every 10 s. Why does it not save the lease during the PDF render?',
          answer:
            'Timers run on the same event loop as the render. While synchronous code runs, no callback runs. The renewal waits until the render ends, and by then the key has expired.',
        },
      ],
    },
    {
      id: '18.6.s3',
      heading: 'Fencing tokens',
      blocks: [
        {
          kind: 'p',
          text: 'The lock service returns a number that increases with each grant, such as 33 and then 34. Each write carries the number. The protected store rejects a number lower than the highest one it has seen.',
        },
        { kind: 'diagram', diagramId: 'd18-6-fencing', caption: 'The old holder loses, whatever the length of its pause.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'fenced batch write, one transaction',
            language: 'sql',
            lines: [
              'BEGIN;',
              '-- 0 rows updated means a newer holder exists: ROLLBACK and stop the run',
              'UPDATE invoice_runs SET last_fence = $1 WHERE period = $2 AND last_fence <= $1;',
              'INSERT INTO invoices (customer_id, period, amount_cents) SELECT * FROM unnest($3::uuid[], $4::text[], $5::bigint[]);',
              'COMMIT;',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The check must be in the store, in the same atomic write. An external system that cannot check tokens, such as an email or payment provider, needs an idempotency key per item and period instead.',
        },
      ],
    },
    {
      id: '18.6.s4',
      heading: 'Lock services and their tokens',
      blocks: [
        {
          kind: 'table',
          head: ['Store', 'Owner check', 'Fencing token', 'On failover'],
          rows: [
            ['Redis or Valkey `SET NX PX`', 'Random value plus {{term:compare-and-delete}} (Lua)', 'None', 'Async replica can lose the key (19.8)'],
            ['{{term:redlock|Redlock}} (5 Redis nodes)', 'Random value on a majority', 'None; safety depends on timing', 'Node restart without fsync can grant twice'],
            ['etcd ({{term:etcd-lease}})', 'Lease ID', '{{term:key-revision|Key revision}}', 'Raft majority keeps acknowledged writes'],
            ['ZooKeeper', 'Session and ephemeral node', 'zxid or node sequence number', 'Majority keeps acknowledged writes'],
            ['PostgreSQL {{term:lease-row}}', 'Holder column', 'Fence column', 'Fails over together with the data'],
            ['DynamoDB conditional write', 'Holder attribute', 'Version number, if the store checks it', 'Regional; conditional writes are strongly consistent'],
          ],
        },
        {
          kind: 'p',
          text: 'Release needs compare-and-delete in one step: `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end`. A plain `DEL` lets a late process delete the lock of the current holder.',
        },
        {
          kind: 'p',
          text: 'If the protected data is in PostgreSQL, a lease row with a fence counter in the same database is often the simplest correct choice. The lock and the data then share one clock and one failover.',
        },
      ],
    },
    {
      id: '18.6.s5',
      heading: 'TTL sizing',
      blocks: [
        {
          kind: 'list',
          items: [
            'TTL ≥ renewal interval × (missed renewals allowed + 1) + margin.',
            'Renew at about one third of the TTL.',
            'The holder stops its work when its own monotonic timer reaches TTL minus the margin.',
          ],
        },
        { kind: 'diagram', diagramId: 'd18-6-ttl-timeline', caption: 'Renew every 10 s, allow 2 misses, keep a 5 s margin: 35 s.' },
        {
          kind: 'p',
          text: 'Leases need clocks that run at about the same rate on both sides, not synced clocks. The rate error is small: 100 ppm over 35 s is 3.5 ms. But the pause has no upper limit, so only a fencing check makes a correctness lock safe.',
        },
        {
          kind: 'ask',
          question: 'A team raises the TTL from 30 s to 10 minutes to "fix" the double invoices. What changes?',
          answer:
            'A pause longer than 10 minutes still causes two holders, so the defect stays. A real crash now blocks the invoice run for 10 minutes. The fix is a fencing check, not a longer TTL.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make the invoice run safe with two workers',
    problem: [
      {
        kind: 'p',
        text: 'Two billing workers run the invoice run for one period. The invoices are in PostgreSQL, and each invoice is also sent by email. Make the run safe under any pause.',
      },
    ],
    steps: [
      {
        text: 'Name the protected resource: the rows in `invoices` for one period, and the emails for those invoices.',
        fade: 0,
      },
      {
        text: "Replace the Redis lock with a lease row: `UPDATE job_lease SET holder = $1, fence = fence + 1, expires_at = now() + interval '35 seconds' WHERE name = 'invoice-run' AND expires_at < now() RETURNING fence`. Only the database clock is used.",
        fade: 0,
      },
      {
        text: 'Add the fencing check to each batch write, in the same transaction: `UPDATE invoice_runs SET last_fence = $1 WHERE period = $2 AND last_fence <= $1`. With 0 rows, roll back and stop.',
        fade: 1,
      },
      {
        text: 'Add a unique constraint on `(customer_id, period)` as a second guard against any duplicate path.',
        fade: 1,
      },
      {
        text: 'Calculate the TTL: renew every 10 s, allow 2 missed renewals, keep a 5 s margin. 10 × (2 + 1) + 5 = 35 s.',
        fade: 1,
      },
      {
        text: 'Move the PDF render to a worker thread (01.5), so that renewals run during the render.',
        fade: 0,
      },
      {
        text: 'Name the remaining risk: the email provider cannot check the fence. Send each email with an idempotency key per customer and period.',
        fade: 2,
      },
    ],
    result:
      'A paused worker can no longer write invoices after its lease ends, because the database rejects its old fence. The unique constraint and the email idempotency key cover the paths that the fence cannot reach.',
  },
  failureModes: [
    {
      title: 'Two holders after a pause',
      symptom: 'Duplicate rows per customer and period after a run that looked normal.',
      signals:
        'Worker B logs `lock acquired` while worker A logs `invoice written` 38 s after its own acquire, with no renewal lines between. Event-loop lag on worker A shows a 38 s spike.',
      fix: 'Add a fencing check in the store and a unique constraint. Move CPU-bound work off the event loop.',
    },
    {
      title: 'Release of the lock of another holder',
      symptom: 'Three runs overlap, although each worker releases its lock when it finishes.',
      signals:
        'Worker A runs `DEL lock:invoice-run` after its TTL ended. Worker C logs `lock acquired` while worker B still runs.',
      fix: 'Release with compare-and-delete on the owner value, or revoke the etcd lease of the holder.',
    },
    {
      title: 'Lock lost in a failover',
      symptom: 'Two workers hold the lock in the same minute, with no pause on either one.',
      signals:
        '`lock acquired` appears twice within one TTL, at the time of a Redis primary failover event in the ElastiCache event log.',
      fix: 'Use fencing. For a correctness lock, use a consensus store (etcd, ZooKeeper) or a lease row in the database that holds the data.',
    },
  ],
  drill: {
    id: '18.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the lock for the invoice run. Review the change. Mark each line that lets two workers write the same invoices or break the lock of another worker.',
    artifact: {
      title: 'billing/lock.ts and billing/run.ts',
      language: 'ts',
      lines: [
        '// billing/lock.ts',
        "import { randomUUID } from 'node:crypto';",
        "import { redis } from './redis'; // ioredis client",
        '',
        'export async function acquire(key: string, ttlMs: number) {',
        '  const owner = randomUUID();',
        "  const ok = await redis.set(key, owner, 'PX', ttlMs, 'NX');",
        '  if (ok !== \'OK\') return null;',
        '  const renew = setInterval(() => redis.pexpire(key, ttlMs), ttlMs / 3);',
        '  return {',
        '    owner,',
        '    release: async () => {',
        '      clearInterval(renew);',
        '      await redis.del(key);',
        '    },',
        '  };',
        '}',
        '',
        '// billing/run.ts',
        'export async function runInvoices(period: string) {',
        '  const lock = await acquire(`lock:invoice-run:${period}`, 30_000); // one batch takes about 5 s',
        '  if (!lock) return; // another worker runs this period',
        '  try {',
        '    for (const batch of await customersDue(period, 200)) {',
        '      const pdfs = batch.map((c) => renderInvoicePdf(c, period)); // synchronous, CPU-bound',
        '      await db.query(',
        '        `INSERT INTO invoices (customer_id, period, amount_cents, pdf_key)',
        '         SELECT * FROM unnest($1::uuid[], $2::text[], $3::bigint[], $4::text[])`,',
        '        [batch.map((c) => c.id), batch.map(() => period), batch.map((c) => c.amountCents), await uploadAll(pdfs)],',
        '      );',
        "      await emailInvoices(batch, period); // provider dedupes on Idempotency-Key invoice:<customer>:<period>",
        '    }',
        '  } finally {',
        '    await lock.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [26, 27, 28],
        title: 'The TTL lock has no fencing token, and the insert has no check',
        why: 'After a pause longer than 30 s, a second worker holds the lock. The first worker resumes, and the INSERT accepts its rows, because nothing tells the database that its lease ended.',
        fix: 'Use a lock with an increasing token (a lease row or etcd), and check it in the same transaction: `UPDATE invoice_runs SET last_fence = $1 WHERE period = $2 AND last_fence <= $1`. Add a unique constraint on `(customer_id, period)`.',
      },
      {
        lines: [14],
        title: 'Release deletes the key without an owner check',
        why: 'When A finishes after its lease expired, `DEL` removes the lock that B holds. A third worker can then take it while B still runs.',
        fix: 'Release with compare-and-delete: a Lua script that deletes the key only if its value equals `owner`. Renew the same way, so that a late worker does not extend the lock of another holder.',
      },
      {
        lines: [9, 25],
        title: 'Renewal runs on the event loop that the render blocks',
        why: '`setInterval` callbacks cannot run while `renderInvoicePdf` runs synchronously. A normal batch blocks the loop for about 5 s. One slow batch, such as large PDFs on a throttled CPU, can block it for more than 30 s. The lease then expires while the worker believes that it still holds it.',
        fix: 'Render the PDFs in a worker thread pool. Stop the run when the local monotonic timer passes TTL minus a margin with no successful renewal.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'A random UUID per acquire is the correct owner value. It is needed for compare-and-delete, although it is not a fencing token.',
      },
      {
        lines: [21],
        why: 'A 30 s TTL for a step of about 5 s, with renewal every 10 s, is a reasonable size. The risk comes from the pause and the missing fence, not from the TTL value.',
      },
      {
        lines: [31],
        why: 'An idempotency key per customer and period is the correct guard for a side effect that cannot check a fence.',
      },
    ],
    explanation:
      'The defects interact. The render stops the renewals, so the lease expires. The missing fence lets the old holder write, and the plain DEL lets a third worker in. A longer TTL does not fix any of them.',
  },
  retrieval: [
    {
      id: '18.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. Lock 1 prevents two pods from rebuilding the same cache key at once. Lock 2 makes sure that one worker runs the monthly invoice run, and the invoices are in PostgreSQL. Select the lock services, then write your reason.',
      options: [
        {
          id: 'a',
          text: 'Lock 1: Redis `SET NX PX` with an owner value. Lock 2: a lease row with a fence counter in PostgreSQL, checked in each invoice write.',
          correct: true,
          why: 'Two cache rebuilds cost only compute, so a TTL lock is enough. Two invoice runs corrupt data, so the store that holds the invoices must reject an old holder.',
        },
        {
          id: 'b',
          text: 'Both: Redlock across five Redis nodes.',
          correct: false,
          why: 'Redlock is too much for the cache lock and not enough for the invoices. It gives no fencing token, so a paused holder can still write.',
        },
        {
          id: 'c',
          text: 'Both: Redis `SET NX PX` with a TTL of 10 minutes.',
          correct: false,
          why: 'A longer TTL does not stop two holders after a longer pause. It only makes recovery from a crash slower.',
        },
        {
          id: 'd',
          text: 'Lock 1: etcd with a key revision fence. Lock 2: Redis `SET NX PX`.',
          correct: false,
          why: 'This is reversed. It puts a consensus cluster on a lock that only saves compute, and leaves the lock that protects money without a fence.',
        },
      ],
      explanation:
        'Decide by the cost of two holders. An efficiency lock can be cheap and can fail. A correctness lock needs a fencing check in the protected store, and the lease row is often the simplest one.',
    },
    {
      id: '18.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A lease holder renews every 8 s. The design must survive 2 missed renewals in a row, with a 4 s margin. What is the minimum lease TTL?',
      unit: 's',
      answer: 28,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Use TTL ≥ renewal interval × (missed renewals allowed + 1) + margin.',
        'Interval × (2 + 1) = 8 × 3 = 24 s.',
        'Add the margin: 24 + 4 = 28 s.',
        'The holder stops its own work at 28 − 4 = 24 s with no successful renewal.',
      ],
      explanation:
        'The TTL covers normal renewal failures. It cannot cover a pause of unknown length, so a correctness lock still needs a fencing check.',
    },
    {
      id: '18.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the steps of one fenced batch write in order.',
      items: [
        { id: 'a', text: 'Take the lease and receive the fence value, for example 34.' },
        { id: 'b', text: 'Begin a database transaction.' },
        { id: 'c', text: 'Run `UPDATE invoice_runs SET last_fence = 34 WHERE period = $1 AND last_fence <= 34`.' },
        { id: 'd', text: 'If 0 rows were updated, roll back and stop the run.' },
        { id: 'e', text: 'Insert the invoices of the batch.' },
        { id: 'f', text: 'Commit the transaction.' },
      ],
      explanation:
        'The fence check and the data write are in one transaction. The row lock on `invoice_runs` makes a concurrent old holder wait and then fail its check.',
    },
    {
      id: '18.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A worker holds a Redis lock with a 30 s TTL and no fencing token. It pauses for 45 s. Another worker takes the lock at 30 s. What happens when the first worker resumes?',
      options: [
        {
          id: 'a',
          text: 'It continues its writes, so both workers write for a time.',
          correct: true,
          why: 'The worker has no way to know that time passed during the pause. Nothing in the data store rejects its writes.',
        },
        {
          id: 'b',
          text: 'Redis tells it that the lock expired, so it stops.',
          correct: false,
          why: 'Redis does not send messages to past holders. The key expired silently.',
        },
        {
          id: 'c',
          text: 'Its writes fail, because the lock is held by another worker.',
          correct: false,
          why: 'The lock is in Redis and the writes go to the database. The database does not know about the lock.',
        },
        {
          id: 'd',
          text: 'It crashes, because its renewal timer fires late.',
          correct: false,
          why: 'A late timer only runs late. With a plain `PEXPIRE`, it can even extend the key that the other worker now holds.',
        },
      ],
      explanation: 'A paused process resumes with stale beliefs. Only the store that receives its writes can stop it.',
    },
    {
      id: '18.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which release of a Redis lock is correct?',
      options: [
        {
          id: 'a',
          text: 'A Lua script: `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) end`.',
          correct: true,
          why: 'Redis runs the script atomically, so the compare and the delete cannot be split by another client.',
        },
        {
          id: 'b',
          text: '`DEL lock:key`.',
          correct: false,
          why: 'It deletes the lock whoever holds it. A late process removes the lock of the current holder.',
        },
        {
          id: 'c',
          text: '`GET lock:key` in the service, compare, then `DEL lock:key`.',
          correct: false,
          why: 'Between the GET and the DEL, the key can expire and another process can take it. The DEL then removes the new lock.',
        },
        {
          id: 'd',
          text: 'Do not release. Let the TTL expire.',
          correct: false,
          why: 'It is safe, but it blocks the next run until the TTL ends, after every run.',
        },
      ],
      explanation: 'A compare and an action on a shared key must be one atomic step. The same rule applies to renewal.',
    },
  ],
  checklist: [
    'The design says if the lock is an efficiency lock or a correctness lock.',
    'Every write under a correctness lock carries a fencing token, and the store checks it in the same atomic write.',
    'Release and renewal compare the owner value in one atomic step.',
    'Renewals can run while the holder does its heaviest work: no synchronous CPU work on the same event loop.',
    'External side effects use idempotency keys, because they cannot check a fence.',
  ],
  glossary: [
    'distributed-lock',
    'efficiency-lock',
    'correctness-lock',
    'process-pause',
    'compare-and-delete',
    'redlock',
    'etcd-lease',
    'key-revision',
    'lease-row',
  ],
};
