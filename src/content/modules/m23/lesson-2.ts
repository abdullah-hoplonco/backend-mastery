import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'shard',
    term: 'Shard',
    definition:
      'One independent database node (or replica set) that holds a subset of the rows of a large dataset. Each shard has its own primary, WAL, and write capacity.',
    aws: 'Aurora PostgreSQL Limitless Database shard',
    gcp: 'Spanner split',
    azure: 'Azure Database for PostgreSQL elastic cluster node (Citus)',
  },
  {
    id: 'shard-key',
    term: 'Shard key',
    definition:
      'The column or columns that select the shard for each row. A good shard key has high cardinality, spreads load evenly, and is in the WHERE clause of the main queries.',
  },
  {
    id: 'shard-map',
    term: 'Shard map',
    definition:
      'The table that maps key ranges, hash ranges, or slots to shards. It has a version number that increases with each change.',
  },
  {
    id: 'shard-router',
    term: 'Shard router',
    definition:
      'The component that reads the shard key of a query, finds the shard in the shard map, and sends the query there. It can be a library in the service or a proxy.',
  },
  {
    id: 'single-shard-query',
    term: 'Single-shard query',
    definition:
      'A query that includes the shard key, so the router sends it to exactly one shard. Its cost does not grow with the shard count.',
  },
  {
    id: 'scatter-gather',
    term: 'Scatter-gather query',
    definition:
      'A query with no shard key. The router sends it to all shards and merges the results. It costs N times the work, and its latency is the latency of the slowest shard.',
  },
  {
    id: 'shard-local-index',
    term: 'Local index (sharded store)',
    definition:
      'An index on each shard that covers only the rows of that shard. It is updated in the same transaction as the row, so it is consistent, but a query on the index alone is scatter-gather.',
  },
  {
    id: 'shard-global-index',
    term: 'Global index (sharded store)',
    definition:
      'An index partitioned by the indexed column, not by the shard key. A lookup goes to one index shard. It is synchronous (a distributed write) or asynchronous (it can be stale).',
  },
  {
    id: 'two-phase-commit',
    term: 'Two-phase commit (2PC)',
    definition:
      'A protocol that commits one transaction on several nodes. A coordinator asks all nodes to prepare, then tells all to commit. A coordinator failure can leave nodes blocked with locks held.',
  },
  {
    id: 'uniqueness-row',
    term: 'Uniqueness row',
    definition:
      'A row keyed by a value that must be unique, such as an email. The service writes it with a condition "must not exist" in the same transaction as the main row.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd23-shard-router',
    title: 'A router sends each query to one shard',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'app', kind: 'service', label: 'invoicing API', col: 0, row: 1 },
      { id: 'map', kind: 'note', label: 'shard map v12', sub: 'tenant → shard', col: 1, row: 0 },
      { id: 'rtr', kind: 'service', label: 'shard router', sub: 'reads tenant_id', col: 1, row: 1 },
      { id: 's1', kind: 'datastore', label: 'shard 1', sub: 'primary', col: 2, row: 0 },
      { id: 's2', kind: 'datastore', label: 'shard 2', sub: 'primary', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'shard 3', sub: 'primary', col: 2, row: 2 },
      { id: 's4', kind: 'datastore', label: 'shard 4', sub: 'primary', col: 2, row: 3 },
    ],
    edges: [
      { id: 'q1', from: 'app', to: 'rtr', kind: 'sync', label: 'tenant T42' },
      { id: 'q2', from: 'rtr', to: 'map', kind: 'link', label: 'lookup' },
      { id: 'q3', from: 'rtr', to: 's2', kind: 'sync', label: 'one shard' },
    ],
    groups: [{ id: 'g-shards', label: 'shards', col: 2, row: 0, w: 1, h: 4 }],
    steps: [
      {
        caption: 'The API sends a query that names tenant T42 in its WHERE clause.',
        active: ['app', 'rtr', 'q1'],
        packet: 'q1',
      },
      {
        caption: 'The router hashes the shard key and finds the shard in map version 12.',
        active: ['rtr', 'map', 'q2'],
      },
      {
        caption: 'The router sends the query to shard 2 only. The other three shards do no work.',
        active: ['rtr', 's2', 'q3'],
        packet: 'q3',
      },
    ],
  },
  {
    id: 'd23-scatter',
    title: 'A query without the shard key',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'rtr', kind: 'service', label: 'shard router', col: 0, row: 1 },
      { id: 'mrg', kind: 'note', label: 'merge + sort', sub: 'waits for all', col: 0, row: 2 },
      { id: 's1', kind: 'datastore', label: 'shard 1', sub: 'p99 40 ms', col: 2, row: 0 },
      { id: 's2', kind: 'datastore', label: 'shard 2', sub: 'p99 38 ms', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'shard 3', sub: 'p99 310 ms', col: 2, row: 2 },
      { id: 's4', kind: 'datastore', label: 'shard 4', sub: 'p99 41 ms', col: 2, row: 3 },
    ],
    edges: [
      { id: 'x1', from: 'rtr', to: 's1', kind: 'sync' },
      { id: 'x2', from: 'rtr', to: 's2', kind: 'sync' },
      { id: 'x3', from: 'rtr', to: 's3', kind: 'sync', label: 'slowest' },
      { id: 'x4', from: 'rtr', to: 's4', kind: 'sync' },
      { id: 'x5', from: 'rtr', to: 'mrg', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The query filters by `invoice_date` only. The router cannot select a shard.',
        active: ['rtr'],
      },
      {
        caption: 'The router sends the query to all four shards. Total database work is four times one query.',
        active: ['rtr', 's1', 's2', 's3', 's4', 'x1', 'x2', 'x3', 'x4'],
        packet: 'x1',
      },
      {
        caption: 'Shard 3 is in a vacuum run and answers in 310 ms. The router must wait for it.',
        active: ['s3', 'x3'],
        failed: ['x3'],
        packet: 'x3',
      },
      {
        caption: 'The router merges and sorts the four results. The response time is the slowest shard plus the merge.',
        active: ['rtr', 'mrg', 'x5'],
      },
    ],
  },
  {
    id: 'd23-unique-race',
    title: 'Two sign-ups pass the same check',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a', kind: 'service', label: 'signUp A', sub: 'ana@x.com', col: 0, row: 0 },
      { id: 'b', kind: 'service', label: 'signUp B', sub: 'ana@x.com', col: 0, row: 2 },
      { id: 'gsi', kind: 'datastore', label: 'by_email', sub: 'GSI, async', col: 2, row: 0 },
      { id: 'tbl', kind: 'datastore', label: 'users table', sub: 'key user_id', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: 'two users', sub: 'same email', col: 1, row: 1 },
    ],
    edges: [
      { id: 'u1', from: 'a', to: 'gsi', kind: 'sync', label: 'Query email' },
      { id: 'u2', from: 'b', to: 'gsi', kind: 'sync', label: 'Query email', labelSide: 'b' },
      { id: 'u3', from: 'a', to: 'tbl', kind: 'sync', label: 'PutItem' },
      { id: 'u4', from: 'b', to: 'tbl', kind: 'sync', label: 'PutItem', labelSide: 'b' },
      { id: 'u5', from: 'tbl', to: 'gsi', kind: 'async', label: 'index update' },
    ],
    steps: [
      {
        caption: 'Request A queries the GSI for `ana@x.com`. It finds nothing.',
        active: ['a', 'gsi', 'u1'],
        packet: 'u1',
      },
      {
        caption: 'Request B arrives 30 ms later on another task. The GSI still has nothing, so B also finds nothing.',
        active: ['b', 'gsi', 'u2'],
        packet: 'u2',
      },
      {
        caption: 'A writes user 1. B writes user 2. Each write has a different `user_id`, so nothing conflicts.',
        active: ['a', 'b', 'tbl', 'u3', 'u4'],
        packet: 'u4',
        failed: ['u4'],
      },
      {
        caption: 'The GSI receives both items later. The "unique" email now has two users, and no error appeared in any log.',
        active: ['tbl', 'gsi', 'u5', 'n'],
        packet: 'u5',
        failed: ['n'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '23.2',
  title: 'Sharding, shard keys, and secondary indexes',
  minutes: 24,
  objectives: [
    'Select a shard key and a local or global secondary index for three queries, and predict the stale read a global index causes.',
    'Predict the number of shards that a query touches from the shard key and the WHERE clause.',
    'Find a uniqueness check that a sharded design cannot enforce, and state the fix.',
  ],
  pretest: [
    {
      id: '23.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Invoices are sharded over 16 shards by `invoice_id`. The main page runs `SELECT ... WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 50`. How many shards does this query touch?',
      options: [
        {
          id: 'a',
          text: 'All 16, because the WHERE clause has no shard key.',
          correct: true,
          why: 'The invoices of one tenant are spread over all shards by their ids. The router must ask every shard and merge the 16 result lists.',
        },
        {
          id: 'b',
          text: 'One, because one tenant is one customer.',
          correct: false,
          why: 'The shard key is `invoice_id`, not `tenant_id`. The router does not know where the tenant lives.',
        },
        {
          id: 'c',
          text: 'One, if an index on `tenant_id` exists on each shard.',
          correct: false,
          why: 'A local index makes each shard fast, but the router still must ask all of them. The index does not tell the router which shards have rows.',
        },
      ],
      explanation:
        'The router can target one shard only when the WHERE clause contains the shard key. Without it, the query fans out to all shards.',
    },
    {
      id: '23.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A DynamoDB table has a GSI on `email`. A sign-up writes a user, and the app logs in 100 ms later with a query on the GSI. What can happen?',
      options: [
        {
          id: 'a',
          text: 'The query does not find the new user, because the GSI is updated asynchronously.',
          correct: true,
          why: 'A GSI is a separate copy that DynamoDB updates after the base write. Reads on it are eventually consistent only, so a read right after the write can miss it.',
        },
        {
          id: 'b',
          text: 'The query finds the user if it sets `ConsistentRead: true`.',
          correct: false,
          why: 'A GSI does not support strongly consistent reads. DynamoDB rejects the request with a validation error.',
        },
        {
          id: 'c',
          text: 'The write fails until the index is updated.',
          correct: false,
          why: 'DynamoDB acknowledges the base write without a wait for the GSI. In provisioned mode, a throttled GSI can reject base writes, but that is throttling, not a wait for the index.',
        },
      ],
      explanation:
        'An asynchronous global index trades read freshness for a cheap write. Any flow that reads the index right after a write can miss that write.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A B2B invoicing service has 6 TB in one PostgreSQL primary and 9,000 writes per second at peak. A restore from backup takes 11 hours. The agent proposes 16 shards with shard key `invoice_id`.',
    },
    {
      kind: 'p',
      text: 'The three main queries are "invoices of tenant T, newest first", "invoice by id", and "invoice by external number for tenant T". In the load test, the tenant list sends 16 queries per request, and its p99 is four times the single-shard p99.',
    },
  ],
  segments: [
    {
      id: '23.2.s1',
      heading: 'Why shard, and what the shard key decides',
      blocks: [
        {
          kind: 'p',
          text: 'Shard when one primary cannot hold the write rate, the data size, or the restore time. Read load alone is a reason for replicas, not for shards. A {{term:shard}} is an independent primary with its own WAL and write capacity.',
        },
        {
          kind: 'p',
          text: 'The {{term:shard-key|shard key}} maps each row to one shard. A {{term:shard-router|shard router}} reads the key and finds the shard in the {{term:shard-map|shard map}}. A good key has high cardinality, spreads load evenly, and is in the WHERE clause of the main queries.',
        },
        { kind: 'diagram', diagramId: 'd23-shard-router', caption: 'The router uses the shard key and the map to send the query to one shard.' },
        {
          kind: 'p',
          text: 'The key also sets the transaction scope. A transaction inside one shard is a normal local transaction. A transaction across shards needs {{term:two-phase-commit|two-phase commit}} or a {{term:saga|saga}}, and both cost more latency and more failure cases.',
        },
      ],
    },
    {
      id: '23.2.s2',
      heading: 'Single-shard and scatter-gather queries',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:single-shard-query|single-shard query}} has the shard key, so it goes to one shard. A {{term:scatter-gather|scatter-gather query}} has no shard key, so it goes to all N shards and the router merges the results. It costs N times the database work.',
        },
        { kind: 'diagram', diagramId: 'd23-scatter', caption: 'The response waits for the slowest shard. More shards make a slow one more probable.' },
        {
          kind: 'p',
          text: 'Its latency is the latency of the slowest shard. With 16 shards, a 1% slow rate per shard makes about 15% of requests slow. Lesson 24.2 gives the full math. Use scatter-gather only for rare queries, such as an admin search.',
        },
        {
          kind: 'ask',
          question: 'The agent adds 16 more shards to make the tenant list faster. What happens to that query?',
          answer:
            'It gets slower and more expensive. The list query now goes to 32 shards. The database work doubles, and the chance that one shard is slow increases. More shards help single-shard queries, not scatter-gather queries.',
        },
      ],
    },
    {
      id: '23.2.s3',
      heading: 'Local and global secondary indexes',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:shard-local-index|local index}} lives on each shard and covers only that shard. It is consistent, but a query on the indexed column alone is scatter-gather. A {{term:shard-global-index|global index}} is partitioned by the indexed column, so a lookup goes to one index shard.',
        },
        {
          kind: 'table',
          head: ['Index type', 'Query cost', 'Write cost', 'Read consistency', 'Example'],
          rows: [
            ['Local', 'One shard with the shard key; all shards without it', 'Same transaction, low', 'Consistent', 'PostgreSQL index on each Citus shard; DynamoDB {{term:local-secondary-index|LSI}}'],
            ['Global, synchronous', 'One index shard, then one data shard', 'A distributed write on each change', 'Consistent', 'Spanner secondary index'],
            ['Global, asynchronous', 'One index shard, then one data shard', 'Low; the index updates later', 'Can miss recent writes', 'DynamoDB {{term:global-secondary-index|GSI}}'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A DynamoDB GSI read is always eventually consistent. A flow that writes an item and then queries the GSI can return "not found". In provisioned mode, a throttled GSI also throttles writes to the base table.',
        },
      ],
    },
    {
      id: '23.2.s4',
      heading: 'Uniqueness across shards',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:unique-constraint|unique constraint}} works only inside one shard. Citus and Aurora Limitless require the shard key in each primary key and each unique constraint. A rule such as "email is unique" across shards needs another mechanism.',
        },
        { kind: 'diagram', diagramId: 'd23-unique-race', caption: 'Two sign-ups read the index before either write arrives. Both pass the check.' },
        {
          kind: 'p',
          text: 'The check "query the global index, then insert" is a {{term:check-then-act|check-then-act}} race plus a stale read. The fix is a {{term:uniqueness-row|uniqueness row}} keyed by the unique value. Write it with a {{term:conditional-write|conditional write}} in the same transaction as the main row.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'signUp with a uniqueness row (DynamoDB)',
            language: 'ts',
            lines: [
              'const email = input.email.trim().toLowerCase();',
              'await ddb.send(new TransactWriteCommand({',
              '  TransactItems: [',
              "    { Put: { TableName: 'users', Item: { user_id: `EMAIL#${email}`, owner: userId },",
              "             ConditionExpression: 'attribute_not_exists(user_id)' } },",
              "    { Put: { TableName: 'users', Item: { user_id: userId, email, password_hash },",
              "             ConditionExpression: 'attribute_not_exists(user_id)' } },",
              '  ],',
              '}));',
              '// A second sign-up with the same email fails with TransactionCanceledException.',
            ],
          },
        },
      ],
    },
    {
      id: '23.2.s5',
      heading: 'The tenant as the shard key',
      blocks: [
        {
          kind: 'p',
          text: 'In B2B systems, `tenant_id` keeps the queries and transactions of each tenant in one shard. The risk is a large tenant that outgrows a shard, which lesson 23.3 covers. Use a composite key such as (`tenant_id`, `invoice_id`), so the row id is unique and still routes by tenant.',
        },
        {
          kind: 'table',
          head: ['Shard key', 'Spread', 'Main query cost', 'Transaction scope', 'Hot-spot risk'],
          rows: [
            ['`invoice_id`', 'Even', 'Tenant list: all shards', 'Tenant updates cross shards', 'Low'],
            ['`tenant_id`', 'Uneven with large tenants', 'One shard', 'One shard per tenant', 'A whale tenant'],
            ['`created_at`', 'All new writes on one range', 'Date range: one shard; tenant: all', 'Crosses shards', 'Very high: the newest range'],
          ],
        },
        {
          kind: 'ask',
          question: 'A public link opens `/i/{invoice_id}` with no tenant in the request. How does a design with shard key `tenant_id` find the shard?',
          answer:
            'Add a global lookup from `invoice_id` to `tenant_id`, or put the tenant in the link token. If the lookup is asynchronous, a link opened in the first second after creation can miss. Accept that, or write the lookup row in the same transaction.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the shard key and indexes for invoicing',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario. Data is 6 TB and grows two times in the planning period. The restore target allows 1 TB per shard. One shard takes 1,500 writes per second safely. Select a shard key, index types for the three queries, and a shard count.',
      },
    ],
    steps: [
      {
        text: 'List each query with its WHERE clause and share. Tenant list: `tenant_id`, 70% of reads. Invoice by id: `invoice_id`, 25%. By external number: `tenant_id` and `external_no`, 5%.',
        fade: 0,
      },
      {
        text: 'Test `invoice_id` as the key: the tenant list becomes scatter-gather over 16 shards on the most frequent query. Reject it.',
        fade: 0,
      },
      {
        text: 'Select `tenant_id` with a composite primary key (`tenant_id`, `invoice_id`). The tenant list is a single-shard query with a local index on (`tenant_id`, `created_at`).',
        fade: 0,
      },
      {
        text: '"Invoice by id" from a public link has no tenant. Add a global lookup from `invoice_id` to `tenant_id`, and accept a short stale window after creation.',
        fade: 1,
      },
      {
        text: '"By external number for tenant T" includes the shard key. Use a local unique index on (`tenant_id`, `external_no`). It is enforced inside one shard.',
        fade: 1,
      },
      {
        text: 'Size: 6 TB × 2 ÷ 1 TB = 12 shards for size. 9,000 × 2 ÷ 1,500 = 12 shards for writes. Select 16 for headroom. A power of two also makes later splits even.',
        fade: 2,
      },
    ],
    result:
      'Shard key `tenant_id`, composite primary key, local indexes for tenant queries, and one global lookup for public links. 16 shards cover size, writes, and growth.',
  },
  failureModes: [
    {
      title: 'Scatter-gather on a hot path',
      symptom: 'The main list page is slow, and total database CPU rose after the move to shards.',
      signals:
        'Router logs show `route=GET /invoices shards_touched=16` on the top endpoint. The p99 of the endpoint follows the slowest shard. Total QPS on the shards is about 16 times the API QPS.',
      fix: 'Change the shard key to match the main query, or add a global index for that query. Keep scatter-gather for rare admin queries.',
    },
    {
      title: 'Stale global index',
      symptom: 'A "create, then search" flow returns empty results for a short time.',
      signals:
        'Empty results appear 0.1–2 s after a create, then disappear. `WriteThrottleEvents` on the GSI during peaks makes the window longer. `OnlineIndexThrottleEvents` appears during an index backfill.',
      fix: 'Read the base table by key right after a write. Use the index only for lists that accept a short delay.',
    },
    {
      title: 'Duplicate "unique" values',
      symptom: 'Two accounts have the same email. Password resets go to the wrong account.',
      signals:
        'A scan finds two rows with the same email on two shards, or two items in the GSI. No constraint error appears in any log.',
      fix: 'Write a uniqueness row with a conditional write in the same transaction. Run a cleanup job for the existing duplicates, and normalize the value before every check.',
    },
  ],
  drill: {
    id: '23.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent designed the `users` table for a sharded sign-up service and wrote the handlers. The mobile app logs in at once after sign-up. Mark every line that causes a defect. Some lines look risky but are correct.',
    artifact: {
      title: 'users/DESIGN.md, users/table.tf, users/auth.ts (agent output)',
      language: 'text',
      lines: [
        '# users/DESIGN.md',
        'Table `users`, partition key `user_id` (UUIDv7). On-demand capacity.',
        'GSI `by_email` on `email`, projection KEYS_ONLY, to keep the index small.',
        'signUp checks the GSI for the email, then writes the user. Email is unique.',
        'After signUp, the app calls login with the same credentials to get a token.',
        '',
        '# users/table.tf',
        'resource "aws_dynamodb_table" "users" {',
        '  name         = "users"',
        '  billing_mode = "PAY_PER_REQUEST"',
        '  hash_key     = "user_id"',
        '  attribute {',
        '    name = "user_id"',
        '    type = "S"',
        '  }',
        '  attribute {',
        '    name = "email"',
        '    type = "S"',
        '  }',
        '  global_secondary_index {',
        '    name            = "by_email"',
        '    hash_key        = "email"',
        '    projection_type = "KEYS_ONLY"',
        '  }',
        '  point_in_time_recovery { enabled = true }',
        '}',
        '',
        '// users/auth.ts',
        'export async function signUp(input: { email: string; passwordHash: string }) {',
        '  const found = await ddb.send(new QueryCommand({',
        "    TableName: 'users', IndexName: 'by_email',",
        "    KeyConditionExpression: 'email = :e',",
        "    ExpressionAttributeValues: { ':e': input.email },",
        '  }));',
        "  if ((found.Count ?? 0) > 0) throw new HttpError(409, 'EMAIL_TAKEN');",
        '  const userId = uuidv7();',
        '  await ddb.send(new PutCommand({',
        "    TableName: 'users',",
        '    Item: { user_id: userId, email: input.email, password_hash: input.passwordHash },',
        '  }));',
        '  return { userId };',
        '}',
        '',
        'export async function login(email: string, password: string) {',
        '  const hit = await ddb.send(new QueryCommand({',
        "    TableName: 'users', IndexName: 'by_email',",
        "    KeyConditionExpression: 'email = :e',",
        "    ExpressionAttributeValues: { ':e': email.trim().toLowerCase() },",
        '  }));',
        "  if (!hit.Items?.length) throw new HttpError(401, 'UNKNOWN_USER');",
        '  const { Item } = await ddb.send(new GetCommand({',
        "    TableName: 'users', Key: { user_id: hit.Items[0].user_id }, ConsistentRead: true,",
        '  }));',
        '  return verifyAndIssueToken(Item, password);',
        '}',
      ],
    },
    defects: [
      {
        lines: [4, 35, 37],
        title: 'Check-then-act on an asynchronous index: "unique" email is not enforced',
        why: 'The GSI query and the `PutItem` are two separate steps, and the put has no condition. Two parallel sign-ups both find nothing and both write. The GSI is also stale, so even a slow second request can pass the check.',
        fix: 'Write a uniqueness item `EMAIL#<email>` and the user item in one `TransactWriteItems`, each with `attribute_not_exists(user_id)`. Remove the GSI check from the write path.',
      },
      {
        lines: [5, 45, 50],
        title: 'Login right after sign-up reads the asynchronous GSI',
        why: 'The app calls login about 100 ms after sign-up. The GSI may not have the new item yet, so login returns `401 UNKNOWN_USER` to a user who registered a moment ago. It fails more often at peak, when the index lags more.',
        fix: 'Return a token from `signUp` directly, because the handler already knows the `userId`. Or look up the uniqueness item `EMAIL#<email>` with a strongly consistent `GetItem`.',
      },
      {
        lines: [33, 39],
        title: 'signUp does not normalize the email, but login does',
        why: 'signUp stores `Ana@x.com` as typed. login searches for `ana@x.com`, so this user can never log in. A second sign-up with `ana@x.com` also passes the check and creates a duplicate account.',
        fix: 'Normalize the email once (trim, lowercase) before the check, the write, and the lookup. Store the normalized value as the key.',
      },
    ],
    decoys: [
      {
        lines: [3, 23],
        why: 'A `KEYS_ONLY` projection is correct here. login reads only `user_id` from the index and then reads the full item from the base table. It saves index storage and write cost.',
      },
      {
        lines: [52],
        why: 'A strongly consistent `GetItem` on the base table by its key is allowed and correct. Only GSI reads cannot be strongly consistent.',
      },
    ],
    explanation:
      'The three defects interact. The check-then-act race and the missing normalization both create duplicate accounts. The stale GSI read breaks login for new users and also weakens the check. The fix for all three is one transactional write of a normalized uniqueness item.',
  },
  retrieval: [
    {
      id: '23.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A multi-tenant ticketing system shards PostgreSQL. 90% of queries filter by `tenant_id`. Transactions update a ticket and its comments together. The largest tenant has 4% of the data. Which shard key do you select?',
      options: [
        {
          id: 'a',
          text: '`tenant_id`, with a composite primary key (`tenant_id`, `ticket_id`).',
          correct: true,
          why: 'The main queries go to one shard, and a ticket with its comments stays in one local transaction. A 4% tenant fits in one shard of a 16-shard cluster.',
        },
        {
          id: 'b',
          text: '`ticket_id`, because it spreads load most evenly.',
          correct: false,
          why: 'The spread is even, but 90% of queries become scatter-gather. Comments keyed by their own id can also land on other shards, so one ticket update crosses shards.',
        },
        {
          id: 'c',
          text: '`created_at`, so recent tickets stay together.',
          correct: false,
          why: 'All new writes go to the newest range, which becomes a hot shard. Tenant queries still touch every shard.',
        },
        {
          id: 'd',
          text: '`comment_id`, because comments are the largest table.',
          correct: false,
          why: 'The key must serve the main queries and the transaction, not the largest table. Ticket reads by tenant would scatter.',
        },
      ],
      explanation:
        'Select the key from the main queries and the transaction scope first, then check the spread. A tenant key is correct when no single tenant outgrows a shard.',
    },
    {
      id: '23.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A store has 4 TB today and grows three times in the planning period. The restore target allows 1.5 TB per shard. Peak writes are 12,000 per second and will double. One shard takes 2,000 writes per second safely. What is the minimum shard count?',
      unit: 'shards',
      answer: 12,
      tolerance: { kind: 'ratio', factor: 1.3 },
      steps: [
        'Size: 4 TB × 3 = 12 TB. 12 TB ÷ 1.5 TB = 8 shards.',
        'Writes: 12,000 × 2 = 24,000 per second. 24,000 ÷ 2,000 = 12 shards.',
        'The larger number sets the minimum: 12 shards. Many teams then round up to 16 for headroom.',
      ],
      explanation:
        'Calculate the count for each limit (size, write rate, restore time) and take the largest. A count from size alone misses the write limit here.',
    },
    {
      id: '23.2.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd23-shard-router',
      prompt: 'Match each part of the diagram to its job.',
      pairs: [
        { id: 'a', left: 'shard map v12', right: 'Maps hash ranges of the key to shards, with a version number' },
        { id: 'b', left: 'shard router', right: 'Reads the shard key of a query and sends it to one shard' },
        { id: 'c', left: 'shard 2', right: 'Holds a subset of rows with its own WAL and local indexes' },
        { id: 'd', left: '`tenant_id` in the WHERE clause', right: 'Makes the query a single-shard query' },
      ],
      explanation:
        'The router needs the shard key from the query and a current map. Without the key, it can only scatter the query to all shards.',
    },
    {
      id: '23.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Orders live in DynamoDB with partition key `order_id` and a GSI on `customer_id`. A customer places an order, and the next request lists the orders of that customer through the GSI. The table is busy at peak. What does the list show?',
      options: [
        {
          id: 'a',
          text: 'Sometimes the list misses the new order for a short time, and the window is longer at peak.',
          correct: true,
          why: 'The GSI updates asynchronously. Under load, and especially when the GSI throttles, the delay grows.',
        },
        {
          id: 'b',
          text: 'Always the new order, because the base write succeeded.',
          correct: false,
          why: 'A successful base write does not mean the GSI has the item. The index update happens after the acknowledgment.',
        },
        {
          id: 'c',
          text: 'An error, because the GSI is locked during the update.',
          correct: false,
          why: 'GSI reads do not wait for updates. They return what the index has at that moment.',
        },
      ],
      explanation:
        'For "my new item" flows, read the base table by key or return the new item from the write response. Use the GSI for lists that accept a short delay.',
    },
    {
      id: '23.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A Citus cluster distributes `users` by `user_id`. The agent adds `UNIQUE (email)` to the table. What happens?',
      options: [
        {
          id: 'a',
          text: 'Citus rejects the constraint, because a unique constraint on a distributed table must include the distribution column.',
          correct: true,
          why: 'Each shard can enforce uniqueness only for its own rows. Citus and Aurora Limitless refuse a unique constraint without the shard key.',
        },
        {
          id: 'b',
          text: 'Citus enforces it across all shards with a global lock.',
          correct: false,
          why: 'There is no global unique index across Citus shards. A global lock on each insert would also remove the reason to shard.',
        },
        {
          id: 'c',
          text: 'The constraint works, but only after the next rebalance.',
          correct: false,
          why: 'A rebalance moves shards. It does not create cross-shard uniqueness.',
        },
      ],
      explanation:
        'For a global unique rule, write a uniqueness row in the same transaction. Another option is a store with synchronous global indexes.',
    },
  ],
  checklist: [
    'Is the shard key in the WHERE clause of each main query, and in each transaction?',
    'Which queries are scatter-gather, and how often do they run?',
    'Is each secondary index local or global, and synchronous or asynchronous?',
    'Does any flow read an asynchronous index right after a write?',
    'How does the design enforce each "unique" rule across shards, and is the value normalized first?',
    'Does the shard count come from size, write rate, and restore time, with the largest number used?',
  ],
  glossary: [
    'shard',
    'shard-key',
    'shard-map',
    'shard-router',
    'single-shard-query',
    'scatter-gather',
    'shard-local-index',
    'shard-global-index',
    'two-phase-commit',
    'uniqueness-row',
  ],
};
