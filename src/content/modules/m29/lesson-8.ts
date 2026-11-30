import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'architecture-cell',
    term: 'Cell',
    definition:
      'A full, independent copy of a stack (compute, database, queue) that serves a fixed subset of customers. A failure or a bad deploy in one cell stays in that cell.',
    aws: 'Often one AWS account per cell',
    gcp: 'One project per cell',
    azure: 'One subscription per cell',
  },
  {
    id: 'cell-based-architecture',
    term: 'Cell-based architecture',
    definition:
      'A design that splits the customers over many equal cells behind a thin router. With N equal cells, one bad cell affects about 1/N of the customers.',
  },
  {
    id: 'cell-key',
    term: 'Cell key',
    definition:
      'The value that decides the cell of a request, such as the tenant ID. It must be in every request, and it must come from the authenticated identity.',
  },
  {
    id: 'cell-router',
    term: 'Cell router',
    definition:
      'The thin layer that maps a cell key to a cell and forwards the request. It keeps the map in memory, has no business logic, and makes no cross-cell calls.',
  },
  {
    id: 'cell-placement',
    term: 'Cell placement',
    definition:
      'The rule that assigns a new customer to a cell, for example the least full cell under the maximum size. Very large tenants get their own cell.',
  },
  {
    id: 'maximum-cell-size',
    term: 'Maximum cell size',
    definition:
      'The largest load or customer count that one cell may hold, proved by a load test at that size. A new cell opens before any cell passes it.',
  },
  {
    id: 'cell-deploy-wave',
    term: 'Deploy wave (cells)',
    definition:
      'One step of a rollout across cells: one cell first, a bake time with health checks, then larger groups of cells. A bad change stops in the first wave.',
  },
  {
    id: 'shuffle-sharding',
    term: 'Shuffle sharding',
    definition:
      'Giving each customer a random set of k of the n nodes. A poison customer stops only its k nodes; another customer is fully down only if it has the same k nodes.',
  },
  {
    id: 'shuffle-shard',
    term: 'Shard (shuffle sharding)',
    definition: 'The set of k nodes that one customer uses. With n = 8 and k = 2 there are C(8, 2) = 28 different shards.',
  },
  {
    id: 'poison-customer',
    term: 'Poison customer',
    definition:
      'A customer whose requests crash or overload the nodes that serve them, such as a payload that crashes the parser. Retries spread the damage to every node they reach.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-8-cells',
    title: 'Four cells behind a thin router',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'c1', kind: 'service', label: 'api', col: 1, row: 0 },
      { id: 'd1', kind: 'datastore', label: 'db + queue', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: '1 of 4 = 25%', sub: 'customers hit', col: 3, row: 0 },
      { id: 'rt', kind: 'balancer', label: 'cell router', col: 0, row: 1 },
      { id: 'c2', kind: 'service', label: 'api', col: 1, row: 1 },
      { id: 'd2', kind: 'datastore', label: 'db + queue', col: 2, row: 1 },
      { id: 'c3', kind: 'service', label: 'api', col: 1, row: 2 },
      { id: 'd3', kind: 'datastore', label: 'db + queue', col: 2, row: 2 },
      { id: 'c4', kind: 'service', label: 'api', col: 1, row: 3 },
      { id: 'd4', kind: 'datastore', label: 'db + queue', col: 2, row: 3 },
    ],
    edges: [
      { id: 'r1', from: 'rt', to: 'c1', kind: 'sync' },
      { id: 'r2', from: 'rt', to: 'c2', kind: 'sync' },
      { id: 'r3', from: 'rt', to: 'c3', kind: 'sync' },
      { id: 'r4', from: 'rt', to: 'c4', kind: 'sync' },
      { id: 'x1', from: 'c1', to: 'd1', kind: 'sync' },
      { id: 'x2', from: 'c2', to: 'd2', kind: 'sync' },
      { id: 'x3', from: 'c3', to: 'd3', kind: 'sync' },
      { id: 'x4', from: 'c4', to: 'd4', kind: 'sync' },
    ],
    groups: [
      { id: 'g1', label: 'cell 1', col: 1, row: 0, w: 2, h: 1 },
      { id: 'g2', label: 'cell 2', col: 1, row: 1, w: 2, h: 1 },
      { id: 'g3', label: 'cell 3', col: 1, row: 2, w: 2, h: 1 },
      { id: 'g4', label: 'cell 4', col: 1, row: 3, w: 2, h: 1 },
    ],
    failures: ['c3', 'd3'],
  },
  {
    id: 'd29-8-cell-router',
    title: 'A thin, static cell router',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', sub: 'bearer token', col: 0, row: 0 },
      { id: 'rt', kind: 'balancer', label: 'cell router', sub: 'map in memory', col: 1, row: 0 },
      { id: 'ca', kind: 'service', label: 'cell 07', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'key from token', sub: 'never a header', col: 0, row: 1 },
      { id: 'ms', kind: 'datastore', label: 'cell map', sub: 'DynamoDB', col: 1, row: 1 },
      { id: 'cb', kind: 'service', label: 'cell 12', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c-r', from: 'cl', to: 'rt', kind: 'sync' },
      { id: 'r-a', from: 'rt', to: 'ca', kind: 'sync', label: 'tenant 81' },
      { id: 'r-b', from: 'rt', to: 'cb', kind: 'sync' },
      { id: 'refresh', from: 'ms', to: 'rt', kind: 'async', label: 'refresh 30 s' },
      { id: 'per-req', from: 'rt', to: 'ms', kind: 'sync', label: 'read per req', labelSide: 'b' },
    ],
    failures: ['per-req'],
  },
  {
    id: 'd29-8-shuffle-shard',
    title: 'Shuffle sharding: 8 nodes, shards of 2',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'n1', kind: 'process', label: 'node 1', col: 0, row: 0 },
      { id: 'n2', kind: 'process', label: 'node 2', col: 1, row: 0 },
      { id: 'n3', kind: 'process', label: 'node 3', col: 2, row: 0 },
      { id: 'n4', kind: 'process', label: 'node 4', col: 3, row: 0 },
      { id: 'n5', kind: 'process', label: 'node 5', col: 0, row: 1 },
      { id: 'n6', kind: 'process', label: 'node 6', col: 1, row: 1 },
      { id: 'n7', kind: 'process', label: 'node 7', col: 2, row: 1 },
      { id: 'n8', kind: 'process', label: 'node 8', col: 3, row: 1 },
      { id: 'ca', kind: 'client', label: 'customer A', sub: 'poison', col: 0, row: 2 },
      { id: 'cb', kind: 'client', label: 'customer B', sub: 'nodes 4, 7', col: 2, row: 2 },
      { id: 'cc', kind: 'client', label: 'customer C', sub: 'nodes 2, 6', col: 1, row: 2 },
      { id: 'nt', kind: 'note', label: '1/28 fully down', sub: '12/28 partial', col: 3, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'ca', to: 'n1', kind: 'sync' },
      { id: 'a4', from: 'ca', to: 'n4', kind: 'sync' },
      { id: 'b4', from: 'cb', to: 'n4', kind: 'sync' },
      { id: 'b7', from: 'cb', to: 'n7', kind: 'sync' },
      { id: 'c2', from: 'cc', to: 'n2', kind: 'sync' },
      { id: 'c6', from: 'cc', to: 'n6', kind: 'sync' },
    ],
    steps: [
      { caption: 'Customer A sends a payload that crashes the parser. Its shard is nodes 1 and 4, so its retries crash only those two nodes.', active: ['ca', 'a1', 'a4', 'n1', 'n4'], failed: ['n1', 'n4'] },
      { caption: 'Customer B shares node 4 with A. Its requests to node 4 fail, and its client retries on node 7, which works.', active: ['cb', 'b4', 'b7', 'n4', 'n7'], failed: ['n4'], packet: 'b7' },
      { caption: 'Customer C shares no node with A. It sees no impact. Only a customer with exactly nodes 1 and 4 is fully down: 1 shard of 28.', active: ['cc', 'c2', 'c6', 'n2', 'n6', 'nt'], packet: 'c2' },
    ],
  },
];

export const lesson: Lesson = {
  id: '29.8',
  title: 'Blast radius: cells and shuffle sharding',
  minutes: 24,
  objectives: [
    'Calculate the share of customers that one bad cell affects, with and without shuffle sharding, and select a cell boundary.',
    'Find a cell router design that makes all cells depend on one shared component.',
    'Order a deploy across cells in waves, with a small first wave and a bake time.',
  ],
  pretest: [
    {
      id: '29.8.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt: '200,000 customers are spread equally over 20 cells. A bad config breaks one cell. What share of customers is affected?',
      options: [
        { id: 'a', text: '5%: 10,000 customers.', correct: true, why: 'With N equal cells, one cell holds 1/N of the customers: 1/20 = 5%.' },
        { id: 'b', text: '100%, because all cells run the same code.', correct: false, why: 'The same code does not mean the same failure. A bad config applied to one cell stays in that cell.' },
        { id: 'c', text: '20%.', correct: false, why: 'That confuses the cell count with a percentage. One of 20 is 5%.' },
        { id: 'd', text: '0.5%.', correct: false, why: 'That would need 200 cells. Each of the 20 cells holds 10,000 customers.' },
      ],
      explanation: 'Cells cap the blast radius at 1/N, if the cells share nothing and the change reaches only one of them.',
    },
    {
      id: '29.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A cell router verifies the bearer token, then routes on the `X-Tenant-Id` header that the client sends. What can an attacker with a valid token for tenant 12 do?',
      options: [
        {
          id: 'a',
          text: 'Send `X-Tenant-Id: 81` and reach the cell of tenant 81 with a valid token.',
          correct: true,
          why: 'The router trusts a value that the client controls. If the cell also reads the header, the attacker reads another tenant\'s data.',
        },
        {
          id: 'b',
          text: 'Nothing, because the token is verified.',
          correct: false,
          why: 'The token proves who the caller is. The router does not use that identity for the cell key.',
        },
        {
          id: 'c',
          text: 'Only cause a 404, because the cell checks the path.',
          correct: false,
          why: 'Paths are often tenant-neutral, such as `/v1/orders`. The cell key decides whose data is behind it.',
        },
        {
          id: 'd',
          text: 'Nothing, because headers cannot be changed by clients.',
          correct: false,
          why: 'Clients set any header they want. Only values from the verified token are trusted.',
        },
      ],
      explanation: 'Take the cell key from the authenticated identity, such as a token claim, never from a client header (23.8).',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A SaaS API serves 200,000 customers on one fleet of 8 nodes. One customer sends a payload that crashes the parser. The client retries it on every node, and all 8 nodes crash in turn.',
    },
    {
      kind: 'p',
      text: 'All customers are down for 47 minutes. One month earlier, a bad config deploy also reached all nodes at once. An agent proposes cells. You must check the numbers and the router.',
    },
  ],
  segments: [
    {
      id: '29.8.s1',
      heading: 'Blast radius and cells',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:blast-radius}} is the share of customers that one failure affects. A {{term:architecture-cell|cell}} is a full, independent copy of the stack that serves a fixed subset of customers.',
        },
        {
          kind: 'p',
          text: 'In a {{term:cell-based-architecture}}, a failure or a bad deploy in one cell stays in that cell. With N equal cells, one bad cell affects 1/N of the customers.',
        },
        { kind: 'diagram', diagramId: 'd29-8-cells', caption: 'Cell 3 fails. Cells 1, 2, and 4 keep serving their customers.' },
      ],
    },
    {
      id: '29.8.s2',
      heading: 'The cell router must be thin and static',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:cell-router}} maps a {{term:cell-key}}, such as the tenant ID, to a cell. It keeps the map in memory and refreshes it in the background. A failure of the map store then does not stop routing.',
        },
        { kind: 'diagram', diagramId: 'd29-8-cell-router', caption: 'Background refresh is safe. A map read on every request makes the map store a shared failure point.' },
        {
          kind: 'p',
          text: 'The router has no business logic and makes no cross-cell calls. It reads the cell key from the authenticated identity, never from a client header (23.8). Every cell depends on the router, so it must be the simplest part of the system.',
        },
        {
          kind: 'ask',
          question: 'The map store fails for 10 minutes. What does a router with an in-memory map do?',
          answer:
            'It keeps routing with the last good map. Only new tenants placed in those 10 minutes are missing. A router that reads the store per request returns errors for all cells.',
        },
      ],
    },
    {
      id: '29.8.s3',
      heading: 'Select the cell boundary',
      blocks: [
        {
          kind: 'table',
          head: ['Rule', 'Why'],
          rows: [
            ['The cell key is in every request', 'The router cannot route a request without it'],
            ['No request needs two cells', 'A cross-cell call makes one cell\'s failure reach others'],
            ['A {{term:maximum-cell-size}}, proved by a load test', 'An untested size fails first in production'],
            ['Large tenants get their own cell, by a {{term:cell-placement}} rule', 'One whale tenant can fill a shared cell'],
            ['Cost per cell is known', 'Each cell has a fixed floor: database, queue, minimum compute'],
          ],
        },
        {
          kind: 'p',
          text: 'More cells give a smaller blast radius but a higher fixed cost. One AWS account per cell also separates quotas, IAM, and billing per cell. Deploy to cells in {{term:cell-deploy-wave|waves}}: one cell, a bake time, then larger waves (27.5).',
        },
      ],
    },
    {
      id: '29.8.s4',
      heading: 'Shuffle sharding',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:shuffle-sharding}}, each customer gets a random {{term:shuffle-shard|shard}} of k of the n nodes. A {{term:poison-customer}} stops only its k nodes. Another customer is fully down only if it has the same k nodes: probability 1 / C(n, k).',
        },
        { kind: 'diagram', diagramId: 'd29-8-shuffle-shard', caption: 'Step through customers A, B, and C.' },
        {
          kind: 'table',
          head: ['n = 8, k = 2: overlap with the poison shard', 'Shards', 'Share'],
          rows: [
            ['Same two nodes: fully down', '1', '1/28 ≈ 3.6%'],
            ['One shared node: works if the client retries on the other', '12', '12/28 ≈ 43%'],
            ['No shared node: no impact', '15', '15/28 ≈ 54%'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Shuffle sharding limits a poison or noisy customer. It does not limit a bad deploy that reaches all nodes, so you still deploy in waves.',
        },
      ],
    },
  ],
  worked: {
    title: 'Impact of one bad cell and one poison customer',
    problem: [
      {
        kind: 'p',
        text: '200,000 customers. Each cell has 8 nodes with shuffle shards of 2. The fixed floor of one cell is about $1,500 per month. Each of the three largest customers sends as much load as 9,000 to 12,000 average customers.',
      },
    ],
    steps: [
      { text: '20 cells: 200,000 ÷ 20 = 10,000 customers per cell. One bad cell affects 5%.', fade: 1 },
      {
        text: 'Poison customer inside a cell: 1/28 of the cell is fully down. 10,000 ÷ 28 ≈ 357 customers, 0.18% of all customers.',
        fade: 1,
      },
      {
        text: 'Partial impact: 12/28 of the cell, about 4,300 customers, lose one node and work with a retry on the other node.',
        fade: 0,
      },
      {
        text: 'Fixed cost: 20 × $1,500 = $30,000 per month. 10 cells cost $15,000 and give 10% per bad cell.',
        fade: 0,
      },
      {
        text: 'Select: 20 shared cells, a maximum of 15,000 customers per cell, load-tested at that size. Add one dedicated cell for each of the three largest customers: 23 cells, about $34,500 per month.',
        fade: 2,
      },
    ],
    result:
      'A bad shared cell affects 5% of customers. A poison customer fully stops 0.18%. The cost is about $34,500 per month, against a 47-minute outage of all customers.',
  },
  failureModes: [
    {
      title: 'The router stops all cells',
      symptom: 'All customers get 503, but every cell is healthy.',
      signals:
        'All cell dashboards are green. Router 5xx is at 100%. Router logs show `cell map unavailable` after `ProvisionedThroughputExceededException` on the map table, one lookup per request.',
      fix: 'An in-memory map with a background refresh. Keep the last good map when a refresh fails.',
    },
    {
      title: 'A cross-cell dependency',
      symptom: 'A failure in cell 3 raises errors in all 20 cells.',
      signals:
        'Traces show calls from each cell to a shared `billing` service that runs in cell 3. Error rate in every cell rises at the same minute.',
      fix: 'Move shared services out of the cells with their own isolation, or copy them into each cell.',
    },
    {
      title: 'A large tenant overflows a cell',
      symptom: 'One cell is slow for all its customers.',
      signals:
        'Cell 7 CPU at 95% and p99 at 2 s, while the other cells are at 30%. One tenant sends 60% of the cell\'s requests.',
      fix: 'A dedicated cell for the tenant, and a placement rule with a size limit per cell.',
    },
  ],
  drill: {
    id: '29.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'Review the agent cell design: the note, the router, and the deploy pipeline. Mark the defects that let one failure or one caller reach more than one cell.',
    artifact: {
      title: 'design/cells.md, router/src/route.ts, .github/workflows/deploy-cells.yml',
      language: 'ts',
      lines: [
        '# Cells for the public API (agent note)',
        '- 20 cells, max 15,000 customers per cell (load-tested at 18,000).',
        '- Cell key: tenant ID. The map tenantId -> cellUrl is in DynamoDB table cell-map.',
        '- The router is stateless and holds no data.',
        '',
        '// router/src/route.ts',
        'const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));',
        'export async function route(req: IncomingMessage): Promise<string> {',
        '  const claims = await verifyJwt(req.headers.authorization); // 401 on a bad token',
        "  const tenantId = req.headers['x-tenant-id'] as string;",
        '  try {',
        "    const out = await ddb.send(new GetCommand({ TableName: 'cell-map', Key: { tenantId } }));",
        '    return out.Item!.cellUrl as string;',
        '  } catch {',
        "    throw new HttpError(503, 'cell map unavailable');",
        '  }',
        '}',
        '',
        '# .github/workflows/deploy-cells.yml',
        'jobs:',
        '  deploy:',
        '    needs: list-cells',
        '    strategy:',
        '      fail-fast: false',
        '      max-parallel: 20',
        '      matrix:',
        '        cell: ${{ fromJSON(needs.list-cells.outputs.cells) }}',
        '    steps:',
        '      - run: ./scripts/deploy.sh "${{ matrix.cell }}" "${{ github.sha }}"',
      ],
    },
    defects: [
      {
        lines: [10],
        title: 'Security: the cell key comes from a client header, not from the verified token',
        why: 'Line 9 verifies the token, but line 10 ignores `claims`. A caller with a valid token for tenant 12 sends `X-Tenant-Id: 81` and reaches tenant 81\'s cell.',
        fix: 'Use the tenant claim from the verified token: `const tenantId = claims.tenant_id`. Reject a request whose header disagrees with the claim.',
      },
      {
        lines: [3, 4, 12, 15],
        title: 'Every request reads the global map table, so its failure stops all cells',
        why: 'The note calls the router stateless, but each request depends on `cell-map`. A throttle or an outage of that one table returns 503 for all 20 cells at once.',
        fix: 'Load the map into memory at start and refresh it in the background, for example every 30 s. Keep the last good map when a refresh fails.',
      },
      {
        lines: [24, 25],
        title: 'The pipeline deploys to all 20 cells at once',
        why: '`max-parallel: 20` with `fail-fast: false` sends a bad build to every cell together. It recreates the month-old incident: one bad config on every node.',
        fix: 'Deploy in waves: one cell, a bake time with health checks, then 2 cells, then larger groups. Stop the rollout on a failed wave.',
      },
    ],
    decoys: [
      {
        lines: [2],
        why: 'The note sets a maximum cell size and a load test above it. This is correct.',
      },
      {
        lines: [9],
        why: 'The token check itself is correct. The defect is that the next line does not use its result.',
      },
    ],
    explanation:
      'Each defect breaks the isolation in a different layer. The security defect lets one caller cross cells. The map lookup makes one table a shared dependency. The pipeline makes one deploy a shared change.',
  },
  retrieval: [
    {
      id: '29.8.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A cell has 8 nodes. Each customer uses a random shuffle shard of 2 nodes. A poison customer crashes its two nodes. What percentage of the cell\'s customers is fully down?',
      unit: '%',
      answer: 3.6,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Number of shards: C(8, 2) = 8 × 7 ÷ 2 = 28.',
        'A customer is fully down only with the same two nodes: 1 shard of 28.',
        '1 ÷ 28 ≈ 3.6%.',
      ],
      explanation: 'Without shuffle sharding, the poison customer would stop the whole cell: 100% of its customers.',
    },
    {
      id: '29.8.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        '200,000 customers. Each cell costs about $1,500 per month as a floor. The business accepts that one failure can affect at most 5% of customers. How many cells do you select?',
      options: [
        {
          id: 'a',
          text: '20 cells, $30,000 per month, 5% per bad cell.',
          correct: true,
          why: 'It is the smallest count that meets the 5% limit. More cells cost more with no stated need.',
        },
        {
          id: 'b',
          text: '10 cells, $15,000 per month.',
          correct: false,
          why: 'One bad cell then affects 10%, above the accepted limit.',
        },
        {
          id: 'c',
          text: '100 cells, $150,000 per month.',
          correct: false,
          why: 'It gives 1% per cell, but costs five times more than the limit needs. Operations also grow with the cell count.',
        },
        {
          id: 'd',
          text: 'One large cell with shuffle sharding only.',
          correct: false,
          why: 'Shuffle sharding limits a poison customer, not a bad deploy or a database failure. Those still reach 100%.',
        },
      ],
      explanation: 'Set the cell count from the blast-radius limit, then check the fixed cost. State both numbers in the decision.',
    },
    {
      id: '29.8.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd29-8-shuffle-shard',
      prompt: 'Customer A is the poison customer on nodes 1 and 4. Match each customer to its impact.',
      pairs: [
        { id: 'a', left: 'Customer on nodes 1 and 4', right: 'Fully down' },
        { id: 'b', left: 'Customer B on nodes 4 and 7', right: 'Works with a retry on node 7' },
        { id: 'c', left: 'Customer C on nodes 2 and 6', right: 'No impact' },
      ],
      explanation: 'Impact depends on the overlap with the poison shard: two shared nodes, one shared node, or none.',
    },
    {
      id: '29.8.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Order a deploy of a new release across 20 cells.',
      items: [
        { id: 'a', text: 'Deploy to one canary cell with low-risk customers.' },
        { id: 'b', text: 'Bake for 1 hour and compare its error rate and latency with the other cells.' },
        { id: 'c', text: 'Deploy to 2 more cells, and bake again.' },
        { id: 'd', text: 'Deploy to 25% of the cells, and bake again.' },
        { id: 'e', text: 'Deploy to the remaining cells.' },
      ],
      explanation: 'The first wave is small so that a bad change affects one cell. Bake time lets slow failures, such as a memory leak, show before the next wave.',
    },
    {
      id: '29.8.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review the agent Terraform for the cell accounts. Mark any defect, or approve the change if it is correct.',
      artifact: {
        title: 'infra/org/cells.tf',
        language: 'hcl',
        lines: [
          'resource "aws_organizations_organizational_unit" "cells" {',
          '  name      = "cells"',
          '  parent_id = var.workloads_ou_id',
          '}',
          '',
          'resource "aws_organizations_account" "cell" {',
          '  for_each          = toset([for i in range(1, 21) : format("cell-%02d", i)])',
          '  name              = "api-${each.key}"',
          '  email             = "aws+api-${each.key}@example.com"',
          '  parent_id         = aws_organizations_organizational_unit.cells.id',
          '  close_on_deletion = false',
          '  lifecycle { prevent_destroy = true }',
          '}',
          '',
          'data "aws_iam_policy_document" "cells_regions" {',
          '  statement {',
          '    sid         = "DenyOutsideApprovedRegions"',
          '    effect      = "Deny"',
          '    not_actions = ["iam:*", "organizations:*", "route53:*", "cloudfront:*", "sts:*", "support:*"]',
          '    resources   = ["*"]',
          '    condition {',
          '      test     = "StringNotEquals"',
          '      variable = "aws:RequestedRegion"',
          '      values   = ["us-east-1", "us-west-2"]',
          '    }',
          '  }',
          '}',
          'resource "aws_organizations_policy" "cells_regions" {',
          '  name    = "cells-regions-only"',
          '  type    = "SERVICE_CONTROL_POLICY"',
          '  content = data.aws_iam_policy_document.cells_regions.json',
          '}',
          'resource "aws_organizations_policy_attachment" "cells" {',
          '  policy_id = aws_organizations_policy.cells_regions.id',
          '  target_id = aws_organizations_organizational_unit.cells.id',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. Each cell is its own account under one OU, so quotas, IAM, and billing are separate per cell. Line 19 looks wide, but it only exempts global services from the Region condition, not regional services such as EC2 or RDS. The AWS example policy lists more global services, but most of them send their calls to us-east-1, which is allowed here. Line 12 blocks an accidental destroy, and line 11 keeps an account open if a destroy runs. The SCP attaches to the OU, so new cells get it too.',
    },
  ],
  checklist: [
    'The design states the blast radius in numbers for one bad cell and for one poison customer.',
    'The router keeps the map in memory and keeps routing when the map store fails.',
    'The router takes the cell key from the authenticated identity, never from a client header.',
    'No request or service call crosses cells.',
    'The deploy reaches one cell first, with a bake time, before larger waves.',
  ],
  glossary: [
    'architecture-cell',
    'cell-based-architecture',
    'cell-key',
    'cell-router',
    'cell-placement',
    'maximum-cell-size',
    'cell-deploy-wave',
    'shuffle-sharding',
    'shuffle-shard',
    'poison-customer',
  ],
};
