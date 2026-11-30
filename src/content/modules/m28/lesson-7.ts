import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'interacting-defects',
    term: 'Interacting defects',
    definition:
      'Two or more defects that each look minor alone, but cause an outage when they run at the same time. A review must trace each pair, not only each defect.',
  },
  {
    id: 'failure-chain',
    term: 'Failure chain',
    definition:
      'The ordered steps from the first defect to the user impact. It shows what each defect does, how the next one makes it worse, and which check misses it.',
  },
  {
    id: 'distractor',
    term: 'Distractor',
    definition:
      'A line in a review artifact that looks risky but is correct. Marking it as a blocker is a false blocker, so a reviewer names it as "no finding" with the reason.',
  },
  {
    id: 'canary-blind-spot',
    term: 'Canary blind spot',
    definition:
      'A failure that a canary cannot see, because its abort metrics do not measure it. Example: a 404 from a stale read, when the canary counts only 5xx and p99.',
  },
  {
    id: 're-review-condition',
    term: 'Re-review condition',
    definition:
      'The evidence that a "change" decision asks for before the next review, such as a replica-backed test and a 404 abort rule. It makes the decision testable.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd28-defect-chain',
    title: 'Two defects, one outage',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'bf', kind: 'process', label: 'Backfill Job', sub: '50,000 rows/batch', col: 0, row: 1 },
      { id: 'pri', kind: 'datastore', label: 'Primary', sub: 'orders-prod', col: 1, row: 1 },
      { id: 'rep', kind: 'datastore', label: 'Read replica', sub: 'lag 40 s', col: 2, row: 1 },
      { id: 'api', kind: 'service', label: 'orders-api', sub: 'v2.4 canary', col: 2, row: 0 },
      { id: 'cli', kind: 'client', label: 'Mobile client', sub: 'POST then GET', col: 3, row: 0 },
    ],
    edges: [
      { id: 'w', from: 'bf', to: 'pri', kind: 'sync', label: 'UPDATE' },
      { id: 'repl', from: 'pri', to: 'rep', kind: 'async', label: 'WAL' },
      { id: 'post', from: 'api', to: 'pri', kind: 'sync', label: 'INSERT' },
      { id: 'get', from: 'api', to: 'rep', kind: 'sync', label: 'SELECT' },
      { id: 'c', from: 'cli', to: 'api', kind: 'sync', label: 'GET /orders/1' },
    ],
    steps: [
      {
        caption: 'The backfill writes 50,000 rows per batch with no pause. The primary makes WAL faster than the replica can replay it.',
        active: ['bf', 'pri', 'w', 'repl'],
        packet: 'w',
      },
      {
        caption: 'Replica lag grows from 0.1 s to 40 s during the canary window.',
        active: ['pri', 'rep', 'repl'],
        failed: ['rep'],
        packet: 'repl',
      },
      {
        caption: 'The client creates an order. The INSERT goes to the primary and commits.',
        active: ['cli', 'api', 'pri', 'post', 'c'],
        packet: 'post',
      },
      {
        caption: 'The client reads the order at once. v2.4 sends the read to the replica, which does not have the row yet.',
        active: ['api', 'rep', 'get'],
        packet: 'get',
      },
      {
        caption: 'The API returns 404. The canary counts only 5xx and p99, so it promotes the release to 100%.',
        active: ['cli', 'api', 'c'],
        failed: ['c'],
      },
    ],
  },
  {
    id: 'd28-decision',
    title: 'Shape of a review decision',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'd', kind: 'note', label: 'Decision', sub: 'change', col: 0, row: 0 },
      { id: 'b', kind: 'note', label: 'Blockers', sub: 'line + scenario', col: 1, row: 0 },
      { id: 'f', kind: 'note', label: 'Fixes', sub: 'one per blocker', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'No finding', sub: 'distractors + why', col: 1, row: 1 },
      { id: 'r', kind: 'note', label: 'Re-review', sub: 'evidence needed', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'd', to: 'b', kind: 'link' },
      { id: 'e2', from: 'b', to: 'f', kind: 'link' },
      { id: 'e3', from: 'b', to: 'n', kind: 'link' },
      { id: 'e4', from: 'f', to: 'r', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '28.7',
  title: 'Review: a replicated service and its deploy plan',
  minutes: 25,
  objectives: [
    'Find two or three interacting defects in a replicated service and its deploy plan, ignore the distractors, and give a decision with evidence.',
    'Explain the failure chain that the interacting defects make together, and why each test and canary check in the plan is blind to it.',
    'Apply the architecture checklist with fading support, and write the findings for four of six items with no prompt.',
  ],
  pretest: [
    {
      id: '28.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler reads from a read replica. Replica lag is 0.1 s at normal load. A client reads an order 50 ms after it creates it. What happens?',
      options: [
        {
          id: 'a',
          text: 'Some reads return 404, because the replica can be behind the commit when the read arrives.',
          correct: true,
          why: 'Any read sooner than the current lag can miss the row. At 0.1 s lag, a read after 50 ms often misses it.',
        },
        {
          id: 'b',
          text: 'All reads succeed, because 0.1 s is small.',
          correct: false,
          why: 'Small lag is still longer than 50 ms. Read-after-write needs the primary or a check of the replay position.',
        },
        {
          id: 'c',
          text: 'The read waits on the replica until the row arrives.',
          correct: false,
          why: 'A replica answers from what it has replayed. It does not wait for rows it does not know about.',
        },
      ],
      explanation: 'Read-your-writes (19.2) needs a routing rule. Low lag makes the defect rare, not absent.',
    },
    {
      id: '28.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An agent report says "integration tests pass" for a service that reads from a replica in production. What do you ask first?',
      options: [
        {
          id: 'a',
          text: 'What did the tests run against: one database, or a primary and a replica with lag?',
          correct: true,
          why: 'A test on one database has no lag, so it cannot see a stale read. The claim is true and irrelevant to this risk.',
        },
        {
          id: 'b',
          text: 'How many tests passed?',
          correct: false,
          why: 'The count says nothing about which risks the tests can see.',
        },
        {
          id: 'c',
          text: 'What is the line coverage?',
          correct: false,
          why: 'Coverage shows which lines ran, not which topology the tests used.',
        },
      ],
      explanation: 'Check each test claim against the production topology: replicas, zones, versions.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` v2.4 runs on EKS in 3 zones. It uses RDS for PostgreSQL Multi-AZ with one read replica. The release adds a `region` column and fills it with a backfill.',
    },
    {
      kind: 'p',
      text: 'The agent report says: "Integration tests pass. Contract tests pass. Canary aborts on 5xx > 1% or p99 > 400 ms." The approval is due today. The release goes to 100% after a 15-minute canary.',
    },
  ],
  segments: [
    {
      id: '28.7.s1',
      heading: 'Fading checklist',
      blocks: [
        {
          kind: 'p',
          text: 'This is the Level 3 stop of the {{term:fading-review|fading review}}. In 17.6 the {{term:architecture-checklist|architecture checklist}} gave a prompt for each item. Here it gives prompts for data and failure only, and you write the other four.',
        },
        {
          kind: 'table',
          head: ['Item', 'Prompt given', 'You write'],
          rows: [
            ['Data', 'yes: read routing, replica lag, backfill', 'finding + artifact line'],
            ['Failure', 'yes: zone loss, failover, canary abort', 'finding + artifact line'],
            ['Security', 'no', 'finding or "no finding" + line'],
            ['Scale', 'no', 'finding or "no finding" + line'],
            ['Cost', 'no', 'finding or "no finding" + line'],
            ['Operations', 'no', 'finding or "no finding" + line'],
          ],
        },
      ],
    },
    {
      id: '28.7.s2',
      heading: 'Interacting defects',
      blocks: [
        {
          kind: 'p',
          text: '{{term:interacting-defects|Interacting defects}} each look minor alone and cause an outage together. Trace the {{term:failure-chain|failure chain}}: what each defect does, what happens when both run at once, and which check misses it.',
        },
        { kind: 'diagram', diagramId: 'd28-defect-chain', caption: 'Step through the chain from the backfill to the 404.' },
        {
          kind: 'ask',
          question: 'Without the backfill, is reading from the replica still a defect?',
          answer:
            'Yes, but a rarer one. At 0.1 s lag, only reads in the first 100 ms miss the row. The backfill raises the lag to 40 s, so almost every read right after a create misses the row. Each defect makes the other one worse.',
        },
      ],
    },
    {
      id: '28.7.s3',
      heading: 'Check the claims about tests',
      blocks: [
        {
          kind: 'p',
          text: 'For each claim "tests pass", ask what the tests ran against. This is the {{term:claim-check|claim check}} from 17.6, applied to test evidence.',
        },
        {
          kind: 'table',
          head: ['Claim', 'Ran against', 'Can see', 'Cannot see'],
          rows: [
            ['Integration tests pass', 'One PostgreSQL 16 container', 'SQL, constraints, races', 'Replica lag, stale reads'],
            ['Contract tests pass', 'Pacts of 9 consumers', 'Response shape', 'A 404 for a row that exists'],
            ['Canary aborts on 5xx and p99', 'Production, 10% of traffic', 'Crashes, slow requests', '404 from stale reads'],
          ],
        },
        {
          kind: 'p',
          text: 'The last row is a {{term:canary-blind-spot|canary blind spot}}. Add to the {{term:abort-criteria|abort criteria}}: a 404-rate abort on read-after-create, and a business metric of orders created against orders read back.',
        },
      ],
    },
    {
      id: '28.7.s4',
      heading: 'Decision with evidence',
      blocks: [
        {
          kind: 'p',
          text: 'Give approve, change, or reject. List the blockers first, each with the artifact line, the failure scenario, and the fix. Name each {{term:distractor|distractor}} as "no finding" with its reason, so that no {{term:false-blocker|false blocker}} slows the team.',
        },
        { kind: 'diagram', diagramId: 'd28-decision', caption: 'A decision the team can act on and verify.' },
        {
          kind: 'p',
          text: 'End with the {{term:re-review-condition|re-review condition}}: the evidence that turns "change" into "approve". It must be something an agent can produce and you can check.',
        },
      ],
    },
  ],
  worked: {
    title: 'Fading review of a smaller release',
    problem: [
      {
        kind: 'p',
        text: 'Review a smaller release: one service, one primary, no replica. It adds a nullable column and runs a backfill Job. Apply the six-item checklist.',
      },
    ],
    steps: [
      { text: 'Data: the migration adds a nullable column with no default, so it is metadata-only. No finding.', fade: 0 },
      {
        text: 'Failure: the backfill has no checkpoint, so a crash restarts from row 1 and repeats hours of writes. Major.',
        fade: 0,
      },
      {
        text: 'Security: the backfill Job uses the `postgres` master user from a Kubernetes Secret. It needs a role with UPDATE on one table only. Major.',
        fade: 1,
      },
      {
        text: 'Scale: batches of 10,000 rows on top of 2,000 writes/s of traffic, with no throttle on lag or CPU. Major.',
        fade: 1,
      },
      { text: 'Cost: no finding. The instance class and storage lines do not change.', fade: 0 },
      { text: 'Operations: no alert or dashboard for backfill progress. Minor.', fade: 0 },
      {
        text: 'Decision: change. Conditions: a checkpoint, a least-privilege role, and a {{term:backfill-throttle|backfill throttle}}. Re-review with a run on a production-volume copy.',
        fade: 2,
      },
    ],
    result:
      'Each item has a finding or "no finding" with a line. The decision names the conditions that turn it into an approval.',
  },
  failureModes: [
    {
      title: 'Stale read after a write under backfill load',
      symptom: 'Users create an order and then see "order not found".',
      signals:
        '`ReplicaLag` rises from 0.1 s to 40 s during the backfill. The `GET /orders/{id}` 404 rate goes from 0.01% to 6% for orders created in the last minute. The 5xx rate stays flat.',
      fix: 'Read from the primary after a write, with a {{term:primary-pin-window|primary pin window}} or a route rule (23.1). Throttle the backfill on replica lag (23.5).',
    },
    {
      title: 'Canary blind to the failure',
      symptom: 'The canary passes, and the impact starts after the 100% step.',
      signals:
        'The canary analysis shows 5xx and p99 inside limits. Support tickets "order not found" begin after the promotion.',
      fix: 'Add a 404-rate abort on read-after-create and a business metric that compares orders created with orders read back.',
    },
    {
      title: 'Test claim with no matching environment',
      symptom: 'A release passes every test and fails on a part of the topology the tests do not have.',
      signals:
        'The test report names one PostgreSQL container. The production topology has a replica.',
      fix: 'Add one integration test with a replica and real lag, or a read-routing test that asserts the writer serves reads after a write.',
    },
  ],
  drill: {
    id: '28.7.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'a'],
    prompt:
      'Review the `orders-api` v2.4 release: design note, Terraform, handler, Kubernetes manifests, rollout plan, and test report. Mark each defect. Leave correct lines unmarked.',
    artifact: {
      title: 'orders-api v2.4 release package (agent)',
      language: 'text',
      lines: [
        '## Design note: orders-api v2.4',
        '- Adds orders.region (nullable text), filled by a backfill Job.',
        '- Single-order reads move to the replica to offload the primary (DB_READ_URL).',
        '- The mobile client calls GET /orders/{id} right after POST /orders to show the receipt.',
        "- Migration 0061: SET lock_timeout = '200ms'; ALTER TABLE orders ADD COLUMN region text; up to 5 retries with backoff.",
        '',
        '# infra/db.tf',
        'resource "aws_db_instance" "orders" {',
        '  identifier              = "orders-prod"',
        '  engine                  = "postgres"',
        '  engine_version          = "16.4"',
        '  instance_class          = "db.r6g.2xlarge"',
        '  multi_az                = true',
        '  backup_retention_period = 14',
        '  storage_encrypted       = true',
        '}',
        'resource "aws_db_instance" "orders_replica" {',
        '  identifier          = "orders-prod-replica-1"',
        '  replicate_source_db = aws_db_instance.orders.identifier',
        '  instance_class      = "db.r6g.2xlarge"',
        '}',
        '',
        '# src/orders/get.ts',
        'export async function getOrder(req: Request, res: Response) {',
        '  const { rows } = await readPool.query( // readPool uses process.env.DB_READ_URL',
        "    'SELECT * FROM orders WHERE id = $1 AND tenant_id = $2', [req.params.id, req.tenant.id]);",
        "  if (rows.length === 0) return res.status(404).json({ type: 'not-found' });",
        '  res.json(rows[0]);',
        '}',
        '',
        '# k8s/orders-api.yaml (excerpt)',
        'spec:',
        '  replicas: 3',
        '  template:',
        '    spec:',
        '      topologySpreadConstraints:',
        '        - maxSkew: 1',
        '          topologyKey: topology.kubernetes.io/zone',
        '          whenUnsatisfiable: DoNotSchedule',
        '          labelSelector: { matchLabels: { app: orders-api } }',
        '---',
        'apiVersion: policy/v1',
        'kind: PodDisruptionBudget',
        'spec: { minAvailable: 2, selector: { matchLabels: { app: orders-api } } }',
        '---',
        'apiVersion: batch/v1',
        'kind: Job',
        'metadata: { name: backfill-order-region-v24 }',
        'spec:',
        '  template:',
        '    spec:',
        '      restartPolicy: OnFailure',
        '      containers:',
        '        - name: backfill',
        '          image: registry.example.com/orders-api:2.4.0',
        '          args: ["backfill-region", "--batch-size=50000", "--sleep-ms=0"]',
        '',
        '## Rollout plan',
        '1. Apply migration 0061. Start the backfill Job.',
        '2. Canary 10% for 15 min. Abort if 5xx rate > 1% or p99 > 400 ms.',
        '3. Promote to 100%.',
        '',
        '## Test report (agent)',
        '- Integration tests: 412 passed (Testcontainers, postgres:16.4, single instance).',
        '- Contract tests: 9 pacts verified (mainBranch + deployedOrReleased).',
      ],
    },
    defects: [
      {
        lines: [3, 4, 25, 64],
        title: 'Read-after-create goes to an asynchronous replica',
        why: 'The client reads the order right after it creates it, and v2.4 sends that read to the replica. Any read inside the replica lag returns 404. The single-instance test database has no lag, so no test can see it.',
        fix: 'Serve reads from the primary for a pin window after a write, or route `GET /orders/{id}` to the writer. Add a test with a lagging replica, or one that asserts the writer serves a read after a write.',
      },
      {
        lines: [56, 59],
        title: 'An unthrottled backfill runs during the canary',
        why: 'Batches of 50,000 rows with no pause make WAL faster than the replica replays it. Lag grows to tens of seconds during the 15-minute canary, which turns the rare stale read into a common one.',
        fix: 'Run the backfill after the release is at 100% and stable. Use batches of about 1,000 rows and pause when replica lag passes 5 s.',
      },
      {
        lines: [60],
        title: 'The canary abort criteria cannot see the failure',
        why: 'A stale read returns 404, not 5xx, and it is fast. The canary passes and promotes the release while users get "order not found".',
        fix: 'Add an abort on the 404 rate of `GET /orders/{id}` for orders created in the last minute. Add a check that compares orders created with orders read back.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'A nullable column with no default is a metadata-only change. `lock_timeout` with retries is the safe form from 23.4.',
      },
      {
        lines: [13],
        why: 'The Multi-AZ standby of an RDS DB instance is synchronous, so a failover does not lose committed writes. It does not serve reads, so it does not cause the stale read.',
      },
      {
        lines: [37, 38],
        why: 'One Pod per zone with `maxSkew: 1` on the zone key is correct for 3 replicas in 3 zones.',
      },
      {
        lines: [44],
        why: '`minAvailable: 2` for 3 replicas lets one Pod go during a node drain and keeps two serving. This is correct.',
      },
    ],
    explanation:
      'Decision: change. The read routing and the unthrottled backfill are blockers; together they make most reads after a create fail during the canary. The canary criteria are a major finding: they let the release reach 100%. Re-review when a replica-backed test and a 404 abort rule exist. The PDB, the spread, the migration, and Multi-AZ are correct.',
  },
  retrieval: [
    {
      id: '28.7.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A release reads from a replica right after a write, runs an unthrottled backfill during the canary, and its canary watches only 5xx and p99. The other items are clean. What is your decision?',
      options: [
        {
          id: 'a',
          text: 'Change: fix the read routing and the backfill as blockers, add a 404 abort as a major item, and re-review with a replica-backed test.',
          correct: true,
          why: 'Each blocker has a clear fix, and the design is otherwise sound. The re-review condition makes the decision testable.',
        },
        {
          id: 'b',
          text: 'Approve: the tests and the canary pass, and a rollback is fast.',
          correct: false,
          why: 'The canary cannot see the failure, so the rollback will not start. Users see missing orders until support tickets arrive.',
        },
        {
          id: 'c',
          text: 'Reject: replicas are unsafe for this service.',
          correct: false,
          why: 'Replicas are fine for reads that accept lag. Only the read-after-write path needs the primary. Reject is for designs with no fix inside their shape.',
        },
        {
          id: 'd',
          text: 'Approve with a note to watch the replica lag during the rollout.',
          correct: false,
          why: 'A note is not a control. Nobody acts on it during a canary that passes its own checks.',
        },
      ],
      explanation:
        'A "change" decision lists blockers with fixes and a re-review condition. It is neither a soft approval nor a rejection of a workable design.',
    },
    {
      id: '28.7.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Rank these findings from the v2.4 review, most severe first.',
      items: [
        { id: 'a', text: 'Read-after-create served from the asynchronous replica.' },
        { id: 'b', text: 'Backfill with 50,000-row batches and no lag throttle during the canary.' },
        { id: 'c', text: 'Canary abort criteria count only 5xx and p99.' },
        { id: 'd', text: 'No dashboard panel for backfill progress.' },
      ],
      explanation:
        'The read routing is the root defect. The backfill multiplies it. The canary gap lets it reach everyone. The dashboard gap slows diagnosis but causes no impact alone.',
    },
    {
      id: '28.7.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Replica lag is 40 s during a backfill. 30% of order reads are for orders created in the last 40 s. The other 70% are for older orders. The handler reads from the replica. About what share of all order reads return 404?',
      options: [
        {
          id: 'a',
          text: 'About 30%: every read of an order younger than the lag misses the row.',
          correct: true,
          why: 'With 40 s of lag, the replica has none of the orders created in the last 40 s. All of those reads fail; older orders are found.',
        },
        {
          id: 'b',
          text: 'Under 1%, because most orders already exist on the replica.',
          correct: false,
          why: 'That holds at 0.1 s lag. At 40 s, every order younger than 40 s is missing.',
        },
        {
          id: 'c',
          text: '100%, because the replica is unusable during lag.',
          correct: false,
          why: 'The replica still serves rows older than the lag. Only recent rows are missing.',
        },
      ],
      explanation:
        'The impact of a stale read equals the share of reads inside the lag window. The backfill made that window 400 times larger.',
    },
    {
      id: '28.7.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      multiple: true,
      prompt:
        'A release adds read routing to a replica. Which canary abort metrics can see a stale-read failure? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The 404 rate of `GET /orders/{id}` for orders created in the last minute.',
          correct: true,
          why: 'A stale read returns 404 for a row that exists. This metric measures exactly that.',
        },
        {
          id: 'b',
          text: 'Orders created compared with orders read back within 5 s, from the business events.',
          correct: true,
          why: 'A gap between the two shows reads that miss new rows, whatever the status code.',
        },
        {
          id: 'c',
          text: 'The 5xx rate.',
          correct: false,
          why: 'A stale read is a normal 404 response, so the 5xx rate stays flat.',
        },
        {
          id: 'd',
          text: 'The p99 latency.',
          correct: false,
          why: 'A replica read is as fast as before, or faster. Latency does not show the missing row.',
        },
      ],
      explanation:
        'Ask for each failure the release can cause: which metric moves? If none moves, the canary has a blind spot.',
    },
    {
      id: '28.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'In a review, you see `minAvailable: 2` on a PodDisruptionBudget for a Deployment with 3 replicas. Nothing else about it looks wrong. What do you write?',
      options: [
        {
          id: 'a',
          text: '"No finding": one Pod can go during a drain, and two keep serving.',
          correct: true,
          why: 'This is a correct setting. Naming it as "no finding" with the reason shows that you checked it.',
        },
        {
          id: 'b',
          text: 'A blocker: drains will hang.',
          correct: false,
          why: 'A drain hangs only when no Pod can go, such as `minAvailable: 3` for 3 replicas. Here one can go. This is a false blocker.',
        },
        {
          id: 'c',
          text: 'Nothing: correct lines need no comment.',
          correct: false,
          why: 'A checklist item with no entry looks unreviewed. "No finding" with a reason is part of the evidence.',
        },
      ],
      explanation:
        'Distractors are part of the review. A false blocker costs the team a day; an unmentioned item costs trust in the review.',
    },
  ],
  checklist: [
    'Each pair of defects that run at the same time is traced as a failure chain, not only each defect alone.',
    'Each "tests pass" claim matches the production topology: replicas, zones, and versions.',
    'The canary abort metrics can see each failure the release can cause, including 4xx from stale reads.',
    'Each checklist item has a finding or "no finding" with an artifact line.',
    'Each distractor is marked "no finding" with its reason, and the review has no false blocker.',
    'The decision ends with a re-review condition that an agent can produce and you can check.',
  ],
  glossary: ['interacting-defects', 'failure-chain', 'distractor', 'canary-blind-spot', 're-review-condition'],
};
