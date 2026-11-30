import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'search-engine',
    term: 'Search engine',
    definition:
      'A data store built for full-text queries: it matches words, ranks results by relevance, and counts facets. It is usually a derived copy of a database, not the source of truth.',
    aws: 'Amazon OpenSearch Service',
    gcp: 'Elastic Cloud (Marketplace), Vertex AI Search',
    azure: 'Azure AI Search',
  },
  {
    id: 'inverted-index',
    term: 'Inverted index',
    definition:
      'An index that maps each term to the list of documents that contain it. A search looks up the terms of the query and combines their lists.',
  },
  {
    id: 'text-analyzer',
    term: 'Analyzer',
    definition:
      'The step that turns text into terms. It splits the text into tokens, makes them lowercase, and can remove stop words or reduce words to a stem, such as "running" to "run".',
  },
  {
    id: 'search-token',
    term: 'Token and term',
    definition:
      'A token is one piece of text after the analyzer splits it. The normalized token that the index stores is a term. A query matches terms, not the original text.',
  },
  {
    id: 'postings-list',
    term: 'Postings list',
    definition: 'The list of document ids, and often positions, for one term in an inverted index.',
  },
  {
    id: 'bm25',
    term: 'Relevance score (BM25)',
    definition:
      'The default ranking formula of OpenSearch and Elasticsearch. A match scores higher when the term is rare in the index and frequent in the document, with a limit for long documents.',
  },
  {
    id: 'trigram-index',
    term: 'Trigram index (pg_trgm)',
    definition:
      'A PostgreSQL extension that splits text into groups of three characters. A GIN index on the trigrams serves `LIKE` and `ILIKE` with a leading wildcard, and similarity search.',
  },
  {
    id: 'gin-index',
    term: 'GIN index',
    definition:
      'A PostgreSQL generalized inverted index. It maps each element, such as a word in a `tsvector` or a trigram, to the rows that contain it.',
  },
  {
    id: 'refresh-interval',
    term: 'Refresh interval',
    definition:
      'How often OpenSearch makes newly indexed documents visible to search. The default is 1 second. A longer interval makes bulk indexing cheaper.',
  },
  {
    id: 'near-real-time-search',
    term: 'Near-real-time search',
    definition:
      'A search engine shows a new document only after the next refresh, not at the moment of the write. The delay is small but never zero.',
  },
  {
    id: 'index-lag',
    term: 'Index lag',
    definition:
      'The time between a change in the source database and the moment search shows it. It is the sum of capture, queue wait, batch wait, and refresh. A backlog adds minutes.',
  },
  {
    id: 'alias-swap-reindex',
    term: 'Reindex with alias swap',
    definition:
      'A full rebuild into a new index while the old one serves traffic. When the new index is complete, one atomic alias update moves all queries to it.',
  },
  {
    id: 'query-string-query',
    term: 'query_string query',
    definition:
      'An OpenSearch query type that parses full query syntax: field names, `AND` and `OR`, wildcards, and regular expressions. User text in it can change the query.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-5-inverted-index',
    title: 'From text to an inverted index',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'doc', kind: 'note', label: 'doc 7', sub: 'Red Running Shoes', col: 0, row: 1 },
      { id: 'an', kind: 'process', label: 'analyzer', sub: 'split, lower, stem', col: 1, row: 1 },
      { id: 't1', kind: 'datastore', label: 'red', sub: 'docs 7, 19', col: 2, row: 0 },
      { id: 't2', kind: 'datastore', label: 'run', sub: 'docs 7, 42', col: 2, row: 1 },
      { id: 't3', kind: 'datastore', label: 'shoe', sub: 'docs 7', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e0', from: 'doc', to: 'an', kind: 'sync', label: 'text' },
      { id: 'e1', from: 'an', to: 't1', kind: 'sync', label: 'red' },
      { id: 'e2', from: 'an', to: 't2', kind: 'sync', label: 'running→run' },
      { id: 'e3', from: 'an', to: 't3', kind: 'sync', label: 'shoes→shoe' },
    ],
    steps: [
      {
        caption: 'The analyzer splits the text into tokens and makes them lowercase: `red`, `running`, `shoes`.',
        active: ['doc', 'an', 'e0'],
        packet: 'e0',
      },
      {
        caption: 'A stemmer reduces each token to its stem. The index stores the terms `red`, `run`, and `shoe`.',
        active: ['an', 't1', 't2', 't3', 'e1', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'Each term points to its postings list. A search for "running shoe" looks up `run` and `shoe`, and doc 7 is in both lists.',
        active: ['t2', 't3'],
      },
    ],
  },
  {
    id: 'd10-5-search-sync',
    title: 'The sync path from database to search',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'catalog svc', col: 0, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL', sub: 'source of truth', col: 1, row: 0 },
      { id: 'cap', kind: 'process', label: 'capture', sub: 'change stream', col: 2, row: 0 },
      { id: 'q', kind: 'queue', label: 'changes', col: 3, row: 0 },
      { id: 'c', kind: 'client', label: 'buyer', col: 1, row: 1 },
      { id: 'os', kind: 'datastore', label: 'OpenSearch', sub: 'refresh 1 s', col: 2, row: 1 },
      { id: 'idx', kind: 'process', label: 'indexer', sub: 'bulk batches', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'pg', kind: 'sync', label: 'UPDATE price' },
      { id: 'e2', from: 'pg', to: 'cap', kind: 'async', label: 'WAL change' },
      { id: 'e3', from: 'cap', to: 'q', kind: 'async', label: 'event' },
      { id: 'e4', from: 'q', to: 'idx', kind: 'async', label: 'consume' },
      { id: 'e5', from: 'idx', to: 'os', kind: 'sync', label: '_bulk' },
      { id: 'e6', from: 'c', to: 'os', kind: 'sync', label: 'search' },
    ],
    steps: [
      {
        caption: 'The service updates the price in PostgreSQL. The commit is the moment of truth.',
        active: ['svc', 'pg', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The capture process reads the change from the write-ahead log, usually within about a second. Lesson 23.6 covers change capture.',
        active: ['pg', 'cap', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The change waits in the queue. If the indexer is slow or down, the backlog grows here.',
        active: ['cap', 'q', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The indexer collects changes for a few seconds and sends one `_bulk` request.',
        active: ['q', 'idx', 'os', 'e4', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'OpenSearch shows the new price after its next refresh. Until then, a buyer search returns the old price.',
        active: ['c', 'os', 'e6'],
        packet: 'e6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.5',
  title: 'Search engines and inverted indexes',
  minutes: 25,
  objectives: [
    'Identify when search needs a separate engine. State the index lag that follows.',
    'Predict what a user sees between a write and the next index refresh, and select the reads that must go to the database.',
    'Find a search query that builds query syntax from user input.',
  ],
  pretest: [
    {
      id: '10.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        "A products table has a B-tree index on `name`. The query is `WHERE name ILIKE '%' || $1 || '%'` over 8 million rows. What does PostgreSQL do?",
      options: [
        {
          id: 'a',
          text: 'A sequential scan: the B-tree cannot serve a pattern with a leading wildcard.',
          correct: true,
          why: 'A B-tree finds values by their prefix. `%term%` has no fixed prefix, so the planner reads every row (07.4).',
        },
        {
          id: 'b',
          text: 'An index scan on the B-tree, because the column is indexed.',
          correct: false,
          why: 'An index on the column is not enough. The pattern must have a fixed prefix for a B-tree to help.',
        },
        {
          id: 'c',
          text: 'PostgreSQL cannot serve this query fast, so you need a search engine.',
          correct: false,
          why: 'A `pg_trgm` GIN index serves `ILIKE` with a leading wildcard. A separate engine is not the only fix.',
        },
      ],
      explanation: 'First check what PostgreSQL can do with the right index. A new store adds lag and operations work.',
    },
    {
      id: '10.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A seller changes a price. The change reaches OpenSearch through capture, a queue, and an indexer. The seller searches 1 second later. What price does the result show?',
      options: [
        {
          id: 'a',
          text: 'Probably the old price, because the change is still on the sync path or waiting for a refresh.',
          correct: true,
          why: 'Capture, queue wait, batch wait, and refresh together usually take several seconds. One second is not enough.',
        },
        {
          id: 'b',
          text: 'The new price, because the database committed it.',
          correct: false,
          why: 'The search reads OpenSearch, not the database. The index has its own copy, and it is behind.',
        },
        {
          id: 'c',
          text: 'An error, because the document is being updated.',
          correct: false,
          why: 'Search does not lock documents. It returns the last refreshed version.',
        },
      ],
      explanation: 'A search index is a derived copy with lag. The design must state the lag and keep critical reads on the database.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: "A catalog of 8 million products lives in PostgreSQL. The agent search uses `WHERE name ILIKE '%' || $1 || '%'`. p99 is 2.4 s, and `EXPLAIN` shows a sequential scan.",
    },
    {
      kind: 'p',
      text: 'The team adds OpenSearch. A week later, sellers open tickets. They say that search shows the old price for 3 minutes after each change. The design note had no number for the lag.',
    },
  ],
  segments: [
    {
      id: '10.5.s1',
      heading: 'When the database is enough',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:b-tree-index|B-tree}} cannot serve a `LIKE` with a leading wildcard (07.4). PostgreSQL has two other tools. A {{term:trigram-index}} with a {{term:gin-index}} serves `ILIKE \'%term%\'`. Full-text search uses a `tsvector` column with a GIN index and ranks with `ts_rank`.',
        },
        {
          kind: 'table',
          head: ['Need', 'PostgreSQL feature', 'Separate engine'],
          rows: [
            ['Substring match on a name', '`pg_trgm` GIN index', 'Not needed'],
            ['Keyword match and simple ranking', '`tsvector`, GIN, `ts_rank`', 'Not needed'],
            ['Typo tolerance on long text at low latency', '`pg_trgm` similarity, slow on long text', 'Often needed'],
            ['Facets over many fields, language analyzers', 'Hard to build and tune', 'Needed'],
            ['High query load that must not touch the primary', 'Read replicas', 'Often needed'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:search-engine}} is justified for relevance tuning, typo tolerance, many facets, language analyzers, or a query load that must stay off the primary. Every one of these has a cost: a second copy with lag.',
        },
      ],
    },
    {
      id: '10.5.s2',
      heading: 'The inverted index',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:text-analyzer|analyzer}} splits text into {{term:search-token|tokens}}, makes them lowercase, and can stem them. The {{term:inverted-index}} maps each term to a {{term:postings-list}}: the ids of the documents that contain it.',
        },
        { kind: 'diagram', diagramId: 'd10-5-inverted-index', caption: 'Step through: text becomes terms, and each term lists its documents.' },
        {
          kind: 'p',
          text: 'The engine scores each match, by default with {{term:bm25|BM25}}. A rare term in the query weighs more than a common one. The analyzer at query time must match the analyzer at index time, or terms do not match.',
        },
      ],
    },
    {
      id: '10.5.s3',
      heading: 'The sync path and its lag',
      blocks: [
        {
          kind: 'p',
          text: 'The database stays the source of truth. A change goes through capture, a queue, an indexer with bulk batches, and a refresh. OpenSearch is {{term:near-real-time-search|near real time}}: it shows new documents after each refresh, by default every second.',
        },
        { kind: 'diagram', diagramId: 'd10-5-search-sync', caption: 'Step through the five stages. Each one adds delay.' },
        {
          kind: 'p',
          text: '{{term:index-lag|Index lag}} = capture + queue wait + batch wait + {{term:refresh-interval|refresh}}. Normal lag is a few seconds. A backlog adds minutes. A dual write from the request handler, to the database and then to the index, can lose updates. Lesson 12.7 gives the fix.',
        },
      ],
    },
    {
      id: '10.5.s4',
      heading: 'What to read from where',
      blocks: [
        {
          kind: 'list',
          items: [
            'Read the detail page and the record that a user just saved from the database.',
            'Read search results from the index, and state their lag in the design.',
            'Never use the index for money, authorization, or uniqueness.',
            'Use `refresh=wait_for` on a write only where one flow must see its own write in search. It slows the writer.',
          ],
        },
        {
          kind: 'ask',
          question: 'What does a seller see if the indexer is down for 10 minutes?',
          answer:
            'The detail page shows the new data, because it reads the database. Search shows the old data for 10 minutes plus the time to drain the backlog. The lag metric must alert before sellers do.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A redirect after save to a page that reads from the index shows the old version. The user then saves again, and support gets a ticket.',
        },
      ],
    },
    {
      id: '10.5.s5',
      heading: 'Query safety',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:query-string-query|query_string}} query accepts full query syntax: field names, `OR`, wildcards, and regular expressions. If the agent puts user text into it, a user can change the query or send an expensive leading wildcard such as `*phone`. The parser does not follow the usual `AND` and `OR` precedence, so user text can often break a rule in the same text.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Safe shape for a user search',
            language: 'json',
            lines: [
              '{',
              '  "query": {',
              '    "bool": {',
              '      "must": [{ "multi_match": { "query": "<user text>", "fields": ["name^2", "description"] } }],',
              '      "filter": [{ "term": { "visibility": "public" } }]',
              '    }',
              '  },',
              '  "timeout": "2s"',
              '}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'Use `match`, `multi_match`, or `simple_query_string` for user text. They treat the text as words, not as syntax. Put server rules, such as visibility and tenant, in `bool.filter`, which the user text cannot change.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide if a help center needs a search engine',
    problem: [
      {
        kind: 'p',
        text: 'A help center has 200,000 articles in PostgreSQL. Decide if it needs a separate search engine, and state the lag if it gets one.',
      },
    ],
    steps: [
      { text: 'List the needs: keyword match, ranking by relevance, typo tolerance, a filter by product (5 values), 30 queries per second.', fade: 0 },
      { text: 'PostgreSQL full-text search covers keyword match, ranking, and the filter. Typo tolerance needs `pg_trgm` similarity, which is slower on long text.', fade: 1 },
      { text: 'Decision: start with PostgreSQL full-text search. Record the revisit trigger: "typo-tolerant search cannot stay under 200 ms at p99".', fade: 0 },
      { text: 'If the team adds OpenSearch later, the normal lag is capture 1 s + batch 5 s + refresh 1 s ≈ 7 s.', fade: 1 },
      { text: 'Backlog case: a bulk import changes 300,000 articles, and the indexer does 500 documents per second. The last change waits 300,000 ÷ 500 = 600 s, about 10 minutes.', fade: 2 },
    ],
    result:
      'Stay on PostgreSQL full-text search with a written trigger. If OpenSearch comes later, state 7 s of normal lag and 10 minutes after a bulk import.',
  },
  failureModes: [
    {
      title: 'Index lag grows',
      symptom: 'Search shows old prices and misses new products for minutes.',
      signals:
        'The lag metric (now minus the source time of the last indexed change) climbs. `_bulk` responses have `errors: true`, with items in status 429 and `rejected_execution_exception`. Elasticsearch names it `es_rejected_execution_exception`. The queue depth grows.',
      fix: 'Retry the bulk requests with backoff, decrease the batch rate, or add data nodes. During a full reindex, set a longer `refresh_interval`.',
    },
    {
      title: 'Silent drift',
      symptom: 'Users report missing items, or items that were deleted long ago.',
      signals: 'The document count in the index differs from the row count in the database. No error appears in any log.',
      fix: 'Run a reconcile job that compares ids and versions. Rebuild with a {{term:alias-swap-reindex|reindex and alias swap}}.',
    },
    {
      title: 'Expensive query',
      symptom: 'All searches slow down at once. Data nodes reach 100% CPU.',
      signals: 'The search slow log shows leading wildcards such as `*phone`, or regular expressions, from user input.',
      fix: 'Remove `query_string` for user text, or set `allow_leading_wildcard: false`. Set a search `timeout`.',
    },
  ],
  drill: {
    id: '10.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the product search and product update handlers. Mark the lines with defects.',
    artifact: {
      title: 'catalog/search-routes.ts (agent output)',
      language: 'ts',
      lines: [
        '// Products live in PostgreSQL. The products-sync indexer copies changes to OpenSearch.',
        "import { Client } from '@opensearch-project/opensearch';",
        "import type { Request, Response } from 'express';",
        "import { db } from '../db';",
        '',
        'const os = new Client({ node: process.env.OPENSEARCH_URL });',
        "const INDEX = 'products-v3';",
        '',
        'export async function createIndex() {',
        '  await os.indices.create({',
        '    index: INDEX,',
        '    body: {',
        "      settings: { number_of_shards: 3, number_of_replicas: 1, refresh_interval: '1s' },",
        "      mappings: { properties: { name: { type: 'text' }, priceCents: { type: 'long' },",
        "        visibility: { type: 'keyword' }, sellerId: { type: 'keyword' } } },",
        '    },',
        '  });',
        '}',
        '',
        'export async function search(req: Request, res: Response) {',
        "  const q = String(req.query.q ?? '');",
        '  const size = Math.min(Number(req.query.size) || 20, 50);',
        '  const result = await os.search({',
        '    index: INDEX,',
        '    body: {',
        '      size,',
        '      query: {',
        '        query_string: {',
        '          query: `visibility:public ${q}`,',
        "          default_field: 'name', default_operator: 'AND', // every word must match",
        '        },',
        '      },',
        '    },',
        '  });',
        '  res.json(result.body.hits.hits.map((h) => h._source));',
        '}',
        '',
        'export async function getProduct(req: Request, res: Response) {',
        '  const result = await os.get({ index: INDEX, id: req.params.id });',
        '  const p = result.body._source;',
        "  if (p.visibility !== 'public' && p.sellerId !== req.user?.sellerId) return res.status(404).end();",
        '  res.json(p);',
        '}',
        '',
        'export async function updateProduct(req: Request, res: Response) {',
        '  const { name, priceCents } = req.body;',
        '  const r = await db.query(',
        "    'UPDATE products SET name = $1, price_cents = $2, updated_at = now() WHERE id = $3 AND seller_id = $4',",
        '    [name, priceCents, req.params.id, req.user.sellerId],',
        '  );',
        '  if (r.rowCount === 0) return res.status(404).end();',
        '  // The indexer picks up the change from the change stream.',
        '  res.redirect(303, `/api/products/${req.params.id}`);',
        '}',
      ],
    },
    defects: [
      {
        lines: [29, 30],
        title: 'User text inside query_string syntax (security)',
        why: 'The parser reads the user text as syntax. With `default_operator: AND`, an `OR` makes the term before it optional. The input `OR visibility:private` gives `visibility:public OR visibility:private`, so private products match. A user can also send `*phone` and load every data node.',
        fix: 'Put user text in `multi_match` or `simple_query_string`. Put `visibility: public` in `bool.filter` as a `term` query. Never build a server rule into query text.',
      },
      {
        lines: [39, 53],
        title: 'The page after save reads the search index',
        why: 'The redirect goes to `getProduct`, which reads OpenSearch. The change is still on the sync path, so the seller sees the old name and price for seconds, or minutes during a backlog.',
        fix: 'Read the product detail from PostgreSQL. Keep OpenSearch for search results, and state their lag.',
      },
    ],
    decoys: [
      {
        lines: [13],
        why: 'A `refresh_interval` of 1 second is the default and fits this load. A longer interval helps only during a bulk reindex.',
      },
      {
        lines: [22],
        why: 'The page size has a server cap of 50, so a user cannot ask for a very large page.',
      },
    ],
    explanation:
      'One defect is a trust-boundary defect: user text becomes query syntax. The other is a consistency defect: a read that needs the latest data goes to a derived copy. Check both for every search feature.',
  },
  retrieval: [
    {
      id: '10.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'An admin tool must find customers by a part of the name or email. The table has 2 million rows. Load is 5 queries per second, and p99 must be under 300 ms. The agent proposes OpenSearch. What do you approve?',
      options: [
        {
          id: 'a',
          text: 'A `pg_trgm` GIN index on name and email in PostgreSQL. No new store.',
          correct: true,
          why: 'Trigram indexes serve substring matches on short fields fast. The load is small, and the data stays consistent with no sync path.',
        },
        {
          id: 'b',
          text: 'OpenSearch with a sync pipeline, because search needs a search engine.',
          correct: false,
          why: 'It adds a copy, lag, a pipeline, and on-call work for a need that PostgreSQL covers. Admins would also see stale data.',
        },
        {
          id: 'c',
          text: 'A B-tree index on `lower(name)` and `lower(email)`.',
          correct: false,
          why: 'A B-tree serves prefix matches only. A part of the name in the middle still needs a full scan.',
        },
        {
          id: 'd',
          text: 'No index, and run the query on a read replica.',
          correct: false,
          why: 'The query still scans 2 million rows each time. A replica moves the load but does not make the query fast.',
        },
      ],
      explanation: 'Add a search engine for features that the database cannot give. Write the trigger that would change the decision.',
    },
    {
      id: '10.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A price import changes 120,000 products at once. The indexer processes 400 documents per second. Normal lag is 5 s. About how many seconds after the import does search show the last changed price?',
      unit: 's',
      answer: 305,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Backlog drain: 120,000 ÷ 400 = 300 s.',
        'Add the normal lag for the last change: about 5 s.',
        'Total: about 305 s, so about 5 minutes. State it in the design and in the seller help text.',
      ],
      explanation: 'Backlog lag = changes ÷ indexer throughput. It dominates the normal lag of a few seconds.',
    },
    {
      id: '10.5.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd10-5-search-sync',
      prompt: 'Match each stage of the sync path to the delay it adds.',
      pairs: [
        { id: 'a', left: 'capture', right: 'Time to read the change from the WAL, about 1 s' },
        { id: 'b', left: 'changes queue', right: 'Wait behind every older change in the backlog' },
        { id: 'c', left: 'indexer', right: 'Wait until the bulk batch is full or its timer fires' },
        { id: 'd', left: 'OpenSearch', right: 'Wait for the next refresh, 1 s by default' },
      ],
      explanation:
        'Index lag is the sum of the stages. A lag metric measured at the end (now minus source time) catches a delay in any stage.',
    },
    {
      id: '10.5.r4',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which search bodies are safe for raw user text `q`? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`{ multi_match: { query: q, fields: ["name", "description"] } }`',
          correct: true,
          why: 'The text goes through the analyzer as words. Operators and field names in it have no effect.',
        },
        {
          id: 'b',
          text: '`{ simple_query_string: { query: q, fields: ["name"] } }`',
          correct: true,
          why: 'It allows a small syntax, such as quotes and `-`, but no field names and no errors on bad syntax.',
        },
        {
          id: 'c',
          text: '`{ query_string: { query: `tenant:${t} AND ${q}` } }`',
          correct: false,
          why: 'The parser reads the user text as syntax. It can search any field, send leading wildcards or regular expressions, or cause parse errors. The tenant rule is safe only in `bool.filter`.',
        },
        {
          id: 'd',
          text: '`{ wildcard: { name: `*${q}*` } }`',
          correct: false,
          why: 'A leading wildcard makes the engine check every term in the index. One request can load every data node.',
        },
      ],
      explanation: 'User text must stay data. Server rules go in `bool.filter`, outside any text that a user controls.',
    },
    {
      id: '10.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team uses the search index to check if a username is already taken before sign-up. Two users pick the same name 2 seconds apart. What happens?',
      options: [
        {
          id: 'a',
          text: 'Both checks can pass, because the first new user is not in the index yet.',
          correct: true,
          why: 'Index lag is several seconds. The second check reads a copy that does not have the first user.',
        },
        {
          id: 'b',
          text: 'The second check fails, because the first user is in the database.',
          correct: false,
          why: 'The check reads the index, not the database. The database row does not help a read that never goes there.',
        },
        {
          id: 'c',
          text: 'OpenSearch rejects the second document as a duplicate.',
          correct: false,
          why: 'OpenSearch has no unique constraint on fields. Only the document id is unique.',
        },
      ],
      explanation: 'Put uniqueness in the database with a unique constraint. A search index is never a source for a rule.',
    },
  ],
  checklist: [
    'Ask which query features need the engine. If PostgreSQL covers them, ask for the trigger that would change the decision.',
    'Check that the database stays the source of truth, and that the index can be rebuilt from it.',
    'Check that the design states the normal lag and the backlog lag, and that a lag metric with an alert exists.',
    'Check that no user text goes into `query_string`, and that server rules are in `bool.filter`.',
    'Check that money, permissions, uniqueness, and the page after a save never read from the index.',
  ],
  glossary: [
    'search-engine',
    'inverted-index',
    'text-analyzer',
    'search-token',
    'postings-list',
    'bm25',
    'trigram-index',
    'gin-index',
    'refresh-interval',
    'near-real-time-search',
    'index-lag',
    'alias-swap-reindex',
    'query-string-query',
  ],
};
