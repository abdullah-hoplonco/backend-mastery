import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'multi-az-db-instance',
    term: 'Multi-AZ DB instance',
    definition:
      'An RDS deployment with one primary and one standby in a second zone. Storage replicates synchronously. The standby takes no reads. A failover typically takes 60–120 seconds.',
    aws: 'RDS Multi-AZ DB instance deployment',
    gcp: 'Cloud SQL high availability',
    azure: 'Flexible server zone-redundant HA',
  },
  {
    id: 'multi-az-db-cluster',
    term: 'Multi-AZ DB cluster',
    definition:
      'An RDS deployment with one writer and two readable standbys in three zones. A commit waits for at least one standby. A failover is typically under 35 seconds.',
    aws: 'RDS Multi-AZ DB cluster deployment',
  },
  {
    id: 'aurora-cluster-volume',
    term: 'Aurora cluster volume',
    definition:
      'The shared storage of an Aurora cluster: six copies across three zones. A write needs 4 of 6 copies and a read needs 3 of 6. All instances of the cluster use the same volume.',
    aws: 'Aurora cluster volume',
    gcp: 'AlloyDB storage layer',
  },
  {
    id: 'aurora-replica',
    term: 'Aurora Replica',
    definition:
      'A reader instance in an Aurora cluster that reads the shared cluster volume. It is the failover target for the writer, and a failover to it typically takes about 30 seconds.',
    aws: 'Aurora Replica',
    gcp: 'AlloyDB read pool instance',
  },
  {
    id: 'read-replica',
    term: 'Read replica',
    definition:
      'A separate database instance that applies the WAL of the primary asynchronously, for read scale. It can lag by seconds or more. Its promotion is manual and loses the writes in the lag.',
    aws: 'RDS read replica',
    gcp: 'Cloud SQL read replica',
    azure: 'Flexible server read replica',
  },
  {
    id: 'replica-promotion',
    term: 'Replica promotion',
    definition:
      'An action that turns a read replica into a standalone primary. Replication stops for good. The writes that the replica had not applied are lost from the new primary.',
  },
  {
    id: 'cluster-endpoint',
    term: 'Cluster endpoint',
    definition:
      'The DNS name that always points to the current writer of an Aurora cluster or a Multi-AZ DB cluster. After a failover, it points to the new writer.',
    aws: 'Aurora cluster (writer) endpoint',
  },
  {
    id: 'instance-endpoint',
    term: 'Instance endpoint',
    definition:
      'The DNS name of one database instance in a cluster. It keeps pointing to that instance, also when a failover makes the instance a reader.',
    aws: 'Aurora instance endpoint',
  },
  {
    id: 'forced-failover',
    term: 'Forced failover',
    definition:
      'A failover that an operator starts on purpose, for a test or for maintenance. RDS: `reboot-db-instance --force-failover`. Aurora: `failover-db-cluster`.',
  },
  {
    id: 'tcp-user-timeout',
    term: 'TCP user timeout',
    definition:
      'A socket option (`TCP_USER_TIMEOUT` on Linux) that closes a connection when sent data stays unacknowledged for the set time. Without it, Linux retransmits for about 15 minutes.',
  },
  {
    id: 'blue-green-deployment',
    term: 'Blue/Green Deployment (RDS)',
    definition:
      'An RDS feature that keeps a synchronized copy of a database for a change, such as a major upgrade. A switchover moves the endpoints to the copy, typically in under one minute.',
    aws: 'Amazon RDS Blue/Green Deployments',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-3-ha-shapes',
    title: 'Three managed HA shapes across zones',
    cols: 3,
    rows: 5,
    groups: [
      { id: 'za', label: 'AZ a', col: 0, row: 0, w: 1, h: 5 },
      { id: 'zb', label: 'AZ b', col: 1, row: 0, w: 1, h: 5 },
      { id: 'zc', label: 'AZ c', col: 2, row: 0, w: 1, h: 5 },
    ],
    nodes: [
      { id: 'p1', kind: 'datastore', label: 'primary', sub: 'Multi-AZ inst.', col: 0, row: 0 },
      { id: 's1', kind: 'datastore', label: 'standby', sub: 'no reads', col: 1, row: 0 },
      { id: 'w', kind: 'datastore', label: 'writer', sub: 'Multi-AZ cluster', col: 0, row: 1 },
      { id: 'r1', kind: 'datastore', label: 'reader standby', sub: 'readable', col: 1, row: 1 },
      { id: 'r2', kind: 'datastore', label: 'reader standby', sub: 'readable', col: 2, row: 2 },
      { id: 'aw', kind: 'service', label: 'Aurora writer', sub: 'instance', col: 0, row: 3 },
      { id: 'ar', kind: 'service', label: 'Aurora Replica', sub: 'instance', col: 1, row: 3 },
      { id: 'vol', kind: 'datastore', label: 'cluster volume', sub: '6 copies, 3 AZs', col: 1, row: 4 },
    ],
    edges: [
      { id: 'l1', from: 'p1', to: 's1', kind: 'link', label: 'sync' },
      { id: 'l2', from: 'w', to: 'r1', kind: 'link', label: 'semi-sync' },
      { id: 'l3', from: 'w', to: 'r2', kind: 'link', label: 'semi-sync' },
      { id: 'l4', from: 'aw', to: 'vol', kind: 'sync', label: 'quorum 4/6' },
      { id: 'l5', from: 'ar', to: 'vol', kind: 'sync', label: 'reads' },
    ],
    steps: [
      {
        caption: 'Multi-AZ DB instance: every write goes to both zones before the commit returns. The standby takes no reads.',
        active: ['p1', 's1', 'l1'],
      },
      {
        caption: 'Multi-AZ DB cluster: the commit returns when one of the two readers has the WAL. Both readers serve reads.',
        active: ['w', 'r1', 'r2', 'l2', 'l3'],
      },
      {
        caption: 'Aurora: the writer and the replica share one volume with six copies. A write needs four copies to confirm.',
        active: ['aw', 'ar', 'vol', 'l4', 'l5'],
      },
      {
        caption: 'Aurora with no replica: if the writer fails, the volume survives, but Aurora must make a new instance. That takes minutes, not seconds.',
        active: ['aw', 'vol'],
        failed: ['aw'],
      },
    ],
  },
  {
    id: 'd21-3-failover-steps',
    title: 'A Multi-AZ failover from the client side',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'orders API', sub: 'pg pool, max 20', col: 0, row: 0 },
      { id: 'dns', kind: 'external', label: 'endpoint DNS', sub: 'CNAME, short TTL', col: 1, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'primary', sub: 'AZ a', col: 0, row: 1 },
      { id: 'stb', kind: 'datastore', label: 'standby', sub: 'AZ b', col: 1, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'api', to: 'dns', kind: 'sync', label: 'resolve' },
      { id: 'old', from: 'api', to: 'pri', kind: 'sync', label: 'pooled conns' },
      { id: 'new', from: 'api', to: 'stb', kind: 'sync', label: 'new conns' },
      { id: 'rep', from: 'pri', to: 'stb', kind: 'link', label: 'sync repl.' },
    ],
    steps: [
      {
        caption: 'Normal state: the pool holds 20 connections to the primary. Storage replicates to the standby before each commit returns.',
        active: ['api', 'pri', 'stb', 'old', 'rep'],
        packet: 'old',
      },
      {
        caption: 'The primary host stops answering. RDS detects the failure and promotes the standby. This takes 60–120 seconds.',
        active: ['pri', 'stb'],
        failed: ['pri'],
      },
      {
        caption: 'RDS points the endpoint name to the new primary. A new DNS lookup returns the new address after the TTL ends.',
        active: ['api', 'dns', 'q'],
        packet: 'q',
      },
      {
        caption: 'The pooled connections still point to the old host. With no timeout, a query on them waits about 15 minutes for TCP to give up. The pool stays full, and requests fail with acquire timeouts.',
        active: ['api', 'pri', 'old'],
        failed: ['old'],
      },
      {
        caption: 'Only a new connection reaches the new primary. Timeouts and a maximum connection lifetime let the pool make new connections fast.',
        active: ['api', 'stb', 'new'],
        packet: 'new',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.3',
  title: 'Managed relational databases: failover and replicas',
  minutes: 25,
  objectives: [
    'Predict application behavior during a managed failover.',
    'State which acknowledged writes survive a failover of a Multi-AZ DB instance, a Multi-AZ DB cluster, Aurora, and a promoted read replica.',
    'Find the client settings that make a failover outage longer: DNS caching, missing socket or query timeouts, no connection validation, and instance endpoints for writes.',
  ],
  pretest: [
    {
      id: '21.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An RDS Multi-AZ failover completes in 70 seconds. The API uses a `pg` pool with no query timeout, no socket timeout, and no TCP keepalive. The old primary host sends no packets after the failure. When do the API errors stop?',
      options: [
        {
          id: 'a',
          text: 'After about 15 minutes, when TCP gives up on the hung connections.',
          correct: true,
          why: 'A query on a pooled connection waits for a reply that never comes. Linux retransmits for about 15 minutes with `tcp_retries2 = 15`. The pool stays full of hung connections until then.',
        },
        {
          id: 'b',
          text: 'About 70 seconds after the failure, when the failover completes.',
          correct: false,
          why: 'The failover fixes the server side. The client still holds connections to the old host, and nothing in the client closes them.',
        },
        {
          id: 'c',
          text: 'Never, until someone restarts the database.',
          correct: false,
          why: 'TCP gives up after its retransmission limit, so the errors end by themselves. A database restart would cause a second outage.',
        },
      ],
      explanation:
        'The failover time on the AWS page is the server side only. The client settings decide how long the users see errors.',
    },
    {
      id: '21.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team promotes an RDS read replica after the primary fails. At the moment of the failure, `ReplicaLag` was 45 seconds. What happens to the orders that the primary acknowledged in the last 45 seconds?',
      options: [
        {
          id: 'a',
          text: 'They are missing from the new primary.',
          correct: true,
          why: 'A read replica is asynchronous. It had not applied the last 45 seconds of WAL, and promotion stops replication for good.',
        },
        {
          id: 'b',
          text: 'RDS copies them from the old primary during the promotion.',
          correct: false,
          why: 'The promotion does not contact the old primary, which has failed. No step moves the missing WAL.',
        },
        {
          id: 'c',
          text: 'They are kept, because RDS storage is replicated.',
          correct: false,
          why: 'The storage of the old primary is replicated inside its own deployment. The read replica has separate storage, fed by asynchronous replication.',
        },
      ],
      explanation:
        'A read replica is for read scale. Its promotion is a disaster-recovery action with a loss bound equal to the replica lag.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The orders database is RDS for PostgreSQL 16 in a Multi-AZ DB instance deployment. OS maintenance starts a failover at 03:10. The RDS events show `Multi-AZ instance failover started` at 03:10:05 and `Multi-AZ instance failover completed` at 03:11:15.',
    },
    {
      kind: 'p',
      text: 'The API error rate stays at 40% until 03:25. The logs show `Connection terminated unexpectedly` and `timeout exceeded when trying to connect`. The failover took 70 seconds, but the outage took 15 minutes. You must explain the gap and fix the client.',
    },
  ],
  segments: [
    {
      id: '21.3.s1',
      heading: 'Three managed HA shapes',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:multi-az-db-instance|Multi-AZ DB instance}} has one standby in a second zone, with synchronous storage replication. The standby takes no reads. A failover typically takes 60–120 seconds.',
        },
        {
          kind: 'p',
          text: 'A {{term:multi-az-db-cluster|Multi-AZ DB cluster}} has one writer and two readable standbys in three zones. It uses {{term:semi-synchronous-replication|semi-synchronous replication}}: a commit waits for one standby. A failover is typically under 35 seconds.',
        },
        {
          kind: 'p',
          text: 'Aurora keeps six copies of the {{term:aurora-cluster-volume|cluster volume}} in three zones, and a write needs 4 of 6. A failover to an {{term:aurora-replica|Aurora Replica}} typically takes about 30 seconds. With no replica, Aurora must make a new instance. AWS does this on a best-effort basis, and it can take up to about 10 minutes.',
        },
        { kind: 'diagram', diagramId: 'd21-3-ha-shapes', caption: 'Step through the three shapes, and Aurora with no replica.' },
        {
          kind: 'ask',
          question: 'An Aurora cluster has one instance. The design note says "Aurora fails over in 30 seconds". Why is the note wrong?',
          answer:
            'The 30-second number is a failover to an existing replica. With one instance, the volume survives, but there is no running instance to promote. Aurora must create and start a new one, which takes minutes.',
        },
      ],
    },
    {
      id: '21.3.s2',
      heading: 'Which acknowledged writes survive',
      blocks: [
        {
          kind: 'p',
          text: 'Apply the WAL rule from lessons 09.2 and 19.8 to each shape. Ask which copies had the WAL of an {{term:acknowledged-write|acknowledged write}} at the moment of the failure. The table gives the answer for each managed shape.',
        },
        {
          kind: 'table',
          head: ['Shape', 'Replication', 'Acknowledged writes lost', 'Readable standby', 'Typical failover'],
          rows: [
            ['Multi-AZ DB instance', 'Synchronous, storage level', 'None', 'No', '60–120 s'],
            ['Multi-AZ DB cluster', 'Semi-synchronous, WAL', 'None: RDS promotes a standby with the WAL', 'Yes, two', 'Under 35 s'],
            ['Aurora with a replica', 'Quorum 4/6 on a shared volume', 'None', 'Yes', 'About 30 s'],
            ['Aurora, one instance', 'Quorum 4/6 on a shared volume', 'None', 'No', 'Up to about 10 min, best effort'],
            ['Promoted {{term:read-replica|read replica}}', 'Asynchronous', 'All writes in the {{term:replication-lag|replica lag}}', 'Yes', 'Manual'],
          ],
        },
        {
          kind: 'p',
          text: 'Transactions in flight at the failure roll back. A commit whose response was lost has an {{term:unknown-outcome|unknown outcome}}. The client must retry it with an {{term:idempotency-key|idempotency key}}, or it can create a duplicate order.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: '{{term:replica-promotion|Replica promotion}} is not high availability. It is manual, it stops replication for good, and it loses the writes in the lag. Use Multi-AZ for HA, and state the loss bound of any plan that promotes a read replica.',
        },
      ],
    },
    {
      id: '21.3.s3',
      heading: 'The failover as the client sees it',
      blocks: [
        {
          kind: 'p',
          text: 'RDS detects the failure, promotes the standby, and points the endpoint DNS name to it. Aurora endpoints use a {{term:dns-ttl|DNS TTL}} of 5 seconds. New connections work after the client resolves the name again.',
        },
        {
          kind: 'p',
          text: 'Old connections end in one of two ways. If the old host sends a {{term:tcp-reset|reset}}, the client sees `Connection terminated unexpectedly` at once. If the old host sends nothing, a connection with unacknowledged data waits until TCP gives up: about 15 minutes with the Linux default `tcp_retries2 = 15`.',
        },
        { kind: 'diagram', diagramId: 'd21-3-failover-steps', caption: 'Step through the failover from the API side.' },
        {
          kind: 'ask',
          question: 'The new primary is up at 03:11:15. Why does the pool not open new connections to it?',
          answer:
            'The pool opens a new connection only when it has fewer than `max` connections. All 20 pooled connections still exist: they wait for replies from the old host. New requests wait for a free connection and fail with {{term:acquire-timeout|acquire timeouts}}.',
        },
      ],
    },
    {
      id: '21.3.s4',
      heading: 'Client settings that keep the outage short',
      blocks: [
        {
          kind: 'p',
          text: 'Connect by the endpoint name, never by IP. Set a client query timeout and a socket timeout below the request deadline (lesson 18.2). Validate a connection before use, and set a maximum connection lifetime.',
        },
        {
          kind: 'table',
          head: ['Setting', 'Risky default', 'Safe value'],
          rows: [
            ['Write endpoint', 'An IP address or an {{term:instance-endpoint|instance endpoint}}', 'The {{term:cluster-endpoint|cluster (writer) endpoint}}'],
            ['DNS cache in the client', 'Cache with no limit (some runtimes)', 'At most the record TTL'],
            ['Client query timeout (`query_timeout` in `pg`)', 'None', 'Below the request deadline, for example 5 s'],
            ['Server {{term:statement-timeout|statement timeout}}', '0 (no limit)', 'Set per role, for example 5 s'],
            ['TCP keepalive', 'Off; Linux first probe after 7,200 s', 'On, first probe after about 10 s'],
            ['{{term:tcp-user-timeout|TCP user timeout}}', 'None; about 15 min of retransmits', '10–30 s where the driver supports it'],
            ['Maximum connection lifetime', 'No limit', '5–30 min (`maxLifetimeSeconds` in `pg`)'],
          ],
        },
        {
          kind: 'p',
          text: 'For Aurora, send writes to the cluster endpoint. Use the reader endpoint only for reads that accept lag. An {{term:external-pooler|external pooler}} such as RDS Proxy keeps client connections open and moves them to the new writer. AWS states that it cuts failover time by up to 66%.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'After a failover, the new primary has a cold buffer cache, and the app may now cross zones. Expect slower queries for some minutes. Do not treat that as a second incident.',
        },
        {
          kind: 'ask',
          question: 'TCP keepalive is on with a 10-second first probe. Does it end a connection that waits for a query reply from a dead host?',
          answer:
            'No. Keepalive probes run only on idle connections. A connection with unacknowledged data is in retransmission, so only `tcp_retries2` or a TCP user timeout ends it. A client query timeout is the safe control in Node.js.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict the error window of the scenario service',
    problem: [
      {
        kind: 'p',
        text: 'The orders API has a `pg` pool of 20 connections. It has no client query timeout, no socket timeout, and no keepalive. Predict the error window for a Multi-AZ failover. Then predict it with safe settings.',
      },
    ],
    steps: [
      {
        text: 'T0: the primary fails. Detection and promotion take 60–120 seconds. All requests that need the database fail or wait in this time.',
        fade: 0,
      },
      {
        text: 'RDS changes the DNS record. A client that resolves the name again after the TTL gets the new address.',
        fade: 0,
      },
      {
        text: 'Idle pooled connections fail fast if the old host sends a reset. They hang if the old host sends nothing.',
        fade: 0,
      },
      {
        text: 'With no socket or query timeout, a hung connection waits about 15 minutes for TCP to give up. The pool stays full for that time.',
        fade: 1,
      },
      {
        text: 'Requests wait for a free connection and fail with `timeout exceeded when trying to connect`. The error window is about 15 minutes, not 70 seconds.',
        fade: 0,
      },
      {
        text: 'With a 5 s query timeout, connection validation, a maximum lifetime, and a 10 s TCP user timeout, hung connections close fast. Errors end about 20–30 s after the DNS change.',
        fade: 1,
      },
      {
        text: 'List the writes with an unknown outcome: requests that sent `COMMIT` and got no reply. Retry them with their idempotency keys, and check for duplicates.',
        fade: 2,
      },
    ],
    result:
      'The server-side failover is 60–120 seconds in both cases. The client settings change the user-visible outage from about 15 minutes to about 2 minutes.',
  },
  failureModes: [
    {
      title: 'Stale connections after a failover',
      symptom: 'Errors continue for many minutes after RDS reports that the failover is complete.',
      signals:
        'The RDS event `Multi-AZ instance failover completed` at 03:11. Errors stay high until 03:25. The pool logs `timeout exceeded when trying to connect`. `DatabaseConnections` on the new primary stays near zero.',
      fix: 'Set a client query timeout, connection validation, a maximum connection lifetime, TCP keepalive, and a TCP user timeout where the driver supports it.',
    },
    {
      title: 'Writes to a reader',
      symptom: 'After an Aurora failover, every write fails. Reads still work.',
      signals:
        'The logs show `ERROR: cannot execute INSERT in a read-only transaction`. The app config uses an instance endpoint, and that instance is now a reader.',
      fix: 'Use the cluster (writer) endpoint for writes. Use the reader endpoint only for reads that accept lag.',
    },
    {
      title: 'A promoted read replica loses writes',
      symptom: 'After a manual promotion, customers report orders that the system confirmed but cannot find.',
      signals:
        '`ReplicaLag` was 45 s at the promotion. The reconciliation with the payment provider finds orders from the last 45 s missing.',
      fix: 'Use Multi-AZ for HA. Use read replicas for read scale, and state their loss bound in any recovery plan.',
    },
  ],
  drill: {
    id: '21.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent moved the orders database to Aurora PostgreSQL. The requirement: a writer failure must cause at most 1 minute of write errors. Review the Terraform and the pool config. Mark each line that breaks the requirement.',
    artifact: {
      title: 'orders-db/main.tf and orders/db.ts (agent output)',
      language: 'hcl',
      lines: [
        'resource "aws_rds_cluster" "orders" {',
        '  cluster_identifier          = "orders-prod"',
        '  engine                      = "aurora-postgresql"',
        '  engine_version              = "16.4"',
        '  master_username             = "orders_admin"',
        '  manage_master_user_password = true',
        '  db_subnet_group_name        = aws_db_subnet_group.private.name',
        '  vpc_security_group_ids      = [aws_security_group.orders_db.id]',
        '  storage_encrypted           = true',
        '  backup_retention_period     = 7',
        '  deletion_protection         = true',
        '}',
        '',
        'resource "aws_rds_cluster_instance" "orders" {',
        '  count              = 1',
        '  identifier         = "orders-prod-${count.index}"',
        '  cluster_identifier = aws_rds_cluster.orders.id',
        '  instance_class     = "db.r7g.xlarge"',
        '  engine             = aws_rds_cluster.orders.engine',
        '}',
        '',
        'output "orders_db_host" {',
        '  value = aws_rds_cluster_instance.orders[0].endpoint',
        '}',
        'output "reporting_db_host" {',
        '  value = aws_rds_cluster.orders.reader_endpoint',
        '}',
        '',
        '# ---- orders/db.ts ----',
        '// Aurora fails over in about 30 s, which meets the 1-minute target.',
        '// The pg defaults recover after a failover, so no extra timeouts.',
        'export const pool = new Pool({',
        '  host: process.env.ORDERS_DB_HOST, // from output orders_db_host',
        "  database: 'orders',",
        '  max: 20,',
        '  idleTimeoutMillis: 30_000,',
        '  connectionTimeoutMillis: 2_000,',
        '});',
      ],
    },
    defects: [
      {
        lines: [15, 30],
        title: 'One instance only, so a failover must create a new instance',
        why: 'The 30-second failover needs an Aurora Replica to promote. With `count = 1`, a writer failure makes Aurora create a new instance, which can take up to about 10 minutes. The comment on line 30 states a number that this config cannot meet.',
        fix: 'Set `count = 2` or more, and place the instances in different zones. Set `promotion_tier` so that the failover target is known.',
      },
      {
        lines: [23, 33],
        title: 'Writes go through the instance endpoint',
        why: 'The instance endpoint keeps pointing to `orders-prod-0`. After a failover to a replica, that instance becomes a reader, and every write fails with `cannot execute INSERT in a read-only transaction`.',
        fix: 'Output `aws_rds_cluster.orders.endpoint`, the cluster (writer) endpoint, and use it for all writes.',
      },
      {
        lines: [31, 32],
        title: 'No query timeout, socket timeout, or connection lifetime',
        why: 'The `pg` defaults have no client query timeout and no keepalive. Pooled connections to the old writer can hang for about 15 minutes, while the pool stays full.',
        fix: 'Add `query_timeout: 5_000`, `statement_timeout: 5_000`, `keepAlive: true`, and `maxLifetimeSeconds: 600`. Test with `failover-db-cluster` in staging.',
      },
    ],
    decoys: [
      {
        lines: [10, 11],
        why: '`backup_retention_period = 7` and `deletion_protection = true` are correct and do not affect the failover time.',
      },
      {
        lines: [26],
        why: 'The reporting job reads through the reader endpoint. Reports accept some lag, so this is the correct endpoint for them.',
      },
      {
        lines: [37],
        why: 'A 2-second acquire timeout is a good setting. It fails a request fast when the pool is full, instead of letting it wait forever.',
      },
    ],
    explanation:
      'The three defects stack. With one instance, the failover takes minutes. With a replica but the instance endpoint, writes fail after the failover. With both fixed, the missing timeouts still keep hung connections for minutes. Check the HA shape, the endpoint, and the client settings together.',
  },
  retrieval: [
    {
      id: '21.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. You are on call for the orders API, which runs as 8 ECS tasks with a `pg` pool of 20 each. The database is RDS for PostgreSQL, Multi-AZ DB instance. It is 03:17.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'RDS events and API logs',
                language: 'log',
                lines: [
                  '2026-11-30T03:10:05Z orders-prod  Multi-AZ instance failover started.',
                  '2026-11-30T03:11:15Z orders-prod  Multi-AZ instance failover completed.',
                  '2026-11-30T03:12:40.118Z orders-api-7f9c {"level":"error","msg":"db acquire failed","err":"timeout exceeded when trying to connect","pool_total":20,"pool_idle":0,"pool_waiting":214}',
                  '2026-11-30T03:16:02.554Z orders-api-2b1d {"level":"error","msg":"db acquire failed","err":"timeout exceeded when trying to connect","pool_total":20,"pool_idle":0,"pool_waiting":198}',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'orders API error rate',
                unit: '%',
                x: ['03:08', '03:09', '03:10', '03:11', '03:12', '03:13', '03:14', '03:15', '03:16', '03:17'],
                series: [{ label: '5xx share', points: [0.1, 0.1, 35, 61, 62, 62, 61, 62, 62, 61] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'New primary: DatabaseConnections and CPUUtilization',
                unit: 'count / %',
                x: ['03:08', '03:09', '03:10', '03:11', '03:12', '03:13', '03:14', '03:15', '03:16', '03:17'],
                series: [
                  { label: 'DatabaseConnections', points: [null, null, null, 2, 2, 3, 2, 2, 3, 2] },
                  { label: 'CPUUtilization %', points: [null, null, null, 84, 86, 81, 62, 30, 21, 19] },
                ],
              },
            },
          ],
          prompt: 'The failover completed at 03:11:15. Why do errors continue?',
          options: [
            {
              id: 'a',
              text: 'The pools hold hung connections to the old primary. They never open connections to the new one.',
              correct: true,
              why: 'Each pool shows 20 connections and 0 idle, and the new primary has about 2 connections, which are RDS internal sessions. With no query or socket timeout, the old connections wait for TCP to give up.',
            },
            {
              id: 'b',
              text: 'The new primary is overloaded: its CPU was above 80% after the failover.',
              correct: false,
              why: 'This is a false lead. The CPU rise comes from recovery and a cold cache, and it fell to 19% while errors stayed at 61%. With 2 connections, the new primary serves almost no traffic.',
            },
            {
              id: 'c',
              text: 'The failover is not complete yet.',
              correct: false,
              why: 'The RDS event says completed at 03:11:15. The server side is ready.',
            },
            {
              id: 'd',
              text: 'The API caches the old IP address for the DNS TTL.',
              correct: false,
              why: 'A new connection would use a new lookup, and the TTL is short. The pools make no new connections at all, so DNS is not the limit here.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'Without action, the hung connections end when TCP gives up, at about 03:25. About 38% of requests use the Redis cache only, which is why the error rate is not 100%.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Restart the API tasks in a rolling way. New tasks open new connections to the new primary.',
              correct: true,
              why: 'A restart drops the hung sockets at once. A rolling restart keeps some capacity during the change. It ends the impact in a few minutes, before TCP would.',
            },
            {
              id: 'b',
              text: 'Reboot the database instance to reset all connections.',
              correct: false,
              why: 'This is the restart kind of action on the wrong component. A reboot of the healthy new primary causes a second outage, and the API pools still hold connections to the old host.',
            },
            {
              id: 'c',
              text: 'Change the database to a larger instance class because of the CPU peak.',
              correct: false,
              why: 'The CPU is already normal. On Multi-AZ, a class change also causes another failover and a second error window.',
            },
            {
              id: 'd',
              text: 'Wait: TCP closes the connections by itself in about 8 minutes.',
              correct: false,
              why: 'Waiting leaves 61% errors for 8 more minutes when a mitigation exists. Prefer the fast, reversible action that stops the impact.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The rolling restart finishes at 03:21. The error rate is 0.1%. You write the first three timeline lines for the incident record.',
            },
          ],
          prompt: 'Which three timeline lines are correct?',
          options: [
            {
              id: 'a',
              text: '03:10:05 RDS starts a Multi-AZ failover. 03:11:15 the failover completes; the API pools keep hung connections to the old host, 61% errors. 03:17–03:21 rolling restart of the API tasks; errors return to 0.1%.',
              correct: true,
              why: 'Each line has a time, a fact from the evidence, and the effect. It separates the server event from the client cause and records the mitigation.',
            },
            {
              id: 'b',
              text: '03:10 the database fails. 03:11 the new primary is overloaded at 86% CPU. 03:21 the database recovers.',
              correct: false,
              why: 'The cause line follows the false lead, and the last line credits the database for a recovery that the API restart produced.',
            },
            {
              id: 'c',
              text: '03:10 AWS outage. 03:11–03:21 waiting for AWS. 03:21 AWS fixes the issue.',
              correct: false,
              why: 'The failover was a planned, completed event. The long outage was in the client config, which the team owns.',
            },
          ],
        },
      ],
      debrief: [
        'The server-side failover took 70 seconds. The client settings made the outage about 11 minutes.',
        'The key evidence was a full pool with 0 idle connections, and almost no connections on the new primary.',
        'The CPU peak on the new primary was a false lead. It fell while errors stayed flat.',
        'Follow-up: add a query timeout, keepalive, a TCP user timeout, and a maximum lifetime. Test with `reboot-db-instance --force-failover` in staging.',
      ],
      explanation:
        'After a managed failover, check where the client connections are, not only the state of the database. A full pool with no connections to the new primary means hung sockets.',
    },
    {
      id: '21.3.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the events of an unplanned Multi-AZ DB instance failover in order.',
      items: [
        { id: 'a', text: 'The primary host stops answering. Queries in flight get no reply.' },
        { id: 'b', text: 'RDS detects the failure and records the event `Multi-AZ instance failover started`.' },
        { id: 'c', text: 'RDS promotes the standby and points the endpoint DNS name to it.' },
        { id: 'd', text: 'A client DNS lookup of the endpoint name returns the address of the new primary.' },
        { id: 'e', text: 'A new pooled connection to the new primary runs its first query.' },
      ],
      explanation:
        'Each event needs the one before it. The server events (b, c) take 60–120 seconds. The client events (d, e) depend on DNS caching and on how fast the pool closes hung connections. With a query timeout, this takes seconds. With none, it takes about 15 minutes.',
    },
    {
      id: '21.3.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd21-3-ha-shapes',
      prompt: 'Match each deployment to the acknowledged writes that its failover or promotion loses.',
      pairs: [
        { id: 'a', left: 'Multi-AZ DB instance', right: 'None: storage replicates synchronously' },
        { id: 'b', left: 'Multi-AZ DB cluster', right: 'None: RDS promotes a standby that has the acknowledged WAL' },
        { id: 'c', left: 'Aurora with one replica', right: 'None: the shared volume has a 4 of 6 write quorum' },
        { id: 'd', left: 'Promoted read replica', right: 'All writes in the replica lag' },
      ],
      explanation:
        'Three managed HA shapes lose no acknowledged writes. The difference between them is the failover time and the readable standbys. Only the asynchronous read replica loses writes.',
    },
    {
      id: '21.3.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'An RDS for PostgreSQL service needs: no loss of acknowledged writes, failovers under 1 minute, and read capacity in two more zones. It does not need Aurora features. Which shape do you select?',
      options: [
        {
          id: 'a',
          text: 'A Multi-AZ DB cluster.',
          correct: true,
          why: 'It has two readable standbys in two more zones, semi-synchronous commits, and failovers typically under 35 seconds.',
        },
        {
          id: 'b',
          text: 'A Multi-AZ DB instance with two read replicas.',
          correct: false,
          why: 'It gives the reads, but the failover takes 60–120 seconds. That can break the 1-minute target.',
        },
        {
          id: 'c',
          text: 'A Single-AZ instance with a read replica in each other zone, and promotion on failure.',
          correct: false,
          why: 'Promotion is manual and asynchronous. It loses the writes in the lag, which breaks the first requirement.',
        },
        {
          id: 'd',
          text: 'Aurora PostgreSQL with one writer instance.',
          correct: false,
          why: 'With no replica, there is no reader capacity, and a failover can take up to about 10 minutes to make a new instance.',
        },
      ],
      explanation:
        'Read the requirement as three checks: loss, failover time, and readable capacity. Then match each shape to all three.',
    },
    {
      id: '21.3.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt: 'Which of these actions on an RDS Multi-AZ DB instance cause a failover? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'OS maintenance that AWS applies in the maintenance window.',
          correct: true,
          why: 'RDS patches the standby first, then fails over to it, then patches the old primary.',
        },
        {
          id: 'b',
          text: 'A change of the instance class.',
          correct: true,
          why: 'RDS changes the standby first and then fails over. Plan it as a short outage.',
        },
        {
          id: 'c',
          text: 'A reboot with `--force-failover`.',
          correct: true,
          why: 'This is the way to test the failover behavior of the client on purpose.',
        },
        {
          id: 'd',
          text: 'An increase of the allocated storage.',
          correct: false,
          why: 'A storage increase is an online change. It does not fail over, but the next storage change must wait at least 6 hours.',
        },
        {
          id: 'e',
          text: 'A manual snapshot.',
          correct: false,
          why: 'On Multi-AZ, RDS takes the snapshot from the standby. The primary keeps running with no failover.',
        },
      ],
      explanation:
        'Planned changes cause most failovers. Test the client with a {{term:forced-failover|forced failover}} in staging. For a major upgrade, a {{term:blue-green-deployment|Blue/Green switchover}} typically takes under one minute.',
    },
    {
      id: '21.3.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'An Aurora cluster has the instances `db-0` (writer) and `db-1` (replica). The service writes through the instance endpoint of `db-0`. `db-0` fails, and Aurora promotes `db-1`. Then `db-0` comes back. What do the writes do?',
      options: [
        {
          id: 'a',
          text: 'They fail with `cannot execute INSERT in a read-only transaction`.',
          correct: true,
          why: '`db-0` rejoins as a reader. The instance endpoint follows the instance, not the role, so the service now writes to a reader.',
        },
        {
          id: 'b',
          text: 'They succeed, because Aurora moves the instance endpoint to the new writer.',
          correct: false,
          why: 'Only the cluster endpoint follows the writer role. An instance endpoint is fixed to one instance.',
        },
        {
          id: 'c',
          text: 'They succeed, because Aurora forwards writes from readers to the writer.',
          correct: false,
          why: 'Aurora PostgreSQL does not forward writes from a reader by default. The reader rejects them.',
        },
      ],
      explanation:
        'Writes belong on the cluster endpoint. An instance endpoint is for a task that must reach one named instance, such as a diagnosis.',
    },
  ],
  checklist: [
    'The design states the HA shape, its typical failover time, and its acknowledged-write loss.',
    'An Aurora cluster has at least one replica in another zone.',
    'Writes use the cluster or writer endpoint, never an instance endpoint or an IP address.',
    'The client has a query timeout, a socket or TCP user timeout, and connection validation, all below the request deadline.',
    'Retried writes after a failover carry idempotency keys.',
    'The team tests the client with a forced failover in staging.',
  ],
  glossary: [
    'multi-az-db-instance',
    'multi-az-db-cluster',
    'aurora-cluster-volume',
    'aurora-replica',
    'read-replica',
    'replica-promotion',
    'cluster-endpoint',
    'instance-endpoint',
    'forced-failover',
    'tcp-user-timeout',
    'blue-green-deployment',
  ],
};
