import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'deployable-unit',
    term: 'Deployable unit',
    definition:
      'The smallest part of a system that you build, release, and roll back as one. A monolith has one deployable unit. A system of services has one per service.',
  },
  {
    id: 'monolith',
    term: 'Monolith',
    definition:
      'A system that runs as one deployable unit. All code shares one build, one release, and usually one database. The term says nothing about the internal structure of the code.',
  },
  {
    id: 'modular-monolith',
    term: 'Modular monolith',
    definition:
      'A monolith that is split into modules with strict boundaries. Each module has a public interface, private code, and its own tables. Tools in CI and in the database enforce the boundaries.',
  },
  {
    id: 'architecture-module',
    term: 'Module (architecture)',
    definition:
      'A part of one codebase that owns one business capability, such as orders or billing. It has a public interface, private internal code, and private tables. One team owns it.',
  },
  {
    id: 'module-public-interface',
    term: 'Public interface (module)',
    definition:
      'The functions, types, and in-process events that a module exports for other modules. Everything else in the module is private. A change to the public interface is a contract change.',
  },
  {
    id: 'module-boundary',
    term: 'Module boundary',
    definition:
      'The rules that separate one module from the others. They say which files other modules can import, which tables only this module can use, and which events it publishes.',
  },
  {
    id: 'dependency-rule',
    term: 'Dependency rule',
    definition:
      'A rule that a CI tool checks on every change, such as "no module imports the internal files of another module" or "no import cycles". Examples of tools: dependency-cruiser, Nx module boundaries, eslint-plugin-boundaries.',
  },
  {
    id: 'schema-per-module',
    term: 'Schema per module',
    definition:
      'A database layout where each module has its own PostgreSQL schema and its own role. The role has grants on its own schema only, so a query on the tables of another module fails at run time.',
  },
  {
    id: 'process-role',
    term: 'Process role',
    definition:
      'One way to run the same build: for example `web` serves requests, `worker` runs queue jobs, `reporting` runs exports. Each role has its own processes, connection pool, and scaling rule.',
  },
  {
    id: 'shared-fate',
    term: 'Shared fate',
    definition:
      'The property that parts in one process fail together. They share CPU, memory, the event loop, and the connection pool, so a defect in one part can stop all parts.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-1-styles',
    title: 'Three architecture shapes',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'mono', kind: 'service', label: 'shopfront', sub: 'mixed code', col: 0, row: 1 },
      { id: 'mo', kind: 'service', label: 'orders', sub: 'module', col: 1, row: 0 },
      { id: 'mb', kind: 'service', label: 'billing', sub: 'module', col: 1, row: 1 },
      { id: 'mi', kind: 'service', label: 'identity', sub: 'module', col: 1, row: 2 },
      { id: 'so', kind: 'service', label: 'orders-svc', sub: 'service', col: 3, row: 0 },
      { id: 'sb', kind: 'service', label: 'billing-svc', sub: 'service', col: 2, row: 1 },
      { id: 'si', kind: 'service', label: 'identity-svc', sub: 'service', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-mb-mo', from: 'mb', to: 'mo', kind: 'sync', label: 'interface' },
      { id: 'e-mb-mi', from: 'mb', to: 'mi', kind: 'sync', label: 'interface' },
      { id: 'e-sb-so', from: 'sb', to: 'so', kind: 'sync', label: 'HTTP' },
      { id: 'e-sb-si', from: 'sb', to: 'si', kind: 'sync', label: 'HTTP' },
    ],
    groups: [
      { id: 'g-mono', label: 'Monolith: 1 deploy', col: 0, row: 0, w: 1, h: 3 },
      { id: 'g-mod', label: 'Modular: 1 deploy', col: 1, row: 0, w: 1, h: 3 },
      { id: 'g-so', label: 'deploy', col: 3, row: 0, w: 1, h: 1 },
      { id: 'g-sb', label: 'deploy', col: 2, row: 1, w: 1, h: 1 },
      { id: 'g-si', label: 'deploy', col: 3, row: 2, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'A monolith is one deployable unit. Code of all capabilities is mixed, so any file can import any other file.',
        active: ['mono', 'g-mono'],
      },
      {
        caption: 'A modular monolith is still one deployable unit. Each module calls another module only through its public interface, in process.',
        active: ['mo', 'mb', 'mi', 'e-mb-mo', 'e-mb-mi', 'g-mod'],
        packet: 'e-mb-mo',
      },
      {
        caption: 'Services are separate deployable units. The same call now crosses the network and can time out or fail on its own.',
        active: ['so', 'sb', 'si', 'e-sb-so', 'e-sb-si', 'g-so', 'g-sb', 'g-si'],
        packet: 'e-sb-so',
      },
    ],
  },
  {
    id: 'd29-1-module-boundary',
    title: 'Allowed and forbidden edges between modules',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'bill', kind: 'service', label: 'billing', sub: 'module code', col: 0, row: 0 },
      { id: 'billt', kind: 'datastore', label: 'billing tables', sub: 'schema billing', col: 0, row: 1 },
      { id: 'ordi', kind: 'service', label: 'orders API', sub: 'public interface', col: 1, row: 0 },
      { id: 'ordt', kind: 'datastore', label: 'orders tables', sub: 'schema orders', col: 1, row: 1 },
      { id: 'idi', kind: 'service', label: 'identity API', sub: 'public interface', col: 2, row: 0 },
      { id: 'idt', kind: 'datastore', label: 'identity.users', sub: 'schema identity', col: 2, row: 1 },
    ],
    edges: [
      { id: 'b-own', from: 'bill', to: 'billt', kind: 'sync', label: 'own tables' },
      { id: 'b-oi', from: 'bill', to: 'ordi', kind: 'sync', label: 'allowed' },
      { id: 'b-ot', from: 'bill', to: 'ordt', kind: 'sync', label: 'SELECT' },
      { id: 'b-it', from: 'bill', to: 'idt', kind: 'sync', label: 'SELECT *', labelSide: 'b' },
      { id: 'oi-ot', from: 'ordi', to: 'ordt', kind: 'sync' },
      { id: 'ii-it', from: 'idi', to: 'idt', kind: 'sync' },
    ],
    groups: [
      { id: 'gb', label: 'module billing', col: 0, row: 0, w: 1, h: 2 },
      { id: 'go', label: 'module orders', col: 1, row: 0, w: 1, h: 2 },
      { id: 'gi', label: 'module identity', col: 2, row: 0, w: 1, h: 2 },
    ],
    failures: ['b-ot', 'b-it'],
  },
  {
    id: 'd29-1-dep-graph',
    title: 'Module dependency graph with one cycle',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'web', kind: 'service', label: 'checkout', sub: 'module', col: 0, row: 0 },
      { id: 'ord', kind: 'service', label: 'orders', sub: 'module', col: 1, row: 0 },
      { id: 'bil', kind: 'service', label: 'billing', sub: 'module', col: 2, row: 1 },
      { id: 'ful', kind: 'service', label: 'fulfillment', sub: 'module', col: 0, row: 1 },
      { id: 'ide', kind: 'service', label: 'identity', sub: 'module', col: 1, row: 2 },
      { id: 'rule', kind: 'note', label: 'CI rule', sub: 'internal = error', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l-web-ord', from: 'web', to: 'ord', kind: 'link', label: 'depends on' },
      { id: 'l-ord-bil', from: 'ord', to: 'bil', kind: 'link', label: 'depends on' },
      { id: 'l-bil-ful', from: 'bil', to: 'ful', kind: 'link', label: 'depends on' },
      { id: 'l-ful-ord', from: 'ful', to: 'ord', kind: 'link', label: 'depends on' },
      { id: 'l-bil-ide', from: 'bil', to: 'ide', kind: 'link' },
    ],
    failures: ['l-ord-bil', 'l-bil-ful', 'l-ful-ord'],
  },
  {
    id: 'd29-1-process-roles',
    title: 'One build, three process roles',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'img', kind: 'note', label: 'shopfront:1.42', sub: 'one image', col: 1, row: 0 },
      { id: 'pw', kind: 'process', label: 'web', sub: 'pool 20 x 12 pods', col: 0, row: 1 },
      { id: 'pk', kind: 'process', label: 'worker', sub: 'pool 10 x 4 pods', col: 1, row: 1 },
      { id: 'pr', kind: 'process', label: 'reporting', sub: 'pool 5 x 1 pod', col: 2, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'primary', col: 1, row: 2 },
    ],
    edges: [
      { id: 'i-w', from: 'img', to: 'pw', kind: 'link' },
      { id: 'i-k', from: 'img', to: 'pk', kind: 'link' },
      { id: 'i-r', from: 'img', to: 'pr', kind: 'link' },
      { id: 'w-db', from: 'pw', to: 'db', kind: 'sync', label: 'requests' },
      { id: 'k-db', from: 'pk', to: 'db', kind: 'sync', label: 'jobs' },
      { id: 'r-db', from: 'pr', to: 'db', kind: 'sync', label: 'exports' },
    ],
    groups: [
      { id: 'gw', label: 'role web', col: 0, row: 1, w: 1, h: 1 },
      { id: 'gk', label: 'role worker', col: 1, row: 1, w: 1, h: 1 },
      { id: 'gr', label: 'role reporting', col: 2, row: 1, w: 1, h: 1 },
    ],
  },
];

export const lesson: Lesson = {
  id: '29.1',
  title: 'Monolith and modular monolith',
  minutes: 22,
  objectives: [
    'Identify module-boundary violations in a modular monolith.',
    'Predict which failure in one module stops all modules of a single deployable unit.',
    'Select the enforcement for a boundary: a dependency rule in CI, a database role per module, or a separate process role.',
  ],
  pretest: [
    {
      id: '29.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Node.js modular monolith serves checkout and runs a CSV export in the same process. The export builds a 300 MB string in synchronous code for 40 s. What happens to checkout requests on that instance?',
      options: [
        {
          id: 'a',
          text: 'They wait until the export code returns, because the export blocks the one event loop that all modules share.',
          correct: true,
          why: 'Modules in one process share the event loop. Synchronous work in one module stops every other module on that instance.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because the export is in a different module from checkout.',
          correct: false,
          why: 'A module is a code boundary, not a runtime boundary. It does not give a separate CPU, memory, or event loop.',
        },
        {
          id: 'c',
          text: 'Node.js moves the export to a worker thread when the loop is busy.',
          correct: false,
          why: 'Node.js never moves your code to another thread on its own. Only code that you put in a worker thread runs there.',
        },
        {
          id: 'd',
          text: 'Checkout requests fail fast with 503, because the instance is marked unhealthy.',
          correct: false,
          why: 'The health check also waits on the blocked loop, so it fails only after its timeout. Until then, requests queue and wait.',
        },
      ],
      explanation:
        'One process means shared fate. A code boundary between modules does not isolate their CPU, memory, or event loop.',
    },
    {
      id: '29.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'In a modular monolith, which access from `billing` to data of `orders` is allowed?',
      options: [
        {
          id: 'a',
          text: 'A call to a function that the `orders` public interface exports.',
          correct: true,
          why: 'The public interface is the contract. `orders` can change its internal code and tables without breaking `billing`.',
        },
        {
          id: 'b',
          text: 'A read-only `SELECT` on the `orders` tables, because a read cannot corrupt data.',
          correct: false,
          why: 'A read still makes the table layout a contract. The next `orders` migration can break `billing`, and a long read can block a migration.',
        },
        {
          id: 'c',
          text: 'An import of the internal `orderRepository`, if `billing` only calls its read methods.',
          correct: false,
          why: 'Internal code has no stability promise. Any refactor in `orders` then breaks `billing`.',
        },
        {
          id: 'd',
          text: 'A shared `common/Order` type that both modules import.',
          correct: false,
          why: 'A shared domain type couples both modules to one definition. A change for one module breaks the other.',
        },
      ],
      explanation:
        'A module owns its code and its tables. Other modules use only what the module exports on purpose.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`shopfront` is one TypeScript service. 38 engineers in 4 teams change it. Six of the last 20 deploys rolled back. In four of them, a change in `billing` changed a shared `Order` type and broke `fulfillment`.',
    },
    {
      kind: 'p',
      text: 'Last Monday, a `reporting` export ran in the web process. Event-loop lag rose to 1.8 s, and the checkout p99 rose from 300 ms to 4 s. An agent now proposes to split `shopfront` into services. Before you decide, you must find out which problems a modular structure fixes.',
    },
  ],
  segments: [
    {
      id: '29.1.s1',
      heading: 'Three shapes: deploy unit and ownership unit',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:monolith}} is one {{term:deployable-unit}}. A {{term:modular-monolith}} is one deployable unit with strict internal {{term:architecture-module|modules}}. Services are many deployable units that call each other over the network.',
        },
        { kind: 'diagram', diagramId: 'd29-1-styles', caption: 'Step through the three shapes. Only the third one adds network calls.' },
        {
          kind: 'p',
          text: 'The unit of deploy and the unit of ownership are two separate choices. A team can own one module in a monolith. The `shopfront` problems come from missing boundaries, not from the number of deployable units.',
        },
        {
          kind: 'table',
          head: ['Shape', 'Deploy units', 'Call between parts', 'Partial failure between parts'],
          rows: [
            ['Monolith', '1', 'Any function, any file', 'No'],
            ['Modular monolith', '1', 'Public interface, in process', 'No'],
            ['Services', 'One per service', 'Network request', 'Yes: timeouts, retries'],
          ],
        },
      ],
    },
    {
      id: '29.1.s2',
      heading: 'A module: public interface, private code, own tables',
      blocks: [
        {
          kind: 'p',
          text: 'Each module has a {{term:module-public-interface|public interface}}, private internal code, and its own tables. The {{term:module-boundary}} says what other modules can use. An in-process call through the interface is fast and has no network failure.',
        },
        {
          kind: 'list',
          items: [
            'Allowed: call a function of the public interface in process.',
            'Allowed: react to an in-process event that another module publishes, such as `orders.OrderPlaced`.',
            'Not allowed: import the internal files of another module.',
            'Not allowed: read or write the tables of another module.',
            'Not allowed: a "common" module that holds domain types, such as `Order`, for all modules.',
          ],
        },
        { kind: 'diagram', diagramId: 'd29-1-module-boundary', caption: 'The interface call is allowed. Both direct table reads are violations.' },
        {
          kind: 'ask',
          question: 'Why is a shared `Order` type a boundary violation, although it is only a type?',
          answer:
            'Both modules compile against one definition. A field that `billing` adds or renames changes the contract of `fulfillment` too. The owner of `Order` is `orders`, so the type belongs behind the `orders` interface.',
        },
      ],
    },
    {
      id: '29.1.s3',
      heading: 'Enforce the boundary with tools',
      blocks: [
        {
          kind: 'p',
          text: 'Code review alone does not keep boundaries over years. A {{term:dependency-rule}} in CI rejects a forbidden import on every change. A {{term:schema-per-module}} layout, with one database role per module and no cross-schema grants, rejects a forbidden query at run time.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Two enforcement layers (excerpts)',
            language: 'sql',
            lines: [
              '-- .dependency-cruiser.cjs: no module imports internal files of another module',
              "-- from: { path: '^src/modules/([^/]+)/' }",
              "-- to:   { path: '^src/modules/([^/]+)/internal/', pathNot: '^src/modules/$1/' }",
              '',
              '-- PostgreSQL 16: one schema and one role per module',
              'CREATE SCHEMA orders AUTHORIZATION orders_owner;',
              'CREATE ROLE billing_rw LOGIN;',
              'GRANT USAGE ON SCHEMA billing TO billing_rw;',
              'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA billing TO billing_rw;',
              '-- no grant on schema orders or identity: a query there fails with',
              '-- ERROR:  permission denied for schema orders',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Keep the module graph free of cycles. In a cycle, each module depends on the next, so all modules in it must change and release together. A cycle is one module with three names.',
        },
        { kind: 'diagram', diagramId: 'd29-1-dep-graph', caption: 'The cycle orders, billing, fulfillment is marked. A `no-circular` rule in CI finds it.' },
        {
          kind: 'ask',
          question: 'The dependency rule passes, but `billing` still reads `orders.order_lines` with raw SQL. Why did CI not catch it?',
          answer:
            'A dependency rule checks imports, not SQL text. Only a database role with no grant on the `orders` schema stops the query. Use both layers.',
        },
      ],
    },
    {
      id: '29.1.s4',
      heading: 'One process means shared fate',
      blocks: [
        {
          kind: 'p',
          text: 'All modules in one process share CPU, memory, the {{term:event-loop}}, and the {{term:connection-pool}}. This is {{term:shared-fate}}. A memory leak or a CPU-bound job in one module slows or stops all modules on that instance.',
        },
        {
          kind: 'p',
          text: 'A first fix keeps one codebase and one build. You run the build in separate {{term:process-role|process roles}}, such as `web`, `worker`, and `reporting`. Each role has its own pods, its own pool, and its own scaling rule.',
        },
        { kind: 'diagram', diagramId: 'd29-1-process-roles', caption: 'One image, three roles. An export in `reporting` cannot block the `web` event loop.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Process roles isolate CPU and memory, but not the database. Give each role a pool size so that the sum of all pools stays under `max_connections`.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify six edges from an agent diff',
    problem: [
      {
        kind: 'p',
        text: 'An agent diff for `shopfront` adds six dependencies. Classify each one as allowed or as a violation. For each violation, select the enforcement that stops it next time.',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          '`billing` imports `orders/public`.',
          '`billing` imports `orders/internal/orderRepository`.',
          '`billing` runs `SELECT` on `orders.order_lines`.',
          '`fulfillment` imports `shared/domain/Order`.',
          '`reporting` runs a CSV export in the `web` process.',
          '`billing` reacts to the in-process `orders.OrderPlaced` event.',
        ],
      },
    ],
    steps: [
      {
        text: 'Mark the allowed edges: edge 1 uses the public interface, and edge 6 reacts to a published event. Both keep `orders` free to change its internals.',
        fade: 0,
      },
      {
        text: 'Edge 2 imports internal code. Enforcement: a dependency rule in CI that rejects imports of `src/modules/*/internal/` from another module.',
        fade: 1,
      },
      {
        text: 'Edge 3 reads another module\'s table. Enforcement: a `billing_rw` role with grants on schema `billing` only. The query then fails in the first test run.',
        fade: 1,
      },
      {
        text: 'Edge 4 is a shared domain type. Move `Order` behind the `orders` interface as an exported read type, and add a contract test on that interface.',
        fade: 0,
      },
      {
        text: 'Edge 5 is a runtime violation, not a code violation. Move the export to the `reporting` process role with its own pool and scaling.',
        fade: 2,
      },
    ],
    result:
      'Two edges are allowed. Three violations need a tool: a CI dependency rule, a schema role, and a contract on the interface. The export needs a process role, because no code rule stops shared fate.',
  },
  failureModes: [
    {
      title: 'A shared type breaks another module',
      symptom: 'A change that touches only `billing` breaks the `fulfillment` tests and the release rolls back.',
      signals:
        'CI shows `fulfillment/__tests__/ship.test.ts` failed with `TypeError: Cannot read properties of undefined (reading \'amountCents\')`. Four of the last six rollbacks came from releases that changed `billing`.',
      fix: 'Move the type behind the interface of the owning module. Add a contract test on that interface (28.3), so that a breaking change fails in the owner\'s pipeline first.',
    },
    {
      title: 'A heavy job starves the request path',
      symptom: 'Checkout p99 rises from 300 ms to 4 s every time the export runs. No dependency is slow.',
      signals:
        '`nodejs_eventloop_lag_p99_seconds` rises above 1 s in the export window. CPU is at 100% on all `web` pods. Traces show large self time and no slow child spans.',
      fix: 'Run the job in a separate process role with its own scaling. Do not add more `web` pods: each new pod can also pick up an export.',
    },
    {
      title: 'A cross-module query blocks a migration',
      symptom: 'An `orders` migration hangs, and then all order reads and writes stop for minutes.',
      signals:
        '`pg_stat_activity` shows a `reporting` query on `orders.orders` that is 9 minutes old. The `ALTER TABLE` waits for `AccessExclusiveLock`. All later queries on the table wait behind the `ALTER TABLE`, with `wait_event = relation`.',
      fix: 'No cross-module table access. `reporting` reads a replica or a published view that `orders` owns. Migrations set `lock_timeout` so that they fail fast instead of blocking the queue.',
    },
  ],
  drill: {
    id: '29.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added an invoice builder to the `billing` module of `shopfront`. The diff also touches the dependency-cruiser config. Mark the defects. Some defects need both files to see.',
    artifact: {
      title: '.dependency-cruiser.cjs and src/modules/billing (agent diff)',
      language: 'ts',
      lines: [
        '// .dependency-cruiser.cjs',
        'module.exports = {',
        '  forbidden: [',
        '    {',
        "      name: 'no-cross-module-internal',",
        "      comment: 'A module imports only the public index of another module.',",
        "      severity: 'error',",
        "      from: { path: '^src/modules/([^/]+)/', pathNot: '^src/modules/billing/' },",
        "      to: { path: '^src/modules/([^/]+)/internal/', pathNot: '^src/modules/$1/' },",
        '    },',
        "    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },",
        '  ],',
        '};',
        '',
        '// src/modules/billing/internal/invoiceBuilder.ts',
        "import type { Pool } from 'pg';",
        "import { orders } from '../../orders';",
        "import { orderRepository } from '../../orders/internal/orderRepository';",
        "import { logger } from '../../../platform/logger';",
        "import { renderInvoice } from './renderInvoice';",
        '',
        'export async function buildInvoice(db: Pool, orderId: string) {',
        '  const totals = await orders.getOrderTotals(orderId);',
        '  const lines = await orderRepository.findLines(orderId);',
        '  const { rows } = await db.query(',
        "    'SELECT u.* FROM identity.users u WHERE u.id = $1',",
        '    [totals.customerId],',
        '  );',
        '  const customer = rows[0];',
        '  try {',
        '    return await renderInvoice({ totals, lines, customer });',
        '  } catch (err) {',
        "    logger.error({ err, orderId, customer }, 'invoice render failed');",
        '    throw err;',
        '  }',
        '}',
        '',
        '// src/modules/billing/index.ts (public interface)',
        "import { events } from '../../platform/events';",
        "import { scheduleInvoice } from './internal/scheduler';",
        "events.on('orders.OrderPlaced', (e) => scheduleInvoice(e.orderId));",
      ],
    },
    defects: [
      {
        lines: [18, 24],
        title: '`billing` imports internal code of `orders`',
        why: 'The internal `orderRepository` has no stability promise. The next refactor in `orders` breaks invoices, and `orders` cannot change its tables without a check of `billing`.',
        fix: 'Add `getOrderLines(orderId)` to the `orders` public interface and call it. Remove the internal import.',
      },
      {
        lines: [8],
        title: 'The CI rule excludes `billing`, so CI does not catch the import',
        why: '`pathNot: \'^src/modules/billing/\'` on `from` exempts every file in `billing` from the rule. The internal import on line 18 passes CI. The rule looks strict, but it has a hole for exactly this module.',
        fix: 'Remove the `pathNot` on `from`. If old violations exist, list them in a known-violations baseline file so that new ones still fail.',
      },
      {
        lines: [26, 33],
        title: 'Security: `billing` loads password hashes and MFA secrets, and logs them',
        why: '`SELECT u.*` on `identity.users` returns `password_hash` and `mfa_secret` into `billing` memory. On a render error, line 33 writes the whole `customer` row to the logs, where many people and tools can read it.',
        fix: 'Call an `identity` interface function that returns only the billing contact: name, email, and address. Give `billing_rw` no grant on schema `identity`, and log only IDs.',
      },
    ],
    decoys: [
      {
        lines: [23],
        why: 'This is a call to the public interface of `orders`, in process. It waits, but it has no network failure, so it needs no timeout or retry.',
      },
      {
        lines: [40, 41],
        why: '`billing` imports its own internal file and reacts to an event that `orders` publishes. Both are allowed edges.',
      },
    ],
    explanation:
      'The import defect and the CI hole are one problem across two files: the rule exists, but it exempts the module that breaks it. The security defect is also a boundary defect. `billing` reads a table of `identity` and copies secrets into its own logs.',
  },
  retrieval: [
    {
      id: '29.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd29-1-module-boundary',
      prompt: 'Match each boundary violation to the enforcement that stops it automatically.',
      pairs: [
        { id: 'a', left: '`billing` imports `orders/internal/orderRepository`.', right: 'A dependency rule in CI' },
        { id: 'b', left: '`billing` runs `SELECT` on `orders.order_lines`.', right: 'A module role with no grant on other schemas' },
        { id: 'c', left: 'A CSV export runs in the `web` process.', right: 'A separate process role' },
        { id: 'd', left: '`orders`, `billing`, and `fulfillment` import each other in a ring.', right: 'A `no-circular` rule in CI' },
      ],
      explanation:
        'Each violation lives in a different layer: imports, SQL, runtime, and the module graph. Each layer needs its own check, because a check in one layer cannot see the others.',
    },
    {
      id: '29.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A modular monolith runs as 12 identical `web` pods with a 1 GiB memory limit. A new `reporting` module leaks 50 MB per export, and exports run on every pod. What do you see after a day of exports?',
      options: [
        {
          id: 'a',
          text: 'Pods restart with `OOMKilled`, and each restart drops the in-flight checkout and login requests on that pod.',
          correct: true,
          why: 'The leak and the request path share one process. The kernel kills the whole container, so all modules on the pod fail together.',
        },
        {
          id: 'b',
          text: 'Only export requests fail, because the leak is in the `reporting` module.',
          correct: false,
          why: 'Memory belongs to the process, not to a module. The out-of-memory kill stops every module in the process.',
        },
        {
          id: 'c',
          text: 'Node.js garbage collection frees the leaked memory when the limit is near.',
          correct: false,
          why: 'A leak is memory that is still referenced. The garbage collector cannot free it, so usage keeps growing.',
        },
        {
          id: 'd',
          text: 'Nothing visible, because 12 pods spread the leak.',
          correct: false,
          why: 'Each pod runs exports and leaks on its own. More pods only change when the restarts happen, not if.',
        },
      ],
      explanation:
        'Shared fate is the main runtime cost of one process. A separate process role for `reporting` keeps the leak away from checkout, with no service split.',
    },
    {
      id: '29.1.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'The `reporting` export blocks the `web` event loop. The agent proposes a new `reporting-service` with its own repository, pipeline, and API. Which choice fixes the problem at the lowest cost?',
      options: [
        {
          id: 'a',
          text: 'Run the same build as a `reporting` process role with its own pods, pool, and scaling.',
          correct: true,
          why: 'The problem is shared fate at run time. A process role removes it, and the code, build, and release stay the same.',
        },
        {
          id: 'b',
          text: 'Create `reporting-service` as the agent proposes.',
          correct: false,
          why: 'It fixes the shared fate, but it adds a pipeline, an API contract, network calls, and an on-call surface. The problem does not need them.',
        },
        {
          id: 'c',
          text: 'Add more `web` pods so that each pod gets fewer exports.',
          correct: false,
          why: 'Each pod still blocks its loop while it runs an export. You pay for more pods and keep the latency spikes.',
        },
        {
          id: 'd',
          text: 'Move the export into a `setTimeout` callback so that it runs later.',
          correct: false,
          why: 'The callback runs on the same event loop. The block moves in time, but it still stops all requests on that pod.',
        },
      ],
      explanation:
        'Separate the runtime problem from the ownership problem. A process role fixes runtime isolation. A service split also changes deploy and ownership, so it needs a reason of its own.',
    },
    {
      id: '29.1.r4',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent wrote the grants for the schema-per-module layout. Mark the lines that break the module boundary.',
      artifact: {
        title: 'migrations/0042_module_roles.sql',
        language: 'sql',
        lines: [
          'CREATE ROLE orders_rw LOGIN;',
          'CREATE ROLE billing_rw LOGIN;',
          'GRANT USAGE ON SCHEMA orders TO orders_rw;',
          'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA orders TO orders_rw;',
          'GRANT USAGE ON SCHEMA billing TO billing_rw;',
          'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA billing TO billing_rw;',
          'GRANT USAGE ON SCHEMA orders TO PUBLIC;',
          'ALTER DEFAULT PRIVILEGES FOR ROLE orders_owner IN SCHEMA orders',
          '  GRANT SELECT ON TABLES TO PUBLIC;',
          'REVOKE CREATE ON SCHEMA public FROM PUBLIC;',
        ],
      },
      defects: [
        {
          lines: [7, 8, 9],
          title: 'Every role can use schema `orders` and read every future `orders` table',
          why: '`PUBLIC` means all roles, including `billing_rw`. Line 7 lets every role look up objects in `orders`. Lines 8 and 9 make each new `orders` table readable by all modules, so the boundary disappears with the next migration.',
          fix: 'Grant schema usage and default privileges to `orders_rw` only: `... GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO orders_rw;`.',
        },
      ],
      decoys: [
        {
          lines: [10],
          why: 'This removes the right of all roles to create objects in `public`. It is the PostgreSQL 15+ default and a correct hardening step.',
        },
      ],
      explanation:
        'Default privileges apply to tables that do not exist yet. A reviewer who checks only the current tables misses a grant to `PUBLIC` there. A table read needs both schema usage and a table grant, so check both.',
    },
    {
      id: '29.1.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Four teams change one monolith, and releases often break another team\'s code. Which statement about the fix is correct?',
      options: [
        {
          id: 'a',
          text: 'Module boundaries with enforced interfaces fix most of it. The deploy unit and the ownership unit are separate choices.',
          correct: true,
          why: 'Each team can own a module with its own interface and tables inside one deploy unit. The breakage came from missing boundaries, not from one deploy unit.',
        },
        {
          id: 'b',
          text: 'Only a split into services gives each team ownership.',
          correct: false,
          why: 'Ownership needs a boundary and an owner. A service is one way to get a boundary, with a network cost on every call.',
        },
        {
          id: 'c',
          text: 'More code review before each release fixes it.',
          correct: false,
          why: 'Reviewers miss imports and SQL across hundreds of changes. Tools in CI and in the database check every change.',
        },
        {
          id: 'd',
          text: 'A shared `common` package for all domain types fixes it.',
          correct: false,
          why: 'A shared domain package is the coupling that broke `fulfillment`. It makes every module depend on every type change.',
        },
      ],
      explanation:
        'Fix ownership with boundaries first. Change the number of deployable units only when a module has a runtime or release need of its own.',
    },
  ],
  checklist: [
    'Each module imports only the public interface of another module.',
    'No query touches a table of another module, and each module role has grants on its own schema only.',
    'CI enforces the dependency rules with no exception for one module.',
    'No heavy job runs in the same process role as the request path.',
    'The module graph has no cycles, and a `no-circular` rule checks it.',
  ],
  glossary: [
    'deployable-unit',
    'monolith',
    'modular-monolith',
    'architecture-module',
    'module-public-interface',
    'module-boundary',
    'dependency-rule',
    'schema-per-module',
    'process-role',
    'shared-fate',
  ],
};
