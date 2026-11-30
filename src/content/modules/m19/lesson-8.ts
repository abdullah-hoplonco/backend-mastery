import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'failover',
    term: 'Failover',
    definition:
      'Moving the leader role to another node after the leader fails. The steps: detect, select the most current replica, fence the old leader, promote, redirect, and rejoin.',
    aws: 'RDS Multi-AZ failover, Aurora failover',
    gcp: 'Cloud SQL high-availability failover',
    azure: 'Azure Database for PostgreSQL high-availability failover',
  },
  {
    id: 'split-brain',
    term: 'Split brain',
    definition:
      'Two nodes accept writes as leader at the same time, usually after a failover during a partition. The data diverges into two histories that no tool merges.',
  },
  {
    id: 'node-fencing',
    term: 'Fencing (node level)',
    definition:
      'Stopping an old leader from accepting writes before or at the moment a new leader takes over. Methods: a lease it must renew, stopping the instance, or cutting its network access.',
  },
  {
    id: 'stonith',
    term: 'STONITH',
    definition:
      '"Shoot the other node in the head". A fencing method that powers off or isolates the old leader through an outside control, such as a cloud API.',
    aws: '`aws ec2 stop-instances`, or a network ACL rule that denies the database port',
  },
  {
    id: 'patroni',
    term: 'Patroni',
    definition:
      'An open-source failover manager for PostgreSQL. It keeps a leader key in etcd, Consul, or ZooKeeper with a TTL (default 30 s). A primary that cannot renew the key demotes itself.',
  },
  {
    id: 'watchdog',
    term: 'Watchdog',
    definition:
      'A kernel or hardware timer that reboots the host if a process stops resetting it. Patroni uses it, so a hung primary cannot keep accepting writes after its lease ends.',
  },
  {
    id: 'timeline-id',
    term: 'Timeline ID',
    definition:
      'A PostgreSQL number that increases at each promotion. The log says `selected new timeline ID: 2`. Two primaries with different new timelines show a split brain.',
  },
  {
    id: 'pg-rewind',
    term: 'pg_rewind',
    definition:
      'A PostgreSQL tool that rewinds an old primary to the point where it diverged, so it can follow the new primary. It discards the writes the old primary made after that point.',
  },
  {
    id: 'failover-flapping',
    term: 'Failover flapping',
    definition:
      'Repeated failovers in a short time, each started by a short pause that the detector took for a crash. Each failover can lose writes and drops connections.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-8-failover-steps',
    title: 'The six steps of a failover',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'mon', kind: 'process', label: 'failover manager', col: 1, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'Old primary', sub: 'zone A', col: 0, row: 1 },
      { id: 'dns', kind: 'service', label: 'DNS record', sub: 'TTL 60 s', col: 1, row: 1 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'zone B', col: 2, row: 1 },
      { id: 'svc', kind: 'service', label: 'orders service', col: 1, row: 2 },
    ],
    edges: [
      { id: 'chk', from: 'mon', to: 'pri', kind: 'sync', label: 'health check' },
      { id: 'fence', from: 'mon', to: 'pri', kind: 'sync', label: 'fence', labelSide: 'b' },
      { id: 'prom', from: 'mon', to: 'rep', kind: 'sync', label: 'promote' },
      { id: 'upd', from: 'mon', to: 'dns', kind: 'sync', label: 'update' },
      { id: 'res', from: 'svc', to: 'dns', kind: 'sync', label: 'resolve' },
      { id: 'wNew', from: 'svc', to: 'rep', kind: 'sync', label: 'writes' },
      { id: 'wOld', from: 'svc', to: 'pri', kind: 'sync', label: 'writes' },
    ],
    steps: [
      {
        caption: 'Detect: health checks to the primary fail. A timeout can be a false suspicion (lesson 18.1), so the primary may still be alive.',
        active: ['mon', 'chk', 'pri'],
        failed: ['chk'],
        packet: 'chk',
      },
      {
        caption: 'Select the most current replica: the one with the highest received WAL position. It loses the fewest writes.',
        active: ['mon', 'rep'],
      },
      {
        caption: 'Fence: stop the old primary, or cut its network, so that no client can write to it any more.',
        active: ['mon', 'fence', 'pri'],
        failed: ['pri', 'wOld'],
        packet: 'fence',
      },
      {
        caption: 'Promote the replica. It replays the WAL it received, starts a new timeline, and accepts writes.',
        active: ['mon', 'prom', 'rep'],
        packet: 'prom',
      },
      {
        caption: 'Redirect clients: update the endpoint. Clients reconnect and resolve the new address (lesson 21.3).',
        active: ['mon', 'upd', 'dns', 'svc', 'res', 'wNew'],
        packet: 'wNew',
      },
      {
        caption: 'Rejoin: save the writes the old primary has that the new one lacks. Then make the old primary a replica.',
        active: ['pri', 'rep'],
      },
    ],
  },
  {
    id: 'd19-8-lost-window',
    title: 'The writes an asynchronous failover loses',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'LSN 2A/9E000000', col: 0, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'flush 2A/9C200000', col: 2, row: 0 },
      { id: 'gap', kind: 'note', label: 'acked, not sent', sub: '30 MB of WAL', col: 1, row: 1 },
    ],
    edges: [
      { id: 'wal', from: 'pri', to: 'rep', kind: 'async', label: 'WAL stream' },
      { id: 'g', from: 'pri', to: 'gap', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The primary acknowledges each commit after its local flush and streams the WAL later. The replica is 30 MB behind.',
        active: ['pri', 'rep', 'wal'],
        packet: 'wal',
      },
      {
        caption: 'The primary host fails. The 30 MB between the replica position and the primary last LSN never left the primary.',
        active: ['pri', 'gap', 'g'],
        failed: ['pri', 'wal'],
      },
      {
        caption: 'The replica is promoted with what it has. Every commit inside the gap was acknowledged to a client and is missing on the new primary.',
        active: ['rep', 'gap'],
        failed: ['pri'],
      },
    ],
  },
  {
    id: 'd19-8-split-brain',
    title: 'Split brain after a DNS-only failover',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'appA', kind: 'service', label: 'app hosts', sub: 'pooled old conns', col: 0, row: 0 },
      { id: 'oldP', kind: 'datastore', label: 'Old primary', sub: 'timeline 1', col: 0, row: 1 },
      { id: 'appB', kind: 'service', label: 'app hosts', sub: 'new DNS answer', col: 3, row: 0 },
      { id: 'newP', kind: 'datastore', label: 'New primary', sub: 'timeline 2', col: 3, row: 1 },
      { id: 'mon', kind: 'process', label: 'monitor', sub: 'zone A', col: 1, row: 2 },
      { id: 'n', kind: 'note', label: 'two timelines', col: 2, row: 2 },
    ],
    edges: [
      { id: 'wA', from: 'appA', to: 'oldP', kind: 'sync', label: 'INSERT order' },
      { id: 'wB', from: 'appB', to: 'newP', kind: 'sync', label: 'INSERT order' },
      { id: 'rep', from: 'oldP', to: 'newP', kind: 'link', label: 'WAL' },
      { id: 'hc', from: 'mon', to: 'oldP', kind: 'sync', label: 'health check' },
    ],
    groups: [
      { id: 'za', label: 'Zone A', col: 0, row: 0, w: 2, h: 3 },
      { id: 'zb', label: 'Zone B', col: 2, row: 0, w: 2, h: 3 },
    ],
    steps: [
      {
        caption: 'Only the path from the monitor to the primary fails. The primary is alive, and its app connections still work.',
        active: ['mon', 'oldP', 'appA', 'wA'],
        failed: ['hc'],
        packet: 'hc',
      },
      {
        caption: 'The monitor promotes the replica and changes DNS. New connections reach the new primary on timeline 2.',
        active: ['appB', 'newP', 'wB'],
        failed: ['rep'],
        packet: 'wB',
      },
      {
        caption: 'Pooled connections and cached DNS answers keep writing to the old primary. Both nodes accept orders, and the histories diverge.',
        active: ['appA', 'oldP', 'wA', 'appB', 'newP', 'wB', 'n'],
        failed: ['rep'],
        packet: 'wA',
      },
    ],
  },
  {
    id: 'd19-8-fenced-failover',
    title: 'Fencing with a leader key in etcd',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'e1', kind: 'datastore', label: 'etcd-1', sub: 'zone A', col: 0, row: 0 },
      { id: 'e2', kind: 'datastore', label: 'etcd-2', sub: 'zone B', col: 1, row: 0 },
      { id: 'e3', kind: 'datastore', label: 'etcd-3', sub: 'zone C', col: 2, row: 0 },
      { id: 'key', kind: 'note', label: 'leader key', sub: 'TTL 30 s', col: 1, row: 1 },
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'Patroni', col: 0, row: 2 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'Patroni', col: 2, row: 2 },
    ],
    edges: [
      { id: 'renew', from: 'pri', to: 'e1', kind: 'sync', label: 'renew key' },
      { id: 'take', from: 'rep', to: 'e3', kind: 'sync', label: 'take key' },
    ],
    groups: [{ id: 'g', label: 'etcd cluster, 3 zones', col: 0, row: 0, w: 3, h: 1 }],
    steps: [
      {
        caption: 'Patroni on the primary renews the leader key in etcd every 10 s. The key has a TTL of 30 s.',
        active: ['pri', 'renew', 'e1', 'key'],
        packet: 'renew',
      },
      {
        caption: 'The primary loses its path to the etcd majority. It cannot renew, and the key expires when the TTL ends.',
        active: ['pri', 'key'],
        failed: ['renew'],
      },
      {
        caption: 'Patroni demotes the primary to read-only when it cannot renew. If Patroni hangs, the watchdog reboots the host.',
        active: ['pri'],
        failed: ['pri'],
      },
      {
        caption: 'Only after the key expires can the replica take it. It then promotes itself. Fence first, then promote.',
        active: ['rep', 'take', 'e3', 'key'],
        packet: 'take',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.8',
  title: 'Leader failover: lost writes and split brain',
  minutes: 25,
  objectives: [
    'Predict which acknowledged writes an asynchronous failover loses, and find a failover design that has no fencing.',
    'Estimate the number of lost writes from the WAL the replica did not receive and the commit rate.',
    'Diagnose a split brain from metrics and logs, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '19.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A PostgreSQL primary with one asynchronous replica crashes. At the crash, the replica has received all WAL except the last 2 s of commits. The replica is promoted. Which writes are missing on the new primary?',
      options: [
        {
          id: 'a',
          text: 'The commits of the last 2 s before the crash. The old primary acknowledged them, but never sent them.',
          correct: true,
          why: 'An asynchronous commit returns after the local flush. WAL that did not reach the replica exists only on the old primary disk.',
        },
        {
          id: 'b',
          text: 'Nothing. Promotion replays all WAL first.',
          correct: false,
          why: 'Promotion replays all WAL the replica received. It cannot replay WAL that never arrived.',
        },
        {
          id: 'c',
          text: 'All writes since the last checkpoint.',
          correct: false,
          why: 'Checkpoints matter for crash recovery on one node. The replica already has every change it received, whatever the checkpoint.',
        },
      ],
      explanation:
        'The lost window is the WAL the primary acknowledged and did not send. Replay lag alone loses nothing, because promotion applies all received WAL.',
    },
    {
      id: '19.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A failover script promotes the replica and then changes a DNS record with a TTL of 60 s. The old primary is still running. App hosts keep connection pools with no maximum lifetime. Where do writes go after the DNS change?',
      options: [
        {
          id: 'a',
          text: 'To both primaries. Existing pooled connections stay on the old primary, and only new connections use the new address.',
          correct: true,
          why: 'A DNS change affects only new lookups. A pool with no maximum lifetime can keep its old connections for hours.',
        },
        {
          id: 'b',
          text: 'Only to the new primary, after at most 60 s.',
          correct: false,
          why: 'The TTL limits how long a resolver caches the answer. It does not close open TCP connections.',
        },
        {
          id: 'c',
          text: 'Nowhere, because the old primary refuses writes after a failover.',
          correct: false,
          why: 'Nothing told the old primary about the failover. It still thinks it is the primary.',
        },
      ],
      explanation: 'A DNS change is not fencing. The old primary must be stopped or cut off.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A self-managed PostgreSQL pair runs on EC2. A script promotes the replica after 3 failed health checks (15 s), and it changes a Route 53 record with a TTL of 60 s.',
    },
    {
      kind: 'p',
      text: 'The primary had only lost its link to the monitor host. App hosts with open pool connections kept writing to it for 4 minutes. 2,300 orders went to the old primary.',
    },
    {
      kind: 'p',
      text: 'The next morning an engineer ran `pg_rewind` on the old primary to make it a replica again. The 2,300 orders were discarded. Customers have receipts for orders that the database does not have.',
    },
  ],
  segments: [
    {
      id: '19.8.s1',
      heading: 'Failover steps and their time',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:failover}} has six steps. Detect the failure, select the most current replica, fence the old leader, promote, redirect clients, and rejoin the old leader as a replica. Detection uses a {{term:failure-detector|failure detector}}, which can mistake a slow or cut-off node for a dead one.',
        },
        { kind: 'diagram', diagramId: 'd19-8-failover-steps', caption: 'Step through the six steps. Step 3 is the one that designs often skip.' },
        {
          kind: 'table',
          head: ['Managed service', 'Typical failover time', 'Data loss at failover'],
          rows: [
            ['RDS Multi-AZ DB instance', '60–120 s', 'None: the standby is synchronous'],
            ['RDS Multi-AZ DB cluster', 'Under 35 s', 'None: a commit waits for one of two standbys'],
            ['Aurora (in-Region)', 'Usually under 60 s', 'None: storage is shared'],
            ['Aurora Global Database, unplanned', 'Started by an operator; about 1 minute or more', 'Writes in the lag window, usually under 1 s'],
          ],
        },
      ],
    },
    {
      id: '19.8.s2',
      heading: 'What an asynchronous failover loses',
      blocks: [
        {
          kind: 'p',
          text: '{{term:replica-promotion|Promotion}} replays all WAL that the replica received, so replay lag alone loses nothing. The lost writes are the ones the old primary acknowledged but never sent. That is the gap between the primary last LSN and the replica `flush_lsn`.',
        },
        { kind: 'diagram', diagramId: 'd19-8-lost-window', caption: 'Step through the lost window.' },
        {
          kind: 'list',
          items: [
            'Lost count ≈ commit rate × the gap in seconds.',
            'The lost writes stay on the old primary disk. {{term:pg-rewind|pg_rewind}} discards them, so copy them out before any rewind, and reconcile them.',
            'A synchronous standby (lesson 19.2) loses no committed writes. The {{term:rpo|RPO}} decides which data needs one.',
            'The same window exists in an Aurora Global Database unplanned failover, an ElastiCache failover (lesson 11.6), and Kafka with `unclean.leader.election.enable=true` (lesson 12.3).',
          ],
        },
        {
          kind: 'ask',
          question: 'A replica has `replay_lag` of 40 s but `flush_lsn` equal to the primary LSN. The primary dies. How many writes does a promotion lose?',
          answer:
            'None. The replica has all the WAL on disk. Promotion replays the 40 s backlog before it accepts writes, so the failover is slower, but no acknowledged commit is lost.',
        },
      ],
    },
    {
      id: '19.8.s3',
      heading: 'Split brain',
      blocks: [
        {
          kind: 'p',
          text: 'In a {{term:split-brain|split brain}}, two nodes accept writes as leader at the same time. The cause: the detector sees a {{term:network-partition|partition}} as a crash, but some clients can still reach the old leader.',
        },
        { kind: 'diagram', diagramId: 'd19-8-split-brain', caption: 'Step through a DNS-only failover while the old primary is alive.' },
        {
          kind: 'p',
          text: 'A DNS change is not fencing. Clients cache DNS answers ({{term:dns-ttl|DNS TTL}}, lesson 03.5), and pools keep open connections (lesson 04.4). Each new primary starts a new {{term:timeline-id|timeline ID}}. The effects are diverged rows, overlapping sequence values, and conflicts that no tool merges.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not run `pg_rewind` on a diverged old primary before you copy out its diverged rows. The rewind deletes them, and they are often paid orders.',
        },
      ],
    },
    {
      id: '19.8.s4',
      heading: 'Fencing in failover',
      blocks: [
        {
          kind: 'p',
          text: '{{term:node-fencing|Fencing}} stops the old leader before or at promotion. The order is always: fence, then promote. There are three methods.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A {{term:lease}} in a consensus store (lesson 19.6). {{term:patroni|Patroni}} keeps a leader key in etcd with a TTL of 30 s by default. A primary that cannot renew it demotes itself, and a {{term:watchdog}} reboots a hung host.',
            '{{term:stonith|STONITH}}: stop the old instance through the cloud API, or block its traffic with a network ACL.',
            'A term or epoch check on each write, as a {{term:fencing-token|fencing token}} (lesson 18.6).',
          ],
        },
        { kind: 'diagram', diagramId: 'd19-8-fenced-failover', caption: 'Step through a fenced failover with a leader key.' },
        {
          kind: 'p',
          text: 'Detection by a majority of voters in three zones stops a minority side from promoting. A single monitor host is a single point of failure, and a single point of false suspicion.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A security group change does not fence a node. Security groups track open connections, and a removed rule does not close them. Stop the instance, or add a network ACL deny rule, which applies at once.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the acknowledged writes that an asynchronous failover lost',
    problem: [
      {
        kind: 'p',
        text: 'A primary failed at 03:12:41. The replica was promoted. The design states an RPO of 0 for orders. Estimate how many acknowledged commits were lost, and decide what changes.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'Last pg_stat_replication sample before the failure (scrape every 15 s)',
          language: 'log',
          lines: [
            '03:12:30  primary pg_current_wal_lsn = 2A/9E000000  replica flush_lsn = 2A/9C200000',
            '03:12:30  pg_wal_lsn_diff = 31457280 bytes (30 MB)',
            '03:12:30  WAL rate (5 min avg) = 12 MB/s   write commits (5 min avg) = 1,500/s',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the gap between the primary LSN and the replica `flush_lsn` in the last sample: 30 MB.',
        fade: 0,
      },
      {
        text: 'Convert bytes to time with the WAL rate: 30 MB ÷ 12 MB/s = 2.5 s of commits.',
        fade: 1,
      },
      {
        text: 'Multiply by the commit rate: 2.5 s × 1,500 commits/s = about 3,750 lost commits.',
        fade: 1,
      },
      {
        text: 'State which writes: the last 2.5 s of acknowledged commits before the failure. They are still on the old primary disk.',
        fade: 0,
      },
      {
        text: 'Add the sample delay: the scrape runs every 15 s, and the failure came 11 s after the sample. The gap at failure can be larger or smaller, so 3,750 is an estimate. The exact rows come from a compare of the old primary disk with the new primary.',
        fade: 0,
      },
      {
        text: 'Compare with the RPO of 0: the design breaks it. Select a synchronous standby in a second zone, with `ANY 1` of two standbys, and save the old primary disk before any rewind.',
        fade: 2,
      },
    ],
    result:
      'About 3,750 acknowledged orders are missing on the new primary. They can be recovered from the old primary disk. An RPO of 0 needs synchronous replication.',
  },
  failureModes: [
    {
      title: 'Split brain after a DNS-only failover',
      symptom: 'Orders, payments, or stock changes appear on two databases. Reconciliation fails with key conflicts.',
      signals:
        'Two hosts return `pg_is_in_recovery() = false`. Both have rising `xact_commit`. Later, `ERROR:  duplicate key value violates unique constraint "orders_pkey"` appears during the merge. VPC flow logs show connections to the old IP after the DNS change.',
      fix: 'Fence before promotion. Use a consensus-based failover manager across three zones, such as Patroni with etcd, or a managed service.',
    },
    {
      title: 'Lost acknowledged writes found later',
      symptom: 'Customers have order IDs or receipts that the database does not have.',
      signals:
        'The payment provider has charges with no matching order row. The missing orders are all from the seconds before a failover, or from the split-brain window.',
      fix: 'Before any rewind, copy the diverged rows from the old primary and reconcile them. Use synchronous replication for data that cannot be lost.',
    },
    {
      title: 'Failover flapping',
      symptom: 'The database fails over several times in one hour. Each failover drops connections and can lose writes.',
      signals:
        'The PostgreSQL timeline ID increases at each promotion. Each failover follows a short I/O stall or a GC pause on the primary host, shorter than 20 s.',
      fix: 'Set the detection timeout above the known pause times. Use a majority vote to detect, and a cool-down time between failovers. This stops {{term:failover-flapping|failover flapping}}.',
    },
  ],
  drill: {
    id: '19.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the failover design for a self-managed PostgreSQL 16 primary with two asynchronous replicas on EC2. The design must never allow two primaries. Mark the lines with defects.',
    artifact: {
      title: 'FAILOVER.md, failover.sh outline, dns.tf, failover-policy.json',
      language: 'text',
      lines: [
        '# FAILOVER.md (agent draft)',
        '# Monitor: one EC2 host, pg-monitor, in us-east-1a. It checks the primary every 5 s.',
        '# After 3 failed checks (15 s), pg-monitor runs failover.sh.',
        '',
        '## failover.sh (outline)',
        'export AWS_ACCESS_KEY_ID=$(sed -n 1p /opt/failover/key.txt)',
        'export AWS_SECRET_ACCESS_KEY=$(sed -n 2p /opt/failover/key.txt)',
        '# 1. Pick the replica with the highest pg_last_wal_receive_lsn(), compared with pg_wal_lsn_diff().',
        "# 2. ssh $BEST 'sudo -u postgres pg_ctl promote -D /var/lib/postgresql/16/main'",
        '# 3. aws route53 change-resource-record-sets: point db.internal.example.com to $BEST',
        '# 4. Page on-call: "failover done".',
        '',
        '## dns.tf',
        'resource "aws_route53_record" "db" {',
        '  zone_id = aws_route53_zone.internal.zone_id',
        '  name    = "db.internal.example.com"',
        '  type    = "A"',
        '  ttl     = 60',
        '  records = [aws_instance.pg_primary.private_ip]',
        '  lifecycle { ignore_changes = [records] }  # failover.sh owns this value',
        '}',
        '',
        '## failover-policy.json (attached to IAM user pg-failover)',
        '{ "Version": "2012-10-17", "Statement": [',
        '  { "Effect": "Allow", "Action": ["ec2:*", "route53:*"], "Resource": "*" } ] }',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'Promote, then DNS: the old primary is never fenced',
        why: 'Nothing stops the old primary. If it is alive, pooled connections and cached DNS answers keep writing to it, so two primaries accept orders. A DNS change is not fencing.',
        fix: 'Fence first: stop the old primary instance through the EC2 API, and confirm that it is stopped. Then promote. Better, use Patroni with an etcd leader key and a watchdog.',
      },
      {
        lines: [2, 3],
        title: 'One monitor host in one zone decides alone',
        why: 'A network problem between `us-east-1a` and the primary looks like a primary crash. The monitor promotes a replica while the primary still serves the app hosts. The monitor is also a single point of failure.',
        fix: 'Detect with a majority of voters in three zones, for example a 3-node etcd cluster, so a minority side cannot start a failover.',
      },
      {
        lines: [6, 7, 23, 25],
        title: 'A long-lived plain-text key with full EC2 and Route 53 rights',
        why: 'Anyone who reads `key.txt` on the monitor host gets permanent keys. The policy allows every EC2 and Route 53 action on every resource: terminate any instance, or change any DNS record.',
        fix: 'Use an instance profile role with temporary credentials. Allow only `ec2:StopInstances` on the database instances, and `route53:ChangeResourceRecordSets` on one hosted zone.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: 'The replica with the highest received WAL position has the most data, so promoting it loses the fewest writes. Comparing with `pg_wal_lsn_diff()` handles the LSN format correctly.',
      },
      {
        lines: [20],
        why: '`ignore_changes` stops the next `terraform apply` from setting the record back to the old primary. Without it, a routine apply would undo a failover.',
      },
    ],
    explanation:
      'The detection defect and the fencing defect combine into the split brain of the scenario. A cut link to one monitor starts a failover, and nothing stops the old primary. The credential defect is separate: the failover credential can damage the whole account.',
  },
  retrieval: [
    {
      id: '19.8.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. At 02:14 an automatic failover promoted `pg-b` to primary for the orders database. At 02:20, support reports orders that "disappear and come back". Diagnose and select the first mitigation.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'Commit rate per host, orders database',
                unit: 'commits/s',
                x: ['02:12', '02:13', '02:14', '02:15', '02:16', '02:17', '02:18', '02:19'],
                series: [
                  { label: 'pg-a (old primary)', points: [1480, 1510, 1120, 640, 610, 590, 600, 580] },
                  { label: 'pg-b (promoted 02:14)', points: [0, 0, 420, 880, 900, 910, 905, 920] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'SELECT pg_is_in_recovery() on each host, 02:19',
                language: 'log',
                lines: ['pg-a | f', 'pg-b | f'],
              },
            },
          ],
          prompt: 'What is happening?',
          options: [
            {
              id: 'a',
              text: 'Split brain: both hosts act as primary and accept commits.',
              correct: true,
              why: 'Both hosts report that they are not in recovery, and both commit rates are above zero after 02:14. The old primary never stopped.',
            },
            {
              id: 'b',
              text: 'Replication lag: pg-b is catching up with pg-a.',
              correct: false,
              why: 'A catching-up replica reports `pg_is_in_recovery() = t` and has no client commits. pg-b reports `f`.',
            },
            {
              id: 'c',
              text: 'Failover flapping: the role moves back and forth between the hosts.',
              correct: false,
              why: 'Flapping shows one primary at a time, with alternating commit rates. Here both rates are above zero at the same moments.',
            },
            {
              id: 'd',
              text: 'A metrics bug: pg-a still reports old counters.',
              correct: false,
              why: 'The pg-a rate changes each minute, so it counts new commits. The recovery check confirms that pg-a accepts writes.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'PostgreSQL logs and VPC flow logs',
                language: 'log',
                lines: [
                  '2026-11-30 02:14:07.912 UTC [3121] LOG:  received promote request',
                  '2026-11-30 02:14:07.940 UTC [3121] LOG:  selected new timeline ID: 2',
                  '2026-11-30 02:14:08.101 UTC [3118] LOG:  database system is ready to accept connections',
                  '2 123456789012 eni-0a1b2c3d 10.0.12.41 10.0.1.15 50412 5432 6 18 2240 1796005140 1796005200 ACCEPT OK',
                  '2 123456789012 eni-0a1b2c3d 10.0.13.77 10.0.1.15 41980 5432 6 22 3105 1796005140 1796005200 ACCEPT OK',
                  '# Flow log window 1796005140-1796005200 = 02:19:00-02:20:00 UTC.',
                  '# 10.0.1.15 = pg-a (old primary). db.internal.example.com -> pg-b since 02:14:09 (TTL 60 s).',
                  '# App pools: pg max 40 connections per host, no maximum connection lifetime.',
                ],
              },
            },
          ],
          prompt: 'Why do app hosts still write to pg-a six minutes after the DNS change?',
          options: [
            {
              id: 'a',
              text: 'Their pooled connections to pg-a are still open, and nothing stopped pg-a. The DNS change affects only new connections.',
              correct: true,
              why: 'The flow logs show live traffic from app hosts to the old IP on port 5432. With no maximum lifetime, a pool keeps those connections as long as they work.',
            },
            {
              id: 'b',
              text: 'Route 53 did not propagate the change to the VPC resolver.',
              correct: false,
              why: 'Private hosted zone changes reach the VPC resolver in seconds. The TTL is 60 s, and six minutes have passed. The cause is old connections, not DNS.',
            },
            {
              id: 'c',
              text: 'pg-a promoted itself again after the failover.',
              correct: false,
              why: 'pg-a was never demoted. The logs show one promotion, on pg-b. pg-a stayed on timeline 1 as a primary.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'Both hosts still accept orders. pg-a has about 580 commits per second from pooled connections. pg-b has the new connections.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Fence pg-a now: stop the instance through the EC2 API, or deny port 5432 to it with a network ACL rule. Keep its EBS volume as evidence and as the source of the diverged orders.',
              correct: true,
              why: 'This stops the divergence at once, and the app pools reconnect through DNS to pg-b. The orders on pg-a stay on its volume for reconciliation.',
            },
            {
              id: 'e',
              text: 'Remove the inbound rule for port 5432 from the pg-a security group.',
              correct: false,
              why: 'Security groups track open connections. A removed rule blocks new connections, but the pooled connections stay open and keep writing to pg-a.',
            },
            {
              id: 'b',
              text: 'Restart all app pods so the pools reconnect.',
              correct: false,
              why: 'The restart refills the pools, but pg-a still accepts connections. A pod can resolve a cached or old address and write there again. It does not stop the old primary.',
            },
            {
              id: 'c',
              text: 'Run `pg_rewind` on pg-a to make it a replica of pg-b.',
              correct: false,
              why: 'The rewind discards every order that pg-a accepted after 02:14. Those orders are paid and acknowledged. Copy them out first.',
            },
            {
              id: 'd',
              text: 'Demote pg-b and point DNS back to pg-a.',
              correct: false,
              why: 'This moves the split to the other side. The orders on pg-b would then diverge, and new connections would flip again.',
            },
          ],
        },
      ],
      debrief: [
        'Two hosts with `pg_is_in_recovery() = f` and two commit rates above zero prove a split brain.',
        'Flow logs to the old IP and pools with no maximum lifetime explain why a DNS change did not move the writes.',
        'The first mitigation is fencing the old primary, not restarting clients. Stop the instance or use a network ACL, because a security group change leaves open connections alive. Keep its disk: it holds acknowledged orders.',
        'Follow-up: copy the diverged rows from pg-a, reconcile them with pg-b, then rewind. Change the design to fence before promotion.',
      ],
      explanation:
        'In a split brain, stop the second writer first, and protect its data. Client restarts and rewinds are both wrong as a first step.',
    },
    {
      id: '19.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'At the last sample before a primary failure, the replica `flush_lsn` is 18 MB behind the primary LSN. The WAL rate is 6 MB/s, and the commit rate is 800 per second. Estimate the number of acknowledged commits lost in the failover.',
      unit: 'commits',
      answer: 2400,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Convert the gap to time: 18 MB ÷ 6 MB/s = 3 s.',
        'Multiply by the commit rate: 3 s × 800/s = 2,400 commits.',
        'This is an estimate. The gap can change between the last sample and the failure.',
      ],
      explanation:
        'Lost writes = commit rate × the unsent WAL in seconds. Replay lag does not count, because the replica replays all WAL it received before it accepts writes.',
    },
    {
      id: '19.8.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c', 'e'],
      prompt: 'Put the steps of a safe PostgreSQL failover in order.',
      items: [
        { id: 'a', text: 'Detect the failure by a majority of voters in three zones.' },
        { id: 'b', text: 'Select the replica with the highest received WAL position.' },
        { id: 'c', text: 'Fence the old primary: its lease expires, or the cloud API stops it or cuts its network.' },
        { id: 'd', text: 'Promote the selected replica.' },
        { id: 'e', text: 'Redirect clients to the new primary.' },
        { id: 'f', text: 'Copy out the diverged writes of the old primary, then rejoin it with `pg_rewind`.' },
      ],
      explanation: 'Fence before promote. Save before rewind. Every split-brain incident breaks one of these two rules.',
    },
    {
      id: '19.8.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'A runbook for a manual failover says: "1. Promote the replica. 2. Update the DNS record. 3. Stop the old primary instance." What is the review comment?',
      options: [
        {
          id: 'a',
          text: 'Move step 3 first, and confirm that the old primary is stopped before you promote. Between steps 1 and 3, both nodes can accept writes.',
          correct: true,
          why: 'Fencing after promotion leaves a window with two primaries. Pooled connections write to the old one during that window.',
        },
        {
          id: 'b',
          text: 'Approve. All three steps are present.',
          correct: false,
          why: 'The order matters. Each step is correct, but the order creates a split-brain window.',
        },
        {
          id: 'c',
          text: 'Remove step 3, because DNS already moves the traffic.',
          correct: false,
          why: 'DNS moves only new connections. Without step 3, the old primary keeps accepting writes from pooled connections.',
        },
        {
          id: 'd',
          text: 'Lower the DNS TTL to 5 s, so step 3 is not needed.',
          correct: false,
          why: 'A low TTL does not close open connections. It reduces one cause of stale routing, but it is not fencing.',
        },
      ],
      explanation: 'A failover runbook must fence first. Check the order of steps, not only their presence.',
    },
    {
      id: '19.8.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt:
        'A PostgreSQL primary runs under Patroni with an etcd leader key (TTL 30 s). A network fault cuts the primary off from the etcd majority, but app hosts can still reach it. What happens?',
      options: [
        {
          id: 'a',
          text: 'Patroni cannot renew the key and demotes the primary to read-only. A replica takes the key after it expires and is promoted.',
          correct: true,
          why: 'The leader key is a lease. The primary that loses it stops accepting writes before another node can take the key, so there is no window with two writers.',
        },
        {
          id: 'b',
          text: 'The primary keeps accepting writes, because the app hosts can still reach it.',
          correct: false,
          why: 'Patroni ties the right to write to the lease, not to client reachability. A watchdog reboots the host if Patroni itself hangs.',
        },
        {
          id: 'c',
          text: 'Patroni promotes a replica at once, and the old primary stops when the fault ends.',
          correct: false,
          why: 'A replica cannot take the key until the TTL ends. The old primary demotes itself in that time.',
        },
      ],
      explanation: 'A lease in a consensus store fences by design: no lease, no writes. This is the method to ask for in a failover review.',
    },
  ],
  checklist: [
    'The design states which acknowledged writes a failover can lose, in seconds and in writes, and compares it with the RPO.',
    'The old leader is fenced before or at promotion, by a lease, the cloud API, or a term check, not only by a DNS change.',
    'A majority of voters in three zones decides the failover, with a cool-down time between failovers.',
    'The runbook copies out diverged writes before any `pg_rewind`.',
    'The failover credential is a role with temporary credentials and only the actions it needs, on named resources.',
  ],
  glossary: [
    'failover',
    'split-brain',
    'node-fencing',
    'stonith',
    'patroni',
    'watchdog',
    'timeline-id',
    'pg-rewind',
    'failover-flapping',
  ],
};
