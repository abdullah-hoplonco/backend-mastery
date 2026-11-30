import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-aside',
    term: 'Cache-aside',
    definition:
      'A strategy where the service owns all cache logic. On a read miss, it loads the row from the database and sets the cache with a TTL. On a write, it updates the database, then deletes the key.',
  },
  {
    id: 'read-through',
    term: 'Read-through',
    definition:
      'A strategy where a cache layer loads a missing entry from the database for the service. The service talks only to the cache layer on reads.',
    aws: 'DynamoDB Accelerator (DAX) item cache',
    azure: 'Azure Cosmos DB integrated cache',
  },
  {
    id: 'write-through',
    term: 'Write-through',
    definition:
      'A strategy where one call writes the database and the cache. Write latency is the sum of both writes. The two writes share no transaction, so one can fail while the other succeeds.',
    aws: 'DynamoDB Accelerator (DAX) writes',
  },
  {
    id: 'write-behind',
    term: 'Write-behind (write-back)',
    definition:
      'A strategy where the service acknowledges a write after the cache stores it. A worker writes the change to the database later. A loss of cache data before that flush loses acknowledged writes.',
  },
  {
    id: 'loss-window',
    term: 'Loss window',
    definition:
      'The time between the acknowledgment of a write and the moment the write is durable in the system of record. A failure inside this window can lose the write.',
  },
  {
    id: 'miss-load',
    term: 'Miss load',
    definition:
      'The read rate that reaches the database behind a cache: request rate × (1 − hit ratio). Size the database for the miss load, with room for a lower hit ratio.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-cache-aside',
    title: 'Cache-aside: read path and write path',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'rd', kind: 'service', label: 'reader', sub: 'GET /products/42', col: 0, row: 0 },
      { id: 'wr', kind: 'service', label: 'writer', sub: 'PUT /products/42', col: 0, row: 2 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'product:42', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'products', col: 2, row: 2 },
    ],
    edges: [
      { id: 'g', from: 'rd', to: 'c', kind: 'sync', label: 'GET, SET EX' },
      { id: 'q', from: 'rd', to: 'db', kind: 'sync', label: 'SELECT' },
      { id: 'u', from: 'wr', to: 'db', kind: 'sync', label: 'UPDATE', labelSide: 'b' },
      { id: 'd', from: 'wr', to: 'c', kind: 'sync', label: 'DEL' },
    ],
    steps: [
      { caption: 'The reader sends `GET product:42`. The key is missing.', active: ['rd', 'c', 'g'], packet: 'g' },
      { caption: 'The reader runs the `SELECT` on the database.', active: ['rd', 'db', 'q'], packet: 'q' },
      { caption: 'The reader stores the row with `SET product:42 <json> EX 300`. The next reads are hits.', active: ['rd', 'c', 'g'], packet: 'g' },
      { caption: 'A writer changes the price and commits the `UPDATE`.', active: ['wr', 'db', 'u'], packet: 'u' },
      { caption: 'After the commit, the writer sends `DEL product:42`. The next reader misses and loads the new row.', active: ['wr', 'c', 'd'], packet: 'd' },
    ],
  },
  {
    id: 'd11-through',
    title: 'Read-through and write-through',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'service', col: 0, row: 1 },
      { id: 'prov', kind: 'process', label: 'cache provider', sub: 'DAX or library', col: 1, row: 1 },
      { id: 'mem', kind: 'cache', label: 'item cache', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'database', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'svc', to: 'prov', kind: 'sync', label: 'GET / PUT' },
      { id: 't2', from: 'prov', to: 'db', kind: 'sync', label: 'load / write' },
      { id: 't3', from: 'prov', to: 'mem', kind: 'sync', label: 'store' },
    ],
    steps: [
      { caption: 'Read-through: the service asks the provider. On a miss, the provider loads the item from the database.', active: ['svc', 'prov', 'db', 't1', 't2'], packet: 't2' },
      { caption: 'The provider stores the item and returns it. The service has no miss logic.', active: ['prov', 'mem', 't3'], packet: 't3' },
      { caption: 'Write-through: the provider writes the database first. The write latency includes both writes.', active: ['svc', 'prov', 'db', 't1', 't2'], packet: 't2' },
      { caption: 'The store in the item cache fails after the database write. The cache keeps the old value until its TTL ends.', active: ['prov', 'mem'], failed: ['t3'] },
    ],
  },
  {
    id: 'd11-write-behind',
    title: 'Write-behind loses acknowledged writes',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'wallet service', col: 0, row: 0 },
      { id: 'pri', kind: 'cache', label: 'Redis primary', col: 1, row: 0 },
      { id: 'rep', kind: 'cache', label: 'Redis replica', col: 1, row: 2 },
      { id: 'wk', kind: 'process', label: 'flush worker', sub: 'every 2 s', col: 2, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'system of record', col: 3, row: 1 },
    ],
    edges: [
      { id: 'w1', from: 'svc', to: 'pri', kind: 'sync', label: 'DECRBY' },
      { id: 'w2', from: 'pri', to: 'svc', kind: 'reply', label: 'OK', labelSide: 'b' },
      { id: 'rp', from: 'pri', to: 'rep', kind: 'async', label: 'replicate' },
      { id: 'f1', from: 'wk', to: 'pri', kind: 'sync', label: 'read dirty' },
      { id: 'f2', from: 'wk', to: 'db', kind: 'sync', label: 'UPDATE' },
    ],
    steps: [
      { caption: 'The service writes the new balance to the Redis primary.', active: ['svc', 'pri', 'w1'], packet: 'w1' },
      { caption: 'Redis replies OK, and the client receives success. The database does not have the change yet.', active: ['svc', 'pri', 'w2'], packet: 'w2' },
      { caption: 'Replication to the replica is asynchronous. The replica can be some milliseconds or seconds behind.', active: ['pri', 'rep', 'rp'], packet: 'rp' },
      { caption: 'The primary fails before the next flush. The writes that the replica did not receive are gone.', active: ['pri', 'rep'], failed: ['pri', 'f2'] },
      { caption: 'The replica becomes the primary. The worker flushes what the replica has. The database never receives the lost debits.', active: ['rep', 'wk', 'db'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.2',
  title: 'Strategies: cache-aside, read-through, write-through, write-behind',
  minutes: 22,
  objectives: [
    'Select a strategy for three workloads. State the staleness or data-loss risk.',
    'Calculate the database read load from the request rate and the hit ratio.',
    'Find a write path that updates the cache when the database write can fail.',
  ],
  pretest: [
    {
      id: '11.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service gets 10,000 reads per second. The cache hit ratio rises from 90% to 99%. What happens to the read rate on the database?',
      options: [
        {
          id: 'a',
          text: 'It falls from 1,000 to 100 per second: 10 times less.',
          correct: true,
          why: 'The database gets the misses: 10,000 × 0.10 = 1,000 before, and 10,000 × 0.01 = 100 after.',
        },
        {
          id: 'b',
          text: 'It falls by about 9%, because the hit ratio rose by 9 points.',
          correct: false,
          why: 'The database load follows the miss ratio, not the hit ratio. The miss ratio fell from 10% to 1%, which is 10 times less.',
        },
        {
          id: 'c',
          text: 'It does not change. The database load depends on the write rate.',
          correct: false,
          why: 'In cache-aside, every miss is a database read. The write rate adds to this, but it does not replace it.',
        },
      ],
      explanation:
        'The database read load is the request rate × (1 − hit ratio). Small changes near 100% have a large effect, in both directions.',
    },
    {
      id: '11.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service acknowledges a balance change after Redis stores it. A worker copies changes to PostgreSQL every 2 s. The Redis node restarts with no persistence and no replica. What is lost?',
      options: [
        {
          id: 'a',
          text: 'Every acknowledged change since the last flush: up to 2 s of writes.',
          correct: true,
          why: 'The changes existed only in Redis memory. The clients already received success, so they do not retry.',
        },
        {
          id: 'b',
          text: 'Nothing. The worker flushes the changes after the restart.',
          correct: false,
          why: 'After a restart with no persistence, the memory is empty. The worker has nothing left to flush.',
        },
        {
          id: 'c',
          text: 'Only the cached reads. The next read loads the balance from PostgreSQL.',
          correct: false,
          why: 'The next read loads the old balance. The debits since the last flush are gone, so the balance in PostgreSQL is too high.',
        },
      ],
      explanation:
        'A write is safe only when the system of record has it. Before that moment, any loss of cache data loses the write.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The wallet service has a p99 write latency of 40 ms. An agent proposes {{term:write-behind}} to reach 3 ms. Redis acknowledges each balance change, and a worker flushes the changes to PostgreSQL every 2 s.',
    },
    {
      kind: 'p',
      text: 'Redis runs as one primary and one replica with asynchronous replication. If the cache loses data before a flush, acknowledged debits disappear, and users can spend the same money twice. You must decide which strategy each kind of data gets, and write it down.',
    },
  ],
  segments: [
    {
      id: '11.2.s1',
      heading: 'Cache-aside',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:cache-aside}}, the service reads the cache first. On a miss, it reads the database and sets the cache with a TTL. On a write, it updates the database, commits, and then deletes the key.',
        },
        { kind: 'diagram', diagramId: 'd11-cache-aside', caption: 'Step through one read miss and one write.' },
        {
          kind: 'p',
          text: 'The {{term:miss-load}} on the database is the request rate × (1 − hit ratio). A change from 90% to 99% decreases the database reads 10 times. A fall from 99% to 90% increases them 10 times, so size the database for the hit ratio after a deploy or a restart.',
        },
        {
          kind: 'ask',
          question: 'Why does the writer delete the key and not set the new value?',
          answer:
            'Two writers can set values in the wrong order, and the cache then keeps the older value. A delete has no order problem: the next reader loads the committed row. Lesson 11.3 shows the races in detail.',
        },
      ],
    },
    {
      id: '11.2.s2',
      heading: 'Read-through and write-through',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:read-through}}, a cache layer loads missing entries for the service. In {{term:write-through}}, one call writes the database and the cache. DynamoDB Accelerator (DAX) does both for DynamoDB.',
        },
        { kind: 'diagram', diagramId: 'd11-through', caption: 'The last step shows a partial write.' },
        {
          kind: 'p',
          text: 'Write latency is the sum of the two writes. The two writes share no transaction, so one can fail while the other succeeds. Write the database first. If the cache write fails, the TTL is the only bound on the stale time.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'DAX serves eventually consistent reads only, and its query cache is not invalidated when items change. A strongly consistent read goes to DynamoDB.',
        },
      ],
    },
    {
      id: '11.2.s3',
      heading: 'Write-behind',
      blocks: [
        {
          kind: 'p',
          text: 'In write-behind, the service acknowledges after the cache write. A worker flushes the change to the database later. The {{term:loss-window}} is the time from the acknowledgment until the database commit, up to one flush interval.',
        },
        { kind: 'diagram', diagramId: 'd11-write-behind', caption: 'Step 4: the primary fails before the flush.' },
        {
          kind: 'list',
          items: [
            'Redis replicates asynchronously. A new primary can miss the last writes, and those writes never reach the database.',
            'A node restart with no persistence loses every change since the last flush.',
            'The database can reject a flushed write, for example with a check constraint. The client already received success, so nobody can tell the client.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not use write-behind for money, stock, or any data that the business cannot lose. If the write must go to a Redis-compatible store, use a durable one such as Amazon MemoryDB, which writes to a Multi-AZ transaction log.',
        },
      ],
    },
    {
      id: '11.2.s4',
      heading: 'Decision table',
      blocks: [
        {
          kind: 'table',
          head: ['Strategy', 'Write latency', 'Staleness', 'Loss risk', 'Use when'],
          rows: [
            ['Cache-aside', 'Database only, plus a delete', 'Up to the TTL if a delete fails', 'None', 'Read-heavy data with a stated staleness limit; the default'],
            ['Read-through', 'Not affected', 'Up to the TTL', 'None', 'A provider such as DAX exists, and eventual reads are acceptable'],
            ['Write-through', 'Database + cache', 'Up to the TTL after a partial failure', 'None, if the database is written first', 'Data read soon after each write'],
            ['Write-behind', 'Cache only', 'None in the cache', 'Acknowledged writes in the loss window', 'Data that you can lose, such as view counters'],
          ],
        },
        {
          kind: 'p',
          text: 'Rule: a decision that moves money or stock reads the database, not the cache. Show a cached balance on a page, but check the balance in the debit transaction.',
        },
        {
          kind: 'ask',
          question: 'A page shows the stock count from a 30 s cache. Checkout also reads that cached count to accept an order. What can go wrong?',
          answer:
            'Checkout can accept orders for stock that is already sold, because the count can be 30 s old. Reserve stock in the database with a conditional update, such as `UPDATE ... SET qty = qty - 1 WHERE qty > 0`.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a strategy for a product catalog',
    problem: [
      {
        kind: 'p',
        text: 'A product catalog gets 20,000 reads per second and 50 writes per minute. Product managers accept a stale product page for 60 s. No accepted write may be lost. The database is PostgreSQL 16.',
      },
    ],
    steps: [
      { text: 'Find the read-to-write ratio: 20,000 reads per second against less than 1 write per second. The data is read-heavy.', fade: 0 },
      { text: 'State the staleness limit: 60 s. Every layer together must stay inside it.', fade: 0 },
      { text: 'State the loss limit: zero. Every write must commit in PostgreSQL before the API returns success, so write-behind is out.', fade: 0 },
      { text: 'Select cache-aside with a 60 s TTL. Delete the key after each commit.', fade: 1 },
      { text: 'Calculate the database reads at a 95% hit ratio: 20,000 × 0.05 = 1,000 per second. Check that PostgreSQL can take it with room for a cold cache.', fade: 1 },
      {
        text: 'Write the decision note. Rejected: write-through, because it adds cache latency to rare writes and gives no gain. Revisit if the staleness limit drops below 5 s.',
        fade: 2,
      },
    ],
    result:
      'Cache-aside with a 60 s TTL and delete on write. The database gets about 1,000 reads per second, and no write can be lost.',
  },
  failureModes: [
    {
      title: 'Write-behind loss',
      symptom: 'After a cache failover, users have balances that are too high. Debits that clients saw as success are missing in PostgreSQL.',
      signals:
        'The event `ElastiCache:FailoverComplete : wallet` arrives at the failure time. After it, the sum of ledger entries differs from the stored balances in PostgreSQL. Support tickets report balances that are too high.',
      fix: 'Write the database first and use the cache only for reads. If the write target must be Redis-compatible, use a durable store such as MemoryDB.',
    },
    {
      title: 'Partial write-through',
      symptom: 'A user changes the display name and keeps seeing the old one for 10 minutes.',
      signals: 'The log shows `cache set failed key=user:42 err=ETIMEDOUT` after `db commit ok user=42`. The cache TTL is 600 s.',
      fix: 'Delete the key on write instead of a set. Retry the delete with backoff, and keep a TTL as the last bound.',
    },
    {
      title: 'Cached value used for a decision',
      symptom: 'Orders charge a price that differs from the price in the database.',
      signals: 'A counter `checkout_price_mismatch_total` rises after each price change and falls to zero one TTL later.',
      fix: 'Read the price from the database in the checkout transaction. Keep the cache for display only.',
    },
  ],
  drill: {
    id: '11.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote this design note for the profile and wallet services. Review it. Mark every line with a defect.',
    artifact: {
      title: 'docs/design/profile-wallet-caching.md (agent output)',
      language: 'markdown',
      lines: [
        '# Caching for user profile and wallet',
        '',
        '## Context',
        '- profile-svc: GET /v1/profile at 9,000 req/s; about 20 profile edits per minute.',
        '- wallet-svc: POST /v1/wallet/debit has p99 40 ms. Target: p99 under 5 ms.',
        '- Redis: ElastiCache (Valkey 8), 1 primary + 1 replica, Multi-AZ with automatic failover.',
        '',
        '## Profile (cache-aside)',
        '- Read: GET profile:{userId}. On a miss, SELECT from PostgreSQL, then SET with EX 300.',
        '- Write: UPDATE in PostgreSQL, COMMIT, then DEL profile:{userId}. Retry DEL 3 times with backoff.',
        '- Staleness limit: 5 minutes for display name and avatar (agreed with product).',
        '',
        '## Wallet balance (write-behind)',
        '- Debit: DECRBY wallet:{userId} <amount> in Redis, add userId to set wallet:dirty, return 200.',
        '- A flush worker writes the dirty balances to PostgreSQL every 2 s.',
        '- The replica protects the balances during the 2 s window, so no debit is lost.',
        '',
        '## Wallet daily limit (write-through)',
        '- Admin tool: SET limit:{userId} <value> in Redis, then UPDATE wallet_limits in PostgreSQL.',
        '- The UPDATE has a CHECK (daily_limit BETWEEN 0 AND 10000). On error, return 500 to the admin tool.',
        '- Debits read limit:{userId} from Redis.',
        '',
        '## Monitoring',
        '- Alert on Redis CPU > 80% and on flush worker errors.',
      ],
    },
    defects: [
      {
        lines: [13, 14, 15, 16],
        title: 'Write-behind on the wallet balance',
        why: 'The debit returns success before PostgreSQL has it. Replication is asynchronous, so a failover loses the debits that the replica did not receive. A restart loses all unflushed debits. Users can then spend the same money twice.',
        fix: 'Debit in PostgreSQL in one transaction with a conditional update (`balance >= amount`). Cache the balance for display only, with delete on write. To reach the latency target, find the slow part of the 40 ms first.',
      },
      {
        lines: [18, 19, 20, 21],
        title: 'Write-through sets the cache before the database commit',
        why: 'When the CHECK constraint rejects a value, Redis already holds it. Debits then use a limit that the database refused, until somebody overwrites the key. The key has no TTL either.',
        fix: 'Update PostgreSQL first. After the commit, delete `limit:{userId}` and let the next reader load it with a TTL.',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Cache-aside read with a 300 s TTL. The TTL matches the agreed staleness limit on line 11.',
      },
      {
        lines: [10],
        why: 'Commit, then delete, with retries. This is the correct order for cache-aside.',
      },
      {
        lines: [6],
        why: 'Multi-AZ with automatic failover is a correct setting for availability. It does not make write-behind safe, but the line itself is correct.',
      },
    ],
    explanation:
      'The profile part is correct cache-aside. The wallet parts acknowledge or cache data before the system of record accepts it. For money, the database decides, and the cache only displays.',
  },
  retrieval: [
    {
      id: '11.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Every API request reads the account tier (free or pro) of the caller: 8,000 reads per second. Billing changes a tier about 200 times per day. A stale tier for up to 60 s is acceptable. Which strategy do you select? Write your reason before you check.',
      options: [
        {
          id: 'a',
          text: 'Cache-aside with a 60 s TTL. Billing deletes the key after it commits the change.',
          correct: true,
          why: 'The data gets about 690 million reads and 200 writes per day. The TTL bounds the stale time even if a delete fails, and no write depends on the cache.',
        },
        {
          id: 'b',
          text: 'Write-behind: billing writes the tier to Redis, and a worker copies it to PostgreSQL.',
          correct: false,
          why: 'Writes are rare, so write-behind saves nothing. It adds a loss window for a value that controls what customers pay for.',
        },
        {
          id: 'c',
          text: 'Write-through with no TTL: billing writes PostgreSQL, then sets the new tier in Redis.',
          correct: false,
          why: 'If the Redis set fails after the commit, the old tier stays forever. With no TTL, nothing bounds the stale time.',
        },
        {
          id: 'd',
          text: 'No cache: read the tier from PostgreSQL on every request.',
          correct: false,
          why: 'It is correct, but 8,000 extra queries per second use pool connections and database CPU for data that changes 200 times a day.',
        },
      ],
      explanation:
        'Pick the strategy from the read-to-write ratio, the staleness limit, and the loss limit. A rare write with a loose staleness limit fits cache-aside with a TTL.',
    },
    {
      id: '11.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service gets 12,000 reads per second. The cache hit ratio is 97%. How many reads per second reach the database?',
      unit: 'reads/s',
      answer: 360,
      tolerance: { kind: 'abs', value: 10 },
      steps: ['The miss ratio is 1 − 0.97 = 0.03.', 'Database reads: 12,000 × 0.03 = 360 per second.'],
      explanation:
        'The miss load is the request rate × (1 − hit ratio). If the hit ratio falls to 90% after a restart, the load is 1,200 per second, more than three times higher.',
    },
    {
      id: '11.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of a safe cache-aside price update and the next read in order.',
      items: [
        { id: 'a', text: 'Begin a transaction and update the price row.' },
        { id: 'b', text: 'Commit the transaction.' },
        { id: 'c', text: 'Delete the cache key, and retry the delete if it fails.' },
        { id: 'd', text: 'The next reader misses and selects the committed row.' },
        { id: 'e', text: 'The reader sets the key with a TTL.' },
      ],
      explanation:
        'The delete comes after the commit, so no reader can load the old row after the delete. The TTL bounds the stale time if every delete fails.',
    },
    {
      id: '11.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An agent writes a coupon to Redis with `SET coupon:SPRING 25`, then inserts it into PostgreSQL. The insert fails on a unique constraint, and the API returns 409. What do checkout requests see?',
      options: [
        {
          id: 'a',
          text: 'Checkout applies the rejected 25% coupon from Redis, until somebody deletes the key.',
          correct: true,
          why: 'The set ran first and nothing removes it. The key has no TTL, so the wrong value can stay for days.',
        },
        {
          id: 'b',
          text: 'Checkout rejects the coupon, because the database insert failed.',
          correct: false,
          why: 'Checkout reads Redis. Redis does not know that the insert failed.',
        },
        {
          id: 'c',
          text: 'Redis rolls back the set, because the request failed.',
          correct: false,
          why: 'Redis and PostgreSQL share no transaction. A Redis `MULTI` block covers Redis commands only.',
        },
      ],
      explanation: 'Write the system of record first. After the commit, delete the key. A cache must never hold a value that the database rejected.',
    },
    {
      id: '11.2.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['a', 'c'],
      prompt: 'Match each strategy to its main risk.',
      pairs: [
        { id: 'a', left: 'Cache-aside', right: 'Stale until the TTL ends when a delete fails' },
        { id: 'b', left: 'Write-through', right: 'Cache and database differ after one of the two writes fails' },
        { id: 'c', left: 'Write-behind', right: 'Acknowledged writes lost if cache data is lost before the flush' },
        { id: 'd', left: 'Read-through with DAX', right: 'Eventually consistent reads only; query cache not updated by item writes' },
      ],
      explanation:
        'Each strategy moves risk to a different place. Cache-aside and write-through risk staleness. Write-behind risks loss. Read-through hides the miss path but keeps the staleness.',
    },
  ],
  checklist: [
    'The design states the staleness limit and the loss limit for each kind of data, in seconds and in writes.',
    'No write path acknowledges success before the database commit, unless the data may be lost.',
    'If the cache write fails after the commit, a TTL bounds the stale time.',
    'A decision that moves money or stock reads the database, not the cache.',
    'The database is sized for the miss load at the expected hit ratio and at a cold-cache hit ratio.',
  ],
  glossary: ['cache-aside', 'read-through', 'write-through', 'write-behind', 'loss-window', 'miss-load'],
};
