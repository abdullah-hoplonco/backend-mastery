import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cap-theorem',
    term: 'CAP theorem',
    definition:
      'During a network partition, a replicated store cannot give both linearizable reads (C) and an answer from every working node (A). Each operation must refuse or wait, or answer with data that can be stale.',
  },
  {
    id: 'pacelc',
    term: 'PACELC',
    definition:
      'An extension of CAP. If there is a Partition, choose Availability or Consistency. Else, in normal operation, choose Latency or Consistency. The normal-case choice affects every request.',
  },
  {
    id: 'cap-availability',
    term: 'Availability (CAP sense)',
    definition:
      'Every request to a node that has not failed gets a non-error answer, even during a partition. It is stricter than an uptime percentage and allows stale answers.',
  },
  {
    id: 'partition-tolerance',
    term: 'Partition tolerance',
    definition:
      'The ability of a system to keep running in some defined way while messages between its nodes are lost. A distributed system cannot opt out of it, because partitions happen.',
  },
  {
    id: 'degraded-mode',
    term: 'Degraded mode',
    definition:
      'A planned, reduced behavior during a fault, such as read-only access or answers with a staleness label. The design states it per operation, with its user-visible effect.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd19-4-cap-partition',
    title: 'A partition forces a choice per operation',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'cUs', kind: 'client', label: 'US user', col: 0, row: 0 },
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'us-east-1', col: 0, row: 1 },
      { id: 'cEu', kind: 'client', label: 'EU user', col: 2, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'Replica', sub: 'eu-west-1', col: 2, row: 1 },
      { id: 'q', kind: 'note', label: 'refuse or stale?', col: 1, row: 2 },
    ],
    edges: [
      { id: 'wUs', from: 'cUs', to: 'pri', kind: 'sync', label: 'reserve' },
      { id: 'wal', from: 'pri', to: 'rep', kind: 'link', label: 'WAL' },
      { id: 'wEu', from: 'cEu', to: 'pri', kind: 'sync', label: 'reserve' },
      { id: 'rEu', from: 'cEu', to: 'rep', kind: 'sync', label: 'browse' },
    ],
    groups: [
      { id: 'gUs', label: 'us-east-1', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gEu', label: 'eu-west-1', col: 2, row: 0, w: 1, h: 2 },
    ],
    steps: [
      {
        caption: 'Normal operation: all reservations go to the primary, and the EU replica follows through the WAL stream.',
        active: ['cUs', 'pri', 'rep', 'wUs', 'wal'],
        packet: 'wal',
      },
      {
        caption: 'The link between the regions fails. Both sides stay up. The replica stops receiving changes.',
        active: ['pri', 'rep'],
        failed: ['wal'],
      },
      {
        caption: 'An EU reservation cannot reach the primary. The service can wait, or return 503. This is the consistent choice.',
        active: ['cEu', 'wEu', 'q'],
        failed: ['wEu', 'wal'],
        packet: 'wEu',
      },
      {
        caption: 'An EU browse request reads the local replica. It answers, but the seat map gets older each minute. This is the available choice.',
        active: ['cEu', 'rep', 'rEu', 'q'],
        failed: ['wal'],
        packet: 'rEu',
      },
    ],
  },
  {
    id: 'd19-4-partition-decision',
    title: 'Partition behavior for one operation',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'q', kind: 'note', label: 'wrong answer', sub: 'worse than none?', col: 1, row: 0 },
      { id: 'c', kind: 'note', label: 'Consistent', sub: '503 + Retry-After', col: 0, row: 1 },
      { id: 'a', kind: 'note', label: 'Available', sub: 'stale, with bound', col: 2, row: 1 },
      { id: 'c2', kind: 'note', label: 'client retries', sub: 'after the fault', col: 0, row: 2 },
      { id: 'a2', kind: 'note', label: 'label or merge', sub: 'reconcile plan', col: 2, row: 2 },
    ],
    edges: [
      { id: 'y', from: 'q', to: 'c', kind: 'link', label: 'yes' },
      { id: 'n', from: 'q', to: 'a', kind: 'link', label: 'no' },
      { id: 'c3', from: 'c', to: 'c2', kind: 'link' },
      { id: 'a3', from: 'a', to: 'a2', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '19.4',
  title: 'CAP and PACELC',
  minutes: 20,
  objectives: [
    'Select latency or consistency for a requirement in normal operation and in a partition, and state the user-visible effect.',
    'Classify five store settings by their partition behavior and their normal-operation trade-off.',
    'Find a design claim that a store stays consistent and available during a partition.',
  ],
  pretest: [
    {
      id: '19.4.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A design note says: "We choose CA from the CAP theorem, because our cloud network does not partition." What is wrong with this claim?',
      options: [
        {
          id: 'a',
          text: 'Partitions happen in every network, so the system cannot opt out of P. The real choice is what each operation does when a partition happens.',
          correct: true,
          why: 'Links, routers, and zones fail. A design that assumes no partition has no stated behavior when one happens, so its behavior is an accident.',
        },
        {
          id: 'b',
          text: 'Nothing. Inside one cloud region, CA is a valid choice.',
          correct: false,
          why: 'Zones in one region can lose their links too. A node can also be cut off by a full queue or a long GC pause, which looks the same to the other nodes.',
        },
        {
          id: 'c',
          text: 'The note should say CP, because consistency is always better.',
          correct: false,
          why: 'CP is right for some operations and wrong for others. A product browse page that returns 503 during a link fault is often the worse choice.',
        },
      ],
      explanation:
        'CAP is a choice per operation during a partition: refuse or wait, or answer with data that can be stale.',
    },
    {
      id: '19.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'There is no network fault. A team changes all DynamoDB reads from the default to `ConsistentRead: true`. What changes for the reads?',
      options: [
        {
          id: 'a',
          text: 'Each read costs twice the read capacity, latency can rise a little, and the read can fail with HTTP 500 during a network problem.',
          correct: true,
          why: 'A strong read must go to the leader of the partition. It costs 1 RCU per 4 KB instead of 0.5, and it cannot use another copy when the leader is unreachable.',
        },
        {
          id: 'b',
          text: 'Nothing, because without a fault all copies are equal.',
          correct: false,
          why: 'Copies are not equal even without a fault. Replication takes time, so a follower copy can be some milliseconds behind.',
        },
        {
          id: 'c',
          text: 'Reads get faster, because they skip the stale copies.',
          correct: false,
          why: 'Strong reads have fewer copies to choose from, so they are never faster. The cost of consistency in normal operation is latency and price.',
        },
      ],
      explanation: 'This is the "Else" part of PACELC: with no partition, consistency still costs latency and money.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A booking service has a single-leader PostgreSQL primary in `us-east-1` and a replica in `eu-west-1`. The agent design says "EU reads seats from the local replica and queues bookings".',
    },
    {
      kind: 'p',
      text: 'The inter-region link fails for 11 minutes. EU users see free seats that were already sold. When the link returns, 340 queued bookings fail, and each user gets an apology email.',
    },
    {
      kind: 'p',
      text: 'Nobody decided this behavior. You must decide, for each operation, what it does during a partition and in normal operation, and state what the user sees.',
    },
  ],
  segments: [
    {
      id: '19.4.s1',
      heading: 'CAP, stated correctly',
      blocks: [
        {
          kind: 'p',
          text: 'During a {{term:network-partition|network partition}}, a replicated store must choose for each request. It can refuse or wait, which keeps consistency. Or it can answer with data that can be stale or diverge, which keeps availability. This is the {{term:cap-theorem|CAP theorem}}.',
        },
        { kind: 'diagram', diagramId: 'd19-4-cap-partition', caption: 'Step through a partition between two regions.' },
        {
          kind: 'p',
          text: 'In CAP, C means linearizable (lesson 19.3). A means {{term:cap-availability|availability in the CAP sense}}: every working node answers. You do not choose {{term:partition-tolerance|partition tolerance}}, because partitions happen. Most stores make the choice per operation, so the review asks about each operation.',
        },
      ],
    },
    {
      id: '19.4.s2',
      heading: 'PACELC: the normal-case trade-off',
      blocks: [
        {
          kind: 'p',
          text: '{{term:pacelc|PACELC}} adds the normal case. If Partition, choose Availability or Consistency. Else, choose Latency or Consistency. With no partition, a strong read waits for the leader or a quorum, and a synchronous replica adds a round trip.',
        },
        {
          kind: 'table',
          head: ['Question', 'Consistent choice', 'Extra latency it adds'],
          rows: [
            ['P: partition, refuse or answer?', 'Refuse or wait: 503, timeout', 'The whole fault duration for that operation'],
            ['E: read from a copy or the leader?', 'Read the leader or a quorum', 'Up to about 1 ms in one region; a cross-region round trip if the leader is in another region'],
            ['E: commit wait for a replica?', 'Synchronous replica in another zone', 'About 1–2 ms per commit'],
            ['E: commit wait across regions?', 'Synchronous replica in another region', 'About 60–100 ms per commit'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does the "Else" choice often matter more than the partition choice?',
          answer:
            'A partition happens a few times a year. The normal-case cost applies to every request, every day. A 70 ms cross-region wait on each commit changes the latency budget of the whole product.',
        },
      ],
    },
    {
      id: '19.4.s3',
      heading: 'Classify real settings',
      blocks: [
        {
          kind: 'table',
          head: ['Setting', 'Partition behavior', 'Normal-case cost'],
          rows: [
            ['DynamoDB eventual read', 'Answers from any copy, can be stale', 'Lowest latency, 0.5 RCU per 4 KB'],
            ['DynamoDB strong read', 'Can return HTTP 500 during a network problem', '2x read cost, leader only'],
            ['Global tables MREC', 'Each Region reads and writes; conflicts resolve later', 'Local latency'],
            ['Global tables MRSC', 'An isolated Region cannot complete writes', 'Each write waits a cross-Region round trip'],
            ['PostgreSQL, one sync standby', 'Writes stop when the standby is unreachable', 'One round trip per commit'],
            ['Cassandra `ONE` reads and writes', 'Answers while one replica is up, can be stale', 'Fastest replica sets the latency'],
          ],
        },
        {
          kind: 'p',
          text: 'MREC is available and latency-first in both cases. MRSC is consistency-first in both cases. A strong DynamoDB read is consistency-first, but only inside one Region.',
        },
      ],
    },
    {
      id: '19.4.s4',
      heading: 'Write the user-visible effect',
      blocks: [
        {
          kind: 'p',
          text: 'For each operation, write one line that a product owner can read. Examples: "During a partition, this operation fails with 503 and `Retry-After: 30`". Or "it serves data up to 30 s old, with a label". Or "it accepts the request and reconciles later". This line defines the {{term:degraded-mode|degraded mode}}.',
        },
        { kind: 'diagram', diagramId: 'd19-4-partition-decision', caption: 'Ask one question per operation.' },
        {
          kind: 'p',
          text: 'The available path needs a {{term:maximum-staleness|staleness bound}}, and the service must check it. Accept-and-reconcile needs a conflict plan (lesson 19.7) and a compensation step (lesson 13.6). Without them, it only delays the failure, as the 340 queued bookings show.',
        },
        {
          kind: 'ask',
          question: 'Why did the queued EU bookings fail after the link returned?',
          answer:
            'The queue accepted bookings against a stale seat map. When the link returned, the primary had already sold many of those seats, so the replayed bookings failed. The design chose availability for an operation where a wrong answer is worse than no answer.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide partition and normal-case behavior for three booking operations',
    problem: [
      {
        kind: 'p',
        text: 'The booking service has three operations: browse seats, reserve a seat, and view my tickets. The primary is in `us-east-1`, with a replica in `eu-west-1`. Each user has a home Region for ticket reads. Write the decision note.',
      },
    ],
    steps: [
      {
        text: 'State the cost of a wrong answer. Browse: a user sees a sold seat as free, then fails at reserve. Reserve: a double sale and a refund. My tickets: a user misses a ticket that exists.',
        fade: 0,
      },
      {
        text: 'State the cost of no answer. Browse: the user cannot shop for 11 minutes. Reserve: the user retries later. My tickets: the user cannot enter the venue, which is the worst case.',
        fade: 0,
      },
      {
        text: 'Partition choice. Browse answers with data up to 30 s old and a label; after 30 s, it shows "availability unknown". Reserve returns 503 with `Retry-After`. My tickets answers from the home Region.',
        fade: 1,
      },
      {
        text: 'Normal case. Reserve accepts the extra 80 ms of a write to the primary from the EU. Browse uses the local replica for low latency, with a lag check.',
        fade: 0,
      },
      {
        text: 'Write the decision note: for each operation, the partition behavior, the normal-case setting, the staleness bound, and the user-visible effect. Name the rejected option: "queue bookings" fails because seats cannot be reconciled.',
        fade: 2,
      },
    ],
    result:
      'Browse: available with a 30 s bound. Reserve: consistent, 503 during a partition. My tickets: available from the home Region. Each line states what the user sees.',
  },
  failureModes: [
    {
      title: 'A silent fallback changes C to A',
      symptom: 'During a network problem the error rate stays near 0%, but duplicate payouts or double bookings appear the next day.',
      signals:
        'Logs show a spike of `fallback=eventual`, or no log at all. The strong-read error count rises at the same time as the duplicates. Code catches the strong-read error and retries with a weaker read.',
      fix: 'Fail the operation with a retryable error. Allow fallback only for reads with a stated bound, and alert on the fallback count.',
    },
    {
      title: 'A consistent choice stops all writes',
      symptom: 'A cross-region link fault stops every write, in both regions, for the full fault duration.',
      signals:
        'A synchronous standby sits in another region. Commit latency reaches the client timeout, and `pg_stat_activity` shows `SyncRep` waits.',
      fix: 'Use synchronous replication across zones in one region. Use asynchronous replication across regions, and state the data loss it allows (lesson 19.8).',
    },
    {
      title: 'Stale serving with no bound',
      symptom: 'A cut-off replica serves reads for hours. Users see data from the morning, and no alert fires.',
      signals:
        'The lag metric has no data points, because the exporter on the replica cannot reach the monitor. The lag alert uses "above threshold", so missing data never fires it.',
      fix: 'The service checks lag before it reads, treats missing lag data as stale, and stops reads above the bound. Alert on absent lag data as well as high lag.',
    },
  ],
  drill: {
    id: '19.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the payout design and the payout worker helpers. A payout must never be paid twice. Mark the lines with defects.',
    artifact: {
      title: 'payouts/DESIGN.md (excerpt) and payouts/store.ts',
      language: 'ts',
      lines: [
        '// DESIGN.md (agent draft)',
        '// - Table `payouts`: DynamoDB global table in us-east-1 and eu-west-1 (MREC, the default).',
        '// - Global tables give strong consistency and stay available during a Region outage,',
        '//   so the worker in each Region runs payouts on its own.',
        '// - Product catalog: during a partition, serve the local copy up to 5 min stale,',
        '//   with the label "prices may be out of date".',
        '',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ maxAttempts: 3 }));',
        '',
        'export async function isEligible(payoutId: string): Promise<boolean> {',
        "  const key = { TableName: 'payouts', Key: { pk: `PAYOUT#${payoutId}` } };",
        '  let item;',
        '  try {',
        '    item = (await ddb.send(new GetCommand({ ...key, ConsistentRead: true }))).Item;',
        '  } catch {',
        '    item = (await ddb.send(new GetCommand(key))).Item; // fall back so payouts keep flowing',
        '  }',
        "  return item?.status === 'APPROVED' && !item.paidAt;",
        '}',
        '',
        'export async function markPaid(payoutId: string) {',
        '  await ddb.send(new UpdateCommand({',
        "    TableName: 'payouts', Key: { pk: `PAYOUT#${payoutId}` },",
        "    UpdateExpression: 'SET paidAt = :now',",
        "    ExpressionAttributeValues: { ':now': new Date().toISOString() },",
        '  }));',
        '}',
        '',
        '// worker.ts: if (await isEligible(id)) { await bank.transfer(p); await markPaid(id); }',
      ],
    },
    defects: [
      {
        lines: [3, 4],
        title: 'The note claims consistency and availability during a partition',
        why: 'MREC stays available in each Region, but its strong reads cover only local writes. MRSC is consistent, but an isolated Region cannot write. No mode gives both. Two Region workers can each pay the same payout.',
        fix: 'Give payouts one home Region that runs the worker. Or use MRSC and accept that an isolated Region stops payouts.',
      },
      {
        lines: [15, 16],
        title: 'A silent fallback from a strong read to an eventual read',
        why: 'The catch block turns a consistency error into a stale read with no log and no metric. During a network problem, a payout that was just paid can look unpaid, so it is paid again.',
        fix: 'Fail the check with a retryable error, and log and count each strong-read failure. Never fall back for a money decision.',
      },
      {
        lines: [24, 29],
        title: 'Check-then-act with an unconditional write',
        why: 'The worker reads, transfers money, and then writes `paidAt` with no condition. Two workers that read before either write both transfer. The update also succeeds when `paidAt` already exists.',
        fix: "Claim the payout first with `ConditionExpression: 'attribute_not_exists(paidAt) AND #s = :approved'`, and send the bank transfer with the payout ID as its idempotency key.",
      },
    ],
    decoys: [
      {
        lines: [5, 6],
        why: 'The catalog chooses availability with a stated bound and a label. A stale price is a known, accepted effect. This is a correct partition decision.',
      },
      {
        lines: [8],
        why: '`maxAttempts: 3` is the SDK default for the standard retry mode. It retries throttling and 5xx errors with backoff. It does not cause the double payment.',
      },
    ],
    explanation:
      'The three defects compound. The note lets two Regions run payouts, the fallback hides when the read is stale, and the unconditional write lets both workers pay. The catalog line uses the available choice correctly, because a stale price has a bound and a label.',
  },
  retrieval: [
    {
      id: '19.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A wallet service runs in two Regions, with each wallet in a home Region. The link between the Regions fails. A user in the other Region asks to send money to a friend. What should the transfer operation do during the partition? Write your reason as one decision-note line.',
      options: [
        {
          id: 'a',
          text: 'Return 503 with `Retry-After: 30` and the message "transfers are paused". Keep balance reads available from the local copy with a "may be out of date" label.',
          correct: true,
          why: 'A wrong transfer moves money that may not exist, and nobody can merge it safely. No answer costs a short delay. Reads can stay available because their effect is only a label.',
        },
        {
          id: 'b',
          text: 'Accept the transfer in the local Region and reconcile when the link returns.',
          correct: false,
          why: 'This needs a conflict plan for money. Without one, both Regions can spend the same balance, and the reconcile step finds a deficit that nobody can recover.',
        },
        {
          id: 'c',
          text: 'Wait for the link to return, with no timeout, so the transfer completes.',
          correct: false,
          why: 'An unbounded wait ties up connections and threads, and the client times out anyway with an unknown outcome. Refuse fast with a retryable error.',
        },
        {
          id: 'd',
          text: 'Return 503 for every operation, including balance reads, until the link returns.',
          correct: false,
          why: 'This is consistent but needlessly unavailable. A balance read with a label harms nobody, and it reduces support calls during the fault.',
        },
      ],
      explanation:
        'Decide per operation. Refuse operations where a wrong answer causes harm that cannot be merged. Keep operations available where a stale answer with a label is acceptable.',
    },
    {
      id: '19.4.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      prompt: 'Match each store setting to its behavior.',
      pairs: [
        { id: 'a', left: 'DynamoDB global tables MREC', right: 'Each Region writes during a partition; conflicts resolve later' },
        { id: 'b', left: 'DynamoDB global tables MRSC', right: 'An isolated Region cannot complete writes; each write waits a cross-Region round trip' },
        { id: 'c', left: 'DynamoDB `ConsistentRead: true`', right: 'Can return HTTP 500 during a network problem; costs 2x read capacity' },
        { id: 'd', left: 'PostgreSQL with one synchronous standby in another region', right: 'All writes stop when the region link fails' },
        { id: 'e', left: 'Cassandra reads and writes at `ONE`', right: 'Answers while one replica is up; reads can be stale' },
      ],
      explanation:
        'Each setting makes a partition choice and a normal-case choice. Review both: what the user sees during a fault, and what every request pays without one.',
    },
    {
      id: '19.4.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A service reads with `ConsistentRead: true` and, on any error, retries the same read without it. No log line is written in the catch block. During a 20-minute network problem in one Region, what do the dashboards show?',
      options: [
        {
          id: 'a',
          text: 'An error rate near 0%. The stale reads are invisible until their effects appear, such as duplicate actions.',
          correct: true,
          why: 'The fallback hides every strong-read failure. The service looks healthy, while decisions use stale data.',
        },
        {
          id: 'b',
          text: 'A spike of 5xx errors during the 20 minutes.',
          correct: false,
          why: 'The catch block turns each error into a successful eventual read. No 5xx reaches the caller.',
        },
        {
          id: 'c',
          text: 'Higher latency only, with correct data.',
          correct: false,
          why: 'The fallback read can return stale data. Latency may rise a little, but correctness is the real loss.',
        },
      ],
      explanation:
        'A silent fallback changes the CAP choice at run time. Every fallback needs a log line, a metric, and a stated bound, or it must not exist.',
    },
    {
      id: '19.4.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Which design statement must a reviewer block, because no store can deliver it?',
      options: [
        {
          id: 'a',
          text: '"During a partition between the Regions, both Regions accept bookings, and every read returns the latest booking."',
          correct: true,
          why: 'If both sides accept writes, a read on one side cannot see the writes on the other side. The claim asks for both C and A during a partition.',
        },
        {
          id: 'b',
          text: '"During a partition, the isolated Region returns 503 for bookings and serves seat maps up to 30 s old."',
          correct: false,
          why: 'This is a valid choice per operation: consistent for bookings, available with a bound for browsing.',
        },
        {
          id: 'c',
          text: '"In normal operation, bookings pay one cross-Region round trip to the primary."',
          correct: false,
          why: 'This states the normal-case latency cost of the consistent choice. It is correct and useful.',
        },
        {
          id: 'd',
          text: '"During a partition, both Regions accept likes, and the counts merge when the link returns."',
          correct: false,
          why: 'This is a valid available choice for data that can merge, such as a per-Region counter (lesson 19.7).',
        },
      ],
      explanation:
        'Search a design for any operation that claims both "accepts writes on both sides" and "always reads the latest" during a partition.',
    },
    {
      id: '19.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'A read path serves from a replica only while lag is under 30 s. The replica host loses its network for 2 hours, and its lag metric stops reporting. What should the service do?',
      options: [
        {
          id: 'a',
          text: 'Treat missing lag data as stale, and stop reads from that replica.',
          correct: true,
          why: 'No data means the bound cannot be proven. The safe state for a bounded read is "out of bound".',
        },
        {
          id: 'b',
          text: 'Use the last known lag value until new data arrives.',
          correct: false,
          why: 'The last value was small, so the replica would keep serving 2-hour-old data. This is how stale serving with no bound happens.',
        },
        {
          id: 'c',
          text: 'Keep serving, because the alert would fire if lag were high.',
          correct: false,
          why: 'A threshold alert on a metric with no data points does not fire. Add an alert for absent data as well.',
        },
      ],
      explanation: 'A staleness bound is only real if the service can prove it on each read. Missing evidence must count as stale.',
    },
  ],
  checklist: [
    'Each operation states its behavior during a partition and its user-visible effect.',
    'No design claims both consistency and availability for one operation during a partition.',
    'No code falls back from a strong read to a weaker read without a log, a metric, and a stated bound.',
    'No synchronous replica sits across a link that fails often, such as a region link, unless the write stop is accepted.',
    'Missing lag data counts as stale, and an alert fires on absent data.',
  ],
  glossary: ['cap-theorem', 'pacelc', 'cap-availability', 'partition-tolerance', 'degraded-mode'],
};
