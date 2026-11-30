import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'consensus',
    term: 'Consensus',
    definition:
      'A protocol in which a group of nodes agrees on one ordered log of decisions, while a majority of the nodes is up. Raft and Paxos are consensus protocols.',
    aws: 'Used inside DynamoDB (Multi-Paxos per partition) and Amazon MSK in KRaft mode',
    gcp: 'Used inside Spanner (Paxos)',
  },
  {
    id: 'raft',
    term: 'Raft',
    definition:
      'A consensus protocol with one elected leader per term. The leader appends entries to its log and commits each entry when a majority stores it. etcd, Consul, and Kafka KRaft use it.',
  },
  {
    id: 'raft-term',
    term: 'Term (Raft)',
    definition:
      'A number that increases at each election. A term has at most one leader. A node that sees a higher term steps down, so the term works as a fencing token.',
  },
  {
    id: 'raft-candidate',
    term: 'Candidate (Raft)',
    definition:
      'The role of a node that has started an election. It has increased the term, voted for itself, and asked the other nodes for votes.',
  },
  {
    id: 'leader-election',
    term: 'Leader election',
    definition:
      'The process that selects one leader among nodes. In Raft, a node that hears no heartbeat becomes a candidate and needs votes from a majority to lead.',
  },
  {
    id: 'election-timeout',
    term: 'Election timeout',
    definition:
      'The time a Raft follower waits without a heartbeat before it starts an election. The etcd default is 1,000 ms, and etcd randomizes each wait between 1x and 2x.',
  },
  {
    id: 'vote-request',
    term: 'Vote request',
    definition:
      'The message a Raft candidate sends to ask for a vote in a term. A node grants at most one vote per term, only to a candidate whose log is at least as current as its own.',
  },
  {
    id: 'majority-quorum',
    term: 'Majority quorum',
    definition:
      'More than half of the voting members: floor(n ÷ 2) + 1. A cluster of n nodes survives floor((n − 1) ÷ 2) losses. Two majorities always share a node.',
  },
  {
    id: 'split-vote',
    term: 'Split vote',
    definition:
      'An election in which no candidate gets a majority, for example because two candidates started at the same time. The term times out, and a new election starts.',
  },
  {
    id: 'kraft',
    term: 'KRaft',
    definition:
      'The Raft-based controller quorum that stores Kafka cluster metadata. Kafka 4.0 removed ZooKeeper, so KRaft is the only mode.',
    aws: 'Amazon MSK (KRaft mode)',
  },
  {
    id: 'linearizable-read',
    term: 'Linearizable read',
    definition:
      'A read in a consensus store that returns the latest committed value. The leader confirms with a majority that it is still the leader before it answers.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-6-consensus-cluster',
    title: 'A five-node etcd cluster in three zones',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'job scheduler', sub: 'leader lease', col: 1, row: 0 },
      { id: 'n1', kind: 'datastore', label: 'etcd-1', sub: 'leader, term 7', col: 0, row: 1 },
      { id: 'n2', kind: 'datastore', label: 'etcd-2', col: 0, row: 2 },
      { id: 'n3', kind: 'datastore', label: 'etcd-3', col: 1, row: 1 },
      { id: 'n4', kind: 'datastore', label: 'etcd-4', col: 1, row: 2 },
      { id: 'n5', kind: 'datastore', label: 'etcd-5', col: 2, row: 1 },
    ],
    edges: [
      { id: 'w', from: 'cl', to: 'n1', kind: 'sync', label: 'PUT lease' },
      { id: 'r2', from: 'n1', to: 'n2', kind: 'link' },
      { id: 'r3', from: 'n1', to: 'n3', kind: 'link', label: 'replicate' },
      { id: 'r5', from: 'n3', to: 'n5', kind: 'link' },
    ],
    groups: [
      { id: 'za', label: 'Zone A', col: 0, row: 1, w: 1, h: 2 },
      { id: 'zb', label: 'Zone B', col: 1, row: 1, w: 1, h: 2 },
      { id: 'zc', label: 'Zone C', col: 2, row: 1, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The client sends every write to the leader. The leader appends it and replicates it to the followers.',
        active: ['cl', 'n1', 'w', 'r3'],
        packet: 'w',
      },
      {
        caption: 'The write commits when 3 of 5 nodes store it. The placement is 2-2-1 across three zones.',
        active: ['n1', 'n2', 'n3', 'r2', 'r3', 'za', 'zb'],
        packet: 'r3',
      },
      {
        caption: 'Zone A fails. Three of five nodes remain, which is a majority. They elect a new leader and continue.',
        active: ['n3', 'n4', 'n5', 'zb', 'zc'],
        failed: ['n1', 'n2'],
      },
    ],
  },
  {
    id: 'd19-6-raft-election',
    title: 'A Raft leader election after a leader loss',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'datastore', label: 'node A', sub: 'leader, term 7', col: 1, row: 0 },
      { id: 'b', kind: 'datastore', label: 'node B', sub: 'follower', col: 0, row: 1 },
      { id: 'c', kind: 'datastore', label: 'node C', sub: 'candidate', col: 2, row: 1 },
      { id: 'd', kind: 'datastore', label: 'node D', sub: 'follower', col: 0, row: 2 },
      { id: 'e', kind: 'datastore', label: 'node E', sub: 'follower', col: 2, row: 2 },
    ],
    edges: [
      { id: 'vb', from: 'c', to: 'b', kind: 'async', label: 'vote request' },
      { id: 'vd', from: 'c', to: 'd', kind: 'async' },
      { id: 've', from: 'c', to: 'e', kind: 'async' },
      { id: 'yb', from: 'b', to: 'c', kind: 'reply', label: 'yes', labelSide: 'b' },
      { id: 'ye', from: 'e', to: 'c', kind: 'reply', label: 'yes' },
      { id: 'hb', from: 'c', to: 'd', kind: 'async', label: 'heartbeat', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Leader A fails. The followers stop getting heartbeats. Each follower runs its own random election timeout.',
        active: ['b', 'c', 'd', 'e'],
        failed: ['a'],
      },
      {
        caption: 'The timeout of C fires first. C becomes a candidate, increases the term to 8, and votes for itself.',
        active: ['c'],
        failed: ['a'],
      },
      {
        caption: 'C sends a vote request for term 8 to every other node.',
        active: ['c', 'b', 'd', 'e', 'vb', 'vd', 've'],
        failed: ['a'],
        packet: 'vb',
      },
      {
        caption: 'B and E have not voted in term 8, and the log of C is at least as current as theirs. They vote yes. C has 3 of 5 votes.',
        active: ['c', 'b', 'e', 'yb', 'ye'],
        failed: ['a'],
        packet: 'yb',
      },
      {
        caption: 'C is the leader of term 8. It sends heartbeats, so no other node starts an election. When A returns, it sees term 8 and steps down.',
        active: ['c', 'd', 'hb'],
        packet: 'hb',
      },
    ],
  },
  {
    id: 'd19-6-raft-write',
    title: 'One Raft write in a three-node cluster',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'client', col: 0, row: 0 },
      { id: 'ld', kind: 'datastore', label: 'Leader', sub: 'fsync WAL', col: 1, row: 0 },
      { id: 'f1', kind: 'datastore', label: 'Follower 1', sub: 'fsync WAL', col: 2, row: 0 },
      { id: 'f2', kind: 'datastore', label: 'Follower 2', sub: 'slow disk', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: 'commit at 2 of 3', col: 1, row: 1 },
    ],
    edges: [
      { id: 'put', from: 'cl', to: 'ld', kind: 'sync', label: 'PUT' },
      { id: 'a1', from: 'ld', to: 'f1', kind: 'sync', label: 'append' },
      { id: 'a2', from: 'ld', to: 'f2', kind: 'sync', label: 'append' },
      { id: 'k1', from: 'f1', to: 'ld', kind: 'reply', label: 'ack' },
      { id: 'ok', from: 'ld', to: 'cl', kind: 'reply', label: 'OK' },
    ],
    steps: [
      {
        caption: 'The leader appends the entry to its WAL, calls fsync, and sends the entry to both followers.',
        active: ['cl', 'ld', 'put', 'a1', 'a2'],
        packet: 'a1',
      },
      {
        caption: 'Follower 1 calls fsync and acknowledges. The leader plus follower 1 is 2 of 3, a majority, so the entry commits.',
        active: ['ld', 'f1', 'k1', 'n'],
        packet: 'k1',
      },
      {
        caption: 'The leader applies the entry and answers the client. Follower 2 is slow, but the majority hides it.',
        active: ['ld', 'cl', 'ok'],
        packet: 'ok',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.6',
  title: 'Consensus and Raft (concept level)',
  minutes: 22,
  objectives: [
    'Order the steps of a Raft leader election. Identify why clusters use odd node counts.',
    'Calculate the node losses a cluster survives, and find a placement where one zone loss stops the cluster.',
    'Predict the effect of a slow disk or a long network delay on elections and write latency.',
  ],
  pretest: [
    {
      id: '19.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'An etcd cluster has 3 members. A team adds a fourth member "for more fault tolerance". How many member losses does the cluster survive now?',
      options: [
        {
          id: 'a',
          text: 'Still one. A majority of 4 is 3, so two losses leave 2 of 4, which is not a majority.',
          correct: true,
          why: 'Tolerance is floor((n − 1) ÷ 2). For 3 it is 1, and for 4 it is also 1. The fourth node adds one more node that can fail.',
        },
        {
          id: 'b',
          text: 'Two, because two nodes remain after two losses.',
          correct: false,
          why: 'Two remaining nodes are exactly half of 4. A majority must be more than half, so the cluster stops.',
        },
        {
          id: 'c',
          text: 'Three, because one node is enough to serve reads.',
          correct: false,
          why: 'A single etcd member without a leader refuses linearizable reads and all writes. Consensus needs a majority.',
        },
      ],
      explanation: 'Even counts add cost and failure points with no extra tolerance. Use 3 or 5 members.',
    },
    {
      id: '19.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A 3-member etcd cluster loses 2 members at the same time. What happens to client writes?',
      options: [
        {
          id: 'a',
          text: 'They fail. The last member cannot get a majority, so no leader exists and nothing commits.',
          correct: true,
          why: 'Commits and elections both need 2 of 3. One member alone cannot elect itself or commit an entry.',
        },
        {
          id: 'b',
          text: 'They succeed on the last member and sync to the others later.',
          correct: false,
          why: 'That would allow two sides of a partition to accept different writes. Consensus refuses writes without a majority to prevent it.',
        },
        {
          id: 'c',
          text: 'They succeed if the last member was the leader.',
          correct: false,
          why: 'A leader that cannot reach a majority cannot commit entries. The etcd leader also steps down after an election timeout with no majority contact.',
        },
      ],
      explanation: 'Consensus chooses consistency in a partition. Without a majority, the cluster stops writes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A job scheduler stores its leader lease in a 3-node etcd cluster. A nightly backup job runs on the same disks as the etcd data.',
    },
    {
      kind: 'p',
      text: 'During the backup, the etcd WAL fsync p99 grows from 4 ms to 400 ms. The cluster changes leader 14 times in 10 minutes. Clients get `etcdserver: request timed out`, and no scheduled job runs for 25 minutes.',
    },
    {
      kind: 'p',
      text: 'You must explain why a slow disk causes elections, and review the cluster size, placement, and timing settings.',
    },
  ],
  segments: [
    {
      id: '19.6.s1',
      heading: 'What consensus gives',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:consensus}}, a group of nodes agrees on one ordered log of decisions while a majority is up. Systems use it for leader election, locks with fencing (lesson 18.6), configuration, and membership.',
        },
        { kind: 'diagram', diagramId: 'd19-6-consensus-cluster', caption: 'Step through a write and a zone loss.' },
        {
          kind: 'list',
          items: [
            '{{term:etcd}} uses {{term:raft|Raft}}. It is the store behind the Kubernetes control plane.',
            'Kafka uses {{term:kraft|KRaft}} for its metadata. Kafka 4.0 removed ZooKeeper, which used a similar protocol.',
            'Consul uses Raft. Managed stores use consensus inside: DynamoDB runs Multi-Paxos per partition, and Spanner uses Paxos.',
          ],
        },
      ],
    },
    {
      id: '19.6.s2',
      heading: 'Roles, terms, and the election',
      blocks: [
        {
          kind: 'p',
          text: 'A Raft node is a follower, a {{term:raft-candidate|candidate}}, or the leader. A {{term:raft-term|term}} is a number that increases at each election, and a term has at most one leader. The leader sends a {{term:heartbeat}} to each follower at a fixed interval.',
        },
        { kind: 'diagram', diagramId: 'd19-6-raft-election', caption: 'Step through a {{term:leader-election|leader election}}.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A follower gets no heartbeat for its random {{term:election-timeout|election timeout}}.',
            'It becomes a candidate, increases the term, and votes for itself.',
            'It sends a {{term:vote-request|vote request}} to all nodes.',
            'Each node votes once per term, only for a candidate whose log is at least as current as its own.',
            'A candidate with a majority becomes leader and sends heartbeats.',
            'A {{term:split-vote|split vote}} times out, and a new term starts.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a node that sees a higher term step down at once?',
          answer:
            'A higher term proves that a newer election happened. The old leader may have been paused or cut off. Stepping down stops two leaders from acting. The term works like a fencing token (lesson 18.6).',
        },
      ],
    },
    {
      id: '19.6.s3',
      heading: 'Majority and odd counts',
      blocks: [
        {
          kind: 'p',
          text: 'A write commits when a {{term:majority-quorum|majority}} stores it. A cluster of n nodes survives floor((n − 1) ÷ 2) losses. A fourth node adds one more node to fail and to wait for, with no extra tolerance.',
        },
        {
          kind: 'table',
          head: ['Nodes', 'Majority', 'Losses survived', 'Placement that survives one zone loss'],
          rows: [
            ['3', '2', '1', '1-1-1 in three zones'],
            ['4', '3', '1', 'None: one zone always holds 2 of 4'],
            ['5', '3', '2', '2-2-1 or 1-2-2 in three zones'],
            ['6', '4', '2', '2-2-2 in three zones'],
            ['7', '4', '3', '3-2-2 in three zones'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not place a cluster in two zones. The zone that holds the majority is a single point of failure: its loss stops the cluster. With an even split, the loss of either zone stops it.',
        },
      ],
    },
    {
      id: '19.6.s4',
      heading: 'Cost and timing limits',
      blocks: [
        {
          kind: 'p',
          text: 'Each write needs the leader fsync, one round trip to a majority, and their fsyncs. More nodes make writes slower, not faster. A {{term:linearizable-read|linearizable read}} must also confirm leadership with a majority before it answers.',
        },
        { kind: 'diagram', diagramId: 'd19-6-raft-write', caption: 'Step through one write.' },
        {
          kind: 'table',
          head: ['etcd setting or target', 'Default or rule', 'Why'],
          rows: [
            ['`--heartbeat-interval`', '100 ms; set near the RTT between members', 'Followers must hear from the leader well before they time out'],
            ['`--election-timeout`', '1,000 ms; at least 10x the RTT', 'A short timeout turns normal delays into elections'],
            ['WAL fsync p99', 'Under 10 ms', 'A leader that cannot fsync in time misses heartbeats'],
            ['`--quota-backend-bytes`', '2 GiB default, 8 GiB suggested maximum', 'A full backend raises an alarm and refuses writes'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a 400 ms fsync on the leader cause elections?',
          answer:
            'The leader sends heartbeats and appends from the same process that waits on the disk. When fsync stalls, heartbeats leave late, and followers reach the election timeout. A new leader on the same slow disks repeats the cycle, so leadership changes again and again.',
        },
      ],
    },
  ],
  worked: {
    title: 'Order the events after a zone loss in a 2-2-1 cluster',
    problem: [
      {
        kind: 'p',
        text: 'A 5-node etcd cluster runs with placement 2-2-1 across three zones, with default timing. Zone A holds the leader (term 7) and one follower. Zone A fails. Order the events, and estimate the write pause.',
      },
    ],
    steps: [
      {
        text: 'Count the survivors: 3 of 5 nodes, which is a majority of 5. The cluster can continue.',
        fade: 0,
      },
      {
        text: 'The first survivor to reach its random election timeout becomes a candidate in term 8 and votes for itself.',
        fade: 0,
      },
      {
        text: 'It gets votes from the two other survivors: 3 votes in total, a majority. It becomes the leader of term 8.',
        fade: 1,
      },
      {
        text: 'The new leader sends heartbeats and accepts writes again.',
        fade: 0,
      },
      {
        text: 'Zone A returns. The old leader sees term 8 > 7 and steps down to follower. Its entries that never reached a majority are dropped.',
        fade: 1,
      },
      {
        text: 'Estimate the pause: the election timeout is 1,000 ms, randomized up to 2,000 ms, plus one vote round of a few milliseconds. Writes pause for about 1–2 s.',
        fade: 2,
      },
    ],
    result:
      'The cluster survives the zone loss with a pause of about 1–2 s. With 2-2 placement in two zones, the same failure would stop it until the zone returns.',
  },
  failureModes: [
    {
      title: 'A slow disk gives leader churn',
      symptom: 'Clients see `etcdserver: request timed out`. Kubernetes API calls or lock renewals fail in waves.',
      signals:
        'etcd logs `{"level":"warn","msg":"slow fdatasync","took":"1.328s","expected-duration":"1s"}` and `apply request took too long`. `etcd_disk_wal_fsync_duration_seconds` p99 is above 10 ms. `etcd_server_leader_changes_seen_total` rises.',
      fix: 'Put the etcd data directory on a dedicated low-latency SSD volume. Move backup and log jobs off those disks.',
    },
    {
      title: 'Quorum is lost',
      symptom: 'All reads and writes fail. Leader locks cannot renew, and every scheduler stops.',
      signals:
        '`etcd_server_has_leader` is 0 on every member. Clients log `etcdserver: no leader` or `request timed out`.',
      fix: 'Bring back enough members for a majority. Do not restart all members at the same time, and do not add new members: a membership change needs a quorum. A snapshot restore is the last step.',
    },
    {
      title: 'A cross-region cluster with LAN timeouts',
      symptom: 'Elections happen during normal traffic. Every write is slow.',
      signals:
        'One member runs in each of three regions, with an RTT of 70 ms. The cluster uses default timing. Write p50 is at least 70 ms, and `leader_changes_seen_total` rises a few times each day.',
      fix: 'Run one cluster across zones in one region. If a region spread is a hard requirement, set the heartbeat near the RTT and the election timeout at 10x the RTT or more.',
    },
  ],
  drill: {
    id: '19.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote Terraform for a self-managed etcd cluster that holds the job-scheduler leader lease. The VPC has private subnets in three zones. The cluster must survive one zone loss. Mark the lines with defects.',
    artifact: {
      title: 'infra/etcd.tf',
      language: 'hcl',
      lines: [
        '# var.private_subnets = [us-east-1a, us-east-1b, us-east-1c]',
        'resource "aws_instance" "etcd" {',
        '  count                  = 4',
        '  ami                    = data.aws_ami.al2023.id',
        '  instance_type          = "m6i.large"',
        '  subnet_id              = element(var.private_subnets, count.index % 2)',
        '  vpc_security_group_ids = [aws_security_group.etcd.id]',
        '',
        '  root_block_device {',
        '    volume_type = "gp3"',
        '    volume_size = 100',
        '  }',
        '',
        '  user_data = <<-EOF',
        '    #!/bin/bash',
        "    echo '0 2 * * * root tar czf /var/backups/logs-$(date +\\%F).tgz /var/log' > /etc/cron.d/log-archive",
        '    etcd --name etcd-${count.index} \\',
        '      --data-dir /var/lib/etcd \\',
        '      --listen-peer-urls http://0.0.0.0:2380 \\',
        '      --listen-client-urls http://0.0.0.0:2379 \\',
        '      --advertise-client-urls http://etcd-${count.index}.internal:2379 \\',
        '      --initial-advertise-peer-urls http://etcd-${count.index}.internal:2380 \\',
        '      --initial-cluster etcd-0=http://etcd-0.internal:2380,etcd-1=http://etcd-1.internal:2380,etcd-2=http://etcd-2.internal:2380,etcd-3=http://etcd-3.internal:2380 \\',
        '      --initial-cluster-state new \\',
        '      --heartbeat-interval 100 --election-timeout 1000 \\',
        '      --quota-backend-bytes 8589934592',
        '  EOF',
        '}',
        '',
        'resource "aws_security_group" "etcd" {',
        '  name   = "etcd"',
        '  vpc_id = var.vpc_id',
        '  ingress {',
        '    from_port   = 2379',
        '    to_port     = 2380',
        '    protocol    = "tcp"',
        '    cidr_blocks = ["0.0.0.0/0"]',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [3, 6],
        title: 'Four nodes in two zones: one zone loss stops the cluster',
        why: '`count.index % 2` puts nodes 0 and 2 in `us-east-1a`, and nodes 1 and 3 in `us-east-1b`. A majority of 4 is 3. The loss of either zone leaves 2 of 4, so no leader can be elected.',
        fix: 'Use `count = 3` (or 5) and `element(var.private_subnets, count.index % 3)`, so the placement is 1-1-1 (or 2-2-1). List the same members in `--initial-cluster`.',
      },
      {
        lines: [16, 18],
        title: 'The etcd WAL shares the root disk with a nightly archive job',
        why: 'The data directory is on the root gp3 volume. At 02:00 the log archive reads and writes gigabytes on the same volume. WAL fsync p99 rises far above 10 ms, the leader misses heartbeats, and leadership changes during every run.',
        fix: 'Attach a dedicated EBS volume for `/var/lib/etcd` with provisioned IOPS, and move the archive job to another host or volume. Alert on `etcd_disk_wal_fsync_duration_seconds` p99.',
      },
      {
        lines: [19, 20, 21, 22, 37],
        title: 'Peer and client ports open to every address, with no TLS',
        why: 'Any host that can route to the subnets, through peering, VPN, or a compromised pod, can read and change every key. It can delete the scheduler lease or take it. The client and peer URLs are plain HTTP, so nothing authenticates the clients or the peers.',
        fix: 'Allow 2380 only from the etcd security group itself, and 2379 only from the scheduler security group. Add `--cert-file`, `--key-file`, `--client-cert-auth`, and the `--peer-*` TLS flags with `https://` URLs.',
      },
    ],
    decoys: [
      {
        lines: [25],
        why: 'The defaults fit one region: the RTT between zones is about 1 ms, so 1,000 ms is far above 10x the RTT. etcd also requires the election timeout to be at least 5x the heartbeat, which holds.',
      },
      {
        lines: [26],
        why: '8,589,934,592 bytes is 8 GiB, the suggested maximum backend quota. It is correct for a lease store.',
      },
    ],
    explanation:
      'The placement defect and the disk defect interact. The disk makes elections frequent, and the placement means a zone loss leaves no majority to hold one. The open ports let anyone change the lease that the scheduler trusts. The timing flags and the quota look unusual but are correct.',
  },
  retrieval: [
    {
      id: '19.6.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the steps of a Raft leader election in order, starting from a working follower.',
      items: [
        { id: 'a', text: 'The follower gets no heartbeat for its random election timeout.' },
        { id: 'b', text: 'It becomes a candidate, increases the term, and votes for itself.' },
        { id: 'c', text: 'It sends a vote request for the new term to every other node.' },
        { id: 'd', text: 'Each node grants at most one vote in this term, if the candidate log is at least as current as its own.' },
        { id: 'e', text: 'With votes from a majority, the candidate becomes leader and sends heartbeats.' },
      ],
      explanation:
        'The random timeout makes it unlikely that two candidates start at the same moment. If they do, the split vote times out and a new term starts.',
    },
    {
      id: '19.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'c'],
      prompt: 'Which etcd placement keeps a majority when any one zone fails?',
      options: [
        {
          id: 'a',
          text: '5 nodes as 2-2-1 across three zones.',
          correct: true,
          why: 'The worst loss is 2 nodes, which leaves 3 of 5. Three is a majority of 5.',
        },
        {
          id: 'b',
          text: '4 nodes as 2-2 across two zones.',
          correct: false,
          why: 'Either zone loss leaves 2 of 4. A majority of 4 is 3, so the cluster stops.',
        },
        {
          id: 'c',
          text: '5 nodes as 3-2 across two zones.',
          correct: false,
          why: 'The loss of the zone with 3 nodes leaves 2 of 5, which is not a majority.',
        },
        {
          id: 'd',
          text: '6 nodes as 4-1-1 across three zones.',
          correct: false,
          why: 'The loss of the zone with 4 nodes leaves 2 of 6. A majority of 6 is 4.',
        },
      ],
      explanation: 'No zone may hold half or more of the nodes. Use three zones, and an odd count.',
    },
    {
      id: '19.6.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An etcd cluster in one region uses `--heartbeat-interval 100` and `--election-timeout 1000`. etcd randomizes each follower timeout between 1x and 2x the setting. The leader host fails. Estimate the longest write pause in seconds before a new leader accepts writes.',
      unit: 's',
      answer: 2,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Followers notice the loss only when their election timeout ends: 1,000 to 2,000 ms after the last heartbeat.',
        'The first candidate sends vote requests and gets replies in one round trip, about 1 ms in one region.',
        'The worst case is close to 2 s. Clients with a request timeout below that see errors during the election.',
      ],
      explanation:
        'Detection time dominates the failover of a consensus cluster. A shorter election timeout detects faster, but it turns normal delays into elections.',
    },
    {
      id: '19.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'The p99 of `etcd_disk_wal_fsync_duration_seconds` on all members rises from 4 ms to 400 ms during a nightly job. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Frequent leader changes and request timeouts, because the leader sends heartbeats late while it waits on fsync.',
          correct: true,
          why: 'A stalled leader misses heartbeats, followers reach the election timeout, and the new leader has the same slow disk. `leader_changes_seen_total` climbs.',
        },
        {
          id: 'b',
          text: 'Slower writes only. Elections depend on the network, not on the disk.',
          correct: false,
          why: 'In etcd, the disk wait delays the heartbeats too. Disk latency is a common cause of elections.',
        },
        {
          id: 'c',
          text: 'Data loss, because writes are acknowledged before fsync.',
          correct: false,
          why: 'Raft acknowledges a write only after a majority has persisted it. A slow fsync delays writes but does not lose them.',
        },
      ],
      explanation: 'Consensus is sensitive to the slowest part of the leader path: fsync, network, and CPU pauses.',
    },
    {
      id: '19.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Why do consensus clusters use 3 or 5 nodes instead of 4 or 6?',
      options: [
        {
          id: 'a',
          text: 'An even count adds one node to fail and to wait for, with no gain in tolerated losses.',
          correct: true,
          why: 'Tolerance is floor((n − 1) ÷ 2): 3 and 4 both tolerate 1, and 5 and 6 both tolerate 2. The extra node only adds cost and latency.',
        },
        {
          id: 'b',
          text: 'Raft cannot elect a leader with an even number of nodes.',
          correct: false,
          why: 'Raft works with any count. A majority of 4 is 3, which is possible.',
        },
        {
          id: 'c',
          text: 'More nodes make writes faster, and odd counts are the fastest.',
          correct: false,
          why: 'More nodes make writes slower, because the majority to wait for is larger.',
        },
      ],
      explanation: 'Choose 3 for one-loss tolerance and 5 for two-loss tolerance, spread over three zones.',
    },
  ],
  checklist: [
    'The node count is odd (3 or 5), and the nodes are in three zones.',
    'The placement survives the loss of any one zone with a majority left.',
    'The data directory is on a dedicated low-latency disk with no other heavy job, and fsync p99 is under 10 ms.',
    'The election timeout is at least 10 times the RTT between members, and at least 5 times the heartbeat.',
    'Peer and client ports allow only the cluster and its clients, with TLS and client certificates.',
  ],
  glossary: [
    'consensus',
    'raft',
    'raft-term',
    'raft-candidate',
    'leader-election',
    'election-timeout',
    'vote-request',
    'majority-quorum',
    'split-vote',
    'kraft',
    'linearizable-read',
  ],
};
