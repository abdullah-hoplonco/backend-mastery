import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'last-write-wins',
    term: 'Last-write-wins (LWW)',
    definition:
      'A conflict rule that keeps the write with the higher timestamp and drops the other with no error. With clock skew, a later write can lose to an earlier one.',
    aws: 'DynamoDB global tables MREC (per item)',
    azure: 'Cosmos DB multi-region writes (default, on `_ts`)',
  },
  {
    id: 'conflict-resolution',
    term: 'Conflict resolution',
    definition:
      'The rule that turns two concurrent versions of a key into one. The store or the application keeps one (LWW), merges them, or keeps both for a person.',
  },
  {
    id: 'version-vector',
    term: 'Version vector',
    definition:
      'A list of counters per replica, stored with each version of a key. If neither vector is greater than the other, the versions are concurrent, and the store keeps both.',
  },
  {
    id: 'siblings',
    term: 'Siblings',
    definition:
      'Two or more concurrent versions of one key that a store keeps when it detects a conflict. The next reader receives all of them and must merge them.',
  },
  {
    id: 'crdt',
    term: 'CRDT (conflict-free replicated data type)',
    definition:
      'A data type whose concurrent updates always merge to the same result with no loss, in any order. Examples: counters, add-wins sets, and maps.',
    aws: 'No direct managed equivalent; Redis Enterprise Active-Active runs on AWS',
    azure: 'Azure Managed Redis active geo-replication',
  },
  {
    id: 'grow-only-counter',
    term: 'Grow-only counter (G-counter)',
    definition:
      'A CRDT counter with one part per replica or region. Each replica increments only its own part. The value is the sum of all parts, so no increment is lost.',
  },
  {
    id: 'add-wins-set',
    term: 'Add-wins set',
    definition:
      'A CRDT set in which a concurrent add and remove of the same element keep the element. It suits carts and tags, where losing an add is worse than keeping one.',
  },
  {
    id: 'application-merge',
    term: 'Application merge',
    definition:
      'Merge code in the application that receives concurrent versions and builds one result from them, such as the union of two carts. It needs the store to keep or return both versions.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-7-concurrent-writes',
    title: 'Two writes where neither saw the other',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'p', kind: 'client', label: 'phone', sub: 'sets name=Ana', col: 0, row: 0 },
      { id: 'lu', kind: 'datastore', label: 'Leader US', col: 0, row: 1 },
      { id: 'l', kind: 'client', label: 'laptop', sub: 'sets name=Ann', col: 3, row: 0 },
      { id: 'le', kind: 'datastore', label: 'Leader EU', col: 3, row: 1 },
      { id: 'n', kind: 'note', label: 'concurrent', sub: 'neither saw other', col: 1, row: 2 },
    ],
    edges: [
      { id: 'wp', from: 'p', to: 'lu', kind: 'sync', label: 'write' },
      { id: 'wl', from: 'l', to: 'le', kind: 'sync', label: 'write' },
      { id: 'r1', from: 'lu', to: 'le', kind: 'async', label: 'replicate' },
      { id: 'r2', from: 'le', to: 'lu', kind: 'async', label: 'replicate', labelSide: 'b' },
    ],
    groups: [
      { id: 'gu', label: 'us-east-1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'ge', label: 'eu-west-1', col: 3, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'The phone writes in the US and the laptop writes in the EU, inside the same replication window.',
        active: ['p', 'lu', 'l', 'le', 'wp', 'wl'],
        packet: 'wp',
      },
      {
        caption: 'Each leader sends its version to the other. Neither write was based on the other, so they are concurrent, whatever their wall-clock times.',
        active: ['lu', 'le', 'r1', 'r2', 'n'],
        packet: 'r1',
      },
    ],
  },
  {
    id: 'd19-7-lww-skew',
    title: 'Last-write-wins with a slow host clock',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'service', label: 'host A', sub: 'clock correct', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'host B', sub: 'clock 1.5 s slow', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'Cassandra', sub: 'LWW per column', col: 1, row: 1 },
    ],
    edges: [
      { id: 'wa', from: 'a', to: 'db', kind: 'sync', label: 'ts 10:00:00.0' },
      { id: 'wb', from: 'b', to: 'db', kind: 'sync', label: 'ts 09:59:59.5' },
    ],
    steps: [
      {
        caption: 'At real time 10:00:00.000, host A writes `email = a@x`. The driver stamps it 10:00:00.000.',
        active: ['a', 'db', 'wa'],
        packet: 'wa',
      },
      {
        caption: 'One second later, host B writes `email = b@x`. Its clock is 1.5 s slow, so the stamp is 09:59:59.500.',
        active: ['b', 'db', 'wb'],
        packet: 'wb',
      },
      {
        caption: 'The store keeps the higher stamp, `a@x`. The newer write by B is dropped, and no error reaches anyone.',
        active: ['db', 'a'],
        failed: ['wb'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.7',
  title: 'Conflict resolution',
  minutes: 22,
  objectives: [
    'Find data loss from last-write-wins with clock skew.',
    'Select a conflict strategy (one home writer, a version check, a merge data type, or an application merge) for three data types.',
    'Predict the result of two concurrent writes under last-write-wins at item level and at column level.',
  ],
  pretest: [
    {
      id: '19.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A store resolves conflicts by last-write-wins on client timestamps. Host A writes a value at real time 10:00:00. Host B, whose clock is 2 s slow, writes a new value to the same column at real time 10:00:01. Which value survives?',
      options: [
        {
          id: 'a',
          text: 'The value from host A, because the stamp of B is 09:59:59, which is lower.',
          correct: true,
          why: 'LWW compares stamps, not real times. The slow clock makes the newer write look older, so it loses.',
        },
        {
          id: 'b',
          text: 'The value from host B, because it was written later.',
          correct: false,
          why: 'The store cannot know real time. It sees only the stamps that the hosts sent.',
        },
        {
          id: 'c',
          text: 'Both, as two versions for the application to merge.',
          correct: false,
          why: 'LWW never keeps both. Keeping both needs a store that detects concurrency, for example with version vectors.',
        },
      ],
      explanation: 'LWW is only as correct as the clocks that stamp the writes. The loss is silent.',
    },
    {
      id: '19.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A post item in a DynamoDB global table (MREC) has `likes = 100`. 5 likes run `ADD likes :one` in `us-east-1`, and 3 likes run it in `eu-west-1`. No like reaches the other Region before all 8 finish. What is the count after replication settles?',
      options: [
        {
          id: 'a',
          text: '105 or 103. One Region version of the item wins, and the increments of the other Region are lost.',
          correct: true,
          why: 'Each Region adds to its own copy. Replication then resolves the item by last writer wins, so it keeps one whole version.',
        },
        {
          id: 'b',
          text: '108, because `ADD` is atomic.',
          correct: false,
          why: '`ADD` is atomic inside one Region. Across Regions, the copies are separate, and replication does not add them.',
        },
        {
          id: 'c',
          text: '100, because the conflict cancels both changes.',
          correct: false,
          why: 'LWW keeps one version. It never drops both.',
        },
      ],
      explanation: 'A counter in a multi-leader store needs one part per Region, summed on read.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A profile service writes to Cassandra. The driver stamps each write with the clock of the app host.',
    },
    {
      kind: 'p',
      text: 'On one host, the clock sync daemon stopped three days ago. The host clock drifted 2.4 s behind. Writes from that host now lose to older writes from other hosts.',
    },
    {
      kind: 'p',
      text: 'About 0.6% of profile edits revert, and no log shows an error. You must find the cause, and select a conflict strategy for each type of data.',
    },
  ],
  segments: [
    {
      id: '19.7.s1',
      heading: 'When conflicts happen',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:write-conflict|conflict}} is two writes to the same key where neither write saw the other. Only multi-leader and leaderless stores have them (lesson 19.1). A single leader orders all writes, so it has no conflicts.',
        },
        { kind: 'diagram', diagramId: 'd19-7-concurrent-writes', caption: 'Two devices of one user write in two Regions.' },
        {
          kind: 'p',
          text: '"Concurrent" means that no {{term:happens-before}} link joins the two writes. It does not mean "at the same wall-clock time". Two writes one second apart are concurrent if the second writer had not seen the first.',
        },
      ],
    },
    {
      id: '19.7.s2',
      heading: 'Last-write-wins and its losses',
      blocks: [
        {
          kind: 'p',
          text: '{{term:last-write-wins|Last-write-wins}} keeps the write with the higher timestamp and drops the other with no error. Any concurrent write loses. With {{term:clock-skew|clock skew}} (lesson 18.5), a later write can lose to an earlier one.',
        },
        { kind: 'diagram', diagramId: 'd19-7-lww-skew', caption: 'Step through two writes from hosts with different clocks.' },
        {
          kind: 'table',
          head: ['Store', 'LWW unit', 'Effect of two concurrent edits to different fields'],
          rows: [
            ['DynamoDB global tables (MREC)', 'Whole item', 'One edit is lost'],
            ['Cassandra', 'One column (cell)', 'Both edits survive; same-column edits conflict'],
            ['Cosmos DB multi-region writes', 'Whole document, on `_ts` or a custom path', 'One edit is lost, unless a custom stored procedure merges'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does "update only one attribute" not protect a DynamoDB global table from lost edits?',
          answer:
            'Replication sends the whole item version, and the conflict rule picks one whole item. An edit of `name` in one Region and of `avatar` in the other are two item versions. The losing version takes its field change with it.',
        },
      ],
    },
    {
      id: '19.7.s3',
      heading: 'Detect concurrency or prevent it',
      blocks: [
        {
          kind: 'p',
          text: 'A version number on a single leader, with a conditional write, stops lost updates (lesson 10.4). In multi-leader and leaderless stores, a {{term:version-vector|version vector}} can detect concurrent writes. The store keeps both versions as {{term:siblings}}, and the application merges them.',
        },
        {
          kind: 'table',
          head: ['Mechanism', 'Detects concurrency?', 'What it needs'],
          rows: [
            ['Wall-clock timestamp (LWW)', 'No; it picks a winner', 'Synced clocks, and acceptance of silent loss'],
            ['{{term:lamport-clock|Lamport clock}}', 'No; it gives an order only', 'A counter passed with every message'],
            ['Version number + conditional write', 'Yes, on one leader: the second write fails', 'A single leader or home region per key'],
            ['Version vector', 'Yes: it keeps siblings', 'Merge code in the application'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A Lamport clock orders events, but it cannot show that two writes were concurrent. A design that uses it for conflict detection still loses one write. A {{term:vector-clock|vector clock}} or a version vector can show it.',
        },
      ],
    },
    {
      id: '19.7.s4',
      heading: 'Merge without loss, or do not merge',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:crdt|CRDT}} merges concurrent updates with no loss. Examples are a {{term:grow-only-counter|grow-only counter}}, an {{term:add-wins-set|add-wins set}}, and maps of these. Redis Enterprise Active-Active and Riak data types provide them. An {{term:application-merge|application merge}} can join two carts.',
        },
        {
          kind: 'table',
          head: ['Data', 'Can it merge?', 'Strategy'],
          rows: [
            ['Like or view counter', 'Yes, by sum', 'One counter per Region, summed on read'],
            ['Cart lines, tags', 'Yes, by union', 'One item per line, or an add-wins set'],
            ['Profile fields', 'Per field', 'One item per field, or LWW with synced clocks and a stated loss'],
            ['Balance with a floor', 'No', 'One home writer, or a consensus-backed store'],
            ['Unique username, one seat', 'No', 'One home writer, or a consensus-backed store'],
          ],
        },
        {
          kind: 'p',
          text: 'Some data cannot merge. Give it one {{term:home-region|home writer}} (lesson 19.1), or a consensus-backed store such as DynamoDB MRSC or Spanner. The {{term:conflict-resolution|conflict resolution}} rule must be in the design for every key that two writers can change.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the lost write in a timeline with skew',
    problem: [
      {
        kind: 'p',
        text: 'A user changes the email address twice, from two devices, through two app hosts. The store is Cassandra with client timestamps. Host B is 1.5 s behind real time. Find which email survives, and select the fix.',
      },
    ],
    steps: [
      {
        text: 'List the writes with real time and stamp. A writes `email = a@x` at real 10:00:00.000, stamp 10:00:00.000. B writes `email = b@x` at real 10:00:01.000, stamp 09:59:59.500.',
        fade: 0,
      },
      {
        text: 'Sort by stamp: 09:59:59.500 (B), then 10:00:00.000 (A). LWW keeps the highest stamp.',
        fade: 0,
      },
      {
        text: 'Predict the survivor: `a@x`, the older write.',
        fade: 1,
      },
      {
        text: 'State the user effect: the newer email is lost, with no error. Password-reset mails go to the old address.',
        fade: 1,
      },
      {
        text: "Find the signal: on host B, `node_timex_sync_status` is 0, because the sync daemon stopped. A one-off check, `chronyd -Q 'server 169.254.169.123 iburst'`, measures the offset and does not change the clock. It shows about 1.5 s.",
        fade: 0,
      },
      {
        text: 'Select the fix: alert at 100 ms of clock offset. Give the email field one home writer, or a version check with a conditional write.',
        fade: 2,
      },
    ],
    result:
      'The older value survives, because the stamps lie about the order. Clock alerts reduce the risk. A home writer or a version check removes it for data that must not revert.',
  },
  failureModes: [
    {
      title: 'Reverts from clock skew',
      symptom: 'Users report "my change reverted". The support team cannot reproduce it.',
      signals:
        'One host has a large offset in `chronyc tracking`. Or `node_timex_sync_status` is 0, because its sync daemon stopped, and `chronyc` cannot reach the daemon. The lost writes all come from that host. No log has an error.',
      fix: 'Alert on clock offset above 100 ms and on a lost sync status. Restart the sync daemon or replace the host. Do not use app-host time for LWW on user-edited fields.',
    },
    {
      title: 'Item-level LWW drops cart lines',
      symptom: 'A user adds items from a phone and a laptop. One line is missing from the cart.',
      signals:
        'Both adds hit the same item within the replication window, from two Regions. `ReplicationLatency` was high at that time.',
      fix: 'Store each cart line as its own item under one partition key, so adds do not touch the same item.',
    },
    {
      title: 'A counter undercounts',
      symptom: 'The global view count is lower than the sum of the per-Region request counts.',
      signals: 'Both Regions run `ADD views :one` on the same item. The gap grows with traffic and with replication latency.',
      fix: 'Keep one counter item per Region and sum them on read, which is a grow-only counter.',
    },
  ],
  drill: {
    id: '19.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the profile, like, and cart code for DynamoDB global tables (MREC) in two Regions, and a nightly merge job design. Users have a phone and a laptop that can reach different Regions. Mark the lines with defects.',
    artifact: {
      title: 'social/DESIGN.md (excerpt) and social/store.ts',
      language: 'ts',
      lines: [
        '// DESIGN.md (agent draft)',
        '// - Tables profiles, posts, carts: DynamoDB global tables (MREC) in us-east-1 and eu-west-1.',
        '// - Profile edits update one attribute at a time, so edits of different fields never conflict.',
        '// - Nightly merge job: scan both Regions, keep the copy with the higher updatedAt,',
        '//   and write it back to both Regions.',
        '// - Likes: one counter attribute on the post item, incremented in the local Region.',
        '// - Cart lines: one item per line, pk CART#<userId>, sk LINE#<uuid>.',
        '',
        "export async function setField(userId: string, field: 'displayName' | 'avatarUrl' | 'email', value: string) {",
        '  await ddb.send(new UpdateCommand({',
        "    TableName: 'profiles', Key: { pk: `USER#${userId}` },",
        "    UpdateExpression: 'SET #f = :v, updatedAt = :t',",
        "    ExpressionAttributeNames: { '#f': field },",
        "    ExpressionAttributeValues: { ':v': value, ':t': Date.now() },",
        '  }));',
        '}',
        '',
        'export async function like(postId: string) {',
        '  await ddb.send(new UpdateCommand({',
        "    TableName: 'posts', Key: { pk: `POST#${postId}` },",
        "    UpdateExpression: 'ADD likes :one', ExpressionAttributeValues: { ':one': 1 },",
        '  }));',
        '}',
        '',
        'export async function addToCart(userId: string, sku: string, qty: number) {',
        '  await ddb.send(new PutCommand({',
        "    TableName: 'carts',",
        '    Item: { pk: `CART#${userId}`, sk: `LINE#${randomUUID()}`, sku, qty },',
        '  }));',
        '}',
      ],
    },
    defects: [
      {
        lines: [3],
        title: 'MREC resolves per item, so edits of different fields conflict',
        why: 'An edit of `displayName` in one Region and of `avatarUrl` in the other create two item versions. Last writer wins keeps one whole item, so one field change is lost with no error.',
        fix: 'Store each field as its own item (`pk USER#<id>`, `sk FIELD#<name>`), or route all writes of a user to a home Region.',
      },
      {
        lines: [4, 5, 14],
        title: 'The merge job runs LWW on app-host clocks',
        why: '`Date.now()` comes from the host that served the request. A host with a slow clock stamps a newer edit with a lower `updatedAt`, so the nightly job overwrites it with the older copy. The job also adds writes that race with live traffic.',
        fix: 'Remove the merge job. For data that must not revert, use a home Region per user with a version number and a conditional write. Alert on clock offset above 100 ms.',
      },
      {
        lines: [6, 21],
        title: 'A shared counter is incremented in both Regions',
        why: 'Each Region applies `ADD` to its own copy of the item. Replication then keeps one whole item version, so the increments of the other Region in that window are lost.',
        fix: 'Keep one counter item per Region (`sk LIKES#us-east-1`, `sk LIKES#eu-west-1`), increment only the local one, and sum them on read.',
      },
    ],
    decoys: [
      {
        lines: [7, 28],
        why: 'Each cart line is its own item with a random sort key. Concurrent adds from two Regions write different items, so no add is lost.',
      },
      {
        lines: [13],
        why: '`ExpressionAttributeNames` is needed because the field name is dynamic, and some names can be reserved words. It does not affect conflicts.',
      },
    ],
    explanation:
      'All three defects lose data silently. The note assumes field-level merges that MREC does not do. The merge job adds a second LWW pass on unreliable clocks. The counter treats a per-Region atomic add as a global one. The cart design shows the correct pattern: concurrent writes go to different items.',
  },
  retrieval: [
    {
      id: '19.7.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt:
        'Three app hosts write the same Cassandra column with client timestamps. Host A is correct, host B is 2 s slow, and host C is 1 s fast. Put the writes in the order of their stamps, lowest first. The last one survives.',
      items: [
        { id: 'b', text: 'Host B writes "blue" at real 10:00:01.0 (stamp 09:59:59.0).' },
        { id: 'a', text: 'Host A writes "red" at real 10:00:00.0 (stamp 10:00:00.0).' },
        { id: 'c', text: 'Host C writes "green" at real 09:59:59.5 (stamp 10:00:00.5).' },
      ],
      explanation:
        'Stamp order is B, A, C, so "green" survives, although C wrote first in real time and B wrote last. LWW follows the clocks, not reality.',
    },
    {
      id: '19.7.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A two-Region multi-leader store holds three data types. They are a post view counter, a set of tags on each post, and a wallet balance with a floor of zero. Which set of conflict strategies do you select?',
      options: [
        {
          id: 'a',
          text: 'Views: one counter per Region, summed on read. Tags: an add-wins set. Balance: one home Region per wallet.',
          correct: true,
          why: 'Counters and sets merge with no loss, so both Regions can keep writing. A balance with a floor cannot merge, so one writer must decide.',
        },
        {
          id: 'b',
          text: 'LWW for all three, with clocks synced by NTP.',
          correct: false,
          why: 'Even with perfect clocks, LWW drops every concurrent write. Counters undercount, tags vanish, and two debits can both pass.',
        },
        {
          id: 'c',
          text: 'Views and tags: LWW. Balance: a nightly reconcile job.',
          correct: false,
          why: 'LWW loses increments and tags. A nightly job finds an overdraft after the money is gone.',
        },
        {
          id: 'd',
          text: 'A home Region for all three data types.',
          correct: false,
          why: 'This is safe, but it gives up write availability for data that could merge. Views and tags would stop in the isolated Region with no need.',
        },
      ],
      explanation:
        'Ask first: can this data merge? If yes, use a merge type and keep writing in each Region. If no, give it one writer.',
    },
    {
      id: '19.7.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Inside one replication window, a user edits one record twice. A laptop changes `phone` in Region 1, and a phone changes `email` in Region 2. What survives in Cassandra, and what survives in DynamoDB global tables (MREC)?',
      options: [
        {
          id: 'a',
          text: 'Cassandra keeps both changes. DynamoDB MREC keeps one whole item version, so one change is lost.',
          correct: true,
          why: 'Cassandra resolves each column on its own, so different columns do not conflict. MREC resolves per item.',
        },
        {
          id: 'b',
          text: 'Both stores keep both changes, because the fields differ.',
          correct: false,
          why: 'This is true only for column-level resolution. MREC compares whole items.',
        },
        {
          id: 'c',
          text: 'Both stores lose one change.',
          correct: false,
          why: 'Cassandra keeps a timestamp per cell, so two different columns both keep their new values.',
        },
      ],
      explanation: 'The LWW unit decides what a concurrent edit can lose. Check it for each store in a review.',
    },
    {
      id: '19.7.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A design says: "We stamp each write with a Lamport clock, so we detect conflicts and never lose a write." What is wrong?',
      options: [
        {
          id: 'a',
          text: 'A Lamport clock gives a total order, but it cannot show that two writes were concurrent. The design still picks a winner and drops the other write.',
          correct: true,
          why: 'Two concurrent writes get different Lamport values, so one looks "later". Only version vectors or vector clocks can show concurrency.',
        },
        {
          id: 'b',
          text: 'Nothing. Lamport clocks are immune to clock skew, so no write is lost.',
          correct: false,
          why: 'They avoid skew, but they still order concurrent writes arbitrarily. Ordering is not detection.',
        },
        {
          id: 'c',
          text: 'Lamport clocks only work on a single node.',
          correct: false,
          why: 'They work across nodes if every message carries the counter. The limit is that they cannot detect concurrency.',
        },
      ],
      explanation: 'To keep concurrent writes instead of dropping one, use a mechanism that detects them, such as version vectors with siblings.',
    },
    {
      id: '19.7.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['a', 'd'],
      prompt:
        'A host clock is 2.4 s slow. Other hosts are correct. The store uses LWW on client timestamps. For how many seconds after another host writes a column will a write from the slow host to that column be dropped?',
      unit: 's',
      answer: 2.4,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'The slow host stamps a write at real time t as t − 2.4 s.',
        'Its write loses when its stamp is below the stamp of the other write: t − 2.4 < t0, so t < t0 + 2.4.',
        'Every write from the slow host within 2.4 s after another host write is dropped.',
      ],
      explanation:
        'The loss window equals the skew. A user who edits a field twice in quick succession through two hosts hits this window often.',
    },
  ],
  checklist: [
    'For each key that two regions or replicas can write, the design states the conflict rule.',
    'No LWW rule uses timestamps from hosts with no clock-offset alert, and no user-edited field depends on app-host time.',
    'The LWW unit (item, document, or column) is right for the data, and per-field edits are separate items where needed.',
    'Counters and sets are stored as merge-safe types or per-region parts.',
    'Data that cannot merge (a balance, a unique name, a seat) has one home writer or a strongly consistent store.',
  ],
  glossary: [
    'last-write-wins',
    'conflict-resolution',
    'version-vector',
    'siblings',
    'crdt',
    'grow-only-counter',
    'add-wins-set',
    'application-merge',
  ],
};
