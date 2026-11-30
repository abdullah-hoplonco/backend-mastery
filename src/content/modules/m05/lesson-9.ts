import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'architecture-checklist',
    term: 'Architecture checklist',
    definition:
      'A fixed list of review items that you apply to every design: data, failure, security, scale, cost, and operations. It makes sure that no area is skipped.',
  },
  {
    id: 'single-point-of-failure',
    term: 'Single point of failure (SPOF)',
    definition:
      'A component with no working copy on the path. When it fails, the whole path fails. Examples: one instance, one zone, or one database with no standby.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd05-checklist-design',
    title: 'coupon-api: six checks on one design',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Mobile client', sub: 'coupon push', col: 0, row: 0 },
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: '3 zones', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'coupon-api', sub: '1 pod, zone a', col: 2, row: 0 },
      { id: 'rd', kind: 'cache', label: 'Redis', sub: 'redeem counts', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'RDS Multi-AZ', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'alb', kind: 'sync', label: 'HTTPS' },
      { id: 'e2', from: 'alb', to: 'svc', kind: 'sync', label: 'redeem' },
      { id: 'e3', from: 'svc', to: 'rd', kind: 'sync', label: 'INCR' },
      { id: 'e4', from: 'svc', to: 'db', kind: 'sync', label: 'SQL' },
    ],
    steps: [
      {
        caption: 'Data: where does each piece of state live? Redemption counts live only in Redis, with no persistence and no copy.',
        active: ['svc', 'rd', 'e3'],
        failed: ['rd'],
      },
      {
        caption: 'Failure: what happens when each component fails? One pod in one zone is a single point of failure.',
        active: ['alb', 'svc', 'e2'],
        failed: ['svc'],
      },
      {
        caption: 'Security: which trust boundaries does the request cross? The redeem call takes the user ID from the body, not from the token.',
        active: ['cl', 'alb', 'svc', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Scale: what is the peak rate at each hop? A coupon push to 2 M users makes a spike that one pod cannot carry.',
        active: ['cl', 'alb', 'svc', 'db', 'e1', 'e2', 'e4'],
        packet: 'e1',
      },
      {
        caption: 'Cost: which part costs the most, relative to the others? Debug logs of every request body can cost more than the compute.',
        active: ['svc'],
      },
      {
        caption: 'Operations: can the on-call engineer see a failure and act? No metric counts failed redemptions.',
        active: ['svc', 'rd', 'db'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '05.9',
  title: 'Apply an architecture checklist to a request path',
  minutes: 25,
  objectives: [
    'Apply a six-item checklist (data, failure, security, scale, cost, operations) to a three-component design, and record one finding per item.',
    'Identify a single point of failure on a request path.',
  ],
  pretest: [
    {
      id: '05.9.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A design keeps all user sessions in one Redis node with persistence turned off. There is no other copy. The node restarts after a host failure. What happens?',
      options: [
        {
          id: 'a',
          text: 'Every user is logged out, because all sessions are gone.',
          correct: true,
          why: 'With no persistence and no replica, a restart starts with an empty dataset. The only copy of the sessions was in memory.',
        },
        {
          id: 'b',
          text: 'Nothing, because Redis writes all keys to disk before a restart.',
          correct: false,
          why: 'Redis writes to disk only when RDB snapshots or the append-only file are on. The design turned persistence off.',
        },
        {
          id: 'c',
          text: 'Sessions return after a few seconds from the Redis replica.',
          correct: false,
          why: 'The design has one node and no replica. A replica must exist before the failure to help.',
        },
        {
          id: 'd',
          text: 'Only the sessions written in the last second are lost.',
          correct: false,
          why: 'That is the risk of the append-only file with `appendfsync everysec`. With persistence off, everything is lost.',
        },
      ],
      explanation:
        'For each store, ask what is lost when it restarts. A cache can lose data; the only copy of state cannot.',
    },
    {
      id: '05.9.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A design has an ALB in 3 zones and 2 service pods that both run in zone a. It uses PostgreSQL on RDS Multi-AZ, and a Redis cache with a tested fallback. Which part is a single point of failure?',
      options: [
        {
          id: 'a',
          text: 'The placement of both pods in zone a.',
          correct: true,
          why: 'Two pods are two copies, but one zone failure stops both. The zone is the single point of failure.',
        },
        {
          id: 'b',
          text: 'PostgreSQL.',
          correct: false,
          why: 'Multi-AZ keeps a standby in another zone and fails over to it, usually in 1 to 2 minutes.',
        },
        {
          id: 'c',
          text: 'The Redis cache.',
          correct: false,
          why: 'The fallback is tested, so a Redis failure makes requests slower but does not stop them.',
        },
        {
          id: 'd',
          text: 'The ALB.',
          correct: false,
          why: 'The ALB runs nodes in each enabled zone. AWS replaces failed nodes.',
        },
      ],
      explanation: 'Count copies per failure domain, not only per component. Two copies in one zone fail together.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent sends the design of `coupon-api` one week before a marketing launch. It has three components: the service, Redis, and PostgreSQL. Last month a similar design passed a review that checked the API names and the code style only.',
    },
    {
      kind: 'p',
      text: 'That service lost all coupon redemptions in a Redis restart, and customers used single-use coupons many times. You have 20 minutes for this review. You need a method that covers more than the part of the design that you happen to read first.',
    },
  ],
  segments: [
    {
      id: '05.9.s1',
      heading: 'Six questions for every design',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:architecture-checklist|architecture checklist}} is a fixed list of items that you apply to every design. It does not find defects for you. It makes sure that you look at each area once, also the areas that the agent note does not mention.',
        },
        {
          kind: 'table',
          head: ['Item', 'Question', 'Lessons'],
          rows: [
            ['Data', 'Where does each piece of state live? What is lost when a store restarts or a zone fails?', '05.1, 05.2'],
            ['Failure', 'What happens when each component is slow or down? Is there a single point of failure?', '05.3, 05.5, 05.7'],
            ['Security', 'Which trust boundaries does a request cross? Where are identity and input checked?', '05.4'],
            ['Scale', 'What is the peak rate at each hop, and which part saturates first?', '05.8'],
            ['Cost', 'Which part costs the most, relative to the others? What grows with traffic?', '05.2, 05.8'],
            ['Operations', 'Can the on-call engineer see a failure, find the hop, and roll back?', '05.6'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Before module M16, compare costs by relative size only: which part is largest, and what grows with traffic. M16 adds prices.',
        },
      ],
    },
    {
      id: '05.9.s2',
      heading: 'Walk the path once for each item',
      blocks: [
        {
          kind: 'p',
          text: 'Draw the request path. Then apply each item to each component on the path: three components and six items give 18 checks. A check takes seconds when nothing is wrong, so the full pass fits in a short review.',
        },
        { kind: 'diagram', diagramId: 'd05-checklist-design', caption: 'Step through the six items on the coupon-api design.' },
        {
          kind: 'ask',
          question: 'Why apply the items in a fixed order, and not start with the part that looks most risky?',
          answer:
            'The part that looks risky draws all the attention, and the review stops when time runs out. A fixed order makes the coverage the same every time. The data and security items come early because their defects are the hardest to undo.',
        },
      ],
    },
    {
      id: '05.9.s3',
      heading: 'Data and failure',
      blocks: [
        {
          kind: 'p',
          text: 'For data, list every store and what it holds. Mark which store has the only copy of each piece of state. A cache may lose data; a store with the only copy may not. Uploads on a pod disk, counters in a cache, and sessions in memory are frequent findings.',
        },
        {
          kind: 'p',
          text: 'For failure, take each component and ask: what if it is down, and what if it is slow? A {{term:single-point-of-failure|single point of failure}} is a part with no working copy. Count the copies per zone, because two copies in one zone fail together.',
        },
        {
          kind: 'table',
          head: ['Frequent finding', 'Item', 'Usual fix'],
          rows: [
            ['Counters or sessions only in Redis with no persistence', 'Data', 'Durable store with a unique constraint, or Redis with replication and persistence'],
            ['Files on the pod disk', 'Data', 'Object storage, such as Amazon S3'],
            ['One instance, or all instances in one zone', 'Failure', 'Two or more instances over two or more zones'],
            ['Single-AZ database for a customer-facing path', 'Failure', 'Multi-AZ standby'],
            ['No timeout on a dependency call', 'Failure', 'A timeout inside the budget (05.5)'],
          ],
        },
        {
          kind: 'ask',
          question: 'A Single-AZ database is a single point of failure. Is it always a defect?',
          answer:
            'No. For an internal tool where a few hours of outage are acceptable, a Single-AZ database with tested backups can be correct. The finding is the missing decision. Write down the accepted risk, the recovery time, and who accepted it.',
        },
      ],
    },
    {
      id: '05.9.s4',
      heading: 'Security, scale, cost, and operations',
      blocks: [
        {
          kind: 'p',
          text: 'For security, mark the {{term:trust-boundary|trust boundaries}} on the path, as lesson 05.4 shows. Check that the hop behind each boundary checks identity and input itself. Also check the database role for {{term:least-privilege|least privilege}}.',
        },
        {
          kind: 'table',
          head: ['Item', 'Check', 'Frequent finding'],
          rows: [
            ['Security', 'Identity comes from a verified token; input is validated behind each boundary', 'User ID taken from the body or a plain header'],
            ['Scale', 'A peak rate for each hop, compared with the reference card (05.8)', 'No peak estimate for a launch or a push'],
            ['Cost', 'The largest cost item, and what grows with traffic', 'Full request bodies in a paid log service'],
            ['Operations', 'RED metrics per route, an alert, a trace ID in logs, a rollback path', 'Only CPU and memory metrics'],
          ],
        },
        {
          kind: 'p',
          text: 'Scale and cost use the same numbers. The peak rate tells you which part saturates first. The same rate times the bytes per request tells you which part grows the bill.',
        },
      ],
    },
    {
      id: '05.9.s5',
      heading: 'Record one finding per item',
      blocks: [
        {
          kind: 'p',
          text: 'Write one {{term:finding}} for each item. Use the format of the {{term:defect-report|defect report}} from lesson 00.2: location, impact, fix, and {{term:severity}}. When an item has no defect, write "no finding" and the evidence that you checked.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'review notes, coupon-api (two of six items)',
            language: 'markdown',
            lines: [
              '| Item | Location | Impact | Fix | Severity |',
              '|---|---|---|---|---|',
              '| Data | Redis `coupon:<code>:used` | A Redis restart resets the counts; single-use coupons work again | Insert each redemption in PostgreSQL with a unique key on (code, user) | Blocker |',
              '| Cost | No finding | Checked: 1 pod, 1 small Redis node, shared RDS; logs at info level | - | - |',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Why write "no finding" with evidence instead of leaving the row empty?',
          answer:
            'An empty row does not show if you checked the item or forgot it. The evidence tells the next reader what you looked at. If an incident comes from that area later, the team can see which check missed it.',
        },
      ],
    },
  ],
  worked: {
    title: 'Apply the checklist to coupon-api',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'docs/coupon-api-design.md (agent draft, excerpt)',
          language: 'markdown',
          lines: [
            '- coupon-api: Node.js, 1 pod in zone a, behind the shared ALB.',
            '- Redis: one node, no persistence. `INCR coupon:<code>:used` counts redemptions.',
            '- PostgreSQL on RDS Multi-AZ: coupons and orders.',
            '- `POST /coupons/redeem` body: `{ "code": "SPRING25", "userId": "u_4417" }`.',
            '- Launch: a push notification with the coupon to 2 M users at 09:00.',
            '- Logging: full request and response bodies at debug level, to the paid log service.',
            '- Metrics: CPU and memory of the pod.',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Data: the redemption counts live only in Redis with no persistence. A restart resets them, and single-use coupons work again. Fix: store each redemption in PostgreSQL with a unique key.',
        fade: 0,
      },
      {
        text: 'Failure: one pod in one zone is a single point of failure. A node failure, a zone failure, or a deploy stops all redemptions. Fix: two or more pods over two or more zones.',
        fade: 1,
      },
      {
        text: 'Security: the user ID comes from the request body, so any caller can redeem for another user. Fix: take the user from the verified token.',
        fade: 1,
      },
      {
        text: 'Scale: a push to 2 M users makes a spike of thousands of requests per second. One pod carries about 1,500. Fix: send the push in batches, and scale out before 09:00.',
        fade: 2,
      },
      {
        text: 'Cost: full bodies at debug level for every request make the log volume grow with traffic. It can become the largest cost item. Fix: log at info level, with no bodies.',
        fade: 2,
      },
      {
        text: 'Operations: CPU and memory do not show failed redemptions. Fix: RED metrics per route, and an alert on the error rate of `POST /coupons/redeem`.',
        fade: 1,
      },
      {
        text: 'Rank the findings: data and security are blockers. Failure and scale are major before the launch. Cost and operations are major, and the team can fix them in the launch week.',
        fade: 0,
      },
    ],
    result:
      'Six findings, one per item. Two blockers stop the launch: the counts in a cache with no copy, and the user ID from the body. The other four have owners and dates.',
  },
  failureModes: [
    {
      title: 'State in a cache with no durable copy',
      symptom: 'After a cache restart, single-use coupons work again, or all users are logged out.',
      signals:
        'The ElastiCache event log shows `Cache node 0001 restarted`. `INFO server` shows a small `uptime_in_seconds`, and `INFO keyspace` shows far fewer keys than before.',
      fix: 'Keep the only copy of state in a durable store. Use the cache only for data that the service can load again.',
    },
    {
      title: 'A single point of failure on the path',
      symptom: 'All requests fail for 10 to 30 minutes during a node, zone, or maintenance event.',
      signals:
        'The ALB metric `HealthyHostCount` for the target group drops to 0. All targets were in one zone, or the group had one target. The error rate is 100% and returns in one step.',
      fix: 'Run two or more copies over two or more zones. If the design accepts the risk, write the decision and the recovery time.',
    },
    {
      title: 'A review that checks only the code',
      symptom: 'Incidents come from areas that nobody reviewed: data placement, limits, and missing alerts.',
      signals:
        'The review comments are about names and style. The last postmortems name causes in config, data placement, and capacity, not in the handler code.',
      fix: 'Apply the six items to every design. Record a finding, or "no finding" with evidence, for each item.',
    },
  ],
  drill: {
    id: '05.9.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote this design note for `profile-api`. It has one defect in each of these areas: data, failure, and security. Mark the lines with defects.',
    artifact: {
      title: 'docs/profile-api-design.md (agent draft)',
      language: 'markdown',
      lines: [
        '# profile-api: design note',
        '',
        '## Components',
        '- profile-api: Node.js, 3 pods over 3 zones behind the shared ALB.',
        '- PostgreSQL 16 on RDS: one db.r7g.large instance, Single-AZ, automated backups kept for 7 days.',
        '- Redis (ElastiCache): one node. It caches profiles for 10 minutes.',
        '',
        '## Data',
        '- Profiles live in PostgreSQL. Redis keeps copies only.',
        '- Avatar uploads are written to the pod disk at /var/data/avatars and served from there.',
        '',
        '## Failure',
        '- If Redis is down, profile-api reads from PostgreSQL. A load test showed that PostgreSQL carries the full peak.',
        '- If PostgreSQL is down, profile-api returns 503 with `Retry-After: 30`.',
        '',
        '## Security',
        '- The gateway validates the JWT and forwards it. profile-api verifies it again with cached keys.',
        '- `PUT /profiles/:id` updates the profile with the id from the path.',
        '- The database role has SELECT, INSERT, and UPDATE on the profile tables only.',
        '',
        '## Scale',
        '- Peak: 3 M users × 20 requests / 86,400 s × peak factor 2 ≈ 1,400 requests/s.',
        '- 3 pods × 1 vCPU: about 4,500 requests/s at full CPU.',
        '',
        '## Cost',
        '- The largest item is the database instance. Redis and the pods are small.',
        '',
        '## Operations',
        '- Logs go to CloudWatch with the request ID. Dashboards show RED metrics per route.',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'Data: avatars on the pod disk',
        why: 'The pod disk is lost when the pod restarts or moves. Each of the 3 pods has different files, so a request on another pod gets 404 for an avatar that exists.',
        fix: 'Store avatars in object storage, such as Amazon S3, and serve them through the CDN.',
      },
      {
        lines: [5],
        title: 'Failure: a Single-AZ database on a customer path',
        why: 'The database is the only copy of the profiles, in one zone. An instance or zone failure stops every write and every cache miss until AWS replaces the instance or you restore a backup.',
        fix: 'Use RDS Multi-AZ, which fails over to a standby in another zone in about 1 to 2 minutes.',
      },
      {
        lines: [18],
        title: 'Security: no ownership check on the update',
        why: 'The id comes from the path, and the note does not compare it with the caller from the token. Any logged-in user can change the profile of any other user.',
        fix: 'Take the profile id from the verified token, or return 403 when the path id is not the caller.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'One Redis node is acceptable for a cache. Line 13 says that PostgreSQL carries the full load when Redis is down, and a load test showed it.',
      },
      {
        lines: [23],
        why: 'About 1,500 requests per second per vCPU is inside the reference card, so 3 pods give about 3 times the peak. One zone failure still leaves twice the peak.',
      },
    ],
    explanation:
      'The note looks complete because each section has text. The checklist asks what is lost, what fails alone, and who can change what. Each defect answers one of those questions with the wrong design.',
  },
  retrieval: [
    {
      id: '05.9.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      prompt: 'Match each review finding to the checklist item that finds it.',
      pairs: [
        { id: 'a', left: 'Sessions live only in a Redis node with no persistence.', right: 'Data' },
        { id: 'b', left: 'Both service pods run in one zone.', right: 'Failure' },
        { id: 'c', left: 'The handler takes the account ID from the request body.', right: 'Security' },
        { id: 'd', left: 'The design gives no peak rate for the launch push.', right: 'Scale' },
        { id: 'e', left: 'Every request writes its full body to a paid log service.', right: 'Cost' },
        { id: 'f', left: 'No alert exists for the error rate of the main route.', right: 'Operations' },
      ],
      explanation:
        'Each item asks one question. Data asks what is lost, and failure asks what fails alone. Security asks who can do what, and scale asks what saturates. Cost asks what grows the bill, and operations asks if on-call can see and act.',
    },
    {
      id: '05.9.r2',
      type: 'written',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'Design: `report-api` runs on one EC2 instance in `eu-west-1a`. It calls PostgreSQL on RDS Multi-AZ. The route `/admin/export` has no authentication, because the security group allows only the office address range. Write one finding for the failure item and one for the security item. Give location, impact, fix, and severity.',
      modelAnswer: [
        'Failure, the EC2 instance: one instance in one zone is a single point of failure. An instance or zone failure stops the API until somebody replaces it. Fix: an Auto Scaling group with at least 2 instances over 2 zones behind a load balancer. Severity: major, or blocker for a customer path.',
        'Security, `/admin/export`: a network rule is not an identity check. Any person or malware inside the office range can export data, and no audit log shows who did it. Fix: require authentication and an admin role on the route. Keep the network rule as a second layer. Severity: blocker.',
      ],
      rubric: [
        { id: 'r1', text: 'The failure finding names the single instance in one zone as a single point of failure.' },
        { id: 'r2', text: 'The failure finding gives a fix with two or more instances over two or more zones.' },
        { id: 'r3', text: 'The security finding says that an address range does not identify a user.' },
        { id: 'r4', text: 'The security finding gives a fix with authentication and an admin check on the route.' },
        { id: 'r5', text: 'Each finding has a location, an impact, and a severity.' },
      ],
      passCount: 4,
      explanation:
        'A finding is useful when another engineer can act on it without a question. Location, impact, fix, and severity give that.',
    },
    {
      id: '05.9.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'An internal reporting tool has 20 users. The team accepts an outage of a few hours, but not a loss of more than one day of data. Which database design do you approve?',
      options: [
        {
          id: 'a',
          text: 'RDS Single-AZ with daily automated backups and a tested restore. Record the accepted outage risk in the design.',
          correct: true,
          why: 'The design meets both stated limits at the lowest relative cost. The checklist finding is satisfied by a written decision, not by more copies.',
        },
        {
          id: 'b',
          text: 'RDS Multi-AZ.',
          correct: false,
          why: 'It about doubles the database cost to protect an outage time that the users accept. It is not wrong, but the numbers do not ask for it.',
        },
        {
          id: 'c',
          text: 'A database in each of two regions with replication.',
          correct: false,
          why: 'This adds large cost and operations work for 20 users who accept hours of outage.',
        },
        {
          id: 'd',
          text: 'Single-AZ with no backups, because the data is internal.',
          correct: false,
          why: 'A disk or instance failure then loses all data, which breaks the one-day limit. Internal data still has an owner who needs it.',
        },
      ],
      explanation:
        'The checklist does not ask for the most copies. It asks that each risk is either fixed or accepted in writing, with numbers.',
    },
    {
      id: '05.9.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'A review of a design has the row "Operations: no finding", with nothing else. What is wrong with this row?',
      options: [
        {
          id: 'a',
          text: 'It gives no evidence, so a reader cannot tell if the item was checked or skipped.',
          correct: true,
          why: '"No finding" is a valid result only with the evidence that was checked. An example is "RED metrics per route, alert on 5xx, trace ID in logs".',
        },
        {
          id: 'b',
          text: 'Every item must have a defect, so "no finding" is never correct.',
          correct: false,
          why: 'Clean areas exist. A reviewer who invents a defect for each item makes false blockers.',
        },
        {
          id: 'c',
          text: 'Operations is not a design item, so the row should not exist.',
          correct: false,
          why: 'A design decides the metrics, the alerts, and the rollback path. Missing operations work causes long incidents.',
        },
        {
          id: 'd',
          text: 'Nothing is wrong. A short row saves review time.',
          correct: false,
          why: 'One line of evidence takes seconds and makes the review checkable. Without it, the row has no value.',
        },
      ],
      explanation: 'A finding and a clean result both need evidence. The reader must see what was checked.',
    },
    {
      id: '05.9.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service logs 4 KB of request and response bodies for each request. It gets 500 requests per second, all day. Estimate the log volume per day in GB.',
      unit: 'GB/day',
      answer: 173,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Per second: 500 × 4 KB = 2,000 KB = 2 MB.',
        'Per day: 2 MB × 86,400 s = 172,800 MB.',
        'About 173 GB per day, or about 5 TB per month.',
      ],
      explanation:
        'Log volume grows with traffic and with bytes per request. A few TB per month of logs can be larger than the cost of the service instances that write them.',
    },
  ],
  checklist: [
    'The review covers all six items: data, failure, security, scale, cost, and operations.',
    'Each item has a finding, or "no finding" with the evidence that was checked.',
    'Each finding has a location, an impact, a fix, and a severity.',
    'Each store of state says what is lost when it restarts or its zone fails.',
    'The path has no single point of failure, or the design accepts it in writing with a recovery time.',
    'The design gives a peak rate for each hop, and names the largest cost item.',
  ],
  glossary: ['architecture-checklist', 'single-point-of-failure'],
};
