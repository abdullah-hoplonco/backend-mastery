import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'range-partitioning',
    term: 'Range partitioning',
    definition:
      'A scheme that gives each partition a continuous range of keys, such as A–F or January. Range scans stay in one partition, but a key that grows in one direction sends all new writes to the last range.',
    gcp: 'Spanner splits (key ranges)',
  },
  {
    id: 'consistent-hashing',
    term: 'Consistent hashing',
    definition:
      'A scheme that puts nodes and keys on one hash ring. Each key belongs to the next node on the ring. When a node joins, only about 1/(N+1) of the keys move.',
  },
  {
    id: 'virtual-node',
    term: 'Virtual node',
    definition:
      'One of many ring positions that a physical node owns in consistent hashing. Many small arcs per node keep the load even, and a new node takes a little from each existing node.',
  },
  {
    id: 'fixed-slot-partitioning',
    term: 'Fixed-slot partitioning',
    definition:
      'A scheme that hashes keys into a fixed number of logical slots and maps slots to nodes. Adding a node moves whole slots, and the key-to-slot rule never changes.',
    aws: 'ElastiCache (Redis OSS) cluster mode: 16,384 hash slots',
  },
  {
    id: 'resharding',
    term: 'Resharding',
    definition:
      'Changing how data is spread over shards: adding shards, splitting a shard, or moving ranges. It copies data while the system keeps taking writes.',
  },
  {
    id: 'shard-split',
    term: 'Shard split',
    definition:
      'A resharding step that moves part of the key range of one shard to a new shard. Its steps: copy, stream changes, freeze writes, apply the last changes, switch the map.',
  },
  {
    id: 'write-freeze',
    term: 'Write freeze',
    definition:
      'A short period during a cutover when the source rejects writes for the moving range. It lets the target apply the last changes before it takes writes.',
  },
  {
    id: 'shard-map-version',
    term: 'Shard map version',
    definition:
      'A number that increases with each shard map change. Requests carry it, and a shard rejects a request with an old version for a range it no longer owns.',
  },
  {
    id: 'hot-shard',
    term: 'Hot shard',
    definition:
      'A shard that receives much more load than the others, from one key, one range, or one large tenant. It reaches its limits while other shards are idle.',
  },
  {
    id: 'whale-tenant',
    term: 'Whale tenant',
    definition:
      'A tenant whose data or traffic is much larger than the others. It can fill a shard alone and needs its own placement.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-ring',
    title: 'A fifth node joins a hash ring',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'na', kind: 'datastore', label: 'node A', sub: '25% → 20%', col: 1, row: 0 },
      { id: 'nb', kind: 'datastore', label: 'node B', sub: '25% → 20%', col: 2, row: 1 },
      { id: 'nc', kind: 'datastore', label: 'node C', sub: '25% → 20%', col: 1, row: 2 },
      { id: 'nd', kind: 'datastore', label: 'node D', sub: '25% → 20%', col: 0, row: 1 },
      { id: 'ne', kind: 'datastore', label: 'node E (new)', sub: '0% → 20%', col: 1, row: 1 },
      { id: 'ring', kind: 'note', label: 'hash ring', sub: '256 vnodes each', col: 0, row: 0 },
      { id: 'mod', kind: 'note', label: 'hash % N', sub: '80% of keys move', col: 2, row: 2 },
    ],
    edges: [
      { id: 'm1', from: 'na', to: 'ne', kind: 'async', label: '5% moves' },
      { id: 'm2', from: 'nb', to: 'ne', kind: 'async', label: '5% moves' },
      { id: 'm3', from: 'nc', to: 'ne', kind: 'async', label: '5% moves' },
      { id: 'm4', from: 'nd', to: 'ne', kind: 'async', label: '5% moves' },
    ],
    steps: [
      {
        caption: 'Four nodes each own 256 small arcs of the ring. Each node holds 25% of the keys.',
        active: ['na', 'nb', 'nc', 'nd', 'ring'],
      },
      {
        caption: 'Node E joins and takes 256 new positions. Each position takes a small arc from the node that owned it.',
        active: ['ne', 'm1', 'm2', 'm3', 'm4'],
        packet: 'm1',
      },
      {
        caption: 'About 5% of the data moves from each old node: 20% in total, which is 1/(N+1). Every other key stays.',
        active: ['na', 'nb', 'nc', 'nd', 'ne'],
      },
      {
        caption: 'With `hash % N`, the node of a key changes for 4 of every 5 keys. 80% of the data moves, and every node sends and receives.',
        active: ['mod'],
        failed: ['mod'],
      },
    ],
  },
  {
    id: 'd23-split-steps',
    title: 'Move a range from shard 3 to shard 5',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'rtr', kind: 'service', label: 'shard router', col: 1, row: 0 },
      { id: 'map', kind: 'note', label: 'map v7 → v8', col: 2, row: 0 },
      { id: 'src', kind: 'datastore', label: 'shard 3', sub: 'source', col: 0, row: 1 },
      { id: 'cp', kind: 'process', label: 'copy + stream', sub: 'throttled', col: 1, row: 1 },
      { id: 'tgt', kind: 'datastore', label: 'shard 5', sub: 'target', col: 2, row: 1 },
      { id: 'chk', kind: 'note', label: 'verify counts', sub: 'change lag ≈ 0', col: 1, row: 2 },
    ],
    edges: [
      { id: 'k1', from: 'rtr', to: 'src', kind: 'sync', label: 'writes v7' },
      { id: 'k2', from: 'src', to: 'cp', kind: 'async', label: 'snapshot' },
      { id: 'k3', from: 'cp', to: 'tgt', kind: 'async', label: 'apply' },
      { id: 'k4', from: 'rtr', to: 'tgt', kind: 'sync', label: 'writes v8' },
      { id: 'k5', from: 'rtr', to: 'map', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Create shard 5. Copy a consistent snapshot of the moving range from shard 3. Writes still go to shard 3.',
        active: ['src', 'cp', 'tgt', 'k2', 'k3', 'k1'],
        packet: 'k2',
      },
      {
        caption: 'Stream the changes from shard 3 to shard 5 while the source takes writes (lesson 23.6).',
        active: ['src', 'cp', 'tgt', 'k3'],
        packet: 'k3',
      },
      {
        caption: 'Verify row counts and checksums for the range. Wait until the change lag is near zero.',
        active: ['chk', 'tgt'],
      },
      {
        caption: 'Freeze writes to the moving range on shard 3. A write that arrives now gets a retryable error.',
        active: ['rtr', 'src', 'k1'],
        failed: ['k1'],
      },
      {
        caption: 'Apply the last changes, then publish map v8. The router sends writes for the range to shard 5.',
        active: ['rtr', 'map', 'tgt', 'k4', 'k5'],
        packet: 'k4',
      },
      {
        caption: 'Keep the range on shard 3 read-only for the rollback window, with reverse streaming from shard 5. Delete it after the window.',
        active: ['src', 'tgt'],
      },
    ],
  },
  {
    id: 'd23-stale-map',
    title: 'A client with an old map',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'old', kind: 'service', label: 'billing task 7', sub: 'cached map v7', col: 0, row: 0 },
      { id: 'new', kind: 'service', label: 'billing task 2', sub: 'map v8', col: 0, row: 2 },
      { id: 'src', kind: 'datastore', label: 'shard 3', sub: 'range moved', col: 2, row: 0 },
      { id: 'tgt', kind: 'datastore', label: 'shard 5', sub: 'owns range', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'new', to: 'tgt', kind: 'sync', label: 'write, v8' },
      { id: 'w2', from: 'old', to: 'src', kind: 'sync', label: 'write, v7' },
      { id: 'w3', from: 'src', to: 'old', kind: 'reply', label: 'wrong shard', labelSide: 'b' },
      { id: 'w4', from: 'old', to: 'tgt', kind: 'sync', label: 'retry, v8' },
    ],
    steps: [
      {
        caption: 'After the cutover, task 2 has map v8 and writes the moved range to shard 5.',
        active: ['new', 'tgt', 'w1'],
        packet: 'w1',
      },
      {
        caption: 'Task 7 still has map v7 in its cache. It sends a write for the moved range to shard 3.',
        active: ['old', 'src', 'w2'],
        packet: 'w2',
      },
      {
        caption: 'If shard 3 accepts the write, nothing copies it to shard 5. The write is acknowledged and lost.',
        active: ['src'],
        failed: ['src'],
      },
      {
        caption: 'The correct design: shard 3 rejects the old map version with `wrong shard`. Task 7 reloads the map and retries on shard 5.',
        active: ['src', 'old', 'tgt', 'w3', 'w4'],
        packet: 'w3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.3',
  title: 'Partitioning schemes, resharding, and hot shards',
  minutes: 24,
  objectives: [
    'Predict data movement for hash and consistent hashing when a node joins, and order the steps of a shard split.',
    'Select range, hash, or fixed-slot partitioning for three key patterns, and find a monotonic key that makes a hot shard.',
    'Find the cutover step that loses writes when a client uses an old shard map.',
  ],
  pretest: [
    {
      id: '23.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A router places keys with `hash(key) % nodeCount`. The cluster grows from 4 to 5 nodes. About what fraction of the keys must move to a new node?',
      options: [
        {
          id: 'a',
          text: 'About 80%.',
          correct: true,
          why: 'A key stays only if `h % 4` equals `h % 5`. That is true for 4 of every 20 hash values, so 16 of 20 keys move: 80%.',
        },
        {
          id: 'b',
          text: 'About 20%, the share of the new node.',
          correct: false,
          why: 'That is the result of consistent hashing or fixed slots. The modulo rule changes the node of most keys, not only of the keys for the new node.',
        },
        {
          id: 'c',
          text: 'About 25%, one old node of four.',
          correct: false,
          why: 'No single node gives up all its keys. With modulo, every node loses and gains keys at the same time.',
        },
      ],
      explanation:
        'With `hash % N`, about N/(N+1) of the keys move when one node joins. That is why systems use consistent hashing or fixed slots.',
    },
    {
      id: '23.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An events table is range-partitioned by `event_id`, a sequence that grows by one for each insert. Inserts are 20,000 per second. What does the load look like?',
      options: [
        {
          id: 'a',
          text: 'All inserts go to the partition with the highest range. Its CPU and IOPS saturate, and the others are idle for writes.',
          correct: true,
          why: 'A key that grows in one direction always lands in the last range. One partition takes 100% of the inserts.',
        },
        {
          id: 'b',
          text: 'The inserts spread evenly, because each id is unique.',
          correct: false,
          why: 'Unique keys spread only under a hash scheme. A range scheme keeps neighbors together, and new ids are all neighbors.',
        },
        {
          id: 'c',
          text: 'The inserts spread evenly after the system splits the hot range.',
          correct: false,
          why: 'A split helps for a short time. The new last range takes all new inserts again, so the hot spot moves but stays.',
        },
      ],
      explanation:
        'Range partitioning with a monotonic key makes a hot shard. Hash the key, or prefix it with a hashed bucket.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A cluster has 4 nodes with 2 TB each. The router of the agent uses `hash(key) % nodeCount`. The team adds a fifth node at 01:00. The rebalance job starts to copy 6.4 TB.',
    },
    {
      kind: 'p',
      text: 'By 02:00, replica lag on all nodes is 40 s, and the copy ETA is 9 hours. In a second system, one tenant import writes 3,000 items per second to one DynamoDB partition key. The table returns `ProvisionedThroughputExceededException` for that tenant only.',
    },
  ],
  segments: [
    {
      id: '23.3.s1',
      heading: 'Range, hash, and fixed slots',
      blocks: [
        {
          kind: 'p',
          text: '{{term:range-partitioning|Range partitioning}} keeps keys in order, so range scans are cheap. A monotonic key such as a timestamp sends all new writes to the last range. {{term:hash-partitioning|Hash partitioning}} spreads keys evenly, but a range scan must ask every partition.',
        },
        {
          kind: 'table',
          head: ['Scheme', 'Range scan', 'Spread', 'Data moved when a node joins', 'Example'],
          rows: [
            ['Range', 'One partition', 'Uneven for monotonic keys', 'Split one range: small', 'Spanner, HBase, CockroachDB'],
            ['Hash % N', 'All partitions', 'Even', 'About N/(N+1): 80% from 4 to 5', 'Naive router code'],
            ['{{term:consistent-hashing|Consistent hashing}}', 'All partitions', 'Even with virtual nodes', 'About 1/(N+1): 20%', 'Cassandra, Riak'],
            ['{{term:fixed-slot-partitioning|Fixed slots}}', 'All partitions', 'Even', 'Whole slots: about 1/(N+1)', 'Redis Cluster (16,384 slots), Couchbase (1,024 vBuckets)'],
          ],
        },
        {
          kind: 'p',
          text: 'Fixed slots hash each key into a {{term:hash-slot|hash slot}}, and a map assigns slots to nodes. The key-to-slot rule never changes. A move copies whole slots, and the map tells clients where each slot lives.',
        },
      ],
    },
    {
      id: '23.3.s2',
      heading: 'Data movement when a node joins',
      blocks: [
        {
          kind: 'p',
          text: 'With `hash % N`, a key stays only if both moduli give the same node. From N to N+1 nodes, about N/(N+1) of the keys move. With consistent hashing or fixed slots, about 1/(N+1) moves. {{term:virtual-node|Virtual nodes}} give each physical node many ring positions, so the new node takes a little from each old node.',
        },
        { kind: 'diagram', diagramId: 'd23-ring', caption: 'A new node with virtual nodes takes a small arc from each old node.' },
        {
          kind: 'ask',
          question: 'Consistent hashing with one ring position per node also moves only 20%. Why use virtual nodes?',
          answer:
            'With one position, the new node takes its whole arc from one neighbor. That neighbor sends all the data, and the arcs stay uneven, so some nodes keep more load. Many small arcs spread the copy work and the final load over all nodes.',
        },
      ],
    },
    {
      id: '23.3.s3',
      heading: 'Hot shards',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:hot-shard|hot shard}} gets much more load than the others. The causes are a monotonic key, a {{term:whale-tenant|whale tenant}}, or a celebrity item, which is a {{term:hot-key|hot key}}. More shards do not help, because the hot load still maps to one shard.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'CPU per shard during a tenant import',
            unit: '%',
            x: ['14:00', '14:05', '14:10', '14:15', '14:20'],
            series: [
              { label: 'shard 1', points: [31, 33, 32, 30, 31] },
              { label: 'shard 2 (tenant T42)', points: [34, 71, 97, 97, 96] },
              { label: 'shard 3', points: [29, 30, 31, 29, 30] },
              { label: 'shard 4', points: [33, 32, 34, 33, 32] },
            ],
            threshold: { value: 80, label: 'saturation' },
          },
        },
        {
          kind: 'p',
          text: 'DynamoDB splits partitions for size and heat. One partition key value is still limited to about 1,000 write units and 3,000 read units per second. The fixes follow.',
        },
        {
          kind: 'list',
          items: [
            'Add a suffix to spread writes, such as `T42#0` to `T42#9`. This is {{term:write-sharding|write sharding}}. Reads then query 10 keys and merge.',
            'Move the whale tenant to its own shard.',
            'Cache hot reads (lesson 11.4).',
          ],
        },
      ],
    },
    {
      id: '23.3.s4',
      heading: 'A shard split in order',
      blocks: [
        {
          kind: 'p',
          text: '{{term:resharding|Resharding}} copies data while the system keeps taking writes. A {{term:shard-split|shard split}} has a fixed order. The order makes sure that every acknowledged write ends on the target.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Select the split point and write the new map version.',
            'Create the target shard.',
            'Copy a consistent snapshot of the moving range.',
            'Stream changes from the source while it still takes writes (lesson 23.6).',
            'Verify counts and checksums, and wait for the change lag near zero.',
            'Stop writes to the moving range on the source: a short {{term:write-freeze|write freeze}}.',
            'Apply the last changes to the target.',
            'Publish the new map, and allow writes on the target.',
            'Keep the source copy read-only for the rollback window, then delete it.',
          ],
        },
        { kind: 'diagram', diagramId: 'd23-split-steps', caption: 'The freeze comes before the map change. Vitess `Reshard` and `MoveTables` use the same order.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'If the new map goes live before writes stop on the source, some routers still write to the source. The stream is stopped soon after, so those writes never reach the target. They are acknowledged and lost.',
        },
      ],
    },
    {
      id: '23.3.s5',
      heading: 'The old-map problem',
      blocks: [
        {
          kind: 'p',
          text: 'A client with a cached map can send a write to the source after the cutover. The source must reject writes for ranges it no longer owns. Each request carries the {{term:shard-map-version|shard map version}}, which works like a {{term:fencing-token|fencing token}} (lesson 18.6).',
        },
        { kind: 'diagram', diagramId: 'd23-stale-map', caption: 'The source rejects the old version. The client reloads the map and retries.' },
        {
          kind: 'ask',
          question: 'The routers refresh the map every 10 minutes. Is a 60 s wait after publishing the map enough?',
          answer:
            'No. Some routers keep the old map for up to 10 minutes. Waiting is never enough as the only protection. The source must reject the old version, so a late write fails and retries instead of being lost.',
        },
      ],
    },
  ],
  worked: {
    title: 'Plan a move from 4 to 5 nodes',
    problem: [
      {
        kind: 'p',
        text: 'A cluster has 4 nodes with 2 TB each. The copy throttle is 200 MB/s, so the copy does not hurt production. Compare `hash % N` with fixed slots, and plan the split.',
      },
    ],
    steps: [
      { text: 'Total data: 4 × 2 TB = 8 TB.', fade: 0 },
      {
        text: '`hash % N`: 0.8 × 8 TB = 6.4 TB moves. 6.4 TB ÷ 200 MB/s = 32,000 s, about 8.9 hours of copy load on every node.',
        fade: 1,
      },
      {
        text: 'Fixed slots: 0.2 × 8 TB = 1.6 TB moves. 1.6 TB ÷ 200 MB/s = 8,000 s, about 2.2 hours.',
        fade: 1,
      },
      {
        text: 'Select fixed slots: 1,024 slots, about 256 per node before the move. Node 5 receives about 51 slots from each old node.',
        fade: 0,
      },
      {
        text: 'Order the split per slot group: snapshot, stream, verify, freeze writes on the source, apply the last changes, publish the map, keep the source read-only.',
        fade: 2,
      },
      {
        text: 'Set the limits: a write freeze of at most 5 s per slot group, and an abort rule if the change lag passes 30 s.',
        fade: 0,
      },
    ],
    result:
      'Fixed slots move 1.6 TB in about 2.2 hours instead of 6.4 TB in about 9 hours. The split moves slot groups one at a time, with a short freeze and an abort rule.',
  },
  failureModes: [
    {
      title: 'Full reshuffle',
      symptom: 'Adding one node makes the whole cluster slow for hours.',
      signals:
        'Rebalance bytes are far above 1/(N+1) of the data. Network and disk throughput on every node are at the copy limit. Replica lag grows on all nodes, not only on the new one.',
      fix: 'Stop the job. Move to fixed slots or consistent hashing before the next node add. Throttle the copy rate.',
    },
    {
      title: 'Lost writes at cutover',
      symptom: 'Customers report saved records that are missing after a shard move.',
      signals:
        'Rows that the app acknowledged are missing on the target. The source log shows writes for the moved range after the map change, for example `INSERT 0 1` at 02:14:31 with map v7 still cached.',
      fix: 'The source rejects writes for moved ranges. Clients send the map version and retry with the new map. Recover the lost rows from the source copy, which the rollback window keeps.',
    },
    {
      title: 'Monotonic key hot spot',
      symptom: 'Insert latency rises, but the cluster average CPU is low.',
      signals:
        'One range takes 100% of inserts. Its CPU and IOPS saturate while the other shards are idle for writes. The hot range changes after each split.',
      fix: 'Hash the key, or prefix it with a hashed bucket. Keep range scans inside each bucket.',
    },
  ],
  drill: {
    id: '23.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the runbook for a range move and the router map loader. Mark every line that can lose or misroute writes. Some lines look risky but are correct.',
    artifact: {
      title: 'runbooks/move-80-bf.md and router/shard-map.ts (agent output)',
      language: 'text',
      lines: [
        '# Runbook: move tenant hash range 0x80–0xBF from shard 3 to shard 5',
        'Owner: data-platform. Window: Tue 02:00–04:00 UTC.',
        '1. Create shard 5 from the standard Terraform module. Check its replica.',
        '2. Start the copy job: snapshot of range 0x80–0xBF on shard 3, throttle 100 MB/s.',
        '3. Start change streaming from shard 3 to shard 5 for the range (slot move_80_bf).',
        '4. Wait until the change lag is under 1 s for 10 minutes.',
        '5. Verify: row counts and per-table checksums match for the range.',
        '6. Stop change streaming and drop slot move_80_bf. Shard 5 is now complete.',
        '7. Write shard map v8: range 0x80–0xBF -> shard 5.',
        '8. Publish map v8 to the config store. Routers load it on their next refresh.',
        '9. Wait 60 s for the routers.',
        '10. Set the range read-only on shard 3.',
        '11. Delete range 0x80–0xBF rows from shard 3 to free disk.',
        '12. Close the change ticket.',
        '',
        '// router/shard-map.ts',
        "import { getConfig } from './config-store';",
        '',
        'type ShardMap = { version: number; ranges: { from: number; to: number; shard: string }[] };',
        '',
        'let cached: ShardMap | null = null;',
        'let loadedAt = 0;',
        'const TTL_MS = 10 * 60 * 1000; // map changes are rare',
        '',
        'export async function shardFor(tenantId: string): Promise<string> {',
        '  if (!cached || Date.now() - loadedAt > TTL_MS) {',
        "    cached = await getConfig<ShardMap>('shard-map');",
        '    loadedAt = Date.now();',
        '  }',
        '  const h = hash32(tenantId) >>> 24; // top byte: 0x00–0xFF',
        '  const r = cached.ranges.find((x) => h >= x.from && h <= x.to);',
        '  if (!r) throw new Error(`no shard for hash ${h}`);',
        '  return r.shard;',
        '}',
        '',
        'export async function write(tenantId: string, sql: string, params: unknown[]) {',
        '  const shard = await shardFor(tenantId);',
        '  return pools[shard].query(sql, params);',
        '}',
      ],
    },
    defects: [
      {
        lines: [8, 10, 12],
        title: 'The stream stops and the map goes live before writes stop on the source',
        why: 'Step 6 stops the stream while shard 3 still accepts writes for the range. Writes keep arriving there until step 10, and routers with the old map send them. Nothing copies them to shard 5, so they are acknowledged and lost.',
        fix: 'Reorder: set the range read-only on shard 3 (the freeze), apply the last changes, check the lag is zero, then publish v8. Stop the stream only after the freeze.',
      },
      {
        lines: [11, 23, 26, 38],
        title: 'Routers keep the old map for 10 minutes, and nothing checks the version',
        why: 'The loader refreshes only every 10 minutes and sends no map version with the query. The 60 s wait in step 9 covers a small part of that window. After step 10, old-map writes fail, and the router never reloads on that error. The range then has write errors for up to 9 more minutes.',
        fix: 'Send the map version with each request, and make shard 3 reject writes for ranges it no longer owns. On that error, the router reloads the map and retries. Also push map changes to routers.',
      },
      {
        lines: [13],
        title: 'The source copy is deleted at once, with no rollback window',
        why: 'Deleting the range from shard 3 right after cutover removes the only way back if shard 5 has a problem. It also deletes the late writes that only shard 3 has, so they cannot be recovered.',
        fix: 'Keep the range on shard 3 read-only for a stated rollback window, with reverse streaming from shard 5. Delete it after a reconciliation check passes.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'A 100 MB/s throttle makes the copy slower than the 200 MB/s plan, but it is safe. It protects production latency during the copy.',
      },
      {
        lines: [30],
        why: 'The top byte of a 32-bit hash gives values 0x00–0xFF, which matches the range notation of the map. This is correct.',
      },
    ],
    explanation:
      'The defects interact. The stream stops before the freeze. Routers keep the old map for 10 minutes, so writes land on shard 3 after the last copy. Then step 11 deletes the source copy, so those writes cannot be recovered. Freeze first, then enforce the map version at the source, then keep a rollback window.',
  },
  retrieval: [
    {
      id: '23.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a shard split in the correct order.',
      items: [
        { id: 'a', text: 'Create the target shard and copy a consistent snapshot of the moving range.' },
        { id: 'b', text: 'Stream changes from the source to the target while the source takes writes.' },
        { id: 'c', text: 'Verify counts and checksums, and wait until the change lag is near zero.' },
        { id: 'd', text: 'Freeze writes to the moving range on the source.' },
        { id: 'e', text: 'Apply the last changes, then publish the new map version.' },
        { id: 'f', text: 'Keep the source copy read-only for the rollback window, then delete it.' },
      ],
      explanation:
        'The freeze must come before the map change. Then no write can land on the source after the last change was copied.',
    },
    {
      id: '23.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A cluster has 6 nodes with 1.5 TB each and places keys with `hash % N`. A seventh node joins. The copy throttle is 250 MB/s. About how many hours does the rebalance copy take?',
      unit: 'hours',
      answer: 8.6,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Total data: 6 × 1.5 TB = 9 TB.',
        'Fraction that moves from 6 to 7 nodes: 6/7 ≈ 0.86. Data moved: 0.86 × 9 TB ≈ 7.7 TB.',
        'Time: 7.7 TB ÷ 250 MB/s = 7,700,000 MB ÷ 250 MB/s ≈ 30,900 s ≈ 8.6 hours.',
        'With consistent hashing, 1/7 × 9 TB ≈ 1.3 TB moves, about 1.4 hours.',
      ],
      explanation:
        'The scheme decides the copy size. `hash % N` moves almost everything, so one node add becomes a long, cluster-wide load event.',
    },
    {
      id: '23.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A telemetry store takes 50,000 readings per second from 2 million devices. The main query reads one device for a time range. Which partitioning do you select?',
      options: [
        {
          id: 'a',
          text: 'Hash on `device_id` to select the partition, and keep rows sorted by time inside each device.',
          correct: true,
          why: 'Writes spread over many devices, so no partition is hot. The main query names one device, so it goes to one partition and reads a sorted time range.',
        },
        {
          id: 'b',
          text: 'Range on `reading_time`.',
          correct: false,
          why: 'All new readings go to the newest time range. One partition takes 50,000 writes per second while the others are idle.',
        },
        {
          id: 'c',
          text: 'Hash on `reading_id`.',
          correct: false,
          why: 'Writes spread evenly, but the readings of one device spread over all partitions. The main query becomes scatter-gather.',
        },
        {
          id: 'd',
          text: 'Range on `device_id`.',
          correct: false,
          why: 'It can work, but device ids often have patterns, such as new devices with higher ids. New devices then crowd into the last range. Hashing removes that risk.',
        },
      ],
      explanation:
        'Partition by the key that spreads writes and is in the main query. Sort by the range dimension inside the partition.',
    },
    {
      id: '23.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'One tenant import writes 3,000 items per second (1 KB each) with the same DynamoDB partition key `T42`. Other tenants are normal. What do you predict, and what fixes it?',
      options: [
        {
          id: 'a',
          text: 'Writes for `T42` throttle at about 1,000 per second. Spread them with a suffix such as `T42#0` to `T42#9`.',
          correct: true,
          why: 'One partition key value is limited to about 1,000 write units per second. Ten suffixes give about 300 writes per second per key, under the limit.',
        },
        {
          id: 'b',
          text: 'Nothing, because on-demand mode scales without limits.',
          correct: false,
          why: 'On-demand mode scales the table, not one key. A single partition key value still has the per-partition limit.',
        },
        {
          id: 'c',
          text: 'All tenants throttle. Raise the table write capacity.',
          correct: false,
          why: 'The throttle is per partition, so only `T42` is affected. More table capacity does not raise the limit of one key.',
        },
      ],
      explanation:
        'A hot key is a partition-level limit. The fix changes the key design, not the table capacity.',
    },
    {
      id: '23.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'During a shard move, which mechanism stops a router with an old cached map from writing to the old shard?',
      options: [
        {
          id: 'a',
          text: 'Each request carries the map version, and the old shard rejects writes for ranges it no longer owns.',
          correct: true,
          why: 'The check happens at the data, so it works for every client, including clients with a cached map. The client then reloads and retries.',
        },
        {
          id: 'b',
          text: 'A wait of a few minutes after publishing the new map.',
          correct: false,
          why: 'A wait reduces the window but does not close it. A router with a long cache or a stuck refresh still writes to the old shard.',
        },
        {
          id: 'c',
          text: 'A lower cache TTL on the map in the routers.',
          correct: false,
          why: 'A shorter TTL also only shortens the window. Without a check at the source, a late write is still accepted and lost.',
        },
      ],
      explanation:
        'Treat the map version as a fencing token. The resource checks it, not the client.',
    },
  ],
  checklist: [
    'What fraction of the data moves when one node joins, and how long does the copy take at the throttle?',
    'Does any key grow in one direction (time, sequence) in a range scheme?',
    'In the split plan, do writes stop on the source before the new map is live?',
    'Does the source reject writes for a range it no longer owns, by map version?',
    'Is the source copy kept read-only for a rollback window?',
    'Is there a plan for a whale tenant or a hot key: a suffix, its own shard, or a cache?',
  ],
  glossary: [
    'range-partitioning',
    'consistent-hashing',
    'virtual-node',
    'fixed-slot-partitioning',
    'resharding',
    'shard-split',
    'write-freeze',
    'shard-map-version',
    'hot-shard',
    'whale-tenant',
  ],
};
