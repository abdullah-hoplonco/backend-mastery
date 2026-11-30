import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'tail-at-scale',
    term: 'Tail at scale',
    definition:
      'The effect that a rare slow call becomes common at the request level when one request makes many calls. With 50 calls, a 1% slow rate per call makes 39.5% of requests slow.',
  },
  {
    id: 'per-backend-latency-target',
    term: 'Per-backend latency target',
    definition:
      'The percentile each backend must meet so that a fan-out request meets its own target. For a request p99 over N backends, each backend needs the limit at the `1 − 0.99^(1/N)` tail.',
  },
  {
    id: 'common-cause-slowness',
    term: 'Common-cause slowness',
    definition:
      'Slowness that hits all backends at the same time, for example overload or a shared dependency. Hedging and replicas do not help, because the second call is slow too.',
  },
  {
    id: 'hedged-request',
    term: 'Hedged request',
    definition:
      'A second copy of a call to another replica, sent when the first call has no reply after a delay such as the backend p95. The caller uses the first reply and cancels the other. It is a planned retry.',
  },
  {
    id: 'hedge-budget',
    term: 'Hedge budget',
    definition:
      'A limit on hedged calls as a share of all calls in a time window, for example at most 5% in 10 seconds. It stops hedges from doubling the load when the backends are slow.',
  },
  {
    id: 'partial-result',
    term: 'Partial result',
    definition:
      'A reply built from the backends that answered before the deadline. The reply carries a flag such as `partial: true`, so the caller knows that some data is missing.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-fanout',
    title: 'A fan-out request waits for its slowest shard',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'c', kind: 'client', label: 'client', sub: 'GET /search', col: 0, row: 2 },
      { id: 'agg', kind: 'service', label: 'search-api', sub: 'aggregator', col: 1, row: 2 },
      { id: 's1', kind: 'datastore', label: 'shard 1', sub: '6 ms', col: 2, row: 0 },
      { id: 's2', kind: 'datastore', label: 'shard 2', sub: '7 ms', col: 2, row: 1 },
      { id: 's3', kind: 'datastore', label: 'shard 3', sub: 'slow 45 ms', col: 2, row: 2 },
      { id: 's4', kind: 'datastore', label: 'shard 4', sub: '5 ms', col: 2, row: 3 },
      { id: 's5', kind: 'datastore', label: 'shard 5', sub: '6 ms', col: 2, row: 4 },
    ],
    edges: [
      { id: 'q', from: 'c', to: 'agg', kind: 'sync', label: 'query' },
      { id: 'f1', from: 'agg', to: 's1', kind: 'sync' },
      { id: 'f2', from: 'agg', to: 's2', kind: 'sync' },
      { id: 'f3', from: 'agg', to: 's3', kind: 'sync', label: 'slow call' },
      { id: 'f4', from: 'agg', to: 's4', kind: 'sync' },
      { id: 'f5', from: 'agg', to: 's5', kind: 'sync' },
      { id: 'r', from: 'agg', to: 'c', kind: 'reply', label: 'after 45 ms', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The client sends one query to the aggregator.',
        active: ['c', 'agg', 'q'],
        packet: 'q',
      },
      {
        caption: 'The aggregator sends the query to every shard in parallel. Each shard has p50 = 6 ms and p99 = 45 ms.',
        active: ['agg', 's1', 's2', 's3', 's4', 's5', 'f1', 'f2', 'f3', 'f4', 'f5'],
        packet: 'f1',
      },
      {
        caption: 'Four shards reply in about 6 ms. Shard 3 is in its slowest 1% for this call and needs 45 ms.',
        active: ['s3', 'f3'],
        failed: ['s3'],
        packet: 'f3',
      },
      {
        caption: 'The aggregator can merge only when every reply is in. The request takes 45 ms, the time of the slowest shard.',
        active: ['agg', 'c', 'r'],
        packet: 'r',
      },
    ],
  },
  {
    id: 'd24-hedge',
    title: 'A hedged request to a second replica',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'agg', kind: 'service', label: 'search-api', sub: 'aggregator', col: 0, row: 1 },
      { id: 'ra', kind: 'datastore', label: 'replica A', sub: 'GC pause', col: 2, row: 0 },
      { id: 'rb', kind: 'datastore', label: 'replica B', sub: 'healthy', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: 'hedge at p95', sub: 'about 5% of calls', col: 1, row: 1 },
    ],
    edges: [
      { id: 'ca', from: 'agg', to: 'ra', kind: 'sync', label: 'call 1' },
      { id: 'cb', from: 'agg', to: 'rb', kind: 'sync', label: 'hedge at 15 ms', labelSide: 'b' },
      { id: 'rpb', from: 'rb', to: 'agg', kind: 'reply', label: 'reply 7 ms' },
      { id: 'xa', from: 'agg', to: 'ra', kind: 'async', label: 'cancel', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The aggregator sends call 1 to replica A and starts a timer at the shard p95, 15 ms.',
        active: ['agg', 'ra', 'ca'],
        packet: 'ca',
      },
      {
        caption: 'Replica A is in a GC pause. At 15 ms there is no reply, so the aggregator sends the same call to replica B.',
        active: ['agg', 'rb', 'cb', 'n'],
        failed: ['ra'],
        packet: 'cb',
      },
      {
        caption: 'Replica B replies after 7 ms. The aggregator uses this reply: 22 ms in total, not the length of the pause.',
        active: ['rb', 'agg', 'rpb'],
        packet: 'rpb',
      },
      {
        caption: 'The aggregator cancels call 1, so replica A does not keep working on a reply that nobody reads.',
        active: ['agg', 'ra', 'xa'],
        packet: 'xa',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.2',
  title: 'Tail latency in fan-out',
  minutes: 23,
  objectives: [
    'Calculate the probability that a fan-out request hits a slow backend.',
    'Calculate the per-backend percentile that a request-level latency target needs.',
    'Select hedged requests, partial results, or lower fan-out for a fan-out service, and state the extra load of each.',
  ],
  pretest: [
    {
      id: '24.2.p1',
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A request calls 100 backends in parallel and waits for all of them. Each call is slow (above the backend p99) with probability 1%, independently. What percentage of requests wait for at least one slow call?',
      unit: '%',
      answer: 63.4,
      tolerance: { kind: 'abs', value: 3 },
      steps: [
        'P(no slow call) = 0.99^100 ≈ 0.366.',
        'P(at least one slow call) = 1 − 0.366 = 0.634, so about 63%.',
      ],
      explanation:
        'Rare events per call become common per request. With 100 calls, most requests see at least one backend tail.',
    },
    {
      id: '24.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'All shards of a search cluster are at 95% CPU and slow. The aggregator hedges every shard call that takes longer than 10 ms. What happens?',
      options: [
        {
          id: 'a',
          text: 'Most calls are hedged, the shard load goes up, and latency gets worse.',
          correct: true,
          why: 'When every shard is slow, most calls pass 10 ms. Each hedge adds work to a shard with no spare capacity.',
        },
        {
          id: 'b',
          text: 'Latency improves, because the hedge goes to a different replica.',
          correct: false,
          why: 'The other replica is overloaded too. A hedge helps only when one replica is slow and another is fast.',
        },
        {
          id: 'c',
          text: 'Nothing changes, because hedged calls are cancelled.',
          correct: false,
          why: 'Cancel stops the loser after the winner replies. By then the shard has queued and started both calls.',
        },
      ],
      explanation:
        'Hedging cuts independent slowness. Under common-cause slowness, it adds load where there is none to spare.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`search-api` sends each query to 50 index shards and merges the results. Each shard has p50 = 6 ms and p99 = 45 ms. The request p50 is 31 ms and the request p99 is 380 ms.',
    },
    {
      kind: 'p',
      text: 'The team expected "about 45 ms, like one shard". An agent proposes "hedge every shard call after 2 ms". In staging, shard CPU goes up by 90%. You must explain the 380 ms, and decide what to approve.',
    },
  ],
  segments: [
    {
      id: '24.2.s1',
      heading: 'The slowest of N',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:fan-out}} request waits for its slowest backend. If one call is slow with probability p, the request is slow with probability `1 − (1 − p)^N`. For p = 1% and N = 50, that is 39.5%.',
        },
        { kind: 'diagram', diagramId: 'd24-fanout', caption: 'Step through one query to five shards.' },
        {
          kind: 'p',
          text: 'So the shard p99 is close to the request p60. This is the {{term:tail-at-scale|tail at scale}}: a rare backend event becomes a normal request event. The same math applies to one user who makes 50 requests in a session.',
        },
        {
          kind: 'ask',
          question: 'The request p50 is 31 ms, but the shard p50 is 6 ms. Why is the request median so much higher?',
          answer:
            'The request median is the median of the slowest of 50 shards. That is the shard value with `q^50 = 0.5`, so about the shard p98.6. A shard p98.6 of about 31 ms fits a shard p99 of 45 ms.',
        },
      ],
    },
    {
      id: '24.2.s2',
      heading: 'The fan-out curve and the per-backend target',
      blocks: [
        {
          kind: 'p',
          text: 'A request-level target sets a stricter {{term:per-backend-latency-target|per-backend latency target}}. For a request p99 under a limit, each backend must stay under that limit except for a share `q = 1 − 0.99^(1/N)` of calls.',
        },
        {
          kind: 'table',
          head: ['N (calls)', 'P(at least one call above backend p99)', 'Backend percentile needed for request p99'],
          rows: [
            ['1', '1%', 'p99'],
            ['5', '4.9%', 'p99.8'],
            ['10', '9.6%', 'p99.9'],
            ['50', '39.5%', 'p99.98'],
            ['100', '63.4%', 'p99.99'],
          ],
        },
        {
          kind: 'ask',
          question: 'A team measures shard latency only at p99. Why is that not enough for a 50-shard service?',
          answer:
            'The request p99 depends on the shard p99.98. The shard p99 says nothing about the slowest 0.02% of calls. Measure the shard at p99.9 and above, with a histogram or a sketch that has enough samples there.',
        },
      ],
    },
    {
      id: '24.2.s3',
      heading: 'Where the tail comes from',
      blocks: [
        {
          kind: 'p',
          text: 'A backend tail has two kinds of cause. Independent slowness hits one node at a time: a {{term:stop-the-world|GC pause}}, a compaction, or a lost packet. {{term:common-cause-slowness|Common-cause slowness}} hits all nodes at once, for example overload. The fixes for one kind do not fix the other.',
        },
        {
          kind: 'table',
          head: ['Source', 'Kind', 'What helps'],
          rows: [
            ['Garbage-collection pause on one node', 'Independent', 'Hedge to another replica'],
            ['Compaction, vacuum, or backup on one node', 'Independent', 'Hedge; schedule the work off-peak'],
            ['Lost packet and TCP retransmit (03.2)', 'Independent', 'Hedge; per-call deadline'],
            ['Noisy neighbor on a shared host', 'Independent', 'Hedge; move the node'],
            ['All shards near saturation (24.3)', 'Common cause', 'More capacity or less work; not hedging'],
            ['Slow shared dependency, such as a config store', 'Common cause', 'Remove the dependency from the hot path'],
          ],
        },
        {
          kind: 'p',
          text: 'Test which kind you have. Compare the p99 of each shard. If one or two shards dominate the slow calls, the cause is per node. If all shards are slow together, the cause is common.',
        },
      ],
    },
    {
      id: '24.2.s4',
      heading: 'Mitigations and their cost',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Per-shard {{term:deadline}} from the {{term:remaining-budget|remaining budget}} (18.2). Return a {{term:partial-result|partial result}} with a flag. Cost: some replies miss data.',
            '{{term:hedged-request|Hedged request}}: send a second call to another replica after the backend p95, use the first reply, and cancel the other. Cost: about 5% more calls.',
            'Wait for W of N replicas, as in a {{term:quorum}} read (19.5). Cost: more calls per read, and only for replicated data.',
            'Lower the fan-out: fewer, larger shards, or route by key so a query reads one shard. Cost: a resharding project and larger shards.',
          ],
        },
        { kind: 'diagram', diagramId: 'd24-hedge', caption: 'Step through one hedged call.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A hedge is a planned retry. Hedge only safe or idempotent calls. A hedged write without an {{term:idempotency-key|idempotency key}} can run twice and create duplicate data.',
        },
      ],
    },
    {
      id: '24.2.s5',
      heading: 'Hedging under overload',
      blocks: [
        {
          kind: 'p',
          text: 'When all shards are slow, hedges add load where there is no spare capacity. The hedge rate goes up as latency goes up, so the load rises further. A {{term:hedge-budget|hedge budget}} stops this feedback, the same way a {{term:retry-budget|retry budget}} does (18.4).',
        },
        {
          kind: 'metric',
          chart: {
            title: 'Shard p95 and hedge share, no budget',
            unit: 'ms / %',
            x: ['12:00', '12:02', '12:04', '12:06', '12:08', '12:10'],
            series: [
              { label: 'shard p95 (ms)', points: [15, 16, 24, 41, 70, 95] },
              { label: 'hedge share (%)', points: [5, 6, 18, 39, 61, 78] },
            ],
            threshold: { value: 5, label: 'budget 5%' },
          },
        },
        {
          kind: 'table',
          head: ['Tool', 'Hedge setting', 'Budget setting'],
          rows: [
            ['gRPC service config', '`hedgingPolicy`: `maxAttempts`, `hedgingDelay` (not in every language library)', '`retryThrottling`: `maxTokens`, `tokenRatio`'],
            ['Envoy route', '`hedge_policy.hedge_on_per_try_timeout` with `per_try_timeout`', '`retry_budget` on the cluster circuit breakers'],
            ['Own client code', 'Timer at the backend p95', 'Counter of hedges per 10 s window'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a fixed hedge delay of 2 ms cost so much when the shard p50 is 6 ms?',
          answer:
            'More than half of all calls are still running at 2 ms, because 2 ms is below the median. So almost every call gets a second copy, and the shard load almost doubles.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a mitigation for search-api',
    problem: [
      {
        kind: 'p',
        text: '`search-api` calls 50 shards. Shard p95 = 15 ms, p99 = 45 ms, and the measured p99.98 = 300 ms. The product needs a request p99 of 60 ms or less. Shard CPU is 45%. Slow calls are spread over all shards.',
      },
    ],
    steps: [
      {
        text: 'Request exposure: P(at least one shard above 45 ms) = 1 − 0.99^50 = 39.5%.',
        fade: 1,
      },
      {
        text: 'Per-shard target: q = 1 − 0.99^(1/50) ≈ 0.02%. So the shard p99.98 must be about 55 ms or less, which leaves about 5 ms for the merge.',
        fade: 2,
      },
      {
        text: 'Check: the shard p99.98 is 300 ms, so the request target fails with no change.',
        fade: 0,
      },
      {
        text: 'Option hedge at the shard p95 (15 ms): about 5% more shard calls. It works here, because the slowness is independent and CPU is at 45%.',
        fade: 1,
      },
      {
        text: 'Option deadline of 50 ms with partial results: drop at most one shard, and mark the reply `partial: true`.',
        fade: 0,
      },
      {
        text: 'Decide: hedge at p95 with a 5% budget, plus the 50 ms per-shard deadline. State the cost: about 5% more shard load, and the partial-result rate on the dashboard.',
        fade: 0,
      },
    ],
    result:
      'The hedge removes most single-node tails, and the deadline caps the rest. The extra load is about 5%, and the budget keeps it there during overload. The 2 ms hedge from the agent is rejected: it almost doubles the shard load.',
  },
  failureModes: [
    {
      title: 'One slow shard holds every request',
      symptom: 'The request p99 follows the p99 of one shard. Users see slow searches all day.',
      signals:
        'A trace shows 49 shard spans at about 8 ms and one at 900 ms. The per-shard p99 panel shows one shard far above the others.',
      fix: 'Set a per-shard deadline from the request budget, and return partial results. Then find why that node is slow with USE (24.7).',
    },
    {
      title: 'Hedges amplify overload',
      symptom: 'A small latency rise turns into a large one. Shard CPU reaches 100% on all shards.',
      signals:
        'The shard request rate goes up by 80% while the client rate is flat. The hedge share is above 50%. The shard p95 rises with the hedge share.',
      fix: 'Add a hedge budget. Send hedges only after the backend p95. Stop hedges when the backend p50 rises.',
    },
    {
      title: 'Hedged non-idempotent call',
      symptom: 'Carts show duplicate items, and orders show duplicate rows.',
      signals:
        'The database logs `ERROR: duplicate key value violates unique constraint "cart_items_pkey"` at the same times as hedges. Duplicates have the same request ID.',
      fix: 'Hedge only safe or idempotent calls. For writes, send an idempotency key that the server stores (06.5), or do not hedge.',
    },
  ],
  drill: {
    id: '24.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added hedging to the `search-api` aggregator. The gateway sets `x-deadline-ms` on every request. Mark the lines that break the latency target, add uncontrolled load, or corrupt data.',
    artifact: {
      title: 'aggregator/server.ts (agent output)',
      language: 'ts',
      lines: [
        "import express from 'express';",
        "import { shardIds, replicasFor } from './topology'; // 40 shards, 2 replicas each",
        "import { mergeTopK } from './merge';",
        '',
        'const app = express();',
        'app.use(express.json());',
        '',
        '// Shard latency, last 7 days: p50 6 ms, p95 15 ms, p99 45 ms.',
        'const HEDGE_AFTER_MS = 2;',
        "const CART_URLS = ['http://cart-1:8080', 'http://cart-2:8080']; // two instances, one database",
        '',
        '// Remaining time from the absolute deadline that the gateway sets.',
        'function remainingMs(req: express.Request, fallbackMs: number): number {',
        "  const deadline = Number(req.header('x-deadline-ms'));",
        '  return Number.isFinite(deadline) ? Math.max(0, deadline - Date.now()) : fallbackMs;',
        '}',
        '',
        '// Call the first URL. With no reply after HEDGE_AFTER_MS, call the second one. First reply wins.',
        'async function hedgedFetch(urls: string[], init: RequestInit = {}): Promise<Response> {',
        '  const controllers = urls.map(() => new AbortController());',
        '  const attempt = (i: number) =>',
        '    fetch(urls[i], { ...init, signal: controllers[i].signal }).then((res) => {',
        '      if (!res.ok) throw new Error(`status ${res.status}`);',
        '      return { i, res };',
        '    });',
        '',
        '  const first = attempt(0);',
        '  const timer = new Promise<null>((resolve) => setTimeout(() => resolve(null), HEDGE_AFTER_MS));',
        '  const early = await Promise.race([first, timer]);',
        '  if (early) return early.res;',
        '',
        '  const winner = await Promise.any([first, attempt(1)]);',
        '  controllers.forEach((c, i) => {',
        '    if (i !== winner.i) c.abort(); // cancel the slower copy',
        '  });',
        '  return winner.res;',
        '}',
        '',
        "app.get('/search', async (req, res) => {",
        "  const q = encodeURIComponent(String(req.query.q ?? ''));",
        '  const perShard = await Promise.all(',
        '    shardIds().map((id) =>',
        '      hedgedFetch(replicasFor(id).map((base) => `${base}/query?q=${q}&k=20`)).then((r) => r.json()),',
        '    ),',
        '  );',
        '  res.json({ hits: mergeTopK(perShard, 20) });',
        '});',
        '',
        "app.get('/recommendations', async (req, res) => {",
        '  const signal = AbortSignal.timeout(Math.min(80, remainingMs(req, 80)));',
        "  const user = encodeURIComponent(String(req.query.user ?? ''));",
        "  const sources = ['http://recs-collab:8080', 'http://recs-trending:8080', 'http://recs-recent:8080'];",
        '  const settled = await Promise.allSettled(',
        '    sources.map((s) => fetch(`${s}/v1/recs?user=${user}`, { signal }).then((r) => r.json())),',
        '  );',
        "  const ok = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));",
        '  res.json({',
        '    items: ok.flatMap((o) => o.items).slice(0, 20),',
        '    partial: ok.length < sources.length,',
        '  });',
        '});',
        '',
        "app.post('/cart/items', async (req, res) => {",
        '  const cartId = encodeURIComponent(String(req.body.cartId));',
        '  const r = await hedgedFetch(',
        '    CART_URLS.map((base) => `${base}/carts/${cartId}/items`),',
        "    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req.body.item) },",
        '  );',
        '  res.status(r.status).json(await r.json());',
        '});',
        '',
        'app.listen(8080);',
      ],
    },
    defects: [
      {
        lines: [41, 42, 43],
        title: '`/search` waits for all 40 shards with no deadline',
        why: '`Promise.all` waits for the slowest of 40 shards, and no call has a timeout. The handler ignores `x-deadline-ms`, so one stuck shard holds the request after the caller has given up.',
        fix: 'Create a signal from `remainingMs(req, 60)` and pass it to every shard call. Use `Promise.allSettled`, and return `partial: true` when a shard misses the deadline.',
      },
      {
        lines: [9, 32],
        title: 'Hedge after 2 ms, below the shard p50, with no budget',
        why: 'At 2 ms more than half of all calls are still running, so almost every call is sent twice. Shard load nearly doubles, and with no budget the hedge share grows further when the shards slow down.',
        fix: 'Set the hedge delay from the measured shard p95 (about 15 ms). Count hedges, and skip the hedge when they pass 5% of calls in a 10-second window.',
      },
      {
        lines: [65, 66, 67],
        title: 'A write is hedged',
        why: 'A slow `POST` to `cart-1` gets a second copy to `cart-2`. Both instances write to the same database, so the item is added twice. Cancel does not stop a write that the server has already started.',
        fix: 'Do not hedge writes. Use a plain call with a deadline, or send an idempotency key that the cart service stores before it writes.',
      },
    ],
    decoys: [
      {
        lines: [34],
        why: 'Aborting the losing copy after the winner replies is correct. It frees the replica and the socket.',
      },
      {
        lines: [50, 53, 59],
        why: '`/recommendations` caps the wait at 80 ms or the remaining budget and uses `Promise.allSettled`. A missing source makes a partial reply with `partial: true`, not a failure. This is the correct contract for a partial result.',
      },
    ],
    explanation:
      'The defects interact. `/search` has no deadline, so it depends on hedging for its tail. The hedge fires on most calls and doubles the shard load, which makes the tail worse. The same helper is reused for a write, where a second copy corrupts data. `/recommendations` in the same file shows the correct pattern.',
  },
  retrieval: [
    {
      id: '24.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A product page calls 20 backend services in parallel and waits for all replies. Each service is slower than its own p99 on 1% of calls, independently. What percentage of page requests hit at least one call above its backend p99?',
      unit: '%',
      answer: 18.2,
      tolerance: { kind: 'abs', value: 1.5 },
      steps: [
        'P(no slow call) = 0.99^20 ≈ 0.818.',
        'P(at least one slow call) = 1 − 0.818 = 0.182, so about 18%.',
      ],
      explanation:
        'With 20 calls, the backend p99 shows up at about the request p82. The request p99 depends on a much deeper backend percentile.',
    },
    {
      id: '24.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A request fans out to 100 shards. The request p99 must stay under 80 ms. Which shard percentile must be under 80 ms? Answer as a percentile, for example 99.9.',
      unit: 'percentile',
      answer: 99.99,
      tolerance: { kind: 'abs', value: 0.005 },
      steps: [
        'Each shard may exceed the limit on a share q of calls, where (1 − q)^100 = 0.99.',
        'q = 1 − 0.99^(1/100) ≈ 0.0001, which is 0.01%.',
        'So the shard needs 80 ms at p99.99.',
      ],
      explanation:
        'High fan-out moves the needed backend percentile far into the tail. Make sure the metric has enough samples there to measure it.',
    },
    {
      id: '24.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A 50-shard search service misses its 60 ms request p99. Shard CPU is 45%. Traces show that each slow request has one random slow shard, usually in a GC pause. The product accepts a result that misses one shard, if the reply says so. Which plan do you approve?',
      options: [
        {
          id: 'a',
          text: 'Hedge at the shard p95 with a 5% budget, and add a 50 ms per-shard deadline with `partial: true`.',
          correct: true,
          why: 'The slowness is independent and there is spare CPU, so hedges remove most tails for about 5% more calls. The deadline caps the rare case where both copies are slow.',
        },
        {
          id: 'b',
          text: 'Hedge every shard call at once to both replicas.',
          correct: false,
          why: 'This doubles the shard load all the time. At 45% CPU it moves the shards to 90%, into the queueing knee, and creates common-cause slowness.',
        },
        {
          id: 'c',
          text: 'Reshard to 10 larger shards to lower the fan-out.',
          correct: false,
          why: 'It cuts the exposure from 39.5% to 9.6%, but it is a large migration, and larger shards are slower per call. Hedging fixes this cause faster and with less risk.',
        },
        {
          id: 'd',
          text: 'Raise the request timeout from 200 ms to 1 s.',
          correct: false,
          why: 'A longer timeout lets slow requests finish. It does not make them faster, so the p99 stays the same or grows.',
        },
      ],
      explanation:
        'Match the mitigation to the cause. Independent slowness plus spare capacity is the case for a budgeted hedge. State the extra load in the decision.',
    },
    {
      id: '24.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An aggregator hedges after the backend p95 with no budget. A traffic peak pushes all backends to 90% CPU, and the backend p95 rises from 15 ms to 60 ms. The hedge delay stays at 15 ms. What happens next?',
      options: [
        {
          id: 'a',
          text: 'The hedge share rises far above 5%, the backend load rises, and latency rises further.',
          correct: true,
          why: 'Most calls now pass 15 ms, so most calls get hedged. The extra calls raise utilization near the knee, which raises latency and the hedge rate again.',
        },
        {
          id: 'b',
          text: 'The hedge share stays at 5%, because the delay is the p95.',
          correct: false,
          why: 'The delay is the old p95, a fixed 15 ms. Under the new latency, far more than 5% of calls pass it.',
        },
        {
          id: 'c',
          text: 'Latency falls, because hedges go to other replicas.',
          correct: false,
          why: 'All replicas are slow from the same cause. The hedge copy is as slow as the first call.',
        },
      ],
      explanation:
        'Hedges are a feedback loop when the slowness is common. A budget, or a delay that tracks the live p95, breaks the loop.',
    },
    {
      id: '24.2.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which calls are safe to hedge to a second replica? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`GET /search?q=...` to a read-only index shard.',
          correct: true,
          why: 'A read has no side effect. Two copies cost load, not correctness.',
        },
        {
          id: 'b',
          text: '`POST /payments` with an `Idempotency-Key` that the payment service stores before it charges.',
          correct: true,
          why: 'The server detects the second copy by the key and returns the first result. The charge runs once.',
        },
        {
          id: 'c',
          text: '`POST /cart/items` with no key, to two instances that share one database.',
          correct: false,
          why: 'Both copies can insert a row. The cart gets the item twice.',
        },
        {
          id: 'd',
          text: '`POST /notifications/send` to an email provider.',
          correct: false,
          why: 'Two copies can send two emails. Cancel cannot take back a message that the provider has accepted.',
        },
      ],
      explanation:
        'A hedge is a planned retry, so it follows the retry rules: safe or idempotent calls only.',
    },
  ],
  checklist: [
    'The design states the fan-out N and the per-backend percentile that the request target needs.',
    'Each backend call has a deadline from the remaining budget, not a fixed or missing timeout.',
    'Hedges start after the measured backend p95, have a budget, and cancel the losing copy.',
    'Hedges apply only to safe or idempotent calls.',
    'A partial reply carries a flag, and the dashboard shows the partial-result rate.',
  ],
  glossary: [
    'tail-at-scale',
    'per-backend-latency-target',
    'common-cause-slowness',
    'hedged-request',
    'hedge-budget',
    'partial-result',
  ],
};
