import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'strangler-fig',
    term: 'Strangler fig',
    definition:
      'A migration method that moves one endpoint group at a time from an old system to a new system behind a routing facade. Each step is small and a routing change reverses it.',
  },
  {
    id: 'big-bang-rewrite',
    term: 'Big-bang rewrite',
    definition:
      'A migration that builds the whole new system first and then moves all traffic in one cutover. One step holds all the risk, and a reverse is slow.',
  },
  {
    id: 'endpoint-group',
    term: 'Endpoint group',
    definition:
      'A set of routes that move together in one migration step, such as all routes under `/catalog/*`. A good first group has few dependencies, mostly reads, and one data owner.',
  },
  {
    id: 'routing-facade',
    term: 'Routing facade',
    definition:
      'A routing layer in front of the old system that sends each endpoint group to the old or the new system. It must keep every control of the old edge.',
    aws: 'Application Load Balancer listener rules; Amazon API Gateway',
    gcp: 'Application Load Balancer URL maps; Apigee',
    azure: 'Application Gateway path-based rules; Azure Front Door rules',
  },
  {
    id: 'dual-run',
    term: 'Dual run',
    definition:
      'The period when the old and the new system both run in production. It costs compute for two systems and work to keep them in step.',
  },
  {
    id: 'branch-by-abstraction',
    term: 'Branch by abstraction',
    definition:
      'A method to move in-process callers. Put an interface in the old code with the old and the new implementation, and select one with a flag.',
  },
  {
    id: 'anti-corruption-layer',
    term: 'Anti-corruption layer',
    definition:
      'A translation layer between the old data model and the new data model. The new service does not copy the defects and names of the old model.',
  },
  {
    id: 'retirement-date',
    term: 'Retirement date',
    definition:
      'The planned date when the team deletes the old route, the old code, and the old tables for an endpoint group. It ends the dual-run cost for that group.',
  },
  {
    id: 'alb-rule-priority',
    term: 'Rule priority (ALB)',
    definition:
      'The number from 1 to 50,000 that sets the order in which an ALB listener evaluates its rules. The lowest number is evaluated first, and the first match wins.',
    aws: 'Application Load Balancer listener rule priority',
    gcp: 'URL map path matcher order',
    azure: 'Application Gateway rule priority',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd34-bigbang-vs-strangler',
    title: 'Big-bang rewrite or strangler fig',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'client', label: 'Clients', sub: 'big-bang', col: 0, row: 0 },
      { id: 'sw', kind: 'balancer', label: 'DNS switch', sub: 'one step', col: 1, row: 0 },
      { id: 'ns1', kind: 'service', label: 'New system', sub: 'all groups', col: 2, row: 0 },
      { id: 'r1', kind: 'note', label: 'Risk: 100%', sub: 'slow to reverse', col: 3, row: 0 },
      { id: 'c2', kind: 'client', label: 'Clients', sub: 'strangler fig', col: 0, row: 1 },
      { id: 'fa', kind: 'balancer', label: 'Routing facade', sub: 'ALB rules', col: 1, row: 1 },
      { id: 'mo', kind: 'service', label: 'shop-monolith', sub: 'other groups', col: 2, row: 1 },
      { id: 'cs', kind: 'service', label: 'catalog-service', sub: '1 group', col: 2, row: 2 },
      { id: 'r2', kind: 'note', label: 'Risk per step', sub: '1-25% of 1 group', col: 3, row: 2 },
    ],
    edges: [
      { id: 'b1', from: 'c1', to: 'sw', kind: 'sync' },
      { id: 'b2', from: 'sw', to: 'ns1', kind: 'sync', label: 'T-0: 100%' },
      { id: 's1', from: 'c2', to: 'fa', kind: 'sync' },
      { id: 's2', from: 'fa', to: 'mo', kind: 'sync', label: 'weight 95' },
      { id: 's3', from: 'fa', to: 'cs', kind: 'sync', label: 'weight 5' },
    ],
    failures: ['b2'],
    steps: [
      {
        caption: 'Big-bang: months of work end in one switch. All endpoint groups move at once, so one defect can reach every user.',
        active: ['c1', 'sw', 'ns1', 'b1', 'b2'],
        failed: ['b2'],
        packet: 'b2',
      },
      {
        caption: 'A reverse needs a second large switch, and DNS caches delay it. Data written in the new system must also move back.',
        active: ['sw', 'ns1', 'r1'],
      },
      {
        caption: 'Strangler fig: the facade first sends all traffic to the monolith. Behavior does not change.',
        active: ['c2', 'fa', 'mo', 's1', 's2'],
        packet: 's2',
      },
      {
        caption: 'One rule moves a small share of one group to the new service. The other groups stay on the monolith.',
        active: ['fa', 'cs', 's3', 'r2'],
        packet: 's3',
      },
      {
        caption: 'A weight change reverses the step in seconds. Each step puts only a part of one group at risk.',
        active: ['fa', 'mo', 's2'],
        packet: 's2',
      },
    ],
  },
  {
    id: 'd34-facade',
    title: 'The ALB as a routing facade',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clients', sub: 'HTTPS', col: 0, row: 1 },
      { id: 'alb', kind: 'balancer', label: 'ALB facade', sub: 'listener :443', col: 1, row: 1 },
      { id: 'mo', kind: 'service', label: 'shop-monolith', sub: 'default target', col: 2, row: 0 },
      { id: 'cs', kind: 'service', label: 'catalog-service', sub: 'reads only', col: 2, row: 2 },
      { id: 'nt', kind: 'note', label: 'Rules by number', sub: 'lowest first', col: 3, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'cl', to: 'alb', kind: 'sync', label: 'all paths' },
      { id: 'f2', from: 'alb', to: 'mo', kind: 'sync', label: 'default' },
      { id: 'f3', from: 'alb', to: 'cs', kind: 'sync', label: 'weighted' },
    ],
    steps: [
      {
        caption: 'Stage 0: the facade has only the default action. Every request goes to the monolith, as before.',
        active: ['cl', 'alb', 'mo', 'f1', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'The facade copies each old edge control: a fixed 403 for `/internal/*`, the TLS policy, and rate limits with AWS WAF.',
        active: ['alb', 'nt'],
      },
      {
        caption: 'Rule 10 matches `/catalog/*/reviews*` and forwards to the monolith. Review writes stay there.',
        active: ['alb', 'mo', 'f2', 'nt'],
        packet: 'f2',
      },
      {
        caption: 'Rule 20 matches `/catalog/*` and forwards by weight. Only the read routes reach catalog-service.',
        active: ['alb', 'cs', 'f3', 'nt'],
        packet: 'f3',
      },
    ],
  },
  {
    id: 'd34-seams',
    title: 'External and in-process callers',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API clients', col: 0, row: 0 },
      { id: 'fa', kind: 'balancer', label: 'Routing facade', col: 1, row: 0 },
      { id: 'cs', kind: 'service', label: 'catalog-service', sub: 'new', col: 3, row: 0 },
      { id: 'om', kind: 'service', label: 'orders module', sub: 'module', col: 1, row: 1 },
      { id: 'port', kind: 'note', label: 'CatalogPort', sub: 'flag picks impl', col: 2, row: 1 },
      { id: 'cm', kind: 'service', label: 'catalog module', sub: 'module', col: 1, row: 2 },
      { id: 'job', kind: 'process', label: 'admin import', sub: 'nightly job', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'fa', kind: 'sync', label: 'HTTP' },
      { id: 'e2', from: 'fa', to: 'cs', kind: 'sync', label: '/catalog/*' },
      { id: 'e3', from: 'om', to: 'port', kind: 'sync', label: 'in-process' },
      { id: 'e4', from: 'port', to: 'cm', kind: 'sync', label: 'old impl' },
      { id: 'e5', from: 'port', to: 'cs', kind: 'sync', label: 'new impl' },
      { id: 'e6', from: 'job', to: 'cm', kind: 'sync', label: 'direct call' },
    ],
    groups: [{ id: 'g-mono', label: 'shop-monolith', col: 1, row: 1, w: 2, h: 2 }],
    failures: ['e6'],
    steps: [
      {
        caption: 'External callers pass the facade. A facade rule moves them to the new service.',
        active: ['cl', 'fa', 'cs', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The orders module calls catalog code in the same process. These calls never pass the facade.',
        active: ['om', 'port', 'cm', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'Branch by abstraction: the orders module calls an interface. A flag selects the old or the new implementation.',
        active: ['om', 'port', 'cs', 'e3', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'The admin import job calls the old module directly, not through the interface. After the move, it still writes the old table.',
        active: ['job', 'cm', 'e6'],
        failed: ['e6'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd34-strangler-steps',
    title: 'Strangler fig: eight steps for one group',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clients', col: 0, row: 1 },
      { id: 'inv', kind: 'note', label: 'Inventory', sub: 'routes, callers', col: 1, row: 0 },
      { id: 'fa', kind: 'balancer', label: 'ALB facade', col: 1, row: 1 },
      { id: 'ct', kind: 'process', label: 'contract tests', col: 1, row: 2 },
      { id: 'mo', kind: 'service', label: 'shop-monolith', col: 2, row: 0 },
      { id: 'cs', kind: 'service', label: 'catalog-service', col: 2, row: 2 },
      { id: 'db1', kind: 'datastore', label: 'monolith DB', sub: 'SoT', col: 3, row: 0 },
      { id: 'db2', kind: 'datastore', label: 'catalog DB', sub: 'copy', col: 3, row: 2 },
    ],
    edges: [
      { id: 't1', from: 'cl', to: 'fa', kind: 'sync' },
      { id: 't2', from: 'fa', to: 'mo', kind: 'sync', label: 'weight 100→0' },
      { id: 't3', from: 'fa', to: 'cs', kind: 'sync', label: 'weight 0→100' },
      { id: 't4', from: 'mo', to: 'db1', kind: 'sync', label: 'SQL' },
      { id: 't5', from: 'cs', to: 'db2', kind: 'sync', label: 'SQL' },
      { id: 't6', from: 'db1', to: 'db2', kind: 'async', label: 'CDC copy' },
      { id: 't7', from: 'ct', to: 'cs', kind: 'sync', label: 'old vs new' },
    ],
    steps: [
      {
        caption: 'Step 1, inventory: list routes, external and in-process callers, tables, side effects, and jobs. New traffic share: 0%.',
        active: ['inv', 'mo', 'db1', 't4'],
      },
      {
        caption: 'Step 2, facade: put the ALB in front with only a default action. Share: 0%, and behavior stays the same.',
        active: ['cl', 'fa', 'mo', 't1', 't2'],
        packet: 't2',
      },
      {
        caption: 'Step 3, build: contract tests send the same requests to the monolith and to the new service. Share: 0%.',
        active: ['ct', 'cs', 't7'],
        packet: 't7',
      },
      {
        caption: 'Step 4, data: plan the source of truth and the copy path, as lesson 34.2 shows. Share: 0%.',
        active: ['db1', 'db2', 't6'],
        packet: 't6',
      },
      {
        caption: 'Step 5, shadow reads: compare old and new responses on real requests, as lesson 34.3 shows. Users still get only old responses.',
        active: ['mo', 'cs', 'db2', 't5'],
      },
      {
        caption: 'Step 6, shift by weight: 1%, 5%, 25%, 50%, 100%. Each stage has a bake time and abort criteria.',
        active: ['fa', 'cs', 't3'],
        packet: 't3',
      },
      {
        caption: 'Step 7, in-process callers: move them to the new service with branch by abstraction. The monolith stops using its catalog code.',
        active: ['mo', 'cs'],
      },
      {
        caption: 'Step 8, retire: after the rollback window, delete the rule, the old code, and the old tables. This step has no fast way back.',
        active: ['fa', 'cs', 'db2', 't5'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '34.1',
  title: 'Strangler fig',
  minutes: 24,
  objectives: [
    'Order the steps of a strangler-fig migration for one endpoint group.',
    'Decide between a big-bang rewrite and a strangler fig for a stated system, with the risk per step and the dual-run cost as evidence.',
    'Find a routing-facade rule that sends an endpoint group to the wrong system, or that drops a control of the old edge.',
  ],
  pretest: [
    {
      id: '34.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An ALB listener has two rules. Priority 10 matches path `/catalog/*` and forwards to `catalog-service`. Priority 20 matches `/catalog/*/reviews` and forwards to `shop-monolith`. Where does `POST /catalog/88/reviews` go?',
      options: [
        {
          id: 'a',
          text: 'To `catalog-service`, because the ALB evaluates priority 10 first and `*` also matches slashes.',
          correct: true,
          why: 'The ALB evaluates rules from the lowest number up and stops at the first match. `/catalog/*` matches every path under `/catalog/`, so rule 20 never runs.',
        },
        {
          id: 'b',
          text: 'To `shop-monolith`, because the more specific path wins.',
          correct: false,
          why: 'This is how some proxies select a location, but not how an ALB works. The ALB uses only the priority number, not the length of the pattern.',
        },
        {
          id: 'c',
          text: 'To both targets, split by weight.',
          correct: false,
          why: 'Two rules never split one request. A weighted split needs one forward action with several target groups.',
        },
        {
          id: 'd',
          text: 'The ALB rejects the configuration because two rules overlap.',
          correct: false,
          why: 'The ALB accepts overlapping rules with no warning. The overlap is a silent routing defect, so you must find it in review or in a route test.',
        },
      ],
      explanation:
        'On an ALB, a specific path rule must have a lower priority number than the general rule that covers it. Other routers use other match orders, so check the vendor rule.',
    },
    {
      id: '34.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A team rewrites a whole monolith for 9 months and plans one cutover weekend. A rehearsal shows that 14% of responses differ. What is the main problem of this plan?',
      options: [
        {
          id: 'a',
          text: 'All the risk is in one step that is hard to reverse, and the team found the differences only at the end.',
          correct: true,
          why: 'A big-bang plan gets feedback from real traffic only at cutover. Every difference then blocks the whole launch, and a reverse must also move the new data back.',
        },
        {
          id: 'b',
          text: 'The team did not have enough engineers.',
          correct: false,
          why: 'More people do not change the shape of the risk. The plan still has one large step with late feedback.',
        },
        {
          id: 'c',
          text: 'The rehearsal was the wrong test, because a 14% difference is normal noise.',
          correct: false,
          why: 'Noise from timestamps and ordering is real, but 14% after normalization signals real behavior differences. A rehearsal that finds them is a good test.',
        },
        {
          id: 'd',
          text: 'The cutover weekend was too short.',
          correct: false,
          why: 'A longer window gives more time to fail. It does not make the change smaller or easier to reverse.',
        },
      ],
      explanation:
        'Migration risk depends on the size of each step and on how fast you can reverse it. Small, reversible steps give feedback early.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`shop-monolith` is a TypeScript service with one PostgreSQL database. It serves 2,400 requests/s at peak. A {{term:big-bang-rewrite|big-bang rewrite}} of `/orders` ran for 9 months. The team cancelled it after a rehearsal showed that 14% of responses differed.',
    },
    {
      kind: 'p',
      text: 'The new plan moves `/catalog/*` to a new `catalog-service`. This group serves 1,500 requests/s, and 95% are reads. The plan from an agent says: "On launch day, switch DNS to the new service." You must review the plan and decide the method.',
    },
  ],
  segments: [
    {
      id: '34.1.s1',
      heading: 'Big-bang or incremental',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:big-bang-rewrite|big-bang rewrite}} has one cutover step that holds all the risk. Real traffic tests the new system only at that step, and a reverse is slow. A {{term:strangler-fig|strangler fig}} moves one {{term:endpoint-group|endpoint group}} at a time behind a {{term:routing-facade|routing facade}}. A routing change reverses each step in seconds.',
        },
        { kind: 'diagram', diagramId: 'd34-bigbang-vs-strangler', caption: 'Step through both methods and compare the risk of each step.' },
        {
          kind: 'p',
          text: 'The cost of the strangler fig is the {{term:dual-run|dual run}}. Two systems run in production for months, and the team must keep them in step. A plan must state this cost and a {{term:retirement-date|retirement date}} for the old code. Without a date, the dual run never ends.',
        },
        {
          kind: 'ask',
          question: 'The agent plan says "switch DNS to the new service on launch day". Why is this a big-bang plan, even for one group?',
          answer:
            'A DNS record points at one target, so the switch moves 100% of the traffic at once. Resolvers cache the old answer for the TTL, so a reverse is also slow. A facade rule with weights moves a small share and reverses in seconds.',
        },
      ],
    },
    {
      id: '34.1.s2',
      heading: 'The facade first',
      blocks: [
        {
          kind: 'p',
          text: 'Put the routing layer in front of the monolith before any new code ships. At first it sends all traffic to the monolith, so behavior does not change. Then add one rule per endpoint group. On AWS, an Application {{term:load-balancer|Load Balancer}} listener is a common facade.',
        },
        { kind: 'diagram', diagramId: 'd34-facade', caption: 'Step through the facade from stage 0 to the first weighted rule.' },
        {
          kind: 'table',
          head: ['Priority', 'Condition', 'Action'],
          rows: [
            ['5', 'path `/internal/*`', 'fixed response 403 (copied from the old edge)'],
            ['10', 'path `/catalog/*/reviews*`', 'forward to `shop-monolith`'],
            ['20', 'path `/catalog/*`', 'forward: `shop-monolith` 95, `catalog-service` 5'],
            ['default', 'no rule matched', 'forward to `shop-monolith`'],
          ],
        },
        {
          kind: 'p',
          text: 'The {{term:alb-rule-priority|rule priority}} sets the order: the lowest number runs first, and the first match wins. A specific path needs a lower number than the general path that covers it. A forward action takes up to 5 target groups with weights from 0 to 999. The share of a target is its weight divided by the sum of the weights.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The facade must keep every control of the old edge: authentication, deny rules, rate limits, and headers. A control that the old proxy had and the facade does not have becomes a public path on the first day.',
        },
      ],
    },
    {
      id: '34.1.s3',
      heading: 'Select and inventory the endpoint group',
      blocks: [
        {
          kind: 'p',
          text: 'Start with a group that has few dependencies, mostly reads, one clear data owner, and good metrics. Do not start with the core write path. Then make the inventory of the group.',
        },
        {
          kind: 'list',
          items: [
            'The routes, and which of them write.',
            'The external callers, from the access logs of the last 30 days.',
            'The in-process callers: modules and jobs inside the monolith that call the group code.',
            'The tables that the group reads and writes.',
            'The side effects: emails, events, webhooks, and cache invalidations.',
          ],
        },
        { kind: 'diagram', diagramId: 'd34-seams', caption: 'In-process callers do not pass the facade.' },
        {
          kind: 'p',
          text: 'In-process callers do not pass the facade, so a facade rule does not move them. Use {{term:branch-by-abstraction|branch by abstraction}}: an interface in the monolith with the old and the new implementation, selected by a {{term:feature-flag|flag}}. Then each caller moves with a flag change, and a flag change also reverses it.',
        },
        {
          kind: 'ask',
          question: 'All `/catalog/*` traffic moved to the new service, but the old `catalog_items` table still gets inserts. What does the inventory miss?',
          answer:
            'An in-process caller. A job or a module inside the monolith calls the old catalog code directly. Search the monolith for callers of the old repository, and put them behind the interface before the retirement date.',
        },
      ],
    },
    {
      id: '34.1.s4',
      heading: 'The step order and the traffic shift',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Make the inventory of the group.',
            'Put the facade in front, with no behavior change.',
            'Build the new service with {{term:contract-test|contract tests}} against the monolith behavior.',
            'Plan the source of truth for its data (lesson 34.2).',
            'Run shadow reads and compare the responses (lesson 34.3).',
            'Shift traffic by weight: 1%, 5%, 25%, 50%, 100%, with bake time and {{term:abort-criteria|abort criteria}}.',
            'Move the in-process callers to the new service.',
            'After the rollback window, delete the route and the old code.',
          ],
        },
        { kind: 'diagram', diagramId: 'd34-strangler-steps', caption: 'Step through the eight steps. Watch the traffic share on the new service.' },
        {
          kind: 'p',
          text: 'Put an {{term:anti-corruption-layer|anti-corruption layer}} between the old and the new model. It translates old names and codes, such as a numeric status, into the new model. Then the new service does not copy the defects of the old model.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Weights are not percentages. Weights 99 and 10 give the new target 10 ÷ 109 = 9.2% of requests, not 1%. Write each stage as a weight pair and check the share.',
        },
      ],
    },
  ],
  worked: {
    title: 'Plan the `/catalog/*` move',
    problem: [
      {
        kind: 'p',
        text: 'Order the steps for `/catalog/*`, write the decision note, and estimate the dual-run cost. `catalog-service` runs on Amazon ECS on AWS Fargate. Use the us-east-1 list prices: $0.04048 per vCPU-hour and $0.004445 per GB-hour. Check the current price page before you use them.',
      },
    ],
    steps: [
      {
        text: 'List the routes from 30 days of access logs: 14 read routes and 2 write routes under `/catalog/*/reviews`. The admin import job calls the catalog module in-process.',
        fade: 0,
      },
      {
        text: 'Keep the review writes in the monolith for this group. Add a specific facade rule for them with a lower priority number than the `/catalog/*` rule.',
        fade: 0,
      },
      {
        text: 'Order the steps: inventory, facade, build with contract tests, data plan, shadow reads, weighted shift, in-process callers, retirement.',
        fade: 1,
      },
      {
        text: 'Dual-run compute: 6 tasks × 730 h × ($0.04048 + 2 × $0.004445) = 6 × 730 × $0.04937 ≈ $216 per month. Add the new database from its price page. The monolith keeps its size until step 8.',
        fade: 1,
      },
      {
        text: 'Decision note: select the strangler fig. Each step risks 1% to 25% of one group, against 100% of all groups for big-bang. The cost is about $216 per month of compute plus the database.',
        fade: 2,
      },
      {
        text: 'Set the retirement date: 30 days after the 100% stage, if no abort criterion fires. Name the person who deletes the route and the old code.',
        fade: 0,
      },
    ],
    result:
      'The plan moves one group in eight reversible steps. It names the review-write rule, the in-process caller, the dual-run cost, and the retirement date.',
  },
  failureModes: [
    {
      title: 'A general rule hides a specific rule',
      symptom: 'Review writes fail after the first weighted stage. The monolith review write rate drops to 0.',
      signals:
        'The `catalog-service` access log shows `"POST /catalog/123/reviews" 404`. The ALB access log shows the request matched the `/catalog/*` rule with priority 10. The review rule has priority 20 and never matches.',
      fix: 'Give the specific rule the lower priority number. Add a route-table test that sends one request per route through the facade and checks the target.',
    },
    {
      title: 'In-process callers keep the old path',
      symptom: 'After 100% of traffic moves, the old and the new catalog data drift apart.',
      signals:
        'Inserts into the old `catalog_items` table continue at night. The monolith log shows `CatalogRepository.update` from the admin import job. The facade logs show no `/catalog` requests to the monolith.',
      fix: 'Put every in-process caller behind the interface (branch by abstraction) and move it before the retirement date.',
    },
    {
      title: 'Idle-timeout mismatch at the new hop',
      symptom: 'A small, steady rate of 502 responses appears on the new target group only.',
      signals:
        '`HTTPCode_ELB_502_Count` rises for the catalog target group and stays 0 for the monolith. ALB access log lines show `elb_status_code` 502, `target_status_code` `-`, and `target_processing_time` -1. The Node.js service uses the 5 s `keepAliveTimeout` default; the ALB {{term:idle-timeout|idle timeout}} is 60 s.',
      fix: 'Set the service {{term:http-keep-alive|keep-alive}} timeout above the ALB idle timeout, for example 65 s, and `headersTimeout` above that (lesson 04.6).',
    },
  ],
  drill: {
    id: '34.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the stage plan and the ALB Terraform for the `/catalog/*` move. The old NGINX edge config is in the appendix. Mark the lines with defects that break the routing, the rollout, or security. Approve lines that are correct.',
    artifact: {
      title: 'docs/catalog-migration.md, infra/alb_catalog.tf, appendix nginx/conf.d/shop.conf',
      language: 'text',
      lines: [
        '# FILE 1: docs/catalog-migration.md (agent design note, excerpt)',
        '## Catalog strangler fig: stage plan',
        '- Facade: the public ALB shop-public takes over from the NGINX edge (see FILE 3).',
        '- Scope: the 14 read routes under /catalog/* move to catalog-service.',
        '- Review writes (POST /catalog/{id}/reviews) stay in shop-monolith for this group.',
        '- Stage 1 sends 1% of /catalog/* traffic to catalog-service. Bake time 24 h.',
        '- Stages 2-5: 5%, 25%, 50%, 100%. Abort: 5xx ratio > 1% or p99 > 400 ms for 10 min.',
        '- Stickiness is off. One user can see both versions during the shift; contract tests pass on both.',
        '- Rollback: set the catalog weight to 0 with terraform apply (about 1 min).',
        '',
        '# FILE 2: infra/alb_catalog.tf',
        'resource "aws_lb_target_group" "catalog" {',
        '  name        = "catalog-svc"',
        '  port        = 8080',
        '  protocol    = "HTTP"',
        '  target_type = "ip"',
        '  vpc_id      = var.vpc_id',
        '  health_check {',
        '    path    = "/healthz"',
        '    matcher = "200"',
        '  }',
        '}',
        '',
        'resource "aws_lb_listener" "https" {',
        '  load_balancer_arn = aws_lb.shop_public.arn',
        '  port              = 443',
        '  protocol          = "HTTPS"',
        '  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"',
        '  certificate_arn   = var.shop_cert_arn',
        '',
        '  # Same behavior as the old edge: every path not matched below goes to the monolith.',
        '  default_action {',
        '    type             = "forward"',
        '    target_group_arn = aws_lb_target_group.monolith.arn',
        '  }',
        '}',
        '',
        'resource "aws_lb_listener_rule" "catalog_reads" {',
        '  listener_arn = aws_lb_listener.https.arn',
        '  priority     = 10',
        '  action {',
        '    type = "forward"',
        '    forward {',
        '      target_group {',
        '        arn    = aws_lb_target_group.monolith.arn',
        '        weight = 99',
        '      }',
        '      target_group {',
        '        arn    = aws_lb_target_group.catalog.arn',
        '        weight = 10',
        '      }',
        '      stickiness {',
        '        enabled  = false',
        '        duration = 1',
        '      }',
        '    }',
        '  }',
        '  condition {',
        '    path_pattern {',
        '      values = ["/catalog/*"]',
        '    }',
        '  }',
        '}',
        '',
        '# Review writes stay in the monolith.',
        'resource "aws_lb_listener_rule" "catalog_reviews" {',
        '  listener_arn = aws_lb_listener.https.arn',
        '  priority     = 20',
        '  action {',
        '    type             = "forward"',
        '    target_group_arn = aws_lb_target_group.monolith.arn',
        '  }',
        '  condition {',
        '    path_pattern {',
        '      values = ["/catalog/*/reviews*"]',
        '    }',
        '  }',
        '}',
        '',
        '# FILE 3: appendix, old edge nginx/conf.d/shop.conf (retired when the ALB goes live)',
        'server {',
        '  listen 443 ssl;',
        '  http2 on;',
        '  server_name shop.example.com;',
        '  location /internal/ {',
        '    deny all;',
        '  }',
        '  location / {',
        '    proxy_pass http://shop_monolith;',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [40, 68],
        title: 'The general rule has the lower priority number, so it hides the review rule',
        why: 'The ALB evaluates priority 10 first, and `/catalog/*` also matches `/catalog/123/reviews`. Review writes go to the read-only `catalog-service` and fail with 404 or 405. Rule 20 never matches.',
        fix: 'Give the review rule a lower number than the read rule, for example reviews at 10 and reads at 20. Add a route-table test with one request per route.',
      },
      {
        lines: [6, 46, 50],
        title: 'Stage 1 sends about 9.2% of traffic, not 1%',
        why: 'The ALB divides by the sum of the weights: 10 ÷ (99 + 10) = 9.2%. The first stage puts about nine times more users at risk than the plan says, and the abort criteria assume a smaller blast radius.',
        fix: 'Use weights that match the plan, for example `monolith = 99` and `catalog = 1`. Write every stage as a weight pair with its computed share.',
      },
      {
        lines: [31, 34, 86],
        title: 'The facade drops the old deny rule for /internal/',
        why: 'The old edge returned 403 for `/internal/*`. The ALB default action forwards every unmatched path to the monolith, so `/internal/cache/flush` and other admin paths become public on the first day. This is a security defect.',
        fix: 'Add a rule with a low priority number, for example 1, that matches `/internal/*` and returns a fixed 403. Compare every location block of the old edge with the facade rules before go-live.',
      },
    ],
    decoys: [
      {
        lines: [8, 53],
        why: 'Stickiness off is correct for a stateless read group. The note states that one user can see both versions, and the contract tests show the responses have the same contract.',
      },
    ],
    explanation:
      'Each defect crosses two artifacts. The rule order breaks the note promise about review writes. The weights break the stage plan. The default action loses a control that only the appendix shows. Compare every claim in the note with the config, and every old edge rule with the facade.',
  },
  retrieval: [
    {
      id: '34.1.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps of a strangler-fig migration for one endpoint group in order.',
      items: [
        { id: 'a', text: 'Make the inventory: routes, external and in-process callers, tables, side effects, jobs.' },
        { id: 'b', text: 'Put the routing facade in front of the monolith, with no behavior change.' },
        { id: 'c', text: 'Build the new service with contract tests against the monolith behavior.' },
        { id: 'd', text: 'Plan the source of truth and the copy path for the data of the group.' },
        { id: 'e', text: 'Run shadow reads and compare old and new responses.' },
        { id: 'f', text: 'Shift traffic by weight in stages, with bake time and abort criteria.' },
        { id: 'g', text: 'Move the in-process callers with branch by abstraction.' },
        { id: 'h', text: 'After the rollback window, delete the route and the old code.' },
      ],
      explanation:
        'The facade comes before new code, so each later step is a rule change. Data and shadow checks come before real traffic moves. Deletion comes last, because it removes the way back.',
    },
    {
      id: '34.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A ticketing monolith has 30 endpoint groups and one PostgreSQL database. A team of 8 releases every week. The business wants the `/events/*` group on a new service in 6 months. Select a method and give the reason.',
      options: [
        {
          id: 'a',
          text: 'Strangler fig: a facade first, then `/events/*` by weight, with a stated dual-run cost and a retirement date.',
          correct: true,
          why: 'Each step risks a small share of one group and reverses in seconds. The team gets feedback from real traffic after weeks, not after months.',
        },
        {
          id: 'b',
          text: 'Big-bang rewrite of all 30 groups in 12 months, with one cutover weekend.',
          correct: false,
          why: 'All risk sits in one late step that is hard to reverse. Teams that try this often find large behavior differences only at the rehearsal, as in the `/orders` example.',
        },
        {
          id: 'c',
          text: 'Strangler fig, but start with `/checkout/*`, because it gives the largest business value.',
          correct: false,
          why: 'The core write path has the most dependencies and the highest cost of a defect. Start with a read-heavy group that has one data owner, and learn the method there.',
        },
        {
          id: 'd',
          text: 'Move `/events/*` by a DNS switch on launch day, because one group is small.',
          correct: false,
          why: 'A DNS switch moves 100% of the group at once, and caches slow the reverse. It is a big-bang step for that group.',
        },
      ],
      explanation:
        'Compare the risk per step and the reverse time. The strangler fig costs a dual run, so the decision note must state that cost and the retirement date.',
    },
    {
      id: '34.1.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'During a dual run, a new `search-service` runs 8 Fargate tasks with 2 vCPU and 4 GB each, for the full month (730 h). Prices: $0.04048 per vCPU-hour and $0.004445 per GB-hour. What is the monthly compute cost of the new service?',
      unit: 'USD per month',
      answer: 577,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Cost per task-hour: 2 × $0.04048 + 4 × $0.004445 = $0.08096 + $0.01778 = $0.09874.',
        'Task-hours per month: 8 × 730 = 5,840.',
        'Monthly cost: 5,840 × $0.09874 ≈ $577. These are us-east-1 list prices; check the current price page.',
      ],
      explanation:
        'The dual run adds the full cost of the new service while the old system keeps its size. A retirement date limits the number of months you pay for both.',
    },
    {
      id: '34.1.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'b'],
      diagramId: 'd34-facade',
      prompt:
        'The facade has these rules. Priority 5: `/internal/*` returns a fixed 403. Priority 10: `/catalog/*/reviews*` forwards to the monolith. Priority 20: `/catalog/*` forwards with weights monolith 95 and catalog 5. Default: monolith. Match each request to its result.',
      pairs: [
        { id: 'a', left: '`GET /internal/cache/flush`', right: 'Fixed 403 from rule 5' },
        { id: 'b', left: '`POST /catalog/42/reviews`', right: '`shop-monolith` through rule 10' },
        { id: 'c', left: '`GET /catalog/42`', right: 'About 5% to `catalog-service` through rule 20' },
        { id: 'd', left: '`GET /orders/9`', right: '`shop-monolith` through the default action' },
      ],
      explanation:
        'The ALB checks the rules from the lowest number up. The first match decides, and the default action takes every request that no rule matches.',
    },
    {
      id: '34.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'After 100% of `/catalog/*` traffic moved to `catalog-service`, inserts into the old `catalog_items` table continue at night. The facade logs show no `/catalog` requests to the monolith. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'An in-process caller, such as a job inside the monolith, still calls the old catalog code.',
          correct: true,
          why: 'In-process calls never pass the facade, so a facade rule does not move them. The inventory must list them, and branch by abstraction moves them.',
        },
        {
          id: 'b',
          text: 'The ALB still sends a small share of requests to the monolith.',
          correct: false,
          why: 'The facade logs show no `/catalog` requests to the monolith, so the writes do not come through the ALB.',
        },
        {
          id: 'c',
          text: 'The CDC copy writes back into the old table.',
          correct: false,
          why: 'The copy runs from the old store to the new store. It does not insert into the old table unless someone starts a reverse path.',
        },
        {
          id: 'd',
          text: 'Clients cache old DNS answers and call the monolith directly.',
          correct: false,
          why: 'Clients reach the monolith only through the facade. Cached DNS answers point at the facade, not at the monolith.',
        },
      ],
      explanation: 'A facade moves only the traffic that passes it. Search the monolith code for callers of the moved module before the retirement date.',
    },
    {
      id: '34.1.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'At stage 2, the catalog target group shows 3 to 6 `HTTPCode_ELB_502_Count` per minute at 75 requests/s. The monolith target group shows 0. The ALB idle timeout is 60 s. `catalog-service` runs Node.js 22 with the default `server.keepAliveTimeout`. What is the cause?',
      options: [
        {
          id: 'a',
          text: 'Node.js closes idle connections after 5 s. The ALB sometimes sends a request on a connection that the service closes at the same moment.',
          correct: true,
          why: 'The target must keep idle connections open longer than the ALB does. Set `keepAliveTimeout` to 65 s and `headersTimeout` above it.',
        },
        {
          id: 'b',
          text: 'The new service is overloaded at 75 requests/s.',
          correct: false,
          why: 'Overload shows as rising latency and target 5xx codes. A small, steady 502 rate with `target_status_code` `-` signals closed connections.',
        },
        {
          id: 'c',
          text: 'The weighted rule drops some requests during the shift.',
          correct: false,
          why: 'The ALB forwards each request to one target group. Weights do not drop requests.',
        },
        {
          id: 'd',
          text: 'The health check path is wrong, so the ALB removes all targets.',
          correct: false,
          why: 'When all targets fail the health check, the ALB fails open and sends requests to all of them. A wrong health check path does not cause a small, steady 502 rate on one target group.',
        },
      ],
      explanation:
        'A new hop brings new timeout pairs. Check each pair of idle timeouts on the new path: the caller must give up on an idle connection before the target closes it.',
    },
  ],
  checklist: [
    'Is the facade in place, with no behavior change, before the first rule moves traffic?',
    'Does each specific path rule have a lower priority number than the general rule that covers it?',
    'Does the facade keep every control of the old edge: deny rules, authentication, rate limits, and headers?',
    'Does each weighted stage state its weight pair and the computed share?',
    'Are the in-process callers in the inventory, with a branch-by-abstraction plan?',
    'Does the plan state the dual-run cost and a retirement date for the old code?',
  ],
  glossary: [
    'strangler-fig',
    'big-bang-rewrite',
    'endpoint-group',
    'routing-facade',
    'dual-run',
    'branch-by-abstraction',
    'anti-corruption-layer',
    'retirement-date',
    'alb-rule-priority',
  ],
};
