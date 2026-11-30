import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'microservice',
    term: 'Microservice',
    definition:
      'A service that one team owns, deploys, and scales on its own. It owns one business capability and its data, and other services reach it only over the network.',
    aws: 'Often Amazon ECS on AWS Fargate or Amazon EKS',
    gcp: 'Cloud Run, GKE',
    azure: 'Azure Container Apps, AKS',
  },
  {
    id: 'business-capability',
    term: 'Business capability',
    definition:
      'A thing that the business does, such as search, booking, payment, or invoicing. It is a better service boundary than a technical layer, such as validation or database access.',
  },
  {
    id: 'conways-law',
    term: "Conway's law",
    definition:
      'The observation that a system takes the shape of the communication paths of the teams that build it. A service boundary that does not match a team boundary needs constant coordination.',
  },
  {
    id: 'network-hop-cost',
    term: 'Network hop cost',
    definition:
      'What a call costs when it moves from in process to the network. In one Region it adds about 0.5 to 2 ms at p50 and more at p99. It also adds partial failure, timeouts, retries, and serialization.',
  },
  {
    id: 'service-precondition',
    term: 'Service precondition',
    definition:
      'A capability that a team must have before it splits into services. The six are: a service template, a pipeline per service, tracing, an on-call owner, contract tests, and owned data.',
  },
  {
    id: 'service-template',
    term: 'Service template',
    definition:
      'An infrastructure-as-code and pipeline template that creates a new service with its deploy, dashboards, alerts, and runbook. It makes a new service a task of hours, not days.',
  },
  {
    id: 'distributed-monolith',
    term: 'Distributed monolith',
    definition:
      'A set of services that must change and deploy together, often with a shared database and long synchronous chains. It has all the costs of the network and none of the independence of services.',
  },
  {
    id: 'lockstep-deploy',
    term: 'Lockstep deploy',
    definition:
      'A release where several services must deploy together, in one order, because a change in one breaks the others. A rollback of one service then needs a rollback of the others.',
  },
  {
    id: 'service-extraction',
    term: 'Extraction (service)',
    definition:
      'Moving one module out of a monolith into its own service, because of a measured need: separate scaling, a separate release rate, or fault isolation.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-2-conway',
    title: 'Team boundaries and service boundaries',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ta', kind: 'note', label: 'Team A (5)', col: 0, row: 0 },
      { id: 'sa', kind: 'service', label: 'search', sub: 'owned by A', col: 1, row: 0 },
      { id: 'tb', kind: 'note', label: 'Team B (6)', col: 0, row: 1 },
      { id: 'sb', kind: 'service', label: 'bookings', sub: 'owned by B', col: 1, row: 1 },
      { id: 'tc', kind: 'note', label: 'Team C (6)', col: 2, row: 1 },
      { id: 's1', kind: 'service', label: 'validation-svc', col: 3, row: 0 },
      { id: 's2', kind: 'service', label: 'pricing-svc', col: 3, row: 1 },
      { id: 's3', kind: 'service', label: '+ 9 more', col: 3, row: 2 },
      { id: 'n', kind: 'note', label: '1 team', sub: '11 on-call areas', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l-ta', from: 'ta', to: 'sa', kind: 'link', label: 'owns' },
      { id: 'l-tb', from: 'tb', to: 'sb', kind: 'link', label: 'owns' },
      { id: 'l-c1', from: 'tc', to: 's1', kind: 'link' },
      { id: 'l-c2', from: 'tc', to: 's2', kind: 'link' },
      { id: 'l-c3', from: 'tc', to: 's3', kind: 'link' },
    ],
    groups: [
      { id: 'g-left', label: 'one team per service', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-right', label: 'one team, 11 services', col: 2, row: 0, w: 2, h: 3 },
    ],
  },
  {
    id: 'd29-2-hop-cost',
    title: 'One call, in process and over the network',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'mb', kind: 'service', label: 'bookings', sub: 'module', col: 0, row: 0 },
      { id: 'mp', kind: 'service', label: 'pricing', sub: 'module', col: 1, row: 0 },
      { id: 'sb', kind: 'service', label: 'bookings-svc', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'internal LB', col: 1, row: 1 },
      { id: 'sp', kind: 'service', label: 'pricing-svc', col: 2, row: 1 },
      { id: 'n', kind: 'note', label: '+0.5-2 ms p50', sub: 'can time out', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-in', from: 'mb', to: 'mp', kind: 'sync', label: 'function call' },
      { id: 'e-n1', from: 'sb', to: 'lb', kind: 'sync', label: 'HTTP' },
      { id: 'e-n2', from: 'lb', to: 'sp', kind: 'sync', label: 'HTTP' },
    ],
    groups: [{ id: 'g-proc', label: 'one process', col: 0, row: 0, w: 2, h: 1 }],
    steps: [
      {
        caption: 'In process, the call costs microseconds. It cannot time out, and it fails only with the whole process.',
        active: ['mb', 'mp', 'e-in', 'g-proc'],
        packet: 'e-in',
      },
      {
        caption: 'Over the network, the same call adds serialization, a load balancer, and a round trip. That is about 0.5 to 2 ms at p50, and more at p99.',
        active: ['sb', 'lb', 'sp', 'e-n1', 'e-n2', 'n'],
        packet: 'e-n2',
      },
      {
        caption: '`pricing-svc` is slow during a deploy. The call times out, and `bookings-svc` must retry, use a fallback, or fail the request.',
        active: ['sb', 'lb', 'sp', 'e-n2'],
        failed: ['e-n2', 'sp'],
      },
    ],
  },
  {
    id: 'd29-2-preconditions',
    title: 'Six gates before a split',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'g1', kind: 'note', label: '1 template', sub: 'service < 1 day', col: 0, row: 0 },
      { id: 'g2', kind: 'note', label: '2 pipelines', sub: 'canary, rollback', col: 1, row: 0 },
      { id: 'g3', kind: 'note', label: '3 tracing', sub: 'IDs, dashboards', col: 2, row: 0 },
      { id: 'g4', kind: 'note', label: '4 on-call', sub: 'owner per service', col: 2, row: 1 },
      { id: 'g5', kind: 'note', label: '5 contract tests', col: 1, row: 1 },
      { id: 'g6', kind: 'note', label: '6 owned data', sub: 'see 29.3', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e12', from: 'g1', to: 'g2', kind: 'link' },
      { id: 'e23', from: 'g2', to: 'g3', kind: 'link' },
      { id: 'e34', from: 'g3', to: 'g4', kind: 'link' },
      { id: 'e45', from: 'g4', to: 'g5', kind: 'link' },
      { id: 'e56', from: 'g5', to: 'g6', kind: 'link' },
    ],
    failures: ['g1', 'g2', 'g3', 'g5', 'g6'],
  },
  {
    id: 'd29-2-distributed-monolith',
    title: 'A distributed monolith',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 's1', kind: 'service', label: 'bookings-api', col: 0, row: 0 },
      { id: 's2', kind: 'service', label: 'validation-svc', col: 1, row: 0 },
      { id: 's3', kind: 'service', label: 'pricing-svc', col: 2, row: 0 },
      { id: 's4', kind: 'service', label: 'bookings-db-svc', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'deploy: all 4', sub: 'together', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'Aurora', sub: 'one shared DB', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 's1', to: 's2', kind: 'sync' },
      { id: 'c2', from: 's2', to: 's3', kind: 'sync' },
      { id: 'c3', from: 's3', to: 's4', kind: 'sync' },
      { id: 'd1', from: 's2', to: 'db', kind: 'sync' },
      { id: 'd2', from: 's3', to: 'db', kind: 'sync' },
      { id: 'd3', from: 's4', to: 'db', kind: 'sync' },
    ],
  },
];

export const lesson: Lesson = {
  id: '29.2',
  title: 'Microservices: costs and preconditions',
  minutes: 24,
  objectives: [
    'Decide if a team of six meets the preconditions for microservices, and name the missing preconditions from its context.',
    'Estimate the fixed cost of one added service: compute baseline, on-call load, and the latency of added network hops.',
    'Identify a distributed monolith from deploy and change data.',
  ],
  pretest: [
    {
      id: '29.2.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt:
        'A booking request today makes 4 in-process calls in sequence. After a split, each call becomes an HTTP call to another service in the same Region. About how much latency does the split add at p50?',
      options: [
        {
          id: 'a',
          text: 'About 2 to 8 ms: 0.5 to 2 ms per network hop.',
          correct: true,
          why: 'Each hop adds serialization, a load balancer or proxy, and a round trip inside the Region. The p99 adds much more, and retries add more again.',
        },
        {
          id: 'b',
          text: 'Less than 0.1 ms, because the services are in one Region.',
          correct: false,
          why: 'A round trip inside one zone is already about 0.1 to 0.5 ms. Serialization and the proxy hop add to it on each call.',
        },
        {
          id: 'c',
          text: 'About 100 to 200 ms, because each call opens a new TLS connection.',
          correct: false,
          why: 'Clients keep connections open with keep-alive pools. A new handshake on every call is a defect, not the normal cost.',
        },
        {
          id: 'd',
          text: 'Nothing, because the services run in parallel.',
          correct: false,
          why: 'The calls are in sequence: each one needs the result of the one before it. Sequential calls add their latencies.',
        },
      ],
      explanation:
        'The p50 cost is small but real. The larger costs of a network hop are partial failure, timeouts, retries, and a higher p99.',
    },
    {
      id: '29.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team splits one service into 11 services. All 11 use one database, and one pipeline deploys all 11 on each merge. Which benefit of services does the team get?',
      options: [
        {
          id: 'a',
          text: 'Almost none: deploys are in lockstep, and a database problem stops all 11.',
          correct: true,
          why: 'Independent deploy and fault isolation need separate pipelines and separate data. The team has neither, so it has a distributed monolith.',
        },
        {
          id: 'b',
          text: 'Independent deploy, because each service has its own container image.',
          correct: false,
          why: 'Separate images do not help when one job always builds and deploys all of them together.',
        },
        {
          id: 'c',
          text: 'Fault isolation, because each service runs in its own pods.',
          correct: false,
          why: 'The pods are separate, but the database is shared. A slow query or a connection limit there stops all services.',
        },
        {
          id: 'd',
          text: 'Lower cost, because each service is smaller.',
          correct: false,
          why: 'Each service adds a fixed cost: minimum replicas, dashboards, alerts, and on-call time. The total cost goes up.',
        },
      ],
      explanation:
        'The benefits of services come from independence. The split gives the costs at once and the benefits only when the preconditions exist.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A team of six owns `bookings`, one service with a peak of 1,200 requests/s. An agent proposes to split it into 11 services. The team says "we need to scale".',
    },
    {
      kind: 'p',
      text: 'The context: one CI pipeline, logs only and no tracing, and one on-call engineer per week. Each new service needs 2 days of manual console work. You must decide, and write the decision note with the missing preconditions.',
    },
  ],
  segments: [
    {
      id: '29.2.s1',
      heading: 'What services give, and when',
      blocks: [
        {
          kind: 'p',
          text: '{{term:microservice|Microservices}} give four things: independent deploy, independent scaling, fault isolation, and team autonomy. You get them only when a service boundary matches a team boundary and a {{term:business-capability}}.',
        },
        {
          kind: 'p',
          text: '{{term:conways-law|Conway\'s law}} says that systems copy the communication paths of their teams. Two teams that share one service must coordinate every release. One team with 11 services pays for 11 deploy paths and gets no extra autonomy.',
        },
        { kind: 'diagram', diagramId: 'd29-2-conway', caption: 'Left: one team per service. Right: one team, 11 services, 11 areas to watch on call.' },
        {
          kind: 'ask',
          question: 'The team says "we need to scale". Which question do you ask first?',
          answer:
            'Ask which part needs to scale, with numbers. A monolith already scales out with more replicas. A split helps only when one module needs a different scaling shape, such as `search` with 10 times the read rate.',
        },
      ],
    },
    {
      id: '29.2.s2',
      heading: 'What services cost',
      blocks: [
        {
          kind: 'p',
          text: 'Each in-process call becomes a network call. That adds a {{term:network-hop-cost}}: latency, partial failure, timeouts, and retries. A database transaction across two modules becomes a {{term:saga}}. A shared type becomes a versioned contract.',
        },
        { kind: 'diagram', diagramId: 'd29-2-hop-cost', caption: 'Step through: the same call in process, over the network, and when the callee is slow.' },
        {
          kind: 'table',
          head: ['Cost per added service', 'Typical size'],
          rows: [
            ['Compute floor: 3 tasks of 0.5 vCPU and 1 GB on Fargate', 'About $54 per month'],
            ['Pipeline, dashboards, alerts, runbook', '1 to 2 days to build, then upkeep'],
            ['Image patching and dependency updates', 'One more image each week'],
            ['On-call surface', 'More alerts and one more system to know'],
            ['Each sequential hop on the request path', '+0.5 to 2 ms at p50, more at p99'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'The compute floor is usually the smallest cost. People time for pipelines, alerts, and on-call is larger, so count it in the decision.',
        },
      ],
    },
    {
      id: '29.2.s3',
      heading: 'Six preconditions',
      blocks: [
        {
          kind: 'p',
          text: 'Check six {{term:service-precondition|preconditions}} before a split. Each one needs evidence, not a plan. A missing precondition turns each new service into manual work and a slower incident.',
        },
        {
          kind: 'table',
          head: ['Precondition', 'Evidence', 'In the bookings team'],
          rows: [
            ['1. A new service from an IaC {{term:service-template}} in under one day', 'A service made last month in hours', 'Missing: 2 days of console work'],
            ['2. One pipeline per service with canary and rollback', 'Pipeline list', 'Missing: one pipeline'],
            ['3. Tracing, correlation IDs, a dashboard per service', 'A trace across two services', 'Missing: logs only'],
            ['4. An on-call owner per service, sustainable rotation', 'Rotation and alert counts', 'Partial: 6 people, 11 services'],
            ['5. Contract tests between services', 'Tests in the provider pipeline', 'Missing'],
            ['6. A boundary with owned data', 'One owner per table (29.3)', 'Unclear'],
          ],
        },
        { kind: 'diagram', diagramId: 'd29-2-preconditions', caption: 'The bookings team passes only gate 4, and only in part.' },
      ],
    },
    {
      id: '29.2.s4',
      heading: 'The distributed monolith',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:distributed-monolith}} has services that cannot change alone. Look for these signals in deploy and change data:',
        },
        {
          kind: 'list',
          items: [
            'Services {{term:lockstep-deploy|deploy in lockstep}}: each release lists 4 or 5 services.',
            'One feature change touches 4 repositories.',
            'Services share one database and its tables.',
            'Each request crosses a long synchronous chain of services.',
          ],
        },
        { kind: 'diagram', diagramId: 'd29-2-distributed-monolith', caption: 'Layer-based services in a chain, one shared database, one deploy.' },
        {
          kind: 'p',
          text: 'For a small team, the default is a {{term:modular-monolith}} (29.1). Do a {{term:service-extraction|service extraction}} only when one module has a measured need: separate scaling, a separate release rate, or fault isolation. The strangler-fig method in 34.1 moves it one endpoint group at a time.',
        },
        {
          kind: 'ask',
          question: 'The proposal splits by technical layer: API, validation, pricing, database access. Why does that make a distributed monolith?',
          answer:
            'Every booking needs every layer, so every request crosses all four services in sequence. A new field changes all four layers, so all four deploy together. Layers are not business capabilities.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide if six people should run 11 services',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario context. Fargate in us-east-1 costs $0.04048 per vCPU-hour and $0.004445 per GB-hour; use 730 hours per month. The proposed booking path crosses 5 services in sequence.',
      },
    ],
    steps: [
      {
        text: 'Mark each precondition from the context. Template missing, per-service pipeline missing, tracing missing, contract tests missing, owned data unclear. On-call exists, but one rotation of six covers 11 services.',
        fade: 0,
      },
      {
        text: 'Compute floor: one task of 0.5 vCPU and 1 GB costs 0.5 × 0.04048 × 730 + 1 × 0.004445 × 730 ≈ $18 per month. 11 services × 3 tasks × $18 ≈ $590 per month. This is small next to people time.',
        fade: 1,
      },
      {
        text: 'On-call load: one engineer in six is on call each week, for 11 services with their own alerts, dashboards, and runbooks. No tracing joins them.',
        fade: 0,
      },
      {
        text: 'Latency: 5 services in sequence add 4 network hops, about 2 to 8 ms at p50. The p99 adds more, and retries at each hop multiply the load during a slowdown.',
        fade: 1,
      },
      {
        text: 'State the measured need: only `search` has a different load shape, with 10 times the read rate of bookings. No other module needs separate scaling or a separate release rate.',
        fade: 0,
      },
      {
        text: 'Decide: keep a modular monolith with enforced boundaries. Build the template, pipelines, and tracing. Then extract `search` first, and measure the result before any second extraction.',
        fade: 2,
      },
    ],
    result:
      'No split now. Five of six preconditions are missing, and only one module has a measured need. The decision note names the missing preconditions and the revisit trigger: all six in place and a second module with a measured need.',
  },
  failureModes: [
    {
      title: 'Lockstep deploys',
      symptom: 'Each release lists 4 or 5 services. A rollback of one service fails until the team also rolls back two others.',
      signals:
        'Deploy events show `validation-svc`, `pricing-svc`, and `bookings-db-svc` released within 3 minutes, every time. A rollback of `pricing-svc` alone gives `400 unknown field "discountRule"` from `validation-svc`.',
      fix: 'Merge the coupled services. If they must stay apart, version their contracts and add contract tests, so each can deploy alone.',
    },
    {
      title: 'No tracing across services',
      symptom: 'An incident takes 40 minutes to find the failing service.',
      signals:
        'The incident timeline shows log searches in 11 services with no shared ID. Engineers compare timestamps by hand to join the requests.',
      fix: 'Add tracing and correlation IDs before the split (25.3). Make them part of the service template.',
    },
    {
      title: 'Per-service toil',
      symptom: 'The on-call engineer gets twice as many alerts per week after the split, and patching takes a day each week.',
      signals:
        'Alert count per on-call week rises from 9 to 21. The backlog has 11 image patch tickets for one base-image CVE.',
      fix: 'A service template with a shared pipeline, standard dashboards, and SLO-based alerts. Fewer services: merge the ones with no separate need.',
    },
  ],
  drill: {
    id: '29.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'Review the agent design note and its pipeline. Mark the defects in the split. Some claims in the note fail only when you read the pipeline or the platform section.',
    artifact: {
      title: 'design/split-bookings.md and .github/workflows/deploy.yml',
      language: 'markdown',
      lines: [
        '# Split bookings into 11 services (agent draft)',
        '## Goal',
        'We need to scale. Each service deploys on its own and scales on its own.',
        '## Services',
        '- bookings-api: HTTP entry, auth, routing',
        '- validation-service: validates booking requests',
        '- pricing-calc-service: price rules for each booking',
        '- bookings-db-service: all reads and writes of the bookings tables',
        '- search, availability, notifications, payments-adapter, invoices, reviews, admin',
        '## Request path for POST /bookings',
        'bookings-api -> validation-service -> pricing-calc-service -> bookings-db-service',
        '## Platform',
        '- All 11 services run in the shared EKS cluster, one namespace per service.',
        '- All services use the existing Aurora cluster (max_connections = 400).',
        '- Each service has a pg pool with max: 20 and an HPA from 2 to 10 Pods.',
        '## Delivery',
        '- One pipeline builds and ships all services on each merge (below).',
        '',
        '# .github/workflows/deploy.yml',
        'name: deploy',
        'on:',
        '  push:',
        '    branches: [main]',
        'jobs:',
        '  build-and-deploy:',
        '    runs-on: ubuntu-latest',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - run: npm ci && npm run build --workspaces',
        '      - run: |',
        '          for svc in services/*; do',
        '            name=$(basename "$svc")',
        '            docker build -t "$ECR/$name:$GITHUB_SHA" "$svc" && docker push "$ECR/$name:$GITHUB_SHA"',
        '            kubectl -n "$name" set image deploy/app app="$ECR/$name:$GITHUB_SHA"',
        '          done',
      ],
    },
    defects: [
      {
        lines: [6, 7, 8, 11],
        title: 'Services split by technical layer, so every booking crosses four services',
        why: 'Validation, pricing, and database access are layers of one capability. Every `POST /bookings` crosses four services in sequence, and a new booking field changes all four.',
        fix: 'Split by business capability, such as `search` and `bookings`. Keep validation, pricing, and data access as modules inside `bookings`.',
      },
      {
        lines: [3, 17, 31, 32, 33, 34],
        title: 'The pipeline deploys all 11 services in one job, so deploys are in lockstep',
        why: 'The note claims independent deploy. The loop builds and deploys every service on every merge, in one job. A change to one service redeploys all 11. A failure in the middle of the loop leaves the services on mixed versions.',
        fix: 'One pipeline per service, triggered by changes in its own path, with its own canary and rollback.',
      },
      {
        lines: [14, 15],
        title: 'The connection pools exceed `max_connections` even at the minimum scale',
        why: 'At 2 Pods, 11 services × 2 × 20 = 440 connections, above 400. At 10 Pods it is 2,200. A scale-out gives `FATAL: sorry, too many clients already`, so the services cannot scale on their own.',
        fix: 'Give each service a connection budget and a pool size that fits under the limit at its maximum Pod count. Or use RDS Proxy, or separate databases per owned dataset.',
      },
    ],
    decoys: [
      {
        lines: [13],
        why: 'One shared cluster with a namespace per service is correct for a small team. The cluster is a shared platform, and the services still deploy and scale apart.',
      },
      {
        lines: [28],
        why: 'The checkout step is normal. Action pinning is a supply-chain topic (30.4), not the defect in this split.',
      },
    ],
    explanation:
      'The note makes two claims: independent deploy and independent scaling. The pipeline breaks the first, and the database section breaks the second. The layer split adds four network hops to every booking. Check each claim in a design note against the artifact that must make it true.',
  },
  retrieval: [
    {
      id: '29.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Decision note. Team of six, one service `bookings` at 1,200 requests/s peak. One pipeline, no tracing, one on-call engineer per week, 2 days of console work per new service. Only `search` has a different load shape. Select the decision and write your reason.',
      options: [
        {
          id: 'a',
          text: 'Keep a modular monolith with enforced boundaries, build the missing preconditions, then extract `search` first.',
          correct: true,
          why: 'It fixes the ownership problem now at low cost. It extracts only the module with a measured need, after the platform can support a second service.',
        },
        {
          id: 'b',
          text: 'Split into the 11 proposed services now, and build tracing and pipelines during the split.',
          correct: false,
          why: 'The team pays all network and on-call costs at once with no tracing to debug them. Incidents during the split take much longer to find.',
        },
        {
          id: 'c',
          text: 'Split into three services by layer: API, business logic, and data access.',
          correct: false,
          why: 'Every request crosses all three layers, and every feature changes all three. It is a distributed monolith with fewer pieces.',
        },
        {
          id: 'd',
          text: 'Do nothing and scale the current service up to larger instances.',
          correct: false,
          why: 'It ignores the measured `search` load and the missing module boundaries. The service also already scales out with more replicas.',
        },
      ],
      explanation:
        'A good note names the missing preconditions, the measured need, and a revisit trigger. Example trigger: "all six preconditions in place and a second module that needs separate scaling".',
    },
    {
      id: '29.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Each new service runs at least 3 Fargate tasks of 0.5 vCPU and 1 GB. Fargate costs $0.04048 per vCPU-hour and $0.004445 per GB-hour. Use 730 hours per month. What is the monthly compute floor of 11 services, in dollars?',
      unit: '$/month',
      answer: 594,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'One task: 0.5 × $0.04048 × 730 = $14.78 for CPU, and 1 × $0.004445 × 730 = $3.24 for memory. Total about $18.',
        'One service: 3 tasks × $18 = $54 per month.',
        '11 services × $54 ≈ $594 per month.',
      ],
      explanation:
        'The compute floor is small. The larger fixed cost per service is people time: pipelines, alerts, patching, and on-call. Count both in the note.',
    },
    {
      id: '29.2.r3',
      type: 'choice',
      exercise: 'review',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which signals from deploy and change data show a distributed monolith? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Each release lists 4 or more services that deploy within minutes of each other.',
          correct: true,
          why: 'Lockstep deploys show that the services cannot change alone.',
        },
        {
          id: 'b',
          text: 'Most feature tickets need changes in 3 or more repositories.',
          correct: true,
          why: 'The boundaries cut through features, so one change touches many services.',
        },
        {
          id: 'c',
          text: 'Several services read and write the same database tables.',
          correct: true,
          why: 'A shared table is a hidden contract. A schema change in one service breaks the others.',
        },
        {
          id: 'd',
          text: 'All services run in one shared Kubernetes cluster.',
          correct: false,
          why: 'A shared platform is normal. Services in one cluster can still deploy, scale, and fail on their own.',
        },
        {
          id: 'e',
          text: 'Services use one shared logging library.',
          correct: false,
          why: 'A shared library for a cross-cutting concern is fine when each service can upgrade it on its own schedule.',
        },
      ],
      explanation:
        'Look at what must change together: deploys, repositories, and data. Shared infrastructure and shared libraries are not coupling if each service can move alone.',
    },
    {
      id: '29.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Eleven services share one Aurora cluster with `max_connections = 400`. Each service has a pool of 20 and runs 2 Pods at night. A traffic spike makes `search` scale from 2 to 10 Pods. What happens?',
      options: [
        {
          id: 'a',
          text: 'New connections fail with `FATAL: sorry, too many clients already`. Any service that opens a new connection can get the error, not only `search`.',
          correct: true,
          why: 'The pools can already open 440 connections, and the `search` scale-out adds 160 more. The limit is shared, so every service that opens a connection above 400 fails.',
        },
        {
          id: 'b',
          text: 'Only `search` gets errors, because it scaled.',
          correct: false,
          why: 'The limit is for the whole cluster. Any service that reconnects or grows its pool can hit it.',
        },
        {
          id: 'c',
          text: 'Aurora raises `max_connections` on its own as load grows.',
          correct: false,
          why: '`max_connections` is a fixed parameter. It changes only when you change the parameter group or the instance class.',
        },
        {
          id: 'd',
          text: 'The pools wait in a queue, so requests are only slower.',
          correct: false,
          why: 'A pool queues callers only for connections it already has. A new connection above the server limit fails at once.',
        },
      ],
      explanation:
        'Separate scaling needs separate resources, or a budget for the shared one. A shared database makes all services fail together at its limit.',
    },
    {
      id: '29.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'When is the extraction of one module into a service justified?',
      options: [
        {
          id: 'a',
          text: 'When the module has a measured need, such as separate scaling, a separate release rate, or fault isolation, and the preconditions exist.',
          correct: true,
          why: 'The extraction then buys a benefit that the module needs, on a platform that can support one more service.',
        },
        {
          id: 'b',
          text: 'When the module has more than 10,000 lines of code.',
          correct: false,
          why: 'Size is not a need. A large module with clean boundaries can stay in the monolith.',
        },
        {
          id: 'c',
          text: 'When the team wants to try a new language for the module.',
          correct: false,
          why: 'A new language adds a second toolchain and on-call knowledge. It is rarely a reason that the business needs.',
        },
        {
          id: 'd',
          text: 'When the module has many bugs.',
          correct: false,
          why: 'A network boundary does not remove bugs. It adds partial failure to them.',
        },
      ],
      explanation:
        'Extract for a measured need, one module at a time. Measure the result before the next extraction.',
    },
  ],
  checklist: [
    'Each proposed service matches one team and one business capability, not a technical layer.',
    'All six preconditions are met, with evidence for each.',
    'The design gives the added hops and their latency on the main request path.',
    'Each service has its own pipeline and its own on-call owner.',
    'Each extracted service has a measured need: scaling, release rate, or isolation.',
  ],
  glossary: [
    'microservice',
    'business-capability',
    'conways-law',
    'network-hop-cost',
    'service-precondition',
    'service-template',
    'distributed-monolith',
    'lockstep-deploy',
    'service-extraction',
  ],
};
