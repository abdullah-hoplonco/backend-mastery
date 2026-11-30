import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'graphql',
    term: 'GraphQL',
    definition:
      'A query language for APIs. The client sends a query that selects fields and nested objects, and one endpoint returns exactly that shape.',
    aws: 'AWS AppSync',
    gcp: 'Apigee (GraphQL policy)',
    azure: 'Azure API Management (GraphQL APIs)',
  },
  {
    id: 'graphql-resolver',
    term: 'GraphQL resolver',
    definition:
      'The server function that returns the value of one field. For a list, the executor calls the child resolver once for each element.',
  },
  {
    id: 'request-loader',
    term: 'Request loader',
    definition:
      'A per-request object that collects the keys that resolvers ask for in one event-loop tick, and fetches them with one batch query. The DataLoader library is the common example. It also caches by key.',
  },
  {
    id: 'query-cost-analysis',
    term: 'Query cost analysis',
    definition:
      'A check that runs before execution. It estimates the work of a query from its fields and list sizes, and rejects the query when the estimate is above a limit.',
  },
  {
    id: 'query-depth-limit',
    term: 'Query depth limit',
    definition:
      'A maximum nesting level for a GraphQL query, checked before execution. It stops deep queries, but not wide or aliased ones.',
  },
  {
    id: 'graphql-alias',
    term: 'GraphQL alias',
    definition:
      'A name that the client gives to a field in a query. With aliases, one request can ask for the same field many times with different arguments.',
  },
  {
    id: 'persisted-query',
    term: 'Persisted query',
    definition:
      'A query that the server knows in advance by an id or hash. Clients send only the id. With trusted documents, the server rejects any query that is not on its list.',
  },
  {
    id: 'introspection',
    term: 'Introspection',
    definition:
      'The GraphQL feature that returns the full schema of the API to any client that asks. It helps tools, and it also shows an attacker every type and field.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd08-2-resolver-tree',
    title: 'Resolver calls for one nested query',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'partner', sub: '1 request', col: 0, row: 1 },
      { id: 'ex', kind: 'service', label: 'executor', sub: 'graphql server', col: 1, row: 1 },
      { id: 'ro', kind: 'process', label: 'orders', sub: 'resolver', col: 2, row: 0 },
      { id: 'rl', kind: 'process', label: 'lineItems', sub: 'resolver', col: 2, row: 1 },
      { id: 'rp', kind: 'process', label: 'product', sub: 'resolver', col: 2, row: 2 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: '1,051 queries', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 'ex', kind: 'sync', label: 'query' },
      { id: 'c1', from: 'ex', to: 'ro', kind: 'sync', label: '1x' },
      { id: 'c2', from: 'ex', to: 'rl', kind: 'sync', label: '50x' },
      { id: 'c3', from: 'ex', to: 'rp', kind: 'sync', label: '1000x' },
      { id: 'd1', from: 'ro', to: 'pg', kind: 'sync' },
      { id: 'd2', from: 'rl', to: 'pg', kind: 'sync' },
      { id: 'd3', from: 'rp', to: 'pg', kind: 'sync' },
    ],
    failures: ['pg'],
  },
  {
    id: 'd08-2-dataloader',
    title: 'A per-request loader batches one tick of keys',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'rs', kind: 'process', label: 'product', sub: 'resolver x20', col: 0, row: 0 },
      { id: 'ld', kind: 'process', label: 'productLoader', sub: 'per request', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'tick ends', sub: 'then dispatch', col: 1, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'rs', to: 'ld', kind: 'sync', label: 'load(id) x20' },
      { id: 'b1', from: 'ld', to: 'db', kind: 'sync', label: 'ANY($1)' },
      { id: 'b2', from: 'db', to: 'ld', kind: 'reply', label: '20 rows', labelSide: 'b' },
      { id: 'l2', from: 'ld', to: 'rs', kind: 'reply', label: 'key order', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Twenty `product` resolvers each call `load(id)`. The loader stores the keys and returns a promise for each one.',
        active: ['rs', 'ld', 'l1'],
        packet: 'l1',
      },
      {
        caption: 'The current event-loop tick ends. No more keys can arrive for this batch.',
        active: ['ld', 'nt'],
      },
      {
        caption: 'The loader calls the batch function once: `SELECT ... WHERE id = ANY($1)` with 20 ids.',
        active: ['ld', 'db', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'The rows come back in any order. The batch function returns one result per key, in key order.',
        active: ['db', 'ld', 'b2', 'l2'],
        packet: 'l2',
      },
    ],
  },
  {
    id: 'd08-2-cost-tree',
    title: 'Worst-case cost multiplies down each path',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'q', kind: 'note', label: 'query', sub: 'root', col: 1, row: 0 },
      { id: 'o', kind: 'note', label: 'orders', sub: 'x50 (first: 50)', col: 1, row: 1 },
      { id: 'li', kind: 'note', label: 'lineItems', sub: 'x20 each', col: 1, row: 2 },
      { id: 'p', kind: 'note', label: 'product', sub: 'x1 each', col: 1, row: 3 },
      { id: 't', kind: 'note', label: 'worst case', sub: '50 x 20 = 1,000', col: 2, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'q', to: 'o', kind: 'link' },
      { id: 'e2', from: 'o', to: 'li', kind: 'link' },
      { id: 'e3', from: 'li', to: 'p', kind: 'link' },
      { id: 'e4', from: 'p', to: 't', kind: 'link' },
    ],
  },
  {
    id: 'd08-2-graphql-http',
    title: 'GraphQL errors inside an HTTP 200',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'c', kind: 'client', label: 'partner', col: 0, row: 0 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: '5xx alarm: 0', col: 1, row: 0 },
      { id: 's', kind: 'service', label: 'graphql', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: '200 + errors', sub: 'partial data', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'c', to: 'lb', kind: 'sync', label: 'POST /graphql' },
      { id: 'r2', from: 'lb', to: 's', kind: 'sync' },
      { id: 'r3', from: 's', to: 'lb', kind: 'reply', label: 'HTTP 200', labelSide: 'b' },
      { id: 'r4', from: 's', to: 'n', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '08.2',
  title: 'GraphQL on the server: resolver batching and query cost',
  minutes: 22,
  objectives: [
    'Find a missing resolver batch and a missing query-cost limit in a GraphQL server.',
    'Calculate the worst-case resolver calls of a nested query from its list sizes.',
    'Find a request loader that is shared across requests, and state the data leak it causes.',
  ],
  pretest: [
    {
      id: '08.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A GraphQL query asks for 50 orders, each with 20 line items, each with its product. Each resolver runs one SQL query, with no batching. How many SQL queries does one request make?',
      options: [
        {
          id: 'a',
          text: '1,051: 1 for orders, 50 for line items, and 1,000 for products.',
          correct: true,
          why: 'The executor calls the line-items resolver once per order and the product resolver once per line item. Each nested list multiplies the calls.',
        },
        {
          id: 'b',
          text: '3: one for each level of the query.',
          correct: false,
          why: 'This is the count after batching with a loader. Without a batch, each element of a list calls its child resolver on its own.',
        },
        {
          id: 'c',
          text: '1: the server joins the whole query into one SQL statement.',
          correct: false,
          why: 'A plain GraphQL server does not translate a query into SQL. Each field resolver runs its own code.',
        },
        {
          id: 'd',
          text: '71: 1 + 50 + 20.',
          correct: false,
          why: 'The 20 line items are per order. There are 50 × 20 = 1,000 line items, so 1,000 product calls.',
        },
      ],
      explanation:
        'Count resolver calls by multiplying the list sizes down each path. This is the N+1 pattern of lesson 07.8, once per list level.',
    },
    {
      id: '08.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent creates one DataLoader for products at module scope, so all requests share it. Products have prices per tenant. What happens in production?',
      options: [
        {
          id: 'a',
          text: 'Requests get cached rows from other requests: other tenants\' data and old prices, with no error.',
          correct: true,
          why: 'DataLoader caches each key for the life of the loader object. A module-scope loader lives as long as the process, and it has no tenant context.',
        },
        {
          id: 'b',
          text: 'Batching becomes more efficient, with no other effect.',
          correct: false,
          why: 'Batches still form per tick. The shared part is the cache, which never expires and crosses users.',
        },
        {
          id: 'c',
          text: 'The server fails at startup, because a loader needs a request.',
          correct: false,
          why: 'A loader is a plain object. Nothing checks its scope, so the defect passes tests with one user.',
        },
        {
          id: 'd',
          text: 'Memory stays flat, because DataLoader removes old keys.',
          correct: false,
          why: 'The default cache has no eviction. Memory grows with every distinct key that the process loads.',
        },
      ],
      explanation: 'Create every loader in the per-request context. The cache is a request-level cache, not an application cache.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A GraphQL API for partner integrations runs on 6 tasks. One partner queries 50 orders, each with 20 line items, each with its product. One request makes 1 + 50 + 1,000 = 1,051 database queries.',
    },
    {
      kind: 'p',
      text: 'The partner sends 20 such requests per second. Database QPS goes from 800 to about 22,000, and the p99 latency of all partners goes to 4 s. The HTTP 5xx alarm stays green.',
    },
  ],
  segments: [
    {
      id: '08.2.s1',
      heading: 'Resolver execution',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:graphql}}, each field has a {{term:graphql-resolver|resolver}}. The executor walks the query tree from the root. A list field calls the child resolver once for each element. So each nested list level adds an {{term:n-plus-one-query|N+1 pattern}}, as lesson 07.8 shows for ORM code.',
        },
        { kind: 'diagram', diagramId: 'd08-2-resolver-tree', caption: 'One request, three resolver levels, 1,051 database queries.' },
        {
          kind: 'ask',
          question: 'The same API served one partner with 5 orders per query for a year with no problem. Why does the defect appear only now?',
          answer:
            'With 5 orders and 3 line items, one request makes 1 + 5 + 15 = 21 queries. The client controls the list sizes, so the query count grows with the shape of the query. Tests with small data never show the multiplier.',
        },
      ],
    },
    {
      id: '08.2.s2',
      heading: 'Batch with a per-request loader',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:request-loader}} collects the keys that resolvers ask for in the same event-loop tick. Then it calls one batch function, for example `WHERE id = ANY($1)`. The batch function must return one result for each key, in key order.',
        },
        { kind: 'diagram', diagramId: 'd08-2-dataloader', caption: 'Step through one batch: collect, wait for the tick, query once, return in key order.' },
        {
          kind: 'p',
          text: 'The loader also caches by key, for the life of the loader object. So create one loader per request, in the context function. With batching, the scenario query makes 3 queries instead of 1,051.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A loader at module scope shares its cache across users and tenants, and it keeps stale values for the life of the process. Its batch function also has no request context, so it cannot filter by tenant. This is a data leak, not only a performance defect.',
        },
      ],
    },
    {
      id: '08.2.s3',
      heading: 'Query cost: the client chooses the shape',
      blocks: [
        {
          kind: 'p',
          text: 'The worst-case cost of a path is the product of the list sizes on it. Batching decreases the number of queries, but the rows still have to be read and serialized. The client also controls nesting depth and {{term:graphql-alias|aliases}}, which repeat one field many times in one request.',
        },
        { kind: 'diagram', diagramId: 'd08-2-cost-tree', caption: 'Multiply the list sizes down each path to get the worst case.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'A {{term:query-depth-limit}}, for example 8 levels.',
            'A maximum cost from static {{term:query-cost-analysis}}, which uses the `first` arguments as multipliers.',
            'A {{term:page-size-limit}} on each list argument, for example `first` at most 100.',
            'A maximum alias count per request.',
            'An execution timeout as the last limit.',
          ],
        },
        {
          kind: 'p',
          text: 'Limits 1 to 4 run before execution, so a rejected query costs almost nothing. The timeout runs during execution, so the server already spent the work. In AWS AppSync, the query depth limit and the resolver count limit are API settings. The depth limit is off by default, and the default resolver count limit is 10,000. Set both explicitly.',
        },
      ],
    },
    {
      id: '08.2.s4',
      heading: 'GraphQL over HTTP: errors, rate limits, and known queries',
      blocks: [
        {
          kind: 'p',
          text: 'Many servers return HTTP `200` with an `errors` array and partial data when a resolver fails. Dashboards that count only 5xx do not show these failures. Count errors per operation name in the server metrics.',
        },
        { kind: 'diagram', diagramId: 'd08-2-graphql-http', caption: 'The balancer sees a 200. The body holds the error.' },
        {
          kind: 'p',
          text: 'One request can carry many aliased mutations, for example 500 `login` attempts. A rate limit per request counts this as 1. So count operations or cost in the rate limit.',
        },
        {
          kind: 'p',
          text: '{{term:persisted-query|Persisted queries}} let first-party clients send only known operation ids. The server then rejects every other query. Turn off {{term:introspection}} in production as hardening, but do not count on it as a cost control.',
        },
        {
          kind: 'ask',
          question: 'An attacker cannot see the schema, because introspection is off. Does this stop a cost attack?',
          answer:
            'No. The attacker can read field names from your own client traffic or guess them from error messages. Only limits that check each query before execution stop a cost attack.',
        },
      ],
    },
  ],
  worked: {
    title: 'Set the limits for the partner query',
    problem: [
      {
        kind: 'p',
        text: 'The partner query asks for `orders(first: 50) { lineItems(first: 20) { product { name price } } }`. Calculate its worst-case cost, then set the depth, page-size, and cost limits. The database budget for this API is 300,000 row reads per second, and the API serves up to 50 such requests per second.',
      },
    ],
    steps: [
      { text: 'Draw the query tree: root, then `orders`, then `lineItems`, then `product`. The query has three list or object levels below the root.', fade: 0 },
      {
        text: 'Multiply the list sizes on each path: 50 orders, 50 × 20 = 1,000 line items, and 1,000 products. With 1 point per object, the cost is 2,050.',
        fade: 1,
      },
      { text: 'Count resolver queries before batching: 1 + 50 + 1,000 = 1,051.', fade: 0 },
      {
        text: 'Count queries after batching with per-request loaders: 1 for orders, 1 for all line items, and 1 for all products. The total is 3.',
        fade: 0,
      },
      { text: 'Set the maximum page size to 100 on every list argument, and the depth limit to 8.', fade: 0 },
      {
        text: 'Set the cost limit to 4,000: about 2 times the largest real query. Check: 4,000 rows × 50 requests per second = 200,000 row reads per second, inside the budget of 300,000.',
        fade: 2,
      },
    ],
    result:
      'Depth 8, page size 100, and cost 4,000 reject the dangerous shapes before execution. The real partner query costs 2,050, so it still passes.',
  },
  failureModes: [
    {
      title: 'N+1 under nested lists',
      symptom: 'Database QPS increases more than 20 times after one partner changes its query. The p99 latency of all partners increases.',
      signals:
        'Database queries per GraphQL request increase from about 3 to more than 1,000. A trace shows hundreds of identical `SELECT ... FROM line_items WHERE order_id = $1` spans under one request.',
      fix: 'Add a per-request loader with a batch function for each list-to-child path.',
    },
    {
      title: 'Cost attack with deep nesting or aliases',
      symptom: 'One task goes to 100% CPU. Other requests on that task time out.',
      signals:
        'Request duration p99 sits at the execution timeout. Logs show one operation name that runs for 30 s, with a body of many kilobytes and hundreds of aliases.',
      fix: 'Add static depth, cost, and alias limits before execution, and a page-size cap on every list argument.',
    },
    {
      title: 'A shared loader leaks data',
      symptom: 'No error. Tenant B sees the product price of tenant A, or old prices after an update.',
      signals:
        'Support tickets about wrong prices that a restart fixes for a while. The heap size grows with process uptime, and a heap snapshot shows a large DataLoader cache map.',
      fix: 'Create every loader in the per-request context. Scope its batch query by the tenant of the caller.',
    },
  ],
  drill: {
    id: '08.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['a', 'b'],
    prompt:
      'An agent wrote the partner GraphQL server. Partners are tenants, and each tenant has its own products and prices. The API runs on 6 tasks. Mark the lines that block approval.',
    artifact: {
      title: 'partner-api/server.ts',
      language: 'ts',
      lines: [
        "import { ApolloServer } from '@apollo/server';",
        "import { startStandaloneServer } from '@apollo/server/standalone';",
        "import DataLoader from 'dataloader';",
        "import { pool, scopedDb, type Db } from './db';",
        "import { typeDefs } from './schema';",
        "import { authenticate } from './auth';",
        '',
        'type Ctx = { tenantId: string; db: Db };',
        '',
        '// Batch product lookups: one query per tick instead of one per line item.',
        'const productLoader = new DataLoader(async (ids: readonly string[]) => {',
        '  const { rows } = await pool.query(',
        "    'SELECT id, name, price_cents FROM products WHERE id = ANY($1)',",
        '    [ids],',
        '  );',
        '  const byId = new Map(rows.map((r) => [r.id, r]));',
        '  return ids.map((id) => byId.get(id) ?? null);',
        '});',
        '',
        'const resolvers = {',
        '  Query: {',
        '    orders: (_: unknown, args: { first?: number; after?: string }, ctx: Ctx) =>',
        '      ctx.db.listOrders({ first: args.first ?? 20, after: args.after }),',
        '    product: (_: unknown, args: { id: string }) => productLoader.load(args.id),',
        '  },',
        '  Order: {',
        '    lineItems: (order: { id: string }, _: unknown, ctx: Ctx) =>',
        "      ctx.db.query('SELECT * FROM line_items WHERE order_id = $1 ORDER BY position', [order.id]),",
        '  },',
        '  LineItem: {',
        '    product: (item: { product_id: string }) => productLoader.load(item.product_id),',
        '  },',
        '};',
        '',
        'const server = new ApolloServer<Ctx>({',
        '  typeDefs,',
        '  resolvers,',
        "  introspection: process.env.NODE_ENV !== 'production',",
        '});',
        '',
        'await startStandaloneServer(server, {',
        '  listen: { port: 4000 },',
        '  context: async ({ req }) => {',
        '    const caller = await authenticate(req.headers.authorization);',
        '    return { tenantId: caller.tenantId, db: scopedDb(caller.tenantId) };',
        '  },',
        '});',
      ],
    },
    defects: [
      {
        lines: [27, 28],
        title: 'The `lineItems` resolver queries once per order',
        why: 'The executor calls this resolver once for each order in the list. A query for 50 orders makes 50 line-item queries, and deeper lists multiply it. The product loader batches products, but this level has no batch.',
        fix: 'Add a per-request `lineItemsByOrder` loader: `WHERE order_id = ANY($1)`, then group the rows by order id and return one array per key, in key order.',
      },
      {
        lines: [23, 35],
        title: 'No depth, cost, or page-size limit',
        why: 'The server config has no `validationRules`, so any depth and any alias count run. `first` has no maximum, so `first: 100000` reads the whole table. One request can hold a task at 100% CPU.',
        fix: 'Cap `first` at 100 in the resolver or schema. Add `validationRules: [depthLimit(8)]` and an alias limit. Add a cost check with a maximum of 4,000. It must run before execution and read the query variables, for example `getComplexity` from `graphql-query-complexity` in a plugin hook.',
      },
      {
        lines: [11, 13, 24, 31],
        title: 'The product loader lives at module scope and crosses tenants',
        why: 'One loader serves every request for the life of the process. Its cache returns rows that another tenant loaded, and old prices after updates. Its query has no tenant filter, so `Query.product(id)` returns any tenant\'s product by id.',
        fix: 'Create the loader in the context function, next to `scopedDb`. Filter the batch query by the caller\'s tenant: `WHERE tenant_id = $1 AND id = ANY($2)`.',
      },
    ],
    decoys: [
      {
        lines: [38],
        why: 'Introspection is on only outside production. This is the Apollo Server 4 default and acceptable hardening.',
      },
      {
        lines: [17],
        why: 'The batch function maps the rows back to the keys and returns one result per key, in key order. This is the correct pattern.',
      },
    ],
    explanation:
      'The three defects look like normal resolver code, and all of them pass tests with one tenant and small data. The batching gap and the missing limits show under load. The shared loader shows as wrong data for another tenant, with no error.',
  },
  retrieval: [
    {
      id: '08.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A query asks for `users(first: 100) { posts(first: 50) { comments(first: 20) { author { name } } } }`. Each resolver makes one database query, with no batching. How many database queries does one request make in the worst case?',
      unit: 'queries',
      answer: 105101,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'Users: 1 query for the root list.',
        'Posts: 1 query per user = 100.',
        'Comments: 1 query per post = 100 × 50 = 5,000.',
        'Author: 1 query per comment = 5,000 × 20 = 100,000.',
        'Total: 1 + 100 + 5,000 + 100,000 = 105,101.',
      ],
      explanation:
        'The last level dominates: it is the product of all list sizes above it. A cost limit that uses the `first` arguments rejects this query before any resolver runs.',
    },
    {
      id: '08.2.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['a'],
      prompt: 'Put the steps that a GraphQL server does for one request in order.',
      items: [
        { id: 'a', text: 'Parse the query text into a document.' },
        { id: 'b', text: 'Validate the document, including the depth, cost, and alias rules.' },
        { id: 'c', text: 'Run the root resolver.' },
        { id: 'd', text: 'Child resolvers call `load(key)` on the per-request loaders.' },
        { id: 'e', text: 'The tick ends, and each loader runs one batch query.' },
        { id: 'f', text: 'Serialize `data` and `errors` into the response.' },
      ],
      explanation:
        'Limits in the validation step reject a query before any resolver runs. A timeout only stops a query after the work started.',
    },
    {
      id: '08.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A GraphQL API has a rate limit of 100 requests per minute per IP address. An attacker sends 100 requests per minute from one IP. Each request holds 500 aliased `login` mutations, each with a different password. How many password checks does the server run per minute from this IP?',
      options: [
        {
          id: 'a',
          text: 'Up to 50,000: 100 requests × 500 aliased mutations.',
          correct: true,
          why: 'The rate limit counts requests. Each request runs all its aliased fields, so each request is 500 login attempts.',
        },
        {
          id: 'b',
          text: '100, because the rate limit counts each login.',
          correct: false,
          why: 'An HTTP rate limit sees one request. It cannot see how many operations the body holds.',
        },
        {
          id: 'c',
          text: '500, because the server rejects the later requests.',
          correct: false,
          why: 'All 100 requests are under the limit. Each one carries 500 attempts.',
        },
        {
          id: 'd',
          text: '0, because GraphQL does not permit the same mutation twice in one request.',
          correct: false,
          why: 'Aliases exist for this purpose: the same field many times with different arguments.',
        },
      ],
      explanation:
        'Rate-limit GraphQL by operation count or by cost, and cap the alias count. Rate-limit login by account as well as by IP.',
    },
    {
      id: '08.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A GraphQL resolver fails for 30% of calls after a deploy. The ALB 5xx alarm and the HTTP error-rate dashboard show nothing. Which signal shows the failure?',
      options: [
        {
          id: 'a',
          text: 'A server metric that counts entries in the `errors` array, per operation name.',
          correct: true,
          why: 'The server returns `200` with an `errors` array and partial data. Only a metric inside the GraphQL layer sees it.',
        },
        {
          id: 'b',
          text: 'The ALB `HTTPCode_Target_4XX_Count` metric.',
          correct: false,
          why: 'The responses are `200`. The 4xx count does not change.',
        },
        {
          id: 'c',
          text: 'The request latency p99.',
          correct: false,
          why: 'A failing resolver can be fast. Latency can stay flat or even drop.',
        },
        {
          id: 'd',
          text: 'The CPU of the GraphQL tasks.',
          correct: false,
          why: 'A failure does not need more CPU. This metric does not separate success from failure.',
        },
      ],
      explanation: 'For GraphQL, the HTTP status is not the result. Measure errors per operation in the server.',
    },
    {
      id: '08.2.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'An agent wrote a batch function for a user loader. Mark the line that blocks approval.',
      artifact: {
        title: 'loaders/users.ts',
        language: 'ts',
        lines: [
          'export function makeUserLoader(db: Db, tenantId: string) {',
          '  return new DataLoader(async (ids: readonly string[]) => {',
          '    const { rows } = await db.query(',
          "      'SELECT id, name, email FROM users WHERE tenant_id = $1 AND id = ANY($2)',",
          '      [tenantId, ids],',
          '    );',
          '    return rows;',
          '  });',
          '}',
        ],
      },
      defects: [
        {
          lines: [7],
          title: 'The batch function returns rows in database order, not key order',
          why: 'DataLoader matches results to keys by position. PostgreSQL returns rows in any order, and it returns fewer rows when an id does not exist. Resolvers then get the wrong user, or DataLoader rejects the batch because the lengths differ.',
          fix: 'Build a map by id and return `ids.map((id) => byId.get(id) ?? null)`.',
        },
      ],
      decoys: [
        {
          lines: [1],
          why: 'A factory that takes the tenant id is correct. The context function calls it once per request.',
        },
      ],
      explanation:
        'The batch contract is one result per key, in key order. Missing keys must return `null` or an error at their position.',
    },
  ],
  checklist: [
    'Each list-to-child path uses a batch loader, and each loader is created per request.',
    'Each batch function returns one result per key, in key order, and filters by the tenant of the caller.',
    'Depth, cost, page-size, and alias limits run before execution.',
    'Metrics count GraphQL errors per operation, not only HTTP status codes.',
    'Rate limits count operations or cost, not only requests.',
  ],
  glossary: [
    'graphql',
    'graphql-resolver',
    'request-loader',
    'query-cost-analysis',
    'query-depth-limit',
    'graphql-alias',
    'persisted-query',
    'introspection',
  ],
};
