import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'graceful-degradation',
    term: 'Graceful degradation',
    definition:
      'A planned way for a service to keep its core function with less when a dependency fails, for example a product page with no recommendations.',
  },
  {
    id: 'degradation-ladder',
    term: 'Degradation ladder',
    definition:
      'An ordered list of reduced modes that the team decides in advance: full, reduced, static, read-only, and closed. Each step gives up more function.',
  },
  {
    id: 'critical-dependency',
    term: 'Critical dependency',
    definition:
      'A dependency without which a flow cannot work correctly, such as pricing for a purchase. Its fallback is limited or it fails closed.',
  },
  {
    id: 'optional-dependency',
    term: 'Optional dependency',
    definition:
      'A dependency without which the page or flow is still useful, such as recommendations or reviews. It gets a cheap fallback and fails open.',
  },
  {
    id: 'fallback',
    term: 'Fallback',
    definition:
      'The response that a service gives when a dependency fails, times out, or has an open breaker. Kinds: a stale value, a static default, another path, deferred work, or a clear error.',
  },
  {
    id: 'stale-fallback',
    term: 'Stale fallback',
    definition:
      'A fallback that serves the last known good value with a maximum age, for example a price up to 10 minutes old. After the maximum age, the service stops serving it.',
  },
  {
    id: 'static-fallback',
    term: 'Static fallback',
    definition:
      'A fallback that serves a fixed or precomputed value, such as an empty list or a popular list that a job builds each hour.',
  },
  {
    id: 'deferred-work',
    term: 'Deferred work',
    definition:
      'A fallback that accepts the request and does part of the work later, for example sending the order confirmation when the mail service is back.',
  },
  {
    id: 'fallback-metric',
    term: 'Fallback metric',
    definition:
      'A counter of fallback responses per dependency, for example `fallback_served_total{dependency="pricing"}`. It shows how often users get the degraded result.',
  },
  {
    id: 'forced-fallback-test',
    term: 'Forced fallback test',
    definition:
      'A scheduled test in production that forces a fallback for a small share of traffic with a flag. It checks that the fallback works and is counted.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-6-ladder',
    title: 'The degradation ladder',
    cols: 5,
    rows: 1,
    nodes: [
      { id: 'full', kind: 'note', label: 'Full', sub: 'all features', col: 0, row: 0 },
      { id: 'red', kind: 'note', label: 'Reduced', sub: 'no personal recs', col: 1, row: 0 },
      { id: 'stat', kind: 'note', label: 'Static', sub: 'cached content', col: 2, row: 0 },
      { id: 'ro', kind: 'note', label: 'Read-only', sub: 'no new orders', col: 3, row: 0 },
      { id: 'closed', kind: 'note', label: 'Closed', sub: 'clear error page', col: 4, row: 0 },
    ],
    edges: [
      { id: 'g1', from: 'full', to: 'red', kind: 'link' },
      { id: 'g2', from: 'red', to: 'stat', kind: 'link' },
      { id: 'g3', from: 'stat', to: 'ro', kind: 'link' },
      { id: 'g4', from: 'ro', to: 'closed', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Full: every dependency works. Reduced: an optional dependency fails, and the page shows a popular list instead of personal recommendations.',
        active: ['full', 'red', 'g1'],
      },
      {
        caption: 'Static: the service serves cached content. Read-only: users can browse but not buy, because a critical write path is down.',
        active: ['stat', 'ro', 'g2', 'g3'],
      },
      {
        caption: 'Closed: the service returns a clear error that states the cause. The team decides in advance which failure moves the product down each step.',
        active: ['closed', 'g4'],
      },
    ],
  },
  {
    id: 'd26-6-fallback-load',
    title: 'A fallback that adds load',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'api', kind: 'service', label: 'product-page-api', sub: '2,000 req/s', col: 0, row: 1 },
      { id: 'recs', kind: 'external', label: 'recommendations', col: 1, row: 0 },
      { id: 'fb', kind: 'process', label: 'Fallback', sub: 'popular items', col: 1, row: 1 },
      { id: 'list', kind: 'cache', label: 'Popular list', sub: 'built each hour', col: 1, row: 2 },
      { id: 'co', kind: 'service', label: 'checkout', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'Primary DB', sub: 'shared', col: 2, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'api', to: 'recs', kind: 'sync', label: 'timeout' },
      { id: 'f2', from: 'api', to: 'fb', kind: 'sync' },
      { id: 'f3', from: 'fb', to: 'db', kind: 'sync', label: 'GROUP BY 40M' },
      { id: 'f4', from: 'co', to: 'db', kind: 'sync', label: 'orders' },
      { id: 'f5', from: 'fb', to: 'list', kind: 'sync', label: 'GET', labelSide: 'b' },
    ],
    steps: [
      {
        caption: '`recommendations` times out. The handler runs the fallback for every request, so the fallback runs at 2,000 requests/s.',
        active: ['api', 'recs', 'fb', 'f1', 'f2'],
        failed: ['recs'],
        packet: 'f2',
      },
      {
        caption: 'The agent fallback runs a 30-day `GROUP BY` over 40 million rows on the primary database. Primary CPU reaches 100% in 1 minute.',
        active: ['fb', 'db', 'f3'],
        failed: ['db'],
        packet: 'f3',
      },
      {
        caption: 'Checkout writes to the same primary. Its queries now wait, so an optional feature takes down the critical flow.',
        active: ['co', 'db', 'f4'],
        failed: ['f4'],
      },
      {
        caption: 'The correct fallback reads a list that a job builds each hour and stores in the cache. It costs one cache read and never touches the primary.',
        active: ['fb', 'list', 'f5'],
        packet: 'f5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.6',
  title: 'Graceful degradation and fallbacks',
  minutes: 23,
  objectives: [
    'Design fallbacks for three dependencies. Find a fallback that adds load.',
    'Select fail-open or fail-closed behavior for each dependency from the harm of a wrong answer.',
    'State how a team tests a fallback before an incident.',
  ],
  pretest: [
    {
      id: '26.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'When `recommendations` times out, an agent fallback runs a "popular items" query: a 30-day `GROUP BY` over 40 million rows on the primary database. The page gets 2,000 requests/s. What happens during a `recommendations` outage?',
      options: [
        {
          id: 'a',
          text: 'The heavy query runs at the full request rate, the primary saturates, and flows that write to the primary fail too.',
          correct: true,
          why: 'During an outage, every request takes the fallback path. A query that is fine once per hour is far too heavy at 2,000 per second.',
        },
        {
          id: 'b',
          text: 'The page shows popular items, and nothing else changes.',
          correct: false,
          why: 'This assumes that the fallback is cheap. Its cost at the full request rate is the question to ask.',
        },
        {
          id: 'c',
          text: 'The query result is cached by PostgreSQL, so only the first request is slow.',
          correct: false,
          why: 'PostgreSQL does not cache query results. Each request reads and aggregates the rows again, even with warm buffers.',
        },
        {
          id: 'd',
          text: 'The breaker on `recommendations` opens, so the fallback does not run.',
          correct: false,
          why: 'An open breaker is exactly when the fallback runs. The breaker protects `recommendations`, not the primary database.',
        },
      ],
      explanation: 'A fallback runs at the full request rate during an outage. It must be cheaper than the normal path and use no shared bottleneck.',
    },
    {
      id: '26.6.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt:
        'The `entitlements` service decides if an account may download a paid file. It returns 5xx for 10 minutes. What should the download endpoint do?',
      options: [
        {
          id: 'a',
          text: 'Fail closed: refuse the download with an error that states the cause. A short cache of recent positive decisions is allowed.',
          correct: true,
          why: 'A wrong "allow" gives paid content to free accounts, and the loss cannot be undone. A recent positive decision from a short cache keeps most paying users working.',
        },
        {
          id: 'b',
          text: 'Fail open: allow every download until `entitlements` recovers.',
          correct: false,
          why: 'Free accounts get paid content for the whole outage. An attacker can also cause the outage on purpose to get access.',
        },
        {
          id: 'c',
          text: 'Retry `entitlements` until it answers.',
          correct: false,
          why: 'Retries add load to a failing service and hold the request for a long time. The user still waits with no answer.',
        },
        {
          id: 'd',
          text: 'Allow the download for accounts older than one year.',
          correct: false,
          why: 'Account age is not entitlement. This rule gives paid content to many free accounts and is hard to explain later.',
        },
      ],
      explanation: 'Select fail open or fail closed from the harm of a wrong answer. Authorization, entitlement, and payment checks fail closed.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`product-page-api` serves 2,000 requests/s. It calls `recommendations`, `pricing`, `inventory`, and `entitlements`. An agent adds a fallback for `recommendations` timeouts. It runs a "popular items" SQL query with a 30-day `GROUP BY` over 40 million rows on the primary database.',
    },
    {
      kind: 'p',
      text: 'During the next `recommendations` outage, primary CPU reaches 100% in 1 minute, and checkout fails. You must design the fallbacks for each dependency and review the agent code before it ships again.',
    },
  ],
  segments: [
    {
      id: '26.6.s1',
      heading: 'The degradation ladder',
      blocks: [
        {
          kind: 'p',
          text: '{{term:graceful-degradation|Graceful degradation}} means that the product keeps its core function with less. Decide in advance what the product does at each step of the {{term:degradation-ladder}}. This is the {{term:degraded-mode}} of each flow, written before the incident.',
        },
        { kind: 'diagram', diagramId: 'd26-6-ladder', caption: 'Step through the ladder from full to closed.' },
        {
          kind: 'p',
          text: 'Classify each dependency. A {{term:critical-dependency}} is one without which the flow cannot work correctly, such as pricing for a purchase. An {{term:optional-dependency}} is one without which the page is still useful, such as recommendations.',
        },
      ],
    },
    {
      id: '26.6.s2',
      heading: 'Kinds of fallback',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:fallback}} is the response when a dependency fails, times out, or has an open breaker. Each kind has a risk: wrong data, more load, or a lost feature.',
        },
        {
          kind: 'table',
          head: ['Kind', 'Example', 'Risk'],
          rows: [
            ['{{term:stale-fallback|Stale value}}', 'Last price, up to 10 minutes old', 'Wrong data if the age has no limit'],
            ['{{term:static-fallback|Static default}}', 'Empty list, or a popular list built each hour', 'Lost personal feature'],
            ['Alternative path', 'A second payment provider', 'More cost, and a path that is rarely tested'],
            ['{{term:deferred-work|Deferred work}}', 'Accept the order, send the email later', 'A backlog to drain after recovery'],
            ['Fail closed', 'An error that states the cause', 'Lost function for this flow'],
          ],
        },
        {
          kind: 'ask',
          question: 'A cached price has no maximum age. The pricing service is down for two weeks during a sale change. What can happen?',
          answer:
            'The page sells at a price from two weeks ago. The sale ended, or a price rose, and the company honors the old price or cancels orders. A maximum age, for example 10 minutes, turns this into a hidden buy button instead.',
        },
      ],
    },
    {
      id: '26.6.s3',
      heading: 'A fallback must be cheap and independent',
      blocks: [
        {
          kind: 'p',
          text: 'During an outage, the fallback runs at the full request rate. It must not call the failed dependency or a shared bottleneck, such as the primary database. It must not do more work than the normal path.',
        },
        { kind: 'diagram', diagramId: 'd26-6-fallback-load', caption: 'Step through the outage with the agent fallback, then the fix.' },
        {
          kind: 'p',
          text: 'A path that runs only during outages is not tested, and it fails at the worst time. Prefer a fallback that also runs in the normal path, such as a precomputed list read from the cache. Count fallbacks with a {{term:fallback-metric}}.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A fallback that retries the failed dependency, or calls it through another route, adds load to the service that is already failing. Check every fallback for a hidden call to the same dependency.',
        },
      ],
    },
    {
      id: '26.6.s4',
      heading: 'Fail open or fail closed',
      blocks: [
        {
          kind: 'p',
          text: 'Decide to {{term:fail-open|fail open or fail closed}} from the harm of a wrong answer, not from availability alone. A wrong "allow" on a security or money check can cost more than an outage.',
        },
        {
          kind: 'table',
          head: ['Fail closed', 'Fail open', 'Business limit'],
          rows: [
            ['Authorization, entitlements', 'Recommendations, reviews', 'Small fraud checks: accept and queue a review'],
            ['Payment capture', 'Personalization', 'The business sets the amount limit'],
            ['Large fraud checks', 'Catalog read rate limiter', 'Record each accepted case'],
          ],
        },
        {
          kind: 'p',
          text: 'Test each fallback before an incident. A flag forces the fallback for a small share of traffic on a schedule, which is a {{term:forced-fallback-test}}. Fault injection tests it on purpose (28.5).',
        },
        {
          kind: 'ask',
          question: 'Why does a forced test need an alert when the fallback metric stays at zero?',
          answer:
            'A zero count during a forced test means that the flag did not reach the code, or the fallback path is broken. Without the alert, the test passes in silence, and the team trusts a fallback that does not run.',
        },
      ],
    },
  ],
  worked: {
    title: 'Fallbacks for recommendations, pricing, and inventory',
    problem: [
      {
        kind: 'p',
        text: 'Design the fallbacks for the product page at 2,000 requests/s. Dependencies: `recommendations`, `pricing`, and `inventory`. State the class, the fallback, the load check, and the test.',
      },
    ],
    steps: [
      { text: 'Classify: `recommendations` is optional. `pricing` and `inventory` are critical for a purchase.', fade: 0 },
      { text: '`recommendations`: a popular list built each hour by a job and read from the cache, with no database call.', fade: 1 },
      { text: '`pricing`: a cached price up to 10 minutes old. After that, hide the buy button and show "price unavailable".', fade: 1 },
      { text: '`inventory`: show "availability checked at checkout" on the page, and do the authoritative check at checkout.', fade: 0 },
      { text: 'Load check at 2,000 requests/s: all three fallbacks are cache reads or no call. None touches the primary or the failed dependency.', fade: 2 },
      {
        text: 'Test: a weekly flag forces each fallback for 1% of traffic. An alert fires if `fallback_served_total` stays at zero during a forced test.',
        fade: 0,
      },
    ],
    result:
      'Each fallback is cheaper than the normal path, has a stated risk, and is tested each week in production. A `recommendations` outage now costs a cache read per request, not the primary database.',
  },
  failureModes: [
    {
      title: 'The fallback overloads a shared store',
      symptom: 'An outage of an optional service takes down checkout.',
      signals:
        'Primary CPU reaches 100% in the same minute as the `recommendations` timeouts. The top query in `pg_stat_statements` by total time is the 30-day `GROUP BY`.',
      fix: 'Serve a precomputed list from the cache, and cap the fallback concurrency with a bulkhead.',
    },
    {
      title: 'The untested fallback breaks',
      symptom: 'During the outage, the page fails although a fallback exists.',
      signals:
        'The fallback returns 500 for 100% of calls with `TypeError: Cannot read properties of undefined`. `fallback_served_total` was zero for the 90 days before.',
      fix: 'Run the fallback on a schedule in production with a flag, and alert when the forced test serves no fallback.',
    },
    {
      title: 'Authorization fails open',
      symptom: 'Free accounts download premium files during an `entitlements` incident.',
      signals:
        '`entitlements` returns 5xx. Premium downloads by free accounts rise 30 times. The access log shows downloads with no entitlement record.',
      fix: 'Fail closed. If availability needs it, cache recent positive decisions for a short time, for example 5 minutes.',
    },
  ],
  drill: {
    id: '26.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the degraded modes of `product-page-api` (2,000 requests/s at peak). Review the design note and the handler. Mark each line that adds load during an outage, serves wrong data, or opens access.',
    artifact: {
      title: 'Design note "Degraded modes for product-page-api" and product-page/handler.ts',
      language: 'ts',
      lines: [
        '// Design note (agent): Degraded modes for product-page-api',
        '// - recommendations: optional. On error, show popular items.',
        '// - pricing: critical. On error, serve the last cached price.',
        '// - entitlements: decides member prices and paid downloads.',
        '// - reviews: optional. On error, return an empty list with degraded: true.',
        '',
        '// product-page/handler.ts (agent output)',
        'export async function productPage(req: Request, res: Response) {',
        '  const { sku } = req.params;',
        '  const accountId = req.auth.accountId;',
        '  const [recs, price, access, reviews] = await Promise.all([',
        '    recommendations.forUser(accountId, sku, { timeoutMs: 300 }).catch(() => popularItems()),',
        '    pricing.get(sku, { timeoutMs: 300 }).catch(() => lastKnownPrice(sku)),',
        '    entitlementsFor(accountId, sku),',
        '    reviewsClient.list(sku, { timeoutMs: 300 }).catch(() => ({ items: [], degraded: true })),',
        '  ]);',
        '  res.json({',
        '    sku, recs, price, reviews,',
        '    memberPrice: access.allowed ? price?.member : undefined,',
        '    downloadUrl: access.allowed ? signedDownloadUrl(sku) : undefined,',
        '  });',
        '}',
        '',
        'async function popularItems() {',
        '  const { rows } = await db.primary.query(',
        "    `SELECT sku, count(*) AS n FROM order_items WHERE created_at > now() - interval '30 days'",
        '     GROUP BY sku ORDER BY n DESC LIMIT 20`);',
        '  return rows;',
        '}',
        '',
        'async function lastKnownPrice(sku: string) {',
        '  const cached = await redis.get(`price:${sku}`); // SET on every successful pricing call, no TTL',
        '  if (!cached) return null; // no price: the page hides the buy button',
        '  return JSON.parse(cached);',
        '}',
        '',
        'async function entitlementsFor(accountId: string, sku: string) {',
        '  try {',
        '    return await entitlements.check(accountId, sku, { timeoutMs: 300 });',
        '  } catch {',
        '    return { allowed: true }; // keep the page up if entitlements is down',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [25, 26, 27],
        title: 'The recommendations fallback runs a heavy query on the primary',
        why: 'During an outage, the 30-day `GROUP BY` over 40 million rows runs at 2,000 requests/s on the shared primary. It saturates the database, and checkout fails with it.',
        fix: 'Build the popular list with an hourly job and read it from the cache. The fallback then costs one cache read and never touches the primary.',
      },
      {
        lines: [32, 34],
        title: 'The cached price has no maximum age',
        why: 'The key has no TTL and the code checks no timestamp. After a long pricing outage, or after a sale ends, the page sells at a price from days or weeks ago.',
        fix: 'Store the price with its fetch time. Serve it only if it is younger than 10 minutes. After that, return `null` and hide the buy button.',
      },
      {
        lines: [40, 41],
        title: 'The entitlement check fails open',
        why: 'Any error, including a timeout that an attacker can cause with load, returns `allowed: true`. Free accounts get member prices and signed download links for paid files.',
        fix: 'Return `allowed: false` on error. If needed, cache recent positive decisions per account for a few minutes.',
      },
    ],
    decoys: [
      {
        lines: [15],
        why: 'Reviews are optional. An empty list with `degraded: true` is a cheap fallback, and the flag lets clients and metrics see the degraded state.',
      },
      {
        lines: [33],
        why: 'With no cached price, the function returns `null` and the page hides the buy button. This is correct: the purchase fails closed with no price, and the rest of the page still works.',
      },
    ],
    explanation:
      'Each fallback answers a different question. Is it cheap at full rate? Is its data still true? Is a wrong "allow" acceptable? The design note listed the dependencies but did not answer these questions, so the code got all three wrong.',
  },
  retrieval: [
    {
      id: '26.6.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the fallback spec for `search-page-api` (3,000 requests/s). Dependencies: `search-index` (results), `personalization` (ranking boost), `pricing` (prices on results), and `ads`. For each one, give the class, the fallback, the fail mode, and how the team tests it.',
      modelAnswer: [
        '`search-index`: critical. Fallback: a static page of top categories from the cache, with "search unavailable". Fail closed for results.',
        '`personalization`: optional. Fallback: the default ranking from the index, no call. Fail open.',
        '`pricing`: critical for purchase. Fallback: cached price up to 10 minutes old, then hide the price and the buy button.',
        '`ads`: optional. Fallback: no ad slot, no call. Fail open.',
        'Each fallback is a cache read or no call, never the primary database. `fallback_served_total{dependency}` counts each one.',
        'A weekly flag forces each fallback for 1% of traffic, with an alert if the counter stays at zero.',
      ],
      rubric: [
        { id: 'a', text: 'Each dependency has a class: critical or optional.' },
        { id: 'b', text: 'Each fallback is cheaper than the normal path and uses no shared bottleneck or failed dependency.' },
        { id: 'c', text: 'Each stale fallback has a maximum age and an action after it.' },
        { id: 'd', text: 'Each dependency has a stated fail mode that matches the harm of a wrong answer.' },
        { id: 'e', text: 'Each fallback is counted with a metric.' },
        { id: 'f', text: 'Each fallback has a scheduled test in production.' },
      ],
      passCount: 4,
      explanation:
        'A fallback spec answers four questions per dependency. What does the user get? What does it cost at full rate? How old can the data be? How do we know it works?',
    },
    {
      id: '26.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The fraud-check service is down. Orders arrive at 50 per second. The business accepts a fraud loss of up to $5,000 per hour of outage. Most orders are under $80. What do you specify?',
      options: [
        {
          id: 'a',
          text: 'Accept orders under $100 and queue them for a fraud review later. Hold orders of $100 or more. Stop the fallback when the expected loss, at the known fraud rate, reaches $5,000 in the hour.',
          correct: true,
          why: 'Small orders carry little risk each and keep most sales. The review queue catches fraud later. Large orders keep the strict check, and the stop rule enforces the business limit.',
        },
        {
          id: 'b',
          text: 'Accept all orders and skip the check.',
          correct: false,
          why: 'One fraudulent $3,000 order uses most of the hourly limit. Attackers also watch for this window.',
        },
        {
          id: 'c',
          text: 'Reject all orders until the check is back.',
          correct: false,
          why: 'The company loses all sales for the outage, which can cost far more than the accepted fraud loss.',
        },
        {
          id: 'd',
          text: 'Retry the fraud check until it answers, with no limit.',
          correct: false,
          why: 'Retries add load to the failing service, and the orders wait with no answer. This is not a fallback.',
        },
      ],
      explanation:
        'A money check can fail open with a limit that the business sets. State the limit, the review step, and who owns the accepted risk.',
    },
    {
      id: '26.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An agent fallback for `pricing` works like this. When the call times out after 300 ms, it calls `pricing` again through a different load balancer, with a 2 s timeout. `pricing` is overloaded. What happens?',
      options: [
        {
          id: 'a',
          text: 'Each request now sends two calls to the overloaded service, so its load doubles and it recovers later.',
          correct: true,
          why: 'The fallback calls the same failing dependency. It is a hidden retry, and it holds the caller for up to 2.3 s.',
        },
        {
          id: 'b',
          text: 'The second load balancer finds a healthy path, so most requests succeed.',
          correct: false,
          why: 'Both load balancers send to the same overloaded service. A different route does not add capacity.',
        },
        {
          id: 'c',
          text: 'The fallback has no effect on `pricing`, because it uses a separate connection pool.',
          correct: false,
          why: 'The pool is on the caller side. The work still arrives at the same `pricing` instances.',
        },
        {
          id: 'd',
          text: 'The longer timeout lets the overload clear faster.',
          correct: false,
          why: 'A longer timeout keeps more calls in flight, which adds load and holds caller resources longer.',
        },
      ],
      explanation: 'A fallback must not call the failed dependency. Use a stale value with a maximum age, or fail closed.',
    },
    {
      id: '26.6.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c', 'e'],
      prompt: 'A team wants to know that its `inventory` fallback works before the next incident. Which plan gives that evidence?',
      options: [
        {
          id: 'a',
          text: 'A scheduled flag forces the fallback for 1% of traffic each week. The fallback metric counts it, and an alert fires if the count stays at zero.',
          correct: true,
          why: 'The fallback runs in production with real data and real code, on a schedule. The alert catches a broken or unreached path.',
        },
        {
          id: 'b',
          text: 'A unit test with a mocked `inventory` client that throws.',
          correct: false,
          why: 'It checks the branch, but not the real cache, the real config, or the load. Many fallbacks pass unit tests and fail in production.',
        },
        {
          id: 'c',
          text: 'A code review of the fallback branch.',
          correct: false,
          why: 'A review finds some defects, but it does not run the path. An untested path still breaks on real data.',
        },
        {
          id: 'd',
          text: 'Wait for the next real outage and watch the metric.',
          correct: false,
          why: 'The incident is the worst time to find a broken fallback. The test must come before.',
        },
      ],
      explanation: 'A fallback that runs only in outages is untested. Run it on purpose, in production, and count it.',
    },
    {
      id: '26.6.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review this fallback for the `inventory` dependency of the product page. Mark each defect, or approve it if it is correct.',
      artifact: {
        title: 'product-page/inventory.ts',
        language: 'ts',
        lines: [
          'export async function availability(sku: string): Promise<Availability> {',
          '  try {',
          '    return await inventoryBreaker.fire(sku); // own breaker, bulkhead of 20, 250 ms timeout',
          '  } catch (err) {',
          "    metrics.fallbackServed.inc({ dependency: 'inventory', reason: errorKind(err) });",
          "    return { status: 'check_at_checkout', degraded: true };",
          '  }',
          '}',
          '',
          '// checkout/reserve.ts: the authoritative check. No fallback here.',
          'export async function reserve(orderId: string, items: Item[]) {',
          '  return inventory.reserve(orderId, items, { timeoutMs: 800 }); // errors fail the checkout',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The page fallback makes no call, is counted by reason, and marks the response as degraded. The authoritative check stays at checkout and fails closed. Line 6 can look like a lie to the user, but it states the real state. Line 12 has no fallback on purpose, because a reservation must not succeed without inventory.',
    },
  ],
  checklist: [
    'Each dependency has a class (critical or optional) and a stated fallback.',
    'Each fallback is cheaper than the normal path, with no call to the failed dependency or a shared bottleneck.',
    'Each stale fallback has a maximum age and an action after it.',
    'Authorization, entitlement, and payment checks fail closed, or fail open only with a business limit.',
    'Each fallback is counted with a metric and tested on a schedule in production.',
  ],
  glossary: [
    'graceful-degradation',
    'degradation-ladder',
    'critical-dependency',
    'optional-dependency',
    'fallback',
    'stale-fallback',
    'static-fallback',
    'deferred-work',
    'fallback-metric',
    'forced-fallback-test',
  ],
};
