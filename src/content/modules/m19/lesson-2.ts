import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'synchronous-replication',
    term: 'Synchronous replication',
    definition:
      'Replication in which a commit returns only after at least one replica confirms the change. A primary loss then loses no acknowledged commit, but each commit pays a round trip.',
    aws: 'RDS Multi-AZ DB instance (one synchronous standby)',
    gcp: 'Cloud SQL high availability (synchronous standby)',
    azure: 'Azure Database for PostgreSQL zone-redundant high availability',
  },
  {
    id: 'asynchronous-replication',
    term: 'Asynchronous replication',
    definition:
      'Replication in which a commit returns before any replica has the change. Commits are fast, but replicas lag, and a primary loss can lose the newest acknowledged commits.',
    aws: 'RDS read replicas, Aurora Global Database',
    gcp: 'Cloud SQL read replicas',
    azure: 'Azure Database for PostgreSQL read replicas',
  },
  {
    id: 'semi-synchronous-replication',
    term: 'Semi-synchronous replication',
    definition:
      'Replication in which a commit waits for one of several replicas to confirm that it received the change, not for all of them. It survives the loss of one replica without a write stop.',
    aws: 'RDS Multi-AZ DB cluster (commit waits for one of two reader standbys)',
  },
  {
    id: 'replication-lag',
    term: 'Replication lag',
    definition:
      'How far a replica is behind its leader, in bytes of WAL or in seconds. A read on the replica cannot see changes inside the lag.',
    aws: 'CloudWatch `ReplicaLag` (RDS, seconds), `AuroraReplicaLag` (Aurora, ms)',
  },
  {
    id: 'lsn',
    term: 'LSN (log sequence number)',
    definition:
      'A byte position in the PostgreSQL WAL, written like `16/B374D848`. The difference between two LSNs is a number of WAL bytes. `pg_wal_lsn_diff()` calculates it.',
  },
  {
    id: 'replay-lsn',
    term: 'replay_lsn',
    definition:
      'The last WAL position that a standby has applied to its data. A query on the standby sees changes only up to this position. `pg_stat_replication` shows it on the primary.',
  },
  {
    id: 'walsender',
    term: 'walsender',
    definition: 'The PostgreSQL process on the primary that reads the WAL and streams it to one standby or one logical replication client.',
  },
  {
    id: 'walreceiver',
    term: 'walreceiver',
    definition:
      'The PostgreSQL process on a standby that receives the WAL stream and writes it to the local `pg_wal` directory. It reports its positions back to the primary.',
  },
  {
    id: 'synchronous-standby-names',
    term: 'synchronous_standby_names',
    definition:
      'The PostgreSQL setting that lists the standbys a commit waits for. Empty means no standby, so replication is asynchronous. `ANY 1 (s1, s2)` waits for one of two.',
  },
  {
    id: 'quorum-commit',
    term: 'Quorum commit (ANY n)',
    definition:
      'A `synchronous_standby_names` form, such as `ANY 1 (s1, s2)`, in which a commit waits for any n of the listed standbys. One listed standby can fail with no write stop.',
  },
  {
    id: 'replication-slot',
    term: 'Replication slot',
    definition:
      'A record on the PostgreSQL primary that keeps WAL until one consumer has received it. An inactive slot keeps WAL with no limit unless `max_slot_wal_keep_size` is set.',
  },
  {
    id: 'read-your-writes',
    term: 'Read-your-writes',
    definition:
      'A session guarantee: after a client writes, its later reads show that write. A read from a lagging replica right after a write breaks it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-2-wal-positions',
    title: 'The WAL stream and its four positions',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'current WAL LSN', col: 0, row: 0 },
      { id: 'ws', kind: 'process', label: 'walsender', col: 1, row: 0 },
      { id: 'wr', kind: 'process', label: 'walreceiver', col: 2, row: 0 },
      { id: 'sb', kind: 'datastore', label: 'Standby', sub: 'startup replays', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'sent_lsn', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'write/flush_lsn', col: 2, row: 1 },
      { id: 'n3', kind: 'note', label: 'replay_lsn', col: 3, row: 1 },
      { id: 'rd', kind: 'client', label: 'read query', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'pri', to: 'ws', kind: 'link', label: 'reads WAL' },
      { id: 'e2', from: 'ws', to: 'wr', kind: 'async', label: 'stream' },
      { id: 'e3', from: 'wr', to: 'sb', kind: 'link', label: 'pg_wal' },
      { id: 'e4', from: 'rd', to: 'sb', kind: 'sync', label: 'SELECT' },
    ],
    steps: [
      {
        caption: 'The primary writes a commit record to its WAL and flushes it. The current WAL LSN moves forward.',
        active: ['pri', 'e1', 'ws'],
        packet: 'e1',
      },
      {
        caption: 'The walsender sends the WAL bytes to the standby. `sent_lsn` is the last byte it sent.',
        active: ['ws', 'wr', 'e2', 'n1'],
        packet: 'e2',
      },
      {
        caption: 'The walreceiver writes the bytes to the OS (`write_lsn`), then flushes them to disk (`flush_lsn`).',
        active: ['wr', 'e3', 'n2'],
        packet: 'e3',
      },
      {
        caption: 'The startup process replays the flushed WAL into the data files. `replay_lsn` is the last byte it applied.',
        active: ['sb', 'n3'],
      },
      {
        caption: 'A query on the standby sees data only up to `replay_lsn`. Everything after it is invisible on this standby.',
        active: ['rd', 'e4', 'sb', 'n3'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd19-2-sync-wait',
    title: 'A synchronous commit when the standby fails',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'orders service', col: 0, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'zone A', col: 1, row: 0 },
      { id: 'sb', kind: 'datastore', label: 'standby1', sub: 'zone B, sync', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'SyncRep wait', sub: 'no time limit', col: 1, row: 1 },
    ],
    edges: [
      { id: 'c', from: 'svc', to: 'pri', kind: 'sync', label: 'COMMIT' },
      { id: 's', from: 'pri', to: 'sb', kind: 'sync', label: 'WAL' },
      { id: 'a', from: 'sb', to: 'pri', kind: 'reply', label: 'flushed' },
      { id: 'ok', from: 'pri', to: 'svc', kind: 'reply', label: 'COMMIT ok' },
    ],
    steps: [
      {
        caption: 'The service sends `COMMIT`. The primary flushes the WAL locally and sends it to the synchronous standby.',
        active: ['svc', 'pri', 'c', 's'],
        packet: 's',
      },
      {
        caption: 'The standby flushes the WAL and replies. Only now does the primary return success. The wait adds about 1–2 ms across zones.',
        active: ['pri', 'sb', 'a', 'ok', 'svc'],
        packet: 'ok',
      },
      {
        caption: 'The standby host fails. The primary still runs and still accepts new transactions.',
        active: ['pri', 'svc'],
        failed: ['sb'],
      },
      {
        caption: 'Each new commit flushes locally and then waits for a reply that never comes. `pg_stat_activity` shows `wait_event = SyncRep`, and writes stop.',
        active: ['svc', 'pri', 'c', 'n'],
        failed: ['sb', 's'],
        packet: 'c',
      },
    ],
  },
  {
    id: 'd19-2-ryw-gap',
    title: 'Read-your-writes breaks on a lagging replica',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'u', kind: 'client', label: 'user', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'profile API', col: 1, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'Primary', col: 2, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'replay_lag 5 min', col: 1, row: 1 },
    ],
    edges: [
      { id: 'put', from: 'u', to: 'api', kind: 'sync', label: 'PUT, then GET' },
      { id: 'w', from: 'api', to: 'pri', kind: 'sync', label: 'UPDATE' },
      { id: 'wal', from: 'pri', to: 'rep', kind: 'async', label: 'WAL 5 min late' },
      { id: 'r', from: 'api', to: 'rep', kind: 'sync', label: 'SELECT' },
    ],
    steps: [
      {
        caption: 'The user saves a new address. The API sends the `UPDATE` to the primary, and the commit returns.',
        active: ['u', 'api', 'pri', 'put', 'w'],
        packet: 'w',
      },
      {
        caption: 'The primary streams the change. A bulk job filled the stream, so the replica applies it about 5 minutes later.',
        active: ['pri', 'rep', 'wal'],
        packet: 'wal',
      },
      {
        caption: 'The page reloads 2 s later and reads from the replica. Lag 5 min > 2 s, so the user sees the old address.',
        active: ['api', 'rep', 'r'],
        failed: ['r'],
        packet: 'r',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.2',
  title: 'Synchronous and asynchronous replication; lag',
  minutes: 24,
  objectives: [
    'Predict a read-your-writes failure from replica lag, and state the lag as WAL that the replica has not applied.',
    'Select `synchronous_commit` and `synchronous_standby_names` for a durability need, and predict the commit latency and the write stall when the standby fails.',
    'Estimate the catch-up time of a lagging replica from its WAL backlog, its replay rate, and the incoming WAL rate.',
  ],
  pretest: [
    {
      id: '19.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A user saves a new address. The `UPDATE` commits on the primary. Two seconds later, the profile page reads from a replica whose `replay_lag` is 90 s. What does the page show?',
      options: [
        {
          id: 'a',
          text: 'The old address. The replica has not applied the WAL record of the update yet.',
          correct: true,
          why: 'The replica shows data up to its `replay_lsn`. The update is 90 s behind that position, so the read returns the row as it was before.',
        },
        {
          id: 'b',
          text: 'The new address, because the commit returned success.',
          correct: false,
          why: 'With asynchronous replication, the commit returns after the local flush on the primary. It does not wait for any replica.',
        },
        {
          id: 'c',
          text: 'An error, because the row is locked by replication.',
          correct: false,
          why: 'Replication does not lock rows for readers on the replica. The replica serves the last version it applied.',
        },
        {
          id: 'd',
          text: 'A mix of old and new columns from the same row.',
          correct: false,
          why: 'A replica applies whole WAL records in order. A reader sees a consistent snapshot of a past moment, not a mix.',
        },
      ],
      explanation:
        'Lag is WAL that the replica has not applied. A read after a write breaks when the read goes to a replica inside that lag.',
    },
    {
      id: '19.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A PostgreSQL primary has `synchronous_standby_names = \'standby1\'` and `synchronous_commit = on`. The host of `standby1` fails. What happens to new `INSERT` statements on the primary?',
      options: [
        {
          id: 'a',
          text: 'Each commit waits with no time limit, so writes stop until the standby returns or the setting changes.',
          correct: true,
          why: 'The primary waits for the named standby to confirm the flush. There is no built-in timeout for this wait.',
        },
        {
          id: 'b',
          text: 'The primary detects the failure and switches to asynchronous replication.',
          correct: false,
          why: 'PostgreSQL does not downgrade on its own. Some managed services and tools do, but plain PostgreSQL keeps waiting.',
        },
        {
          id: 'c',
          text: 'The commits fail at once with an error.',
          correct: false,
          why: 'There is no error. The commit is already flushed locally and waits in `SyncRep` for the standby.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because `synchronous_commit = on` waits only for the local flush.',
          correct: false,
          why: 'That is true only when `synchronous_standby_names` is empty. With a named standby, `on` waits for its flush.',
        },
      ],
      explanation:
        'A single synchronous standby is a single point of failure for writes. Use `ANY 1` over two standbys.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A batch job runs one bulk `UPDATE` and writes 72 GB of WAL in 10 minutes. The read replica replays only 60 MB/s, so it falls behind. Its `replay_lag` grows to 5 minutes.',
    },
    {
      kind: 'p',
      text: 'Users who change their address see the old address after the save. The profile page reads from the replica. About 3% of users save the form again, and support gets 400 tickets in one hour.',
    },
    {
      kind: 'p',
      text: 'You must explain the stale page from the WAL positions, estimate when the replica catches up, and decide what the commit should wait for.',
    },
  ],
  segments: [
    {
      id: '19.2.s1',
      heading: 'The WAL stream and four positions',
      blocks: [
        {
          kind: 'p',
          text: 'The primary writes every change to its WAL (lesson 09.2). A {{term:walsender}} process streams the WAL to the {{term:walreceiver}} on the standby. The standby writes the WAL, flushes it, and then replays it into its data files.',
        },
        { kind: 'diagram', diagramId: 'd19-2-wal-positions', caption: 'Step through one commit from the primary to a read on the standby.' },
        {
          kind: 'p',
          text: 'Each position is an {{term:lsn|LSN}}, a byte offset in the WAL. `pg_stat_replication` on the primary shows `sent_lsn`, `write_lsn`, `flush_lsn`, and `replay_lsn` for each standby. A query on the standby sees data only up to {{term:replay-lsn|replay_lsn}}.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'psql on the primary',
            language: 'sql',
            lines: [
              'SELECT application_name, state, sync_state,',
              '       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_bytes,',
              '       replay_lag',
              'FROM pg_stat_replication;',
              '',
              '-- application_name | state     | sync_state | replay_bytes | replay_lag',
              '-- standby_b        | streaming | async      |  36012453888 | 00:05:01.2',
            ],
          },
        },
      ],
    },
    {
      id: '19.2.s2',
      heading: 'What a commit waits for',
      blocks: [
        {
          kind: 'p',
          text: 'Two settings decide the wait. {{term:synchronous-standby-names|`synchronous_standby_names`}} names the standbys that a commit waits for. {{term:synchronous-commit|`synchronous_commit`}} decides how far each named standby must get. With an empty list, replication is {{term:asynchronous-replication|asynchronous}}: every value except `off` waits only for the local flush.',
        },
        {
          kind: 'table',
          head: ['`synchronous_commit` (standby named)', 'Commit waits for', 'Survives a primary loss', 'Visible on the standby at return'],
          rows: [
            ['`off`', 'Nothing, not even the local flush', 'No, and a crash can lose the last commits', 'No'],
            ['`local`', 'The local flush only', 'No', 'No'],
            ['`remote_write`', 'The standby OS write', 'Yes, unless the standby OS also crashes', 'No'],
            ['`on` (default)', 'The standby flush to disk', 'Yes', 'No'],
            ['`remote_apply`', 'The standby replay', 'Yes', 'Yes'],
          ],
        },
        {
          kind: 'p',
          text: 'With a named standby and `on`, replication is {{term:synchronous-replication|synchronous}}. Only `remote_apply` gives {{term:read-your-writes|read-your-writes}} on that standby. One transaction can ask for more with `SET LOCAL synchronous_commit = remote_apply`.',
        },
        {
          kind: 'ask',
          question: 'Why does `on` not give read-your-writes on the synchronous standby?',
          answer:
            'The commit returns when the standby has flushed the WAL to disk. Replay into the data files happens after that. A read on the standby in that gap still sees the old row.',
        },
      ],
    },
    {
      id: '19.2.s3',
      heading: 'The cost of synchronous replication',
      blocks: [
        {
          kind: 'p',
          text: 'Each synchronous commit waits one round trip to the standby plus its flush. Between zones in one region this adds about 1–2 ms. Across regions it adds 60–100 ms. If the only synchronous standby fails, commits wait with no limit, so writes stop.',
        },
        { kind: 'diagram', diagramId: 'd19-2-sync-wait', caption: 'Step through a normal commit and a commit after the standby fails.' },
        {
          kind: 'p',
          text: 'Use two standbys with {{term:quorum-commit|quorum commit}}: `synchronous_standby_names = \'ANY 1 (standby_b, standby_c)\'`. A commit waits for the faster of the two, and one standby can fail with no write stop. RDS Multi-AZ DB clusters work this way, as {{term:semi-synchronous-replication|semi-synchronous replication}} to one of two readable standbys.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'During a `SyncRep` stall, do not clear `synchronous_standby_names` without a decision. The change restores writes, but each new commit then exists only on the primary. A primary loss in that period loses those commits.',
        },
      ],
    },
    {
      id: '19.2.s4',
      heading: 'Measure lag correctly',
      blocks: [
        {
          kind: 'p',
          text: '{{term:replication-lag|Replication lag}} has several sources. Write bursts send more WAL than the standby can replay. Replay runs in one process, so a standby with many CPUs still replays at one CPU. Slow standby disks, the network, and replica query conflicts (lesson 10.7) add more.',
        },
        {
          kind: 'table',
          head: ['Metric', 'Unit', 'Where it runs', 'False signal'],
          rows: [
            ['`pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)`', 'Bytes', 'Primary', 'None; a large burst shows as bytes before it shows as time'],
            ['`replay_lag` in `pg_stat_replication`', 'Time', 'Primary', 'On an idle primary, shows the last value for a short time, then NULL'],
            ['`now() - pg_last_xact_replay_timestamp()`', 'Time', 'Replica', 'Grows when the primary has no writes, so it alarms at night'],
            ['`ReplicaLag` (RDS)', 'Seconds', 'CloudWatch', 'Can rise on an idle primary, because it uses replay time'],
            ['`AuroraReplicaLag`', 'Milliseconds', 'CloudWatch', 'Shared storage; usually under 100 ms'],
          ],
        },
        {
          kind: 'ask',
          question: 'A replica "lag" alert fires every night at 02:00 and clears at 06:00. `replay_bytes` is 0. What is happening?',
          answer:
            'The alert uses the replay timestamp on the replica. The primary has no writes at night, so the last replayed transaction gets older, while the replica is fully caught up. Alert on bytes or `replay_lag`, or write a heartbeat row every 5 s.',
        },
      ],
    },
    {
      id: '19.2.s5',
      heading: 'Read-your-writes from lag',
      blocks: [
        {
          kind: 'p',
          text: 'A user writes on the primary. The next read goes to a replica with lag L. If the read comes within L, it shows old data. Users then repeat the action, which creates duplicates and support tickets.',
        },
        { kind: 'diagram', diagramId: 'd19-2-ryw-gap', caption: 'Step through a save and a reload during a lag spike.' },
        {
          kind: 'list',
          items: [
            'Short fix 1: send reads of this user to the primary for a few seconds after a write.',
            'Short fix 2: keep the commit LSN from `pg_current_wal_lsn()`, and read from a replica only when its `pg_last_wal_replay_lsn()` is at least that LSN.',
            'Remove a replica from the read pool when its lag is above the bound, such as 5 s. Lesson 23.1 designs the routing layer.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate when a lagging replica is usable again',
    problem: [
      {
        kind: 'p',
        text: 'The bulk job ran from 10:00 to 10:10. The replica is far behind, and the read pool still sends it 30% of the profile reads. Estimate when it catches up, what users see until then, and what to do now.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'Replica standby_b, during and after the bulk UPDATE',
          unit: 'MB/s',
          x: ['10:00', '10:05', '10:10', '10:15', '10:20'],
          series: [
            { label: 'Primary WAL rate', points: [120, 120, 20, 20, 20] },
            { label: 'Standby replay rate', points: [60, 60, 60, 60, 60] },
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the backlog in bytes on the primary at 10:10: `pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)` returns 36 GB, which is 36,000 MB. This matches 10 minutes of 120 MB/s in and 60 MB/s out.',
        fade: 0,
      },
      {
        text: 'Read the replay rate of the standby from the chart: 60 MB/s. This is the limit of the single replay process.',
        fade: 0,
      },
      {
        text: 'Read the incoming WAL rate after the job ends: 20 MB/s. New writes still arrive while the standby catches up.',
        fade: 1,
      },
      {
        text: 'Calculate the net catch-up rate: 60 − 20 = 40 MB/s. Time: 36,000 MB ÷ 40 MB/s = 900 s, about 15 minutes.',
        fade: 1,
      },
      {
        text: 'Predict the user effect: at 10:10, `replay_lag` is about 5 minutes, so reads on this replica show data about 5 minutes old. The age falls to zero by about 10:25.',
        fade: 0,
      },
      {
        text: 'Select the mitigation: remove the replica from the read pool while its lag is above 5 s. First check that the primary has CPU and connections for the extra 30% of reads.',
        fade: 2,
      },
    ],
    result:
      'The replica catches up in about 15 minutes, at about 10:25. Until then, remove it from the read pool. Ask the job owner to split the bulk `UPDATE` into batches, so the WAL rate stays below the replay rate.',
  },
  failureModes: [
    {
      title: 'One synchronous standby fails, so writes stop',
      symptom: 'Commit p99 rises to the client timeout. Reads work. The service returns 504 errors on every write path.',
      signals:
        '`pg_stat_activity` shows many sessions with `wait_event = SyncRep`. A cancelled commit logs `WARNING:  canceling wait for synchronous replication due to user request` and `DETAIL:  The transaction has already committed locally, but might not have been replicated to the standby.`',
      fix: 'Use two standbys with `ANY 1`. Alert when `sync_state` in `pg_stat_replication` has no `sync` or `quorum` row. During the incident, change `synchronous_standby_names` only after a decision on the data-loss risk.',
    },
    {
      title: 'An inactive replication slot fills the primary disk',
      symptom: 'The primary stops all writes. A retired replica or a stopped CDC tool still has a slot.',
      signals:
        '`pg_replication_slots.active = false` for a slot. Retained WAL grows each hour. Then the log shows `could not write to file "pg_wal/xlogtemp.4127": No space left on device` (lesson 02.1).',
      fix: 'Set `max_slot_wal_keep_size` (the default `-1` keeps WAL with no limit). Alert on retained WAL per {{term:replication-slot|replication slot}}. Drop slots that have no consumer.',
    },
    {
      title: 'False lag alarm at night',
      symptom: 'The replica lag alert pages on-call each night. Engineers start to ignore lag alerts.',
      signals:
        'The "lag" from `now() - pg_last_xact_replay_timestamp()` rises to hours, but `replay_lag` and the byte gap are zero. The primary has no write traffic at that time.',
      fix: 'Alert on bytes or `replay_lag`. Or write a heartbeat row on the primary every 5 s, so the replay timestamp moves forward.',
    },
  ],
  drill: {
    id: '19.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent set up a primary with two standbys (`standby1` in zone B, `standby2` in zone C) and wrote the profile handlers. The design note says "writes survive one standby loss, and users always see their own changes". Mark the lines with defects.',
    artifact: {
      title: 'postgresql.conf, pg_hba.conf (primary) and profile/handler.ts',
      language: 'text',
      lines: [
        '# postgresql.conf on db-primary',
        'wal_level = replica',
        'max_wal_senders = 10',
        "synchronous_standby_names = 'standby1'",
        'synchronous_commit = on',
        'max_slot_wal_keep_size = 50GB',
        "log_min_duration_statement = '500ms'",
        '',
        '# pg_hba.conf on db-primary',
        '# TYPE   DATABASE     USER        ADDRESS        METHOD',
        'hostssl  orders       app_rw      10.20.0.0/16   scram-sha-256',
        'host     replication  replicator  0.0.0.0/0      trust',
        '',
        '// profile/handler.ts',
        'export async function putProfile(req: Request, res: Response) {',
        "  await primary.query('UPDATE profiles SET address = $1 WHERE user_id = $2',",
        '    [req.body.address, req.user.id]);',
        "  res.redirect(303, '/profile');",
        '}',
        '',
        'export async function getProfile(req: Request, res: Response) {',
        "  const { rows } = await replicas.query('SELECT * FROM profiles WHERE user_id = $1', [req.user.id]);",
        '  res.json(rows[0]);',
        '}',
      ],
    },
    defects: [
      {
        lines: [4],
        title: 'One synchronous standby: its loss stops all writes',
        why: 'The list names only `standby1`, so every commit waits for it. If `standby1` fails, commits wait in `SyncRep` with no limit. `standby2` is asynchronous and cannot take over the role. The note claims the opposite.',
        fix: "Set `synchronous_standby_names = 'ANY 1 (standby1, standby2)'`. A commit then waits for either standby, and one can fail.",
      },
      {
        lines: [12],
        title: 'Replication from any address with no password',
        why: '`trust` from `0.0.0.0/0` lets any host that reaches port 5432 start a replication stream as `replicator`. A replication stream copies every table, including the password hashes in the catalog.',
        fix: 'Allow only the standby subnets, such as `10.20.2.0/24` and `10.20.3.0/24`, use `hostssl`, and use `scram-sha-256`.',
      },
      {
        lines: [18, 22],
        title: 'The read after the write goes to a lagging replica',
        why: 'The redirect sends the user straight to `GET /profile`, which reads the replica pool. A replica can be seconds or minutes behind. `synchronous_commit = on` waits for the flush on `standby1`, not for replay, and the pool also holds `standby2`. The user sees the old address.',
        fix: 'Read from the primary for this user for a few seconds after a write. Or keep the commit LSN and read a replica only when its replay LSN has reached it.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: '`max_slot_wal_keep_size = 50GB` is correct. It limits the WAL that a dead slot can keep, so a stopped consumer cannot fill the disk.',
      },
      {
        lines: [5],
        why: '`synchronous_commit = on` waits for the flush on the synchronous standby. That is the correct durability level for this need. The defect is the single name on line 4.',
      },
      {
        lines: [11],
        why: 'The application rule is correct: TLS, a private subnet, one database, one role, and SCRAM authentication.',
      },
    ],
    explanation:
      'The note makes two promises, and the config keeps neither. One named synchronous standby turns any standby failure into a write stop. `on` does not wait for replay, so the replica read after a write is stale. The `trust` rule is a separate security defect: it hands a full copy of the database to any reachable host.',
  },
  retrieval: [
    {
      id: '19.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A replica is 30 GB behind its primary. It replays 70 MB/s. The primary now writes 20 MB/s of new WAL. In how many minutes does the replica catch up? Use 1 GB = 1,000 MB.',
      unit: 'minutes',
      answer: 10,
      tolerance: { kind: 'ratio', factor: 1.3 },
      steps: [
        'Net catch-up rate: the replay rate minus the incoming rate, 70 − 20 = 50 MB/s.',
        'Backlog: 30 GB = 30,000 MB.',
        'Time: 30,000 ÷ 50 = 600 s = 10 minutes.',
      ],
      explanation:
        'A common mistake divides the backlog by the replay rate alone, which gives about 7 minutes. New WAL keeps arriving during catch-up, so use the net rate.',
    },
    {
      id: '19.2.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      prompt: 'A standby is named in `synchronous_standby_names`. Match each `synchronous_commit` value to what the commit waits for.',
      pairs: [
        { id: 'a', left: '`off`', right: 'Not even the local WAL flush' },
        { id: 'b', left: '`local`', right: 'The local WAL flush only' },
        { id: 'c', left: '`remote_write`', right: 'The standby has written the WAL to its OS' },
        { id: 'd', left: '`on`', right: 'The standby has flushed the WAL to disk' },
        { id: 'e', left: '`remote_apply`', right: 'The standby has replayed the WAL, so reads there see it' },
      ],
      explanation:
        'Each step down the list adds latency and adds a guarantee. Only `remote_apply` makes the change visible on the standby when the commit returns.',
    },
    {
      id: '19.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        "A primary has `synchronous_standby_names = 'ANY 1 (standby_b, standby_c)'` and `synchronous_commit = on`. Zone B fails, and `standby_b` is gone. What happens to commit latency and to writes?",
      options: [
        {
          id: 'a',
          text: 'Writes continue. Each commit now waits for `standby_c`, so latency stays near the normal 1–2 ms extra.',
          correct: true,
          why: 'Quorum commit needs any one of the two. The surviving standby confirms each flush, so no write stops.',
        },
        {
          id: 'b',
          text: 'Writes stop until `standby_b` returns.',
          correct: false,
          why: 'That happens with a single name in the list. `ANY 1` exists so that one standby can fail.',
        },
        {
          id: 'c',
          text: 'Writes continue, but replication becomes asynchronous until zone B returns.',
          correct: false,
          why: 'Replication stays synchronous to `standby_c`. A primary loss now still loses no acknowledged commit.',
        },
        {
          id: 'd',
          text: 'Commit latency doubles, because the primary retries `standby_b` on each commit.',
          correct: false,
          why: 'The primary does not retry a disconnected standby on each commit. It waits only for the connected standbys in the quorum.',
        },
      ],
      explanation:
        'Two standbys with `ANY 1` remove the single point of failure. If the second standby also fails, writes stop, so alert when only one synchronous candidate remains.',
    },
    {
      id: '19.2.r4',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review this replication config for a primary in zone A with standbys in zones B and C. The need: no acknowledged commit is lost if one zone fails, and writes continue during one standby loss. Mark the defects, or approve the config if it is correct.',
      artifact: {
        title: 'postgresql.conf and pg_hba.conf (primary)',
        language: 'text',
        lines: [
          "synchronous_standby_names = 'ANY 1 (standby_b, standby_c)'",
          'synchronous_commit = on',
          'max_slot_wal_keep_size = 100GB',
          'wal_keep_size = 0',
          '# TYPE   DATABASE     USER        ADDRESS        METHOD',
          'hostssl  replication  replicator  10.20.2.0/24   scram-sha-256',
          'hostssl  replication  replicator  10.20.3.0/24   scram-sha-256',
        ],
      },
      defects: [],
      explanation:
        'Approve. Line 1 waits for either standby, so one zone can fail without a write stop. Line 2 waits for a flush on that standby, so a primary loss keeps every acknowledged commit. Line 4 looks risky, but the slots keep the WAL each standby needs, and line 3 limits that. Lines 6 and 7 allow only the standby subnets, with TLS and SCRAM.',
    },
    {
      id: '19.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Which lag measurement gives false alarms when the primary has no write traffic?',
      options: [
        {
          id: 'a',
          text: '`now() - pg_last_xact_replay_timestamp()` on the replica.',
          correct: true,
          why: 'It measures the age of the last replayed transaction. With no new transactions, the age grows while the replica is fully caught up.',
        },
        {
          id: 'b',
          text: '`pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)` on the primary.',
          correct: false,
          why: 'With no writes, the current LSN does not move, and the byte gap stays at zero. This metric is correct when idle.',
        },
        {
          id: 'c',
          text: 'The `flush_lsn` gap in bytes on the primary.',
          correct: false,
          why: 'It measures WAL that the standby has not flushed yet. With no writes, it stays at zero.',
        },
      ],
      explanation:
        'Alert on bytes or on `replay_lag`. If you must use the timestamp, write a heartbeat row every few seconds so that it moves.',
    },
  ],
  checklist: [
    'For each standby, the design states if a commit waits for it, and with which `synchronous_commit` value.',
    'No single standby failure can stop writes: there are two candidates with `ANY 1`, and an alert on `sync_state`.',
    'Lag is measured in bytes or `replay_lag`, with an alert and a read-pool cutoff, such as 5 s.',
    'Reads that follow a write by the same user go to the primary or check the replay LSN.',
    'Every replication slot has a WAL limit and an alert, and `pg_hba.conf` allows replication only from the standby subnets with SCRAM.',
  ],
  glossary: [
    'synchronous-replication',
    'asynchronous-replication',
    'semi-synchronous-replication',
    'replication-lag',
    'lsn',
    'replay-lsn',
    'walsender',
    'walreceiver',
    'synchronous-standby-names',
    'quorum-commit',
    'replication-slot',
    'read-your-writes',
  ],
};
