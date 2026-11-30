import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cache-invalidation',
    term: 'Cache invalidation',
    definition:
      'An action that removes or marks an entry as old after the source data changes, so that the next read loads the current value. Examples: `DEL` in Redis, a CDN purge, a tombstone with a new version.',
  },
  {
    id: 'cache-ttl',
    term: 'TTL (cache)',
    definition:
      'The time to live of a cache entry. After it, the cache removes the entry. If every invalidation fails, the TTL is the longest time that the entry can stay stale.',
  },
  {
    id: 'maximum-staleness',
    term: 'Maximum staleness',
    definition:
      'The longest time that readers may see an old value after a write, stated as a requirement. With layered caches, the worst case is about the sum of the TTLs of the layers in series.',
  },
  {
    id: 'stale-set-race',
    term: 'Stale-set race',
    definition:
      'A race in cache-aside: a reader loads the old row, a writer commits and deletes the key, then the reader sets the old row. The cache keeps it until the TTL ends.',
  },
  {
    id: 'versioned-set',
    term: 'Versioned set',
    definition:
      'A cache write that stores a version number with the value and is accepted only if its version is not lower than the stored one. It needs an atomic compare, such as a Lua script in Redis.',
  },
  {
    id: 'lease-token',
    term: 'Lease token',
    definition:
      'A token that the cache gives to a reader on a miss. A delete of the key cancels the token. The cache accepts the reader’s set only with a valid token, so a stale set fails. Described in "Scaling Memcache at Facebook" (NSDI 2013).',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd11-ttl-timeline',
    title: 'Layer TTLs add up',
    cols: 3,
    rows: 2,
    groups: [{ id: 'g-svc', label: 'service pod', col: 2, row: 0, w: 1, h: 1 }],
    nodes: [
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'v2 at 10:00:00', col: 0, row: 0 },
      { id: 'l2', kind: 'cache', label: 'Redis L2', sub: 'TTL 300 s', col: 1, row: 0 },
      { id: 'l1', kind: 'cache', label: 'L1 map', sub: 'TTL 5 s', col: 2, row: 0 },
      { id: 'cdn', kind: 'cache', label: 'CDN', sub: 'TTL 60 s', col: 2, row: 1 },
      { id: 'cl', kind: 'client', label: 'client', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'db', to: 'l2', kind: 'sync', label: 'load' },
      { id: 'e2', from: 'l2', to: 'l1', kind: 'sync', label: 'load' },
      { id: 'e3', from: 'l1', to: 'cdn', kind: 'reply', label: 'response' },
      { id: 'e4', from: 'cdn', to: 'cl', kind: 'reply', label: 'response' },
    ],
    steps: [
      { caption: 'At 10:00:00 the price changes to v2. The `DEL` in Redis fails, and nobody retries it.', active: ['db', 'l2'] },
      { caption: 'Redis keeps v1 until its TTL ends. In the worst case it was set at 10:00:00, so it ends at 10:05:00.', active: ['l2'] },
      { caption: 'At 10:04:59 a pod misses in L1 and loads v1 from Redis. L1 keeps v1 until 10:05:04.', active: ['l2', 'l1', 'e2'], packet: 'e2' },
      { caption: 'At 10:05:04 the CDN misses and gets v1 from that pod. The CDN keeps v1 until 10:06:04.', active: ['l1', 'cdn', 'e3'], packet: 'e3' },
      { caption: 'Clients can see v1 until about 10:06:04. The worst case is about the sum of the TTLs: 300 + 5 + 60 = 365 s.', active: ['cdn', 'cl', 'e4'], packet: 'e4' },
    ],
  },
  {
    id: 'd11-set-race',
    title: 'Two writers that set the cache',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'w1', kind: 'service', label: 'writer 1', sub: 'price 900', col: 0, row: 0 },
      { id: 'w2', kind: 'service', label: 'writer 2', sub: 'price 950', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 0 },
      { id: 'c', kind: 'cache', label: 'Redis', col: 2, row: 1 },
    ],
    edges: [
      { id: 'u1', from: 'w1', to: 'db', kind: 'sync', label: 'commit v2' },
      { id: 'u2', from: 'w2', to: 'db', kind: 'sync', label: 'commit v3' },
      { id: 's1', from: 'w1', to: 'c', kind: 'sync', label: 'SET v2' },
      { id: 's2', from: 'w2', to: 'c', kind: 'sync', label: 'SET v3', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Writer 1 commits v2 (price 900).', active: ['w1', 'db', 'u1'], packet: 'u1' },
      { caption: 'Writer 2 commits v3 (price 950). The database now has the latest value.', active: ['w2', 'db', 'u2'], packet: 'u2' },
      { caption: 'Writer 2 sets v3 in the cache first, because writer 1 paused for a GC or a slow network.', active: ['w2', 'c', 's2'], packet: 's2' },
      { caption: 'Writer 1 sets v2 last. The cache holds the older value until the TTL ends.', active: ['w1', 'c', 's1'], failed: ['s1'], packet: 's1' },
    ],
  },
  {
    id: 'd11-stale-set',
    title: 'The stale-set race',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ra', kind: 'service', label: 'reader A', col: 0, row: 0 },
      { id: 'wb', kind: 'service', label: 'writer B', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 1 },
      { id: 'c', kind: 'cache', label: 'Redis', col: 2, row: 0 },
    ],
    edges: [
      { id: 'ag', from: 'ra', to: 'c', kind: 'sync', label: 'GET, SET v1' },
      { id: 'aq', from: 'ra', to: 'db', kind: 'sync', label: 'SELECT' },
      { id: 'bu', from: 'wb', to: 'db', kind: 'sync', label: 'commit v2', labelSide: 'b' },
      { id: 'bd', from: 'wb', to: 'c', kind: 'sync', label: 'DEL' },
    ],
    steps: [
      { caption: 'Reader A sends `GET p:42`. It is a miss.', active: ['ra', 'c', 'ag'], packet: 'ag' },
      { caption: 'Reader A selects the row and receives v1.', active: ['ra', 'db', 'aq'], packet: 'aq' },
      { caption: 'Writer B commits v2, then sends `DEL p:42`. The key does not exist, so the delete changes nothing.', active: ['wb', 'db', 'c', 'bu', 'bd'], packet: 'bd' },
      { caption: 'Reader A now sends `SET p:42 v1`. The cache keeps v1 until the TTL ends, while the database has v2.', active: ['ra', 'c', 'ag'], failed: ['ag'], packet: 'ag' },
    ],
  },
  {
    id: 'd11-delete-before-commit',
    title: 'Delete inside the transaction',
    cols: 3,
    rows: 2,
    groups: [{ id: 'g-tx', label: 'open transaction', col: 0, row: 0, w: 1, h: 1 }],
    nodes: [
      { id: 'wt', kind: 'service', label: 'writer', sub: 'BEGIN; UPDATE', col: 0, row: 0 },
      { id: 'rd', kind: 'service', label: 'reader', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'committed: v1', col: 2, row: 1 },
      { id: 'c', kind: 'cache', label: 'Redis', col: 2, row: 0 },
    ],
    edges: [
      { id: 'wd', from: 'wt', to: 'c', kind: 'sync', label: 'DEL' },
      { id: 'wc', from: 'wt', to: 'db', kind: 'sync', label: 'COMMIT' },
      { id: 'rq', from: 'rd', to: 'db', kind: 'sync', label: 'SELECT', labelSide: 'b' },
      { id: 'rs', from: 'rd', to: 'c', kind: 'sync', label: 'SET v1' },
    ],
    steps: [
      { caption: 'The writer runs `UPDATE` inside an open transaction. Other sessions still see v1.', active: ['wt', 'g-tx'] },
      { caption: 'Still inside the transaction, the writer deletes the key.', active: ['wt', 'c', 'wd'], packet: 'wd' },
      { caption: 'A reader misses and selects the row. It gets the committed v1, because v2 is not committed.', active: ['rd', 'db', 'rq'], packet: 'rq' },
      { caption: 'The reader sets v1 in the cache.', active: ['rd', 'c', 'rs'], failed: ['rs'], packet: 'rs' },
      { caption: 'The writer commits v2. Nobody deletes the key again, so v1 stays until the TTL ends.', active: ['wt', 'db', 'wc'], packet: 'wc' },
    ],
  },
  {
    id: 'd11-versioned-set',
    title: 'Set only if the version is newer',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'rd', kind: 'service', label: 'reader A', sub: 'has ver 17', col: 0, row: 0 },
      { id: 'wr', kind: 'service', label: 'writer B', sub: 'committed ver 18', col: 0, row: 1 },
      { id: 'lua', kind: 'process', label: 'Lua script', sub: 'ver >= stored?', col: 2, row: 0 },
      { id: 'c', kind: 'cache', label: 'Redis', sub: 'p:42 ver 18', col: 3, row: 0 },
      { id: 'drop', kind: 'note', label: 'refused', sub: 'returns 0', col: 2, row: 1 },
    ],
    edges: [
      { id: 'v1', from: 'wr', to: 'lua', kind: 'sync', label: 'tombstone 18' },
      { id: 'v2', from: 'lua', to: 'c', kind: 'sync', label: 'store' },
      { id: 'v3', from: 'rd', to: 'lua', kind: 'sync', label: 'SET ver 17' },
      { id: 'v4', from: 'lua', to: 'drop', kind: 'sync', label: '17 < 18' },
    ],
    steps: [
      { caption: 'After the commit, writer B invalidates with a tombstone that holds version 18, not with a plain `DEL`.', active: ['wr', 'lua', 'c', 'v1', 'v2'], packet: 'v1' },
      { caption: 'Reader A arrives late with version 17. The script compares 17 with the stored 18.', active: ['rd', 'lua', 'v3'], packet: 'v3' },
      { caption: 'The script refuses the old version. The next reader treats the tombstone as a miss and loads version 18.', active: ['lua', 'drop', 'v4'], packet: 'v4' },
    ],
  },
];

export const lesson: Lesson = {
  id: '11.3',
  title: 'Invalidation and TTLs',
  minutes: 24,
  objectives: [
    'Find the race in an invalidation sequence that keeps stale data.',
    'Order the steps of a safe update: commit, then invalidate, with a TTL as the bound.',
    'Write a cache spec for one endpoint: key, TTL, maximum staleness, invalidation triggers, and acceptance checks.',
  ],
  pretest: [
    {
      id: '11.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Reader A misses and selects price v1. Then writer B commits v2 and deletes the key. Then reader A sets v1 in the cache. The TTL is 24 hours. What do readers see?',
      options: [
        {
          id: 'a',
          text: 'v1, for up to 24 hours, unless another write deletes the key.',
          correct: true,
          why: 'The delete ran before the set, so it removed nothing. The old value then arrived and stays until the TTL ends.',
        },
        {
          id: 'b',
          text: 'v2, because the writer deleted the key after its commit.',
          correct: false,
          why: 'The order commit-then-delete is correct, but the reader set its old value after the delete. A delete cannot remove a value that arrives later.',
        },
        {
          id: 'c',
          text: 'An error, because Redis detects the conflict.',
          correct: false,
          why: 'Redis does not know the database versions. A plain `SET` replaces any value.',
        },
      ],
      explanation: 'This is the stale-set race. The TTL decides how long the damage lasts.',
    },
    {
      id: '11.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'The invalidation code has a defect, and no delete ever runs. What is the longest time that a stale value stays in Redis?',
      options: [
        {
          id: 'a',
          text: 'The TTL of the key.',
          correct: true,
          why: 'The TTL is the bound that does not depend on any code path running correctly.',
        },
        {
          id: 'b',
          text: 'Until the next write to the same row.',
          correct: false,
          why: 'The next write also runs the broken invalidation code. It does not remove the value either.',
        },
        {
          id: 'c',
          text: 'Until Redis evicts the key under memory pressure.',
          correct: false,
          why: 'Eviction depends on memory use and the policy. It is not a bound that you can state in a spec.',
        },
      ],
      explanation: 'Select the TTL from the staleness limit, because the TTL is the bound when everything else fails.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'After a price change, 3% of product pages show the old price for up to 24 hours. The cache TTL is 24 hours. The invalidation code runs on every update, and it never logs an error.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'catalog-api log, product 42',
        language: 'log',
        lines: [
          '2026-11-30T10:00:00.084Z info  db.commit   table=products id=42 version=18 price_cents=1299',
          '2026-11-30T10:00:00.120Z info  cache.del   key=p:42 deleted=0',
          '2026-11-30T10:00:00.124Z info  cache.set   key=p:42 version=17 ttl=86400 source=getProduct',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The delete removed nothing, and 4 ms later a reader stored version 17. You must explain the race, fix the code, and write a cache spec that a reviewer can check.',
    },
  ],
  segments: [
    {
      id: '11.3.s1',
      heading: 'The TTL is the staleness bound',
      blocks: [
        {
          kind: 'p',
          text: '{{term:cache-invalidation|Invalidation}} can fail: a delete times out, a code path forgets it, or a race undoes it. The {{term:cache-ttl|TTL}} is the bound that remains. Select the TTL from the {{term:maximum-staleness}} of the data, not from the hit ratio.',
        },
        { kind: 'diagram', diagramId: 'd11-ttl-timeline', caption: 'Each layer can load an old value immediately before the inner layer expires.' },
        {
          kind: 'ask',
          question: 'The product team accepts 5 minutes of stale prices. Redis has a 300 s TTL and the CDN has 60 s. Does the design meet the limit?',
          answer:
            'No. The worst case is about 360 s, because the CDN can load an old value immediately before the Redis entry expires. Decrease one of the TTLs, or purge the CDN after each change.',
        },
      ],
    },
    {
      id: '11.3.s2',
      heading: 'Delete, do not set the new value',
      blocks: [
        {
          kind: 'p',
          text: 'Two writers that set the cache can finish in the other order. The cache then keeps the older value until the TTL ends. A delete has no order problem, because the next reader loads the current committed row.',
        },
        { kind: 'diagram', diagramId: 'd11-set-race', caption: 'The database order is v2, v3. The cache order is v3, v2.' },
      ],
    },
    {
      id: '11.3.s3',
      heading: 'The stale-set race',
      blocks: [
        {
          kind: 'p',
          text: 'Delete-on-write still has a race. A reader loads the old row, a writer commits and deletes, and then the reader sets the old row. This {{term:stale-set-race}} is rare per read, but frequent on hot keys with many concurrent readers.',
        },
        { kind: 'diagram', diagramId: 'd11-stale-set', caption: 'Step 4: the late set brings back the old value.' },
        {
          kind: 'ask',
          question: 'Why does a longer TTL make this race more expensive, but not more frequent?',
          answer:
            'The race needs a miss, a read, and a write that overlap. The TTL does not change that overlap. It only decides how long the wrong value stays after the race happens.',
        },
      ],
    },
    {
      id: '11.3.s4',
      heading: 'Delete before commit',
      blocks: [
        {
          kind: 'p',
          text: 'Short version of a later lesson: other sessions see a changed row only after COMMIT. If the service deletes the key inside the transaction, a reader can load the old committed row before the commit. Delete after the commit.',
        },
        { kind: 'diagram', diagramId: 'd11-delete-before-commit', caption: 'The delete happened, but too early to matter.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'ORM hooks such as "after update" often run inside the transaction. Check that the invalidation hook runs after the commit, for example an "after commit" hook.',
        },
      ],
    },
    {
      id: '11.3.s5',
      heading: 'Fixes: versions, leases, retries, and a short TTL',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:versioned-set}} stores the row version with the value. A Lua script accepts a set only if its version is not lower than the stored one. To also stop the stale-set race, the writer stores a tombstone with the new version instead of a plain delete.',
        },
        { kind: 'diagram', diagramId: 'd11-versioned-set', caption: 'The tombstone keeps the version, so the late set fails.' },
        {
          kind: 'list',
          items: [
            'A {{term:lease-token}} gives the same protection: the delete cancels the lease, so the late set is refused. Facebook added leases to its own memcached servers. Standard Redis and memcached have no leases, so you build them with a script.',
            'Retry a failed delete with backoff and jitter, and count the failures in a metric.',
            'Keep a short TTL as the last bound, because no fix covers a writer that forgets to invalidate.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Make a price update safe for a cache-aside product cache',
    problem: [
      {
        kind: 'p',
        text: 'Products are cached under `p:{id}` in Redis. The table `products` has a `version` column. The product team accepts a stale price for at most 5 minutes. Make the update path and the read path safe.',
      },
    ],
    steps: [
      { text: 'Begin the transaction.', fade: 0 },
      { text: 'Update the row and increase its version: `UPDATE products SET price_cents = $2, version = version + 1 WHERE id = $1 RETURNING version`.', fade: 0 },
      { text: 'Commit the transaction. Only now can other sessions read the new row.', fade: 1 },
      {
        text: 'After the commit, invalidate: store a tombstone with the new version through the script. Retry on failure with backoff, and count the failures.',
        fade: 1,
      },
      {
        text: 'Readers set the loaded row with its version through the same script. The script refuses a version lower than the stored one.',
        fade: 2,
      },
      { text: 'Set the TTL from the staleness limit: 300 s. If the CDN also caches the page, its TTL comes out of the same 300 s.', fade: 0 },
    ],
    result:
      'The order is commit, then invalidate. The version check stops late sets, retries stop lost deletes, and the 300 s TTL bounds every case that the code does not cover.',
  },
  failureModes: [
    {
      title: 'Stale-set race',
      symptom: 'A small share of reads, 0.1% to 3%, return the old value after a change. The share grows with read concurrency.',
      signals:
        'A `cache.set version=17` log line after `cache.del` for the same key, while the database has version 18. `deleted=0` on the delete, because the key was already missing.',
      fix: 'Use a versioned set with tombstones, or a lease. Decrease the TTL to the staleness limit.',
    },
    {
      title: 'Lost invalidation',
      symptom: 'Some changes never appear until the TTL ends.',
      signals: 'Log lines `cache del failed key=p:42 err=ETIMEDOUT` with no retry after them. No metric counts the failed deletes.',
      fix: 'Retry the delete with backoff and jitter. Alert on the delete failure count. Keep the TTL as the bound.',
    },
    {
      title: 'Write path with no invalidation',
      symptom: 'Stale data appears only for rows that a batch job or a manual SQL fix changed.',
      signals: 'The stale rows have `updated_by = \'price-import\'` or an `updated_at` during a maintenance window. No `cache.del` log line exists for them.',
      fix: 'List every writer of the table. Put invalidation in the shared data-access layer, or in a job that each writer calls. Rely on the TTL for the rest.',
    },
  ],
  drill: {
    id: '11.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the product repository for a cache-aside product cache. Review it. Mark every line with a defect.',
    artifact: {
      title: 'catalog/product-repo.ts (agent output)',
      language: 'ts',
      lines: [
        "import { pool } from './db'; // node-postgres Pool",
        "import { redis } from './redis'; // ioredis",
        '',
        'const key = (id: string) => `v1:product:${id}`;',
        '',
        'export async function getProduct(id: string): Promise<Product | null> {',
        '  const cached = await redis.get(key(id));',
        '  if (cached) return JSON.parse(cached);',
        '  const { rows } = await pool.query(',
        "    'SELECT id, name, price_cents, currency, version FROM products WHERE id = $1',",
        '    [id],',
        '  );',
        '  if (rows.length === 0) return null;',
        '  await redis.set(key(id), JSON.stringify(rows[0]));',
        '  return rows[0];',
        '}',
        '',
        'export async function updatePrice(id: string, priceCents: number): Promise<void> {',
        '  const client = await pool.connect();',
        '  try {',
        "    await client.query('BEGIN');",
        '    await client.query(',
        "      'UPDATE products SET price_cents = $2, version = version + 1, updated_at = now() WHERE id = $1',",
        '      [id, priceCents],',
        '    );',
        '    await redis.del(key(id)); // invalidate so that readers get the new price',
        '    await client.query(',
        "      'INSERT INTO price_history (product_id, price_cents) VALUES ($1, $2)',",
        '      [id, priceCents],',
        '    );',
        "    await client.query('COMMIT');",
        '  } catch (err) {',
        "    await client.query('ROLLBACK');",
        '    throw err;',
        '  } finally {',
        '    client.release();',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [26],
        title: 'The cache delete runs inside the transaction, before COMMIT',
        why: 'Between the delete and the commit, readers miss and load the old committed row, then set it. The insert into `price_history` makes this window longer. The old price then stays until the TTL ends.',
        fix: 'Move the delete after `COMMIT`. Retry it on failure and count the failures. For hot products, add a versioned set.',
      },
      {
        lines: [14],
        title: 'The reader sets the value with no TTL',
        why: 'With no TTL, nothing bounds the stale time. One stale set, from a race or a lost delete, keeps the wrong price until the next price change.',
        fix: "Set a TTL from the staleness limit: `redis.set(key(id), json, 'EX', 300)`.",
      },
    ],
    decoys: [
      {
        lines: [33],
        why: '`ROLLBACK` in the catch block is correct. It undoes the update when any step fails.',
      },
      {
        lines: [23],
        why: 'The update increases `version`. This is correct and makes a versioned set possible later.',
      },
    ],
    explanation:
      'The writer deletes and does not set, which is correct. The defects are the position of the delete and the missing TTL. Together they turn a short race into a stale price with no end.',
  },
  retrieval: [
    {
      id: '11.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the events of a stale-set race in the order that leaves an old value in the cache.',
      items: [
        { id: 'a', text: 'Reader A gets a cache miss for the key.' },
        { id: 'b', text: 'Reader A selects the row and receives version 17.' },
        { id: 'c', text: 'Writer B commits version 18.' },
        { id: 'd', text: 'Writer B deletes the key. The key does not exist yet.' },
        { id: 'e', text: 'Reader A sets version 17 in the cache.' },
      ],
      explanation:
        'The delete runs between the read and the set of reader A, so it removes nothing. A versioned set with a tombstone, or a lease, makes the last step fail.',
    },
    {
      id: '11.3.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in this cache spec for `GET /v1/products/{id}`. The response is public and the same for all users. Prices change about 300 times per day. A stale price is allowed for 2 minutes, and a CDN is in front. Template: Key: ___. TTL per layer: ___. Maximum staleness: ___. Invalidation triggers: ___. Acceptance checks: ___.',
      modelAnswer: [
        'Key: `v1:product:{id}` in Redis. No user or tenant, because the response is public. Version prefix for format changes.',
        'TTL per layer: CDN 30 s, Redis 90 s. The sum stays under the 120 s limit.',
        'Maximum staleness: 120 s for all layers together, including a lost invalidation.',
        'Invalidation triggers: every writer of `products` (API, price import job, admin SQL tool) deletes or tombstones the key after commit, with retries.',
        'Acceptance checks: (1) with the delete turned off, a read returns the new price within 120 s of a change. (2) A delete failure increments a metric. (3) A load test with concurrent reads and writes shows no stale value after 120 s.',
      ],
      rubric: [
        { id: 'k', text: 'The key has a version prefix and the product id, and it correctly leaves out user identity for public data.' },
        { id: 't', text: 'The TTLs of all layers together stay inside the stated staleness limit.' },
        { id: 's', text: 'The maximum staleness is a number in seconds and covers a failed invalidation.' },
        { id: 'w', text: 'The invalidation triggers list every writer of the table, not only the API, and run after the commit.' },
        { id: 'a', text: 'At least two acceptance checks can be run as tests, with numbers.' },
      ],
      passCount: 4,
      explanation:
        'A cache spec states the key, the bound, and every writer. The reviewer can then check the TTLs against the limit and the code against the list of writers.',
    },
    {
      id: '11.3.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a', 'd'],
      prompt:
        'A response passes three cache layers in series. Redis has a 600 s TTL, an in-process L1 has 10 s, and a CDN has 120 s. Every invalidation fails. About how many seconds can a client see the old value in the worst case?',
      unit: 's',
      answer: 730,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'Redis can hold the old value for 600 s.',
        'Immediately before the Redis entry ends, an L1 can load the old value and hold it for 10 s more.',
        'Immediately before the L1 copy ends, the CDN can load the old value from that pod and hold it for 120 s more.',
        'Worst case: 600 + 10 + 120 = 730 s.',
      ],
      explanation:
        'Layers in series add their TTLs. Check the sum against the staleness limit, or purge the outer layers after each change.',
    },
    {
      id: '11.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Two requests change the same product within 5 ms. Each commits its change, then runs `SET p:42 <its new row> EX 3600`. What can the cache hold after both finish?',
      options: [
        {
          id: 'a',
          text: 'The older of the two rows, for up to one hour.',
          correct: true,
          why: 'The two sets can arrive in the other order than the commits. The last set wins, even if it carries the older row.',
        },
        {
          id: 'b',
          text: 'Always the newer row, because the second commit also sets last.',
          correct: false,
          why: 'Nothing orders the sets. A pause after the commit, such as a GC pause, can delay one set past the other.',
        },
        {
          id: 'c',
          text: 'No value, because Redis refuses two sets of one key within 5 ms.',
          correct: false,
          why: 'Redis runs each command in order and accepts both. The later command replaces the value.',
        },
      ],
      explanation: 'Delete on write, or set only with a version check. A plain set from writers has an order problem.',
    },
    {
      id: '11.3.r5',
      type: 'choice',
      multiple: true,
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'The API invalidates `p:{id}` after each price change. Which other writers of the `products` table must also invalidate, or be covered by the TTL? Select all that apply.',
      options: [
        { id: 'a', text: 'A nightly price import job that runs `UPDATE` in batches.', correct: true, why: 'It changes prices outside the API. Without invalidation, its changes appear only after the TTL.' },
        { id: 'b', text: 'An admin running a manual SQL fix in `psql`.', correct: true, why: 'Manual fixes skip all application code. The TTL is the only bound unless the runbook includes a cache purge.' },
        { id: 'c', text: 'A migration that backfills a new column that the cached response contains.', correct: true, why: 'The cached value has the old shape. Bump the key version prefix or purge after the backfill.' },
        { id: 'd', text: 'A read replica that receives the changes through replication.', correct: false, why: 'A replica does not write new data. Its lag can cause stale loads, but it is not a writer that must invalidate.' },
      ],
      explanation:
        'List every writer of the table, not only the API. Put invalidation in the shared data-access layer, and keep a TTL that covers the writers you cannot change.',
    },
  ],
  checklist: [
    'The cache invalidation runs after the commit, never inside the transaction or in an "after update" hook.',
    'Every cache set has a TTL that matches the stated maximum staleness, and the TTLs of all layers together stay inside it.',
    'A failed invalidation is retried with backoff, and a metric counts the failures.',
    'Every writer of the table, including jobs, admin tools, and migrations, invalidates the key or is covered by the TTL.',
    'If stale data has a cost, writes use a versioned set with tombstones or a lease.',
  ],
  glossary: ['cache-invalidation', 'cache-ttl', 'maximum-staleness', 'stale-set-race', 'versioned-set', 'lease-token'],
};
