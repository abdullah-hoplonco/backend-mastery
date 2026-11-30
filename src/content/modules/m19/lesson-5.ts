import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'quorum',
    term: 'Quorum',
    definition:
      'The minimum number of replicas that must answer before an operation succeeds. In a leaderless store, W replicas for a write and R replicas for a read.',
    aws: 'Aurora storage: 6 copies, write quorum 4, read quorum 3',
  },
  {
    id: 'write-quorum',
    term: 'Write quorum (W)',
    definition: 'The number of replicas that must acknowledge a write before it succeeds. Writes survive N − W lost replicas.',
  },
  {
    id: 'read-quorum',
    term: 'Read quorum (R)',
    definition:
      'The number of replicas that a read asks and must hear from. The read returns the newest version among the answers. Reads survive N − R lost replicas.',
  },
  {
    id: 'quorum-overlap',
    term: 'Quorum overlap',
    definition:
      'The rule R + W > N. Every read set then shares at least one replica with the last successful write set, so a read can see that write.',
  },
  {
    id: 'consistency-level',
    term: 'Consistency level',
    definition:
      'The Cassandra setting per request that sets W or R, such as `ONE`, `QUORUM`, `LOCAL_QUORUM`, `EACH_QUORUM`, or `ALL`.',
    aws: 'Amazon Keyspaces: `LOCAL_QUORUM` writes; `ONE`, `LOCAL_ONE`, `LOCAL_QUORUM` reads',
  },
  {
    id: 'local-quorum',
    term: 'LOCAL_QUORUM',
    definition:
      'A Cassandra consistency level that needs a majority of the replicas in the coordinator datacenter only. It avoids cross-datacenter waits, and it gives no overlap with another datacenter.',
  },
  {
    id: 'each-quorum',
    term: 'EACH_QUORUM',
    definition:
      'A Cassandra write consistency level that needs a majority of replicas in every datacenter. A write fails when one datacenter is cut off.',
  },
  {
    id: 'hinted-handoff',
    term: 'Hinted handoff',
    definition:
      'A coordinator stores a write as a hint for a replica that is down, and sends it when the replica returns. In Cassandra, a hint does not count toward the consistency level, except `ANY`.',
  },
  {
    id: 'sloppy-quorum',
    term: 'Sloppy quorum',
    definition:
      'A quorum that counts acknowledgments from nodes outside the replica set of the key. It keeps writes available, but a read quorum can miss the write. Cassandra does not count hints this way.',
  },
  {
    id: 'read-repair',
    term: 'Read repair',
    definition:
      'During a read, the coordinator finds replicas with an older version and writes the newest version to them. It repairs only the data that clients read.',
  },
  {
    id: 'anti-entropy-repair',
    term: 'Anti-entropy repair',
    definition:
      'A background process that compares replicas with hash trees and copies missing data. In Cassandra it is `nodetool repair`, and it must run on a schedule.',
  },
  {
    id: 'tombstone',
    term: 'Tombstone',
    definition:
      'A marker that a leaderless store writes for a delete. Replicas keep it until `gc_grace_seconds` passes, so that every replica learns about the delete.',
  },
  {
    id: 'gc-grace-seconds',
    term: 'gc_grace_seconds',
    definition:
      'The Cassandra table setting that sets how long tombstones stay, by default 864,000 s (10 days). A replica that misses a delete for longer can bring the deleted row back.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-5-quorum-overlap',
    title: 'N = 3, W = 2, R = 2: the read set meets the write set',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'w', kind: 'client', label: 'writer', col: 0, row: 0 },
      { id: 'ov', kind: 'note', label: 'overlap', sub: 'replica 2', col: 1, row: 0 },
      { id: 'r', kind: 'client', label: 'reader', col: 2, row: 0 },
      { id: 'n1', kind: 'datastore', label: 'Replica 1', sub: 'v2', col: 0, row: 2 },
      { id: 'n2', kind: 'datastore', label: 'Replica 2', sub: 'v2', col: 1, row: 2 },
      { id: 'n3', kind: 'datastore', label: 'Replica 3', sub: 'v1 (old)', col: 2, row: 2 },
    ],
    edges: [
      { id: 'w1', from: 'w', to: 'n1', kind: 'sync', label: 'write v2' },
      { id: 'w2', from: 'w', to: 'n2', kind: 'sync' },
      { id: 'r2', from: 'r', to: 'n2', kind: 'sync' },
      { id: 'r3', from: 'r', to: 'n3', kind: 'sync', label: 'read' },
    ],
    steps: [
      {
        caption: 'The write of v2 succeeds when replicas 1 and 2 acknowledge it. Replica 3 still holds v1.',
        active: ['w', 'n1', 'n2', 'w1', 'w2'],
        packet: 'w1',
      },
      {
        caption: 'A read asks replicas 2 and 3. Replica 2 is in both sets, so one answer is v2.',
        active: ['r', 'n2', 'n3', 'r2', 'r3', 'ov'],
        packet: 'r2',
      },
      {
        caption: 'The coordinator returns the newest version by timestamp, v2. Read repair can write v2 to replica 3.',
        active: ['r', 'n2', 'ov'],
      },
    ],
  },
  {
    id: 'd19-5-partial-write',
    title: 'A partial write is not rolled back',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'app (driver)', col: 1, row: 0 },
      { id: 'co', kind: 'service', label: 'Coordinator', col: 1, row: 1 },
      { id: 'n1', kind: 'datastore', label: 'Replica 1', sub: 'has the write', col: 0, row: 2 },
      { id: 'n2', kind: 'datastore', label: 'Replica 2', sub: 'restarting', col: 1, row: 2 },
      { id: 'n3', kind: 'datastore', label: 'Replica 3', sub: 'slow disk', col: 2, row: 2 },
    ],
    edges: [
      { id: 'req', from: 'cl', to: 'co', kind: 'sync', label: 'write QUORUM' },
      { id: 's1', from: 'co', to: 'n1', kind: 'sync', label: 'write' },
      { id: 's2', from: 'co', to: 'n2', kind: 'sync' },
      { id: 's3', from: 'co', to: 'n3', kind: 'sync' },
      { id: 'a1', from: 'n1', to: 'co', kind: 'reply', label: 'ack' },
      { id: 'err', from: 'co', to: 'cl', kind: 'reply', label: 'timeout' },
    ],
    steps: [
      {
        caption: 'The coordinator sends the write to all three replicas. `QUORUM` needs two acknowledgments.',
        active: ['cl', 'co', 'req', 's1', 's2', 's3'],
        packet: 'req',
      },
      {
        caption: 'Replica 1 stores the write and acknowledges. Replica 2 is down, and replica 3 does not answer in time.',
        active: ['co', 'n1', 'a1'],
        failed: ['s2', 's3'],
        packet: 'a1',
      },
      {
        caption: 'The coordinator returns a write timeout to the client. Replica 1 keeps the value. Nothing rolls it back.',
        active: ['co', 'cl', 'err', 'n1'],
        failed: ['err'],
        packet: 'err',
      },
      {
        caption: 'Later, a read that reaches replica 1 returns the value of the "failed" write. Read repair then copies it to the others.',
        active: ['co', 'n1', 's1'],
        packet: 's1',
      },
    ],
  },
  {
    id: 'd19-5-multi-dc-quorum',
    title: 'LOCAL_QUORUM in two datacenters has no overlap',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ce', kind: 'client', label: 'revoke API', sub: 'dc_eu', col: 0, row: 0 },
      { id: 'nt', kind: 'note', label: 'no overlap', sub: 'no shared replica', col: 1, row: 0 },
      { id: 'cu', kind: 'client', label: 'token check', sub: 'dc_us', col: 3, row: 0 },
      { id: 'e1', kind: 'datastore', label: 'eu-1', col: 0, row: 1 },
      { id: 'e2', kind: 'datastore', label: 'eu-2', col: 1, row: 1 },
      { id: 'e3', kind: 'datastore', label: 'eu-3', col: 0, row: 2 },
      { id: 'u1', kind: 'datastore', label: 'us-1', col: 3, row: 1 },
      { id: 'u2', kind: 'datastore', label: 'us-2', col: 2, row: 1 },
      { id: 'u3', kind: 'datastore', label: 'us-3', col: 3, row: 2 },
    ],
    edges: [
      { id: 'we1', from: 'ce', to: 'e1', kind: 'sync', label: 'LOCAL_QUORUM' },
      { id: 'we2', from: 'ce', to: 'e2', kind: 'sync' },
      { id: 'rep', from: 'e2', to: 'u2', kind: 'async', label: 'replicate' },
      { id: 'ru1', from: 'cu', to: 'u1', kind: 'sync', label: 'LOCAL_QUORUM' },
      { id: 'ru2', from: 'cu', to: 'u2', kind: 'sync' },
    ],
    groups: [
      { id: 'gEu', label: 'dc_eu, RF 3', col: 0, row: 1, w: 2, h: 2 },
      { id: 'gUs', label: 'dc_us, RF 3', col: 2, row: 1, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'The revoke writes at `LOCAL_QUORUM` in `dc_eu`. Two EU replicas acknowledge, and the write succeeds.',
        active: ['ce', 'e1', 'e2', 'we1', 'we2'],
        packet: 'we1',
      },
      {
        caption: 'The coordinator sends the write to `dc_us` asynchronously. It counts for nothing in the EU quorum.',
        active: ['e2', 'u2', 'rep'],
        packet: 'rep',
      },
      {
        caption: 'A token check in `dc_us` reads two US replicas at `LOCAL_QUORUM`. Neither has the revoke yet, so the token is accepted.',
        active: ['cu', 'u1', 'u2', 'ru1', 'ru2', 'nt'],
        failed: ['ru1', 'ru2'],
        packet: 'ru1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.5',
  title: 'Quorums',
  minutes: 22,
  objectives: [
    'Calculate if R + W > N gives read-write overlap for given settings.',
    'Calculate how many replica losses reads and writes survive for given N, R, and W.',
    'Predict the stale read that a partial write, a hinted write, or a `LOCAL_QUORUM` pair in two datacenters still permits.',
  ],
  pretest: [
    {
      id: '19.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Cassandra table has replication factor 3. Writes and reads both use consistency `ONE`. Can a read miss a write that already succeeded?',
      options: [
        {
          id: 'a',
          text: 'Yes. The write may be on one replica, and the read may ask a different one.',
          correct: true,
          why: 'With W = 1 and R = 1, 1 + 1 is not greater than 3. The two sets do not have to share a replica.',
        },
        {
          id: 'b',
          text: 'No. Cassandra sends every write to all three replicas.',
          correct: false,
          why: 'It sends the write to all three, but a replica that is down or slow does not get it in time. `ONE` returns after the first acknowledgment.',
        },
        {
          id: 'c',
          text: 'No. Hinted handoff makes the other replicas current before any read.',
          correct: false,
          why: 'Hints are delivered when the replica returns, which can take minutes. Reads in that time can miss the write.',
        },
      ],
      explanation: 'Overlap needs R + W > N. With `ONE` for both, a read can return an old value for as long as the replicas differ.',
    },
    {
      id: '19.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A key has N = 3 replicas. Writes use W = 2 and reads use R = 2. How many replicas can be down while both reads and writes still succeed?',
      options: [
        {
          id: 'a',
          text: 'One.',
          correct: true,
          why: 'Writes survive N − W = 1 loss, and reads survive N − R = 1 loss.',
        },
        {
          id: 'b',
          text: 'Two.',
          correct: false,
          why: 'With two down, only one replica answers, and both W = 2 and R = 2 need two answers.',
        },
        {
          id: 'c',
          text: 'Zero, because a quorum needs all replicas.',
          correct: false,
          why: 'A quorum is a majority, not all. `ALL` is the setting that needs every replica.',
        },
      ],
      explanation: 'Failure tolerance is N − W for writes and N − R for reads. A majority quorum on N = 3 tolerates one loss.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A Cassandra keyspace stores session tokens with replication factor 3. An agent set writes and reads to `ONE` "for speed".',
    },
    {
      kind: 'p',
      text: 'A node restarts and misses 20 minutes of writes. A security engineer revokes a stolen token. The revoke at `ONE` reaches only one replica.',
    },
    {
      kind: 'p',
      text: 'For the next 12 minutes, reads at `ONE` that reach the other replicas accept the revoked token. 41 requests succeed with it. You must find the settings that make a revoke visible, and know what they cost.',
    },
  ],
  segments: [
    {
      id: '19.5.s1',
      heading: 'N, W, and R',
      blocks: [
        {
          kind: 'p',
          text: 'N is the number of replicas for a key, the {{term:replication-factor|replication factor}}. A {{term:quorum}} is the number of replicas that must answer. With a {{term:write-quorum|write quorum}} W, a write succeeds when W replicas acknowledge it. With a {{term:read-quorum|read quorum}} R, a read asks R replicas and returns the newest version.',
        },
        { kind: 'diagram', diagramId: 'd19-5-quorum-overlap', caption: 'Step through a write and a read on three replicas.' },
        {
          kind: 'p',
          text: 'If R + W > N, every read set shares at least one replica with the last successful write set. This is {{term:quorum-overlap|quorum overlap}}. In Cassandra, the {{term:consistency-level|consistency level}} of each request sets W or R.',
        },
      ],
    },
    {
      id: '19.5.s2',
      heading: 'Failure tolerance and latency',
      blocks: [
        {
          kind: 'p',
          text: 'Writes survive N − W lost replicas. Reads survive N − R lost replicas. A quorum also waits for the W-th or R-th fastest reply. With W < N, one slow replica is hidden. With W = N, the slowest replica sets the latency of every write.',
        },
        {
          kind: 'table',
          head: ['N', 'W', 'R', 'R + W > N?', 'Write losses survived', 'Read losses survived'],
          rows: [
            ['3', '2', '2', 'Yes (4 > 3)', '1', '1'],
            ['3', '3', '1', 'Yes (4 > 3)', '0', '2'],
            ['3', '1', '3', 'Yes (4 > 3)', '2', '0'],
            ['3', '1', '1', 'No (2)', '2', '2'],
            ['2', '2 (QUORUM)', '2 (QUORUM)', 'Yes (4 > 2)', '0', '0'],
            ['5', '3', '3', 'Yes (6 > 5)', '2', '2'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why is replication factor 2 with `QUORUM` a poor choice?',
          answer:
            'A majority of 2 is 2, so the quorum needs every replica. One node down makes every read and write at `QUORUM` fail. RF = 3 gives the same quorum size of 2 and survives one loss.',
        },
      ],
    },
    {
      id: '19.5.s3',
      heading: 'Where overlap is not enough',
      blocks: [
        {
          kind: 'p',
          text: 'Overlap is a rule about successful writes. A write that reaches fewer than W replicas is not rolled back, so later reads can return it. Concurrent writes to one key resolve by timestamp (lesson 19.7).',
        },
        { kind: 'diagram', diagramId: 'd19-5-partial-write', caption: 'Step through a "failed" write that later appears.' },
        {
          kind: 'list',
          items: [
            '{{term:hinted-handoff|Hinted handoff}} stores a write for a down replica on another node. In Cassandra a hint does not count toward the consistency level, except `ANY`. Stores that count such writes use a {{term:sloppy-quorum|sloppy quorum}}, which can break overlap.',
            '{{term:read-repair|Read repair}} fixes divergent replicas for keys that clients read. {{term:anti-entropy-repair|Anti-entropy repair}} (`nodetool repair`) fixes the rest.',
            'A delete writes a {{term:tombstone}}. A node that is down longer than {{term:gc-grace-seconds}} (default 864,000 s, 10 days) can bring deleted rows back when it rejoins.',
          ],
        },
      ],
    },
    {
      id: '19.5.s4',
      heading: 'Quorums across datacenters and in managed stores',
      blocks: [
        {
          kind: 'p',
          text: 'In Cassandra, `QUORUM` is floor(total RF ÷ 2) + 1 across all datacenters. {{term:local-quorum|LOCAL_QUORUM}} counts only the coordinator datacenter. {{term:each-quorum|EACH_QUORUM}} writes need a quorum in each datacenter.',
        },
        { kind: 'diagram', diagramId: 'd19-5-multi-dc-quorum', caption: 'A revoke in one datacenter and a check in the other.' },
        {
          kind: 'p',
          text: 'A `LOCAL_QUORUM` write in one datacenter and a `LOCAL_QUORUM` read in another have no overlap. Aurora storage uses N = 6 copies in 3 zones, with W = 4 and R = 3. Writes survive a zone loss. The read quorum survives a zone loss plus one more copy, and Aurora uses it for repair and recovery.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Amazon Keyspaces accepts only `LOCAL_QUORUM` for writes, and `ONE`, `LOCAL_ONE`, or `LOCAL_QUORUM` for reads. You cannot choose `EACH_QUORUM` there, so a cross-Region revoke needs a different design.',
        },
      ],
    },
  ],
  worked: {
    title: 'Check four settings for two datacenters',
    problem: [
      {
        kind: 'p',
        text: 'A token-revoke table has RF = 3 in each of two datacenters, so N = 6. Clients run in both datacenters. A revoke must be visible to every token check within seconds. Check four settings and select one.',
      },
    ],
    steps: [
      {
        text: 'Calculate the quorum sizes. `LOCAL_QUORUM` = floor(3 ÷ 2) + 1 = 2. `QUORUM` = floor(6 ÷ 2) + 1 = 4.',
        fade: 0,
      },
      {
        text: 'Setting a, `LOCAL_QUORUM` writes and reads in one datacenter: 2 + 2 > 3. The overlap holds only while the writer and the reader use the same datacenter.',
        fade: 0,
      },
      {
        text: 'Setting b, `QUORUM` both ways: 4 + 4 > 6, overlap everywhere. But each request waits for a cross-datacenter round trip, about 80 ms for every token check.',
        fade: 1,
      },
      {
        text: 'Setting c, `EACH_QUORUM` writes and `LOCAL_QUORUM` reads: the write has 2 replicas in each datacenter, so each local read overlaps. Writes fail when one datacenter is cut off.',
        fade: 1,
      },
      {
        text: 'Setting d, `ONE` writes and `ALL` reads: 1 + 6 > 6, overlap. But one down node fails every read, and every read waits for the slowest replica in both datacenters.',
        fade: 0,
      },
      {
        text: 'Select c. Revokes are rare, so a revoke that fails during a datacenter cut-off is acceptable if the admin tool retries and alerts. Token checks are frequent, so they stay local and fast.',
        fade: 2,
      },
    ],
    result:
      'Setting c gives overlap in each datacenter, local read latency, and one-node failure tolerance per datacenter for reads. The cost is that a revoke waits for both datacenters and fails during a cut-off.',
  },
  failureModes: [
    {
      title: 'Stale read at ONE/ONE',
      symptom: 'A revoked token still works for minutes after a node restart. A deleted user can still log in on some requests.',
      signals:
        'The hints metric rises after the restart. Read-repair counts rise. Requests succeed or fail depending on which replica answers, so the same token alternates between 200 and 401.',
      fix: 'Use `QUORUM` or `LOCAL_QUORUM` for both reads and writes on data that must be current, such as revocations and permissions.',
    },
    {
      title: 'A quorum is not possible',
      symptom: 'All reads and writes fail while one node is down for maintenance.',
      signals:
        'The service logs the driver error `ResponseError: Cannot achieve consistency level QUORUM`. The error has code 4096 (unavailable), `required: 2`, and `alive: 1`. The keyspace has RF = 2.',
      fix: 'Use RF = 3. RF = 2 with `QUORUM` survives no node loss, because the majority of 2 is 2.',
    },
    {
      title: 'Deleted data returns',
      symptom: 'Rows that users deleted weeks ago appear again after a node rejoins the cluster.',
      signals:
        'The node was down for 12 days. The last successful repair ran 15 days ago. The tombstones on the other replicas were removed after `gc_grace_seconds`.',
      fix: 'Run repair on every node inside `gc_grace_seconds`. Replace a node that was down longer than that: do not rejoin it with its old data.',
    },
  ],
  drill: {
    id: '19.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent built a global token-revoke service on self-managed Cassandra in two regions, `dc_us` (Virginia) and `dc_eu` (Frankfurt). A revoke must reach every token check within seconds, and one node per datacenter may be down. Mark the lines with defects.',
    artifact: {
      title: 'migrations/001_tokens.ts, cassandra.yaml (excerpt), tokens/client.ts',
      language: 'ts',
      lines: [
        '// migrations/001_tokens.ts',
        'export const up = `',
        "  CREATE KEYSPACE auth WITH replication = {'class': 'NetworkTopologyStrategy', 'dc_us': 3, 'dc_eu': 2};",
        '  CREATE TABLE auth.revoked_tokens (token_id uuid PRIMARY KEY, revoked_at timestamp)',
        '    WITH default_time_to_live = 86400;  -- tokens expire after 24 h anyway',
        '`;',
        '',
        '// cassandra.yaml (all nodes): server_encryption_options: { internode_encryption: none }',
        '',
        '// tokens/client.ts',
        "import { Client, auth, policies, types } from 'cassandra-driver';",
        '',
        'export const client = new Client({',
        "  contactPoints: process.env.CASSANDRA_HOSTS!.split(','),",
        '  localDataCenter: process.env.CASSANDRA_DC!, // dc_eu for the admin API, dc_us and dc_eu for gateways',
        "  authProvider: new auth.PlainTextAuthProvider('cassandra', 'cassandra'),",
        '  queryOptions: { consistency: types.consistencies.localQuorum },',
        '  policies: {',
        '    speculativeExecution: new policies.speculativeExecution.ConstantSpeculativeExecutionPolicy(40, 2),',
        '  },',
        '});',
        '',
        '// revoke(): called by the admin API, which runs only in dc_eu',
        'export async function revoke(tokenId: string) {',
        "  await client.execute('INSERT INTO auth.revoked_tokens (token_id, revoked_at) VALUES (?, toTimestamp(now()))',",
        '    [tokenId], { prepare: true });',
        '}',
        '',
        '// isRevoked(): called by the API gateway in each region on every request',
        'export async function isRevoked(tokenId: string): Promise<boolean> {',
        "  const rs = await client.execute('SELECT token_id FROM auth.revoked_tokens WHERE token_id = ?',",
        '    [tokenId], { prepare: true, isIdempotent: true });',
        '  return rs.rowLength > 0;',
        '}',
      ],
    },
    defects: [
      {
        lines: [3],
        title: 'RF 2 in dc_eu: LOCAL_QUORUM there survives no node loss',
        why: 'The majority of 2 is 2. When one EU node is down, every `LOCAL_QUORUM` revoke of a token that has a replica on that node fails with an unavailable error. The requirement allows one node down per datacenter.',
        fix: "Set `'dc_eu': 3`, then run `nodetool repair` on the keyspace so the new replicas get the data.",
      },
      {
        lines: [17, 23, 26, 29],
        title: 'Revoke and check use LOCAL_QUORUM in different datacenters',
        why: 'The revoke counts only EU replicas, and the US gateway reads only US replicas. The sets never overlap. A US check can accept a revoked token until asynchronous replication arrives, or longer if a US replica missed it.',
        fix: 'Write revokes at `EACH_QUORUM` (pass `consistency: types.consistencies.eachQuorum` in `revoke`), and keep checks at `LOCAL_QUORUM`. Alert when a revoke fails, and retry it.',
      },
      {
        lines: [8, 16],
        title: 'Default superuser and no TLS on cross-region traffic',
        why: '`cassandra`/`cassandra` is the default superuser, known to everyone, with full rights on every keyspace. Inter-node traffic between the regions is plain text, so anyone on the network path can read the tokens and the credentials.',
        fix: 'Create a role with `SELECT` and `MODIFY` on `auth.revoked_tokens` only, load its password from a secret store, and disable the default superuser. Set `internode_encryption: all` and give the client `sslOptions`.',
      },
    ],
    decoys: [
      {
        lines: [19],
        why: 'Speculative execution sends the same read to a second node after 40 ms, which cuts tail latency. The driver applies it only to queries marked idempotent, and the token check is marked so on line 32.',
      },
      {
        lines: [5],
        why: 'A TTL equal to the token lifetime is correct. An expired token is rejected anyway, so its revoke row is no longer needed. The table will have tombstones, so repair must run inside `gc_grace_seconds`.',
      },
    ],
    explanation:
      'The defects interact. RF 2 makes EU revokes fail during any EU node loss. When revokes succeed, they still miss US checks, because two `LOCAL_QUORUM` sets in different datacenters never overlap. The default superuser and plain-text inter-region traffic expose the token data itself.',
  },
  retrieval: [
    {
      id: '19.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A Cassandra keyspace has RF 5 in `dc1` and RF 3 in `dc2`. How many replicas must acknowledge a write at consistency `QUORUM`?',
      unit: 'replicas',
      answer: 5,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Total RF across datacenters: 5 + 3 = 8.',
        '`QUORUM` = floor(8 ÷ 2) + 1 = 4 + 1 = 5.',
        'A coordinator in `dc2` has only 3 local replicas, so each write waits for at least 2 remote replies.',
        'A coordinator in `dc1` needs all 5 local replies, or a remote reply when one local replica is slow.',
      ],
      explanation:
        '`QUORUM` counts all datacenters together. `LOCAL_QUORUM` in `dc1` would be floor(5 ÷ 2) + 1 = 3.',
    },
    {
      id: '19.5.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'd'],
      prompt: 'A key has N = 3 replicas. Match each setting to its result.',
      pairs: [
        { id: 'a', left: 'W = 2, R = 2', right: 'Overlap; reads and writes each survive one lost replica' },
        { id: 'b', left: 'W = 3, R = 1', right: 'Overlap; fast reads; any lost replica stops writes' },
        { id: 'c', left: 'W = 1, R = 1', right: 'No overlap; a read can miss a successful write' },
        { id: 'd', left: 'W = 1, R = 3', right: 'Overlap; any lost replica stops reads' },
      ],
      explanation:
        'Check R + W > N for overlap, then N − W and N − R for failure tolerance. The settings with overlap and the most tolerance are the majority pairs.',
    },
    {
      id: '19.5.r3',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'A key has RF = 3. Two of its replicas are down. Hinted handoff is on. A client writes at `QUORUM`. What happens?',
      options: [
        {
          id: 'a',
          text: 'The write fails with an unavailable error, because only one replica is up and hints do not count toward `QUORUM`.',
          correct: true,
          why: 'The coordinator checks live replicas before it sends the write. One live replica cannot meet a quorum of 2, so Cassandra rejects the write.',
        },
        {
          id: 'b',
          text: 'The write succeeds: one replica plus one stored hint make a quorum of 2.',
          correct: false,
          why: 'This describes a sloppy quorum. In Cassandra, hints count only for consistency `ANY`.',
        },
        {
          id: 'c',
          text: 'The write waits until a second replica returns, then succeeds.',
          correct: false,
          why: 'The coordinator does not wait for down nodes. It fails fast with an unavailable error.',
        },
      ],
      explanation:
        'Hints help replicas catch up after they return. They do not keep a quorum available when too many replicas are down.',
    },
    {
      id: '19.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A Cassandra node was powered off for 14 days. The table uses the default `gc_grace_seconds`. The team starts the node again with its old data. What can happen?',
      options: [
        {
          id: 'a',
          text: 'Rows deleted during those 14 days can come back, because the other replicas already removed the tombstones.',
          correct: true,
          why: 'After 10 days, the tombstones were purged. The returning node has the old rows and no tombstones, so repair treats its rows as live data and copies them.',
        },
        {
          id: 'b',
          text: 'Nothing: hinted handoff delivers all missed writes and deletes.',
          correct: false,
          why: 'Hints are kept for `max_hint_window` (3 hours by default). After 14 days, most missed changes have no hint.',
        },
        {
          id: 'c',
          text: 'The node refuses to start because its data is too old.',
          correct: false,
          why: 'Cassandra starts the node. It has no check for data age, which is why the team must replace the node instead.',
        },
      ],
      explanation: 'Replace a node that was down longer than `gc_grace_seconds`. Run repair on every node inside that window.',
    },
    {
      id: '19.5.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A key has N = 3 replicas. For one write, the replicas answer in 3 ms, 5 ms, and 180 ms (one replica has a slow disk). What is the write latency in ms with W = 3?',
      unit: 'ms',
      answer: 180,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'A quorum write returns after the W-th fastest acknowledgment.',
        'With W = 3, it waits for all three, so the slowest replica sets the latency: 180 ms.',
        'With W = 2, the write would return after the second reply: 5 ms.',
      ],
      explanation:
        'W = N makes the slowest replica visible in every write. W < N hides one slow replica, which lesson 24.2 uses for tail latency.',
    },
  ],
  checklist: [
    'For each table, N, W, and R are stated, and R + W > N where reads must be current.',
    'The write and the read count replicas in the same datacenter set: no `LOCAL_QUORUM` pair across datacenters.',
    'The design states how many node losses reads and writes survive, and RF is never 2 with `QUORUM`.',
    'Repair runs on every node inside `gc_grace_seconds`, and the runbook replaces nodes that were down longer.',
    'Clients use a dedicated role with least privilege, and traffic between regions uses TLS.',
  ],
  glossary: [
    'quorum',
    'write-quorum',
    'read-quorum',
    'quorum-overlap',
    'consistency-level',
    'local-quorum',
    'each-quorum',
    'hinted-handoff',
    'sloppy-quorum',
    'read-repair',
    'anti-entropy-repair',
    'tombstone',
    'gc-grace-seconds',
  ],
};
