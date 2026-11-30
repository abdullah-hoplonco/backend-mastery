import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'write-ahead-log',
    term: 'Write-ahead log (WAL)',
    definition:
      'An append-only log of every change. PostgreSQL writes the WAL record and flushes it to storage before it acknowledges a commit. It changes the data files later. After a crash, it replays the WAL to repair the data files.',
    aws: 'RDS for PostgreSQL WAL on EBS; Aurora sends log records to its storage quorum',
    gcp: 'Cloud SQL for PostgreSQL',
    azure: 'Azure Database for PostgreSQL flexible server',
  },
  {
    id: 'group-commit',
    term: 'Group commit',
    definition:
      'One storage flush that makes the commit records of many concurrent transactions durable at the same time. It lets commit throughput grow with concurrency, while each flush still costs the same time.',
  },
  {
    id: 'synchronous-commit',
    term: 'synchronous_commit',
    definition:
      'A PostgreSQL setting that controls when `COMMIT` returns. With `on` (the default), it returns after the WAL flush. With `off`, it returns before the flush, so a crash can lose the latest acknowledged commits.',
    aws: 'DB parameter group parameter (RDS, Aurora)',
    gcp: 'Cloud SQL database flag',
    azure: 'Server parameter',
  },
  {
    id: 'db-checkpoint',
    term: 'Checkpoint',
    definition:
      'A point at which PostgreSQL has written all changed data pages to the data files and records a redo point. Recovery after a crash starts from the last checkpoint, so the time between checkpoints sets the recovery time.',
  },
  {
    id: 'redo-point',
    term: 'Redo point',
    definition:
      'The WAL position from which crash recovery must start replay. The last completed checkpoint records it.',
  },
  {
    id: 'crash-recovery',
    term: 'Crash recovery',
    definition:
      'The replay of the WAL from the last redo point after an unclean stop. The database accepts no connections until replay ends.',
  },
  {
    id: 'acknowledged-write',
    term: 'Acknowledged write',
    definition:
      'A write that the system has confirmed to its caller as done, for example with a successful `COMMIT` or an HTTP 201. Its loss after a crash breaks the contract with the caller.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd09-wal-commit',
    title: 'A commit waits for the WAL flush, not for the data files',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'ledger service', sub: 'INSERT; COMMIT', col: 0, row: 0 },
      { id: 'be', kind: 'process', label: 'PG backend', sub: 'one per session', col: 1, row: 0 },
      { id: 'wal', kind: 'datastore', label: 'WAL', sub: 'pg_wal, flushed', col: 2, row: 0 },
      { id: 'buf', kind: 'cache', label: 'shared buffers', sub: 'dirty pages', col: 1, row: 1 },
      { id: 'data', kind: 'datastore', label: 'data files', sub: 'written later', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'svc', to: 'be', kind: 'sync', label: 'COMMIT' },
      { id: 'r1', from: 'be', to: 'svc', kind: 'reply', label: 'COMMIT ok', labelSide: 'b' },
      { id: 'm1', from: 'be', to: 'buf', kind: 'sync', label: 'change page' },
      { id: 'w1', from: 'be', to: 'wal', kind: 'sync', label: 'write + flush' },
      { id: 'f1', from: 'buf', to: 'data', kind: 'async', label: 'checkpoint' },
    ],
    steps: [
      {
        caption: 'The `INSERT` changes a page in shared buffers, in memory. The backend also makes a WAL record for the change.',
        active: ['svc', 'be', 'buf', 'm1'],
        packet: 'm1',
      },
      {
        caption: 'At `COMMIT`, the backend writes the WAL up to the commit record and flushes it with `fsync` or `fdatasync`. It waits for the storage.',
        active: ['be', 'wal', 'w1', 'c1'],
        packet: 'w1',
      },
      {
        caption: 'After the flush, the backend replies. The change is now durable, because the WAL on storage holds it.',
        active: ['be', 'svc', 'r1', 'wal'],
        packet: 'r1',
      },
      {
        caption: 'Later, the checkpointer writes the dirty page to the data file. A crash before this point loses nothing: recovery replays the WAL.',
        active: ['buf', 'data', 'f1'],
        packet: 'f1',
      },
      {
        caption: 'With `synchronous_commit = off`, the reply leaves before the flush ends. A crash in that window loses a commit that the caller saw as done.',
        active: ['be', 'svc', 'r1'],
        failed: ['w1'],
        packet: 'r1',
      },
    ],
  },
  {
    id: 'd09-recovery',
    title: 'Crash recovery starts at the last checkpoint',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'n1', kind: 'note', label: 'checkpoint', sub: '03:05 redo point', col: 0, row: 0 },
      { id: 'n2', kind: 'note', label: 'commits', sub: '03:05 to 03:07', col: 1, row: 0 },
      { id: 'n3', kind: 'note', label: 'crash', sub: '03:07:41', col: 2, row: 0 },
      { id: 'n4', kind: 'note', label: 'redo starts', sub: 'at redo point', col: 0, row: 1 },
      { id: 'n5', kind: 'note', label: 'redo done', sub: 'elapsed 42 s', col: 1, row: 1 },
      { id: 'n6', kind: 'note', label: 'ready', sub: 'accepts sessions', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'n1', to: 'n2', kind: 'async', label: 'WAL grows' },
      { id: 't2', from: 'n2', to: 'n3', kind: 'async' },
      { id: 't3', from: 'n3', to: 'n4', kind: 'async', label: 'restart' },
      { id: 't4', from: 'n4', to: 'n5', kind: 'async', label: 'replay WAL' },
      { id: 't5', from: 'n5', to: 'n6', kind: 'async' },
    ],
    steps: [
      {
        caption: 'The last checkpoint completed at 03:05. All pages changed before its redo point are in the data files.',
        active: ['n1'],
      },
      {
        caption: 'Commits continue. Their changes are in the WAL and in memory, and some pages are not yet in the data files.',
        active: ['n1', 'n2', 't1'],
        packet: 't1',
      },
      {
        caption: 'The host crashes. Memory is lost. The WAL on storage holds every commit that was flushed.',
        active: ['n3'],
        failed: ['n3'],
      },
      {
        caption: 'On restart, PostgreSQL replays all WAL from the redo point. More WAL since the checkpoint means a longer replay.',
        active: ['n4', 'n5', 't4'],
        packet: 't4',
      },
      {
        caption: 'Only after replay does the database accept sessions. The replay time is downtime.',
        active: ['n6'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '09.2',
  title: 'Write-ahead log, fsync, and crash recovery',
  minutes: 22,
  objectives: [
    'Predict which committed writes survive a crash for three durability settings, and find the agent setting that can lose acknowledged writes.',
    'Explain why a commit costs at least one storage flush, and how group commit shares it.',
    'Predict how checkpoint settings change crash-recovery time.',
  ],
  pretest: [
    {
      id: '09.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'PostgreSQL returns success for `COMMIT` with default settings. At that moment, where is the committed change certainly on storage?',
      options: [
        {
          id: 'a',
          text: 'In the write-ahead log. The data file page may still be only in memory.',
          correct: true,
          why: 'The commit waits for the WAL flush. Data pages go to the data files later, at a checkpoint or through the background writer.',
        },
        {
          id: 'b',
          text: 'In the data files, because the commit writes the changed rows to the table.',
          correct: false,
          why: 'Writing every changed page at commit would cost many random writes. The WAL is one sequential write, and recovery uses it to repair the pages.',
        },
        {
          id: 'c',
          text: 'Nowhere yet. The operating system writes it in the background.',
          correct: false,
          why: 'That is true only with `synchronous_commit = off` or `fsync = off`. The default waits for the flush.',
        },
      ],
      explanation:
        'The WAL is the durable copy at commit time. The data files catch up later, and crash recovery uses the WAL to fill the gap.',
    },
    {
      id: '09.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent sets `synchronous_commit = off` on a database. The host loses power. What can happen to the commits that the database acknowledged in the last half second?',
      options: [
        {
          id: 'a',
          text: 'Some of them can disappear. The database restarts consistent, as if those transactions never ran.',
          correct: true,
          why: 'With this setting, `COMMIT` returns before the WAL flush. Unflushed commits are lost, but the database does not corrupt.',
        },
        {
          id: 'b',
          text: 'Nothing is lost. The setting only delays the flush, and recovery finishes it.',
          correct: false,
          why: 'Recovery can replay only what reached storage. A commit that was still in memory at the crash is gone.',
        },
        {
          id: 'c',
          text: 'The data files can corrupt, and recovery can fail.',
          correct: false,
          why: 'That is the risk of `fsync = off`. With `synchronous_commit = off`, the WAL order stays correct, so the result stays consistent.',
        },
      ],
      explanation:
        '`synchronous_commit = off` trades a short loss window for commit speed. Consistency stays. Durability of the latest commits does not.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent changed the payments database parameter group to `synchronous_commit = off`. The pull request says "write throughput up 3x in the load test", and a reviewer approved it.',
    },
    {
      kind: 'p',
      text: 'One week later, the RDS for PostgreSQL host fails and the instance restarts. The payment provider shows 212 captured charges in the last minute. The ledger shows 209. The API returned HTTP 201 for all 212 requests.',
    },
  ],
  segments: [
    {
      id: '09.2.s1',
      heading: 'The WAL comes first',
      blocks: [
        {
          kind: 'p',
          text: 'PostgreSQL writes each change to the {{term:write-ahead-log|write-ahead log}} before it changes the data files. At commit, it flushes the WAL to storage with {{term:fsync}} or a similar call, and only then replies. The data files get the change later.',
        },
        { kind: 'diagram', diagramId: 'd09-wal-commit', caption: 'Step through one commit, then the same commit with `synchronous_commit = off`.' },
        {
          kind: 'p',
          text: 'The WAL is one sequential stream, so one flush covers all changes of the transaction. The data pages need random writes, and the database can delay them. The same WAL also feeds replicas (19.2) and point-in-time recovery (21.4).',
        },
      ],
    },
    {
      id: '09.2.s2',
      heading: 'Group commit and the cost of a flush',
      blocks: [
        {
          kind: 'p',
          text: 'A flush on a cloud network volume costs about 0.5 to 2 ms, as on the 03.8 card. One session that commits row by row pays one flush for each row. With {{term:group-commit|group commit}}, many sessions that commit at the same moment share one flush.',
        },
        {
          kind: 'table',
          head: ['Workload on one gp3 volume', 'Flushes', 'Commits per second (order of size)'],
          rows: [
            ['1 client, one row per commit', 'One per commit, about 1 ms each, plus a round trip', 'About 700'],
            ['1 client, one multi-row `INSERT` of 500 rows per commit', 'One per 500 rows', 'About 100 to 200, so 50,000 to 100,000 rows; insert work, not the flush, sets the limit'],
            ['50 clients, one row per commit', 'One flush covers many commits', 'About 10,000 to 20,000; CPU and WAL bandwidth limit it'],
          ],
        },
        {
          kind: 'ask',
          question: 'A load test with 1 client shows 700 commits per second. The agent turns off `synchronous_commit` and gets 3,000. What does production with 50 concurrent clients gain?',
          answer:
            'Much less than 3x. With 50 clients, group commit already shares each flush, so the flush is not the limit. Check the claim with the real concurrency before you accept any loss window.',
        },
      ],
    },
    {
      id: '09.2.s3',
      heading: 'Three settings, two crash types',
      blocks: [
        {
          kind: 'p',
          text: 'Two kinds of crash matter. In a process crash, PostgreSQL stops but the operating system keeps running, so its page cache survives. In an OS crash or a power loss, everything in memory is lost, including the page cache.',
        },
        {
          kind: 'table',
          head: ['Setting', 'PostgreSQL process crash', 'OS crash or power loss'],
          rows: [
            ['Defaults: `synchronous_commit = on`, `fsync = on`', 'No acknowledged commit lost', 'No acknowledged commit lost'],
            ['`synchronous_commit = off`', 'The latest acknowledged commits can be lost', 'Up to about 3 × `wal_writer_delay` (default 200 ms), so about 600 ms of acknowledged commits lost'],
            ['`fsync = off`', 'No loss: the OS page cache still holds the writes', 'Data files and WAL can corrupt; recovery can fail; restore from backup'],
          ],
        },
        {
          kind: 'p',
          text: 'With {{term:synchronous-commit}} set to `off`, the database stays consistent after a crash. The lost transactions look as if they never ran. With `fsync = off`, the write order on storage is not guaranteed, so the result can be corrupt.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An {{term:acknowledged-write|acknowledged write}} that disappears breaks the contract with the caller. The caller has already shown a receipt, sent an event, or charged a card. No error appears anywhere, and only a reconciliation finds the gap.',
        },
      ],
    },
    {
      id: '09.2.s4',
      heading: 'Crash recovery and checkpoints',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:db-checkpoint|checkpoint}} writes all dirty pages to the data files and records a {{term:redo-point|redo point}}. After a crash, {{term:crash-recovery|crash recovery}} replays the WAL from that point. The database accepts no sessions during the replay.',
        },
        { kind: 'diagram', diagramId: 'd09-recovery', caption: 'Step through a crash and the replay from the last checkpoint.' },
        {
          kind: 'p',
          text: 'A checkpoint starts when `checkpoint_timeout` passes (default 5 min) or when the WAL since the last one nears `max_wal_size` (default 1 GB). Larger values give fewer checkpoints and less write load. They also give more WAL to replay, so recovery takes longer.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'PostgreSQL 16 log after a host crash',
            language: 'log',
            lines: [
              '2026-11-23 03:12:09.114 UTC [412] LOG:  database system was interrupted; last known up at 2026-11-23 03:05:02 UTC',
              '2026-11-23 03:12:09.481 UTC [412] LOG:  database system was not properly shut down; automatic recovery in progress',
              '2026-11-23 03:12:09.497 UTC [412] LOG:  redo starts at 2F/8A3C1D28',
              '2026-11-23 03:12:51.902 UTC [412] LOG:  redo done at 2F/A91B70F0 system usage: CPU: user: 21.40 s, system: 6.12 s, elapsed: 42.40 s',
              '2026-11-23 03:12:52.330 UTC [410] LOG:  database system is ready to accept connections',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Aurora PostgreSQL acknowledges a commit after 4 of 6 storage copies in 3 zones confirm the log record. Its storage applies the log itself, so the checkpoint tuning in this lesson does not apply in the same way.',
        },
      ],
    },
    {
      id: '09.2.s5',
      heading: 'Choose durability per transaction, not per server',
      blocks: [
        {
          kind: 'p',
          text: '`SET LOCAL synchronous_commit = off` applies to one transaction only. It can fit low-value writes, such as a page-view counter. Ledger, order, and payment writes keep `on`. A server-wide change hits every table, including the ones that cannot lose a row.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Lower durability for one transaction',
            language: 'sql',
            lines: [
              'BEGIN;',
              'SET LOCAL synchronous_commit = off;   -- only this transaction',
              'INSERT INTO page_views (page_id, viewed_at) VALUES ($1, now());',
              'COMMIT;                               -- returns before the WAL flush',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A flush protects data only when the storage obeys it. A drive with a volatile write cache that ignores flush commands can lose "flushed" data on power loss. Cloud block storage such as EBS honors flushes. Check this on self-managed hardware.',
        },
        {
          kind: 'ask',
          question: 'A service has three tables: ledger, sessions, and page_views. Which table can accept a 600 ms loss window?',
          answer:
            'Only page_views. A lost view count has no effect on money or on user access. A lost ledger row breaks the books. A lost session row logs a user out or loses a step they already confirmed.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the loss and select a setting per table',
    problem: [
      {
        kind: 'p',
        text: 'A service writes three tables on one PostgreSQL 16 instance: `ledger` (money movements), `sessions` (logins), and `page_views` (counters). The team wants more write throughput. Predict the loss for each crash type, then select a setting per table.',
      },
    ],
    steps: [
      {
        text: 'List the crash types: a PostgreSQL process crash, and an OS crash or power loss.',
        fade: 0,
      },
      {
        text: 'Defaults (`synchronous_commit = on`, `fsync = on`): no acknowledged commit is lost for either crash type, on any table.',
        fade: 0,
      },
      {
        text: 'Server-wide `synchronous_commit = off`: on both crash types, up to about 600 ms of acknowledged commits are lost, on every table, the ledger too.',
        fade: 1,
      },
      {
        text: '`fsync = off`: no loss on a process crash. On an OS crash, the data can corrupt, and the fix is a restore from backup. Reject it for production.',
        fade: 1,
      },
      {
        text: 'Selection: keep `on` for `ledger` and `sessions`. Use `SET LOCAL synchronous_commit = off` only in the transaction that writes `page_views`.',
        fade: 2,
      },
      {
        text: 'Decision note: "page_views can lose up to about 600 ms of writes on a crash. Ledger and sessions lose no acknowledged write."',
        fade: 0,
      },
    ],
    result:
      'The loss window is a property of each write path. Set it per transaction, and write the window in numbers in the decision note.',
  },
  failureModes: [
    {
      title: 'Acknowledged commits lost after a crash',
      symptom:
        'After an instance restart, the ledger has fewer rows than the payment provider. The API returned 201 for the missing rows.',
      signals:
        'No error in the application logs. The database log shows "database system was not properly shut down; automatic recovery in progress", then "redo done at ...". The parameter group has `synchronous_commit = off`.',
      fix: 'Set `synchronous_commit = on` for the database. Reconcile the gap from the provider records. Add a reconciliation job that compares the two sides every day.',
    },
    {
      title: 'Checkpoints too frequent',
      symptom: 'Write latency spikes at a regular interval, and storage write throughput is high.',
      signals:
        'Log: "LOG: checkpoints are occurring too frequently (14 seconds apart)" with "HINT: Consider increasing the configuration parameter "max_wal_size"." Each spike matches a checkpoint start.',
      fix: 'Increase `max_wal_size` so that checkpoints follow `checkpoint_timeout`. Accept the longer recovery, and state it in the runbook.',
    },
    {
      title: 'Long recovery after a crash',
      symptom: 'After a crash, the database refuses sessions for many minutes. The service fails all requests.',
      signals:
        'The restart log shows a long gap between "redo starts at" and "redo done at", with a large `elapsed` value. Connection attempts fail with "the database system is starting up".',
      fix: 'Decrease `checkpoint_timeout` or `max_wal_size` until the measured replay fits the recovery-time target. Test the replay time with a crash in staging.',
    },
  ],
  drill: {
    id: '09.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request to tune the payments database. The instance holds the ledger. Review the design note and the Terraform. Mark each line that is a defect.',
    artifact: {
      title: 'infra/rds-payments.tf (agent output, PR 812)',
      language: 'hcl',
      lines: [
        '# PR 812: tune the payments database for write throughput (agent design note)',
        '# - Load test with 1 client: 3.1x more ledger INSERT/s with synchronous_commit = off.',
        '# - This change cannot lose committed data. It only delays the flush by a few hundred ms.',
        '# - checkpoint_timeout 300 -> 900 s: fewer checkpoints and less write load.',
        '# - log_min_duration_statement = 500 ms for the slow-query review.',
        '# - All parameters are dynamic, so no reboot is needed.',
        '',
        'resource "aws_db_parameter_group" "payments" {',
        '  name        = "payments-pg16"',
        '  family      = "postgres16"',
        '  description = "payments ledger primary"',
        '',
        '  parameter {',
        '    name  = "synchronous_commit"',
        '    value = "off"',
        '  }',
        '',
        '  parameter {',
        '    name  = "checkpoint_timeout"',
        '    value = "900"',
        '  }',
        '',
        '  parameter {',
        '    name  = "log_min_duration_statement"',
        '    value = "500"',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [14, 15],
        title: '`synchronous_commit = off` on the parameter group of a ledger database',
        why: 'Every transaction on every instance that uses this group gets the setting. On a crash, up to about 600 ms of acknowledged ledger commits can disappear, while the API has already returned 201.',
        fix: 'Remove the parameter so that the default `on` applies. If one low-value table needs speed, use `SET LOCAL synchronous_commit = off` in that transaction only.',
      },
      {
        lines: [3],
        title: 'False durability claim in the design note',
        why: 'With `synchronous_commit = off`, `COMMIT` returns before the WAL flush. A crash in that window loses the commit. The claim makes reviewers approve a data-loss risk.',
        fix: 'State the real loss window: "a crash can lose up to about 3 × wal_writer_delay of acknowledged commits". Then decide with that number.',
      },
    ],
    decoys: [
      {
        lines: [19, 20],
        why: 'A longer checkpoint interval gives more WAL to replay, so crash recovery takes longer. It loses no acknowledged write. State the recovery time in the runbook, but it is not a data-loss blocker.',
      },
      {
        lines: [24, 25],
        why: 'Logging statements slower than 500 ms is a normal observability setting. It has no effect on durability.',
      },
    ],
    explanation:
      'The defect is a trade of durability for speed that nobody stated in numbers. The note hides it with a false claim. Line 2 also shows a weak test: with 1 client, every commit pays its own flush, so production concurrency gains less.',
  },
  retrieval: [
    {
      id: '09.2.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A self-managed PostgreSQL 16 server runs with `fsync = off` to speed up a nightly load. During the load, the host loses power. What is the most probable result?',
      options: [
        {
          id: 'a',
          text: 'The data files can be corrupt, recovery can fail, and the fix is a restore from backup.',
          correct: true,
          why: 'Without flushes, the storage can hold some writes and not others, in any order. The WAL cannot repair pages that it cannot trust.',
        },
        {
          id: 'b',
          text: 'The last 600 ms of commits are lost, and the database is consistent.',
          correct: false,
          why: 'That is the result of `synchronous_commit = off`. `fsync = off` removes the write-order guarantee, so the risk is corruption, not a short loss.',
        },
        {
          id: 'c',
          text: 'Nothing is lost, because the OS page cache holds the data.',
          correct: false,
          why: 'The page cache survives a PostgreSQL process crash. A power loss erases it.',
        },
        {
          id: 'd',
          text: 'The load stops, and crash recovery replays it from the WAL.',
          correct: false,
          why: 'Replay needs a trustworthy WAL on storage. With `fsync = off`, the WAL on storage can have gaps.',
        },
      ],
      explanation:
        '`fsync = off` is safe only for data that you can rebuild from scratch. A rebuildable staging load can use it. A production database cannot.',
    },
    {
      id: '09.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        'A service writes payment rows and analytics click events to one PostgreSQL instance. The click insert path is slow at peak. The product owner accepts the loss of up to one second of clicks on a crash. Which change do you approve?',
      options: [
        {
          id: 'a',
          text: 'Use `SET LOCAL synchronous_commit = off` in the click insert transaction only.',
          correct: true,
          why: 'The click path gets the speed and its stated loss window. Payment transactions keep `on`, so their acknowledged commits survive every crash.',
        },
        {
          id: 'b',
          text: 'Set `synchronous_commit = off` in the parameter group.',
          correct: false,
          why: 'This also puts the payment rows into the loss window. The product owner accepted the loss for clicks only.',
        },
        {
          id: 'c',
          text: 'Set `fsync = off` in the parameter group.',
          correct: false,
          why: 'This risks corruption of the whole database on a power loss, payments included. The owner accepted a short loss of clicks, not a restore from backup.',
        },
        {
          id: 'd',
          text: 'Change nothing, and add database CPU.',
          correct: false,
          why: 'The click path waits on flushes, not on CPU. More CPU does not shorten a flush, so the cost rises with no gain.',
        },
      ],
      explanation:
        'Scope a durability trade to the writes whose owner accepted the loss. Batching many clicks into one commit is another good option, because it pays one flush for many rows.',
    },
    {
      id: '09.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the events of one commit and a later crash in order, with default settings.',
      items: [
        { id: 'a', text: 'The backend changes the page in shared buffers and makes a WAL record.' },
        { id: 'b', text: 'At `COMMIT`, the backend flushes the WAL to storage.' },
        { id: 'c', text: 'The backend returns success for `COMMIT` to the client.' },
        { id: 'd', text: 'The host crashes before a checkpoint writes the page to the data file.' },
        { id: 'e', text: 'On restart, recovery replays the WAL from the last redo point.' },
        { id: 'f', text: 'The database accepts sessions, and the committed change is present.' },
      ],
      explanation:
        'The flush comes before the acknowledgment. The data file can lag, because recovery replays the WAL from the redo point.',
    },
    {
      id: '09.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team raises `max_wal_size` from 1 GB to 16 GB and `checkpoint_timeout` from 5 min to 30 min to reduce checkpoint write load. What changes after a crash?',
      options: [
        {
          id: 'a',
          text: 'Recovery can take much longer, because up to 16 GB of WAL may need replay.',
          correct: true,
          why: 'Replay starts at the last redo point. Rarer checkpoints leave more WAL after that point.',
        },
        {
          id: 'b',
          text: 'More acknowledged commits are lost.',
          correct: false,
          why: 'Checkpoint settings do not change when `COMMIT` returns. Every flushed commit is still in the WAL.',
        },
        {
          id: 'c',
          text: 'Nothing, because recovery always replays a fixed amount of WAL.',
          correct: false,
          why: 'The replay length depends on the WAL written since the last checkpoint, which these settings control.',
        },
        {
          id: 'd',
          text: 'Recovery is faster, because fewer checkpoints run.',
          correct: false,
          why: 'Fewer checkpoints help normal write load. They make recovery longer, not shorter.',
        },
      ],
      explanation:
        'Checkpoint settings trade write load against recovery time. They do not change durability. State the expected recovery time in the runbook.',
    },
    {
      id: '09.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'b'],
      prompt:
        'One client inserts 100,000 rows, each in its own transaction, on a gp3 volume with about 1 ms per flush. It takes about 140 s. Which change gives the largest speed-up with no loss of durability?',
      options: [
        {
          id: 'a',
          text: 'Commit in batches of a few hundred to a few thousand rows.',
          correct: true,
          why: 'Each commit pays one flush. With 1,000 rows per commit, the job pays 100 flushes instead of 100,000.',
        },
        {
          id: 'b',
          text: 'Set `synchronous_commit = off` for the session.',
          correct: false,
          why: 'It is fast, but it adds a loss window. Batching gives a similar speed-up and keeps every acknowledged commit.',
        },
        {
          id: 'c',
          text: 'Add an index on the target table.',
          correct: false,
          why: 'An index adds write work to each insert. It makes the load slower.',
        },
        {
          id: 'd',
          text: 'Increase `max_wal_size`.',
          correct: false,
          why: 'This changes checkpoint frequency, not the flush at each commit. The 100,000 flushes stay.',
        },
      ],
      explanation:
        'A commit costs at least one flush. Fewer, larger commits from one client, or many concurrent clients that share flushes, give throughput with full durability.',
    },
  ],
  checklist: [
    'Does any config set `synchronous_commit = off` or `fsync = off`? If yes, which tables and instances does it cover?',
    'Does the pull request state the loss window for each crash type in numbers?',
    'Is a lower durability setting scoped with `SET LOCAL` to low-value writes only?',
    'Does the runbook state the expected crash-recovery time from the checkpoint settings?',
    'Is a throughput claim checked against the flush cost on the 03.8 card and the real production concurrency?',
  ],
  glossary: ['write-ahead-log', 'group-commit', 'synchronous-commit', 'db-checkpoint', 'redo-point', 'crash-recovery', 'acknowledged-write'],
};
