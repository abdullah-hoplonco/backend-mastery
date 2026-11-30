import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'dependency-availability',
    term: 'Availability (dependency)',
    definition:
      'The share of time, or of requests, in which a dependency answers correctly within its timeout. 99.9% over 30 days allows about 43 minutes of failure.',
  },
  {
    id: 'serial-availability',
    term: 'Serial availability',
    definition:
      'The availability of a chain where every dependency must answer: A = A1 × A2 × … × An. It is lower than the availability of the weakest part.',
  },
  {
    id: 'parallel-availability',
    term: 'Parallel availability',
    definition:
      'The availability of a group where one of several independent providers is enough: A = 1 − (1 − A1)(1 − A2). It is true only if the providers fail independently.',
  },
  {
    id: 'independent-failure',
    term: 'Independent failure',
    definition:
      'Failures with no shared cause: different zones or Regions, different deploys, different providers. The serial and parallel formulas assume it.',
  },
  {
    id: 'request-path',
    term: 'Request path',
    definition:
      'All the work that must finish before the response goes back to the caller. Each synchronous dependency on it adds latency and its failure rate.',
  },
  {
    id: 'asynchronous-decoupling',
    term: 'Asynchronous decoupling',
    definition:
      'Moving work that the caller does not need before the response to a queue. The request path then depends on the queue, not on the worker and its dependencies.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd29-6-serial-chain',
    title: 'Checkout as a serial chain',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'shopper', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'gateway', sub: '99.99%', col: 1, row: 0 },
      { id: 'au', kind: 'service', label: 'auth', sub: '99.95%', col: 2, row: 0 },
      { id: 'ca', kind: 'service', label: 'catalog', sub: '99.9%', col: 3, row: 0 },
      { id: 'pr', kind: 'service', label: 'pricing', sub: '99.9%', col: 3, row: 1 },
      { id: 're', kind: 'service', label: 'recommendations', sub: '99.5%', col: 2, row: 1 },
      { id: 'in', kind: 'service', label: 'inventory', sub: '99.9%', col: 1, row: 1 },
      { id: 'pa', kind: 'external', label: 'payment', sub: '99.9%', col: 0, row: 1 },
      { id: 'n', kind: 'note', label: 'product 99.04%', sub: '~413 min / 30 d', col: 0, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync' },
      { id: 'e2', from: 'gw', to: 'au', kind: 'sync' },
      { id: 'e3', from: 'au', to: 'ca', kind: 'sync' },
      { id: 'e4', from: 'ca', to: 'pr', kind: 'sync' },
      { id: 'e5', from: 'pr', to: 're', kind: 'sync' },
      { id: 'e6', from: 're', to: 'in', kind: 'sync' },
      { id: 'e7', from: 'in', to: 'pa', kind: 'sync' },
    ],
    steps: [
      { caption: 'The gateway and auth together: 0.9999 × 0.9995 ≈ 99.94%. Each part is good, but the product is already lower than both.', active: ['gw', 'au', 'e2'] },
      { caption: 'Add catalog and pricing at 99.9% each. The chain falls to about 99.74%.', active: ['gw', 'au', 'ca', 'pr', 'e3', 'e4'] },
      { caption: 'Add recommendations at 99.5%. The chain falls to about 99.24%.', active: ['gw', 'au', 'ca', 'pr', 're', 'e5'] },
      { caption: 'Add inventory and the payment provider. Seven dependencies give about 99.04%: about 413 minutes of failure per 30 days.', active: ['gw', 'au', 'ca', 'pr', 're', 'in', 'pa', 'e6', 'e7', 'n'] },
    ],
  },
  {
    id: 'd29-6-parallel',
    title: 'Parallel redundancy: independent and correlated',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'pa', kind: 'external', label: 'provider A', sub: '99.9%', col: 1, row: 0 },
      { id: 'c1', kind: 'service', label: 'checkout', col: 0, row: 1 },
      { id: 'n1', kind: 'note', label: '1 - 0.001^2', sub: '= 99.9999%', col: 1, row: 1 },
      { id: 'pb', kind: 'external', label: 'provider B', sub: '99.9%', col: 1, row: 2 },
      { id: 'r1', kind: 'service', label: 'inventory r1', col: 3, row: 0 },
      { id: 'c2', kind: 'service', label: 'checkout', col: 2, row: 1 },
      { id: 'r2', kind: 'service', label: 'inventory r2', col: 3, row: 1 },
      { id: 'n2', kind: 'note', label: 'correlated', sub: 'one zone fails', col: 3, row: 2 },
    ],
    edges: [
      { id: 'a', from: 'c1', to: 'pa', kind: 'sync' },
      { id: 'b', from: 'c1', to: 'pb', kind: 'sync', label: 'failover' },
      { id: 'x', from: 'c2', to: 'r1', kind: 'sync' },
      { id: 'y', from: 'c2', to: 'r2', kind: 'sync' },
    ],
    groups: [{ id: 'gz', label: 'zone use1-az1', col: 3, row: 0, w: 1, h: 2 }],
    failures: ['r1', 'r2'],
  },
  {
    id: 'd29-6-critical-path',
    title: 'Critical and optional dependencies',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'au', kind: 'service', label: 'auth', sub: 'critical', col: 1, row: 0 },
      { id: 'pa', kind: 'external', label: 'payment', sub: 'critical', col: 2, row: 0 },
      { id: 'co', kind: 'service', label: 'checkout', col: 0, row: 1 },
      { id: 'in', kind: 'service', label: 'inventory', sub: 'critical', col: 1, row: 1 },
      { id: 're', kind: 'service', label: 'recommendations', sub: 'optional', col: 1, row: 2 },
      { id: 'n', kind: 'note', label: 'timeout 150 ms', sub: 'fallback: []', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-au', from: 'co', to: 'au', kind: 'sync' },
      { id: 'e-pa', from: 'co', to: 'pa', kind: 'sync' },
      { id: 'e-in', from: 'co', to: 'in', kind: 'sync' },
      { id: 'e-re', from: 'co', to: 're', kind: 'sync', label: 'optional' },
    ],
  },
  {
    id: 'd29-6-async-decouple',
    title: 'The request path ends at the queue',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'co', kind: 'service', label: 'checkout', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'reservations', sub: 'SQS', col: 1, row: 0 },
      { id: 'w', kind: 'process', label: 'reserve worker', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'request path', sub: 'ends at queue', col: 0, row: 1 },
      { id: 'in', kind: 'service', label: 'inventory', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-q', from: 'co', to: 'q', kind: 'async', label: 'send' },
      { id: 'e-w', from: 'q', to: 'w', kind: 'async', label: 'poll' },
      { id: 'e-in', from: 'w', to: 'in', kind: 'sync', label: 'reserve' },
    ],
    groups: [{ id: 'g-rp', label: 'request path', col: 0, row: 0, w: 2, h: 1 }],
  },
];

export const lesson: Lesson = {
  id: '29.6',
  title: 'Synchronous coupling and availability',
  minutes: 24,
  objectives: [
    'Calculate the availability of a chain of synchronous dependencies.',
    'Predict the availability change when you move a dependency off the request path or add an independent redundant provider.',
    'Diagnose a checkout outage caused by an optional synchronous dependency, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '29.6.p1',
      type: 'choice',
      exercise: 'estimate',
      prompt: 'A request needs 5 dependencies in sequence. Each one is 99.9% available, and they fail independently. What is the availability of the request?',
      options: [
        {
          id: 'a',
          text: 'About 99.5%.',
          correct: true,
          why: '0.999⁵ ≈ 0.995. Over 30 days, that is about 216 minutes of failure, five times the budget of one dependency.',
        },
        {
          id: 'b',
          text: '99.9%, the same as each dependency.',
          correct: false,
          why: 'Each dependency fails at different times. The request fails when any one fails, so the failure rates add.',
        },
        {
          id: 'c',
          text: '99.9999%, because five services give redundancy.',
          correct: false,
          why: 'That formula is for parallel providers where one is enough. Here all five are needed.',
        },
        {
          id: 'd',
          text: '99.98%: the average of the five.',
          correct: false,
          why: 'Availability of a chain is a product, not an average.',
        },
      ],
      explanation: 'Serial availability is a product. Every added synchronous dependency lowers it.',
    },
    {
      id: '29.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Checkout runs `await Promise.all([pricing.quote(), inventory.check(), recommendations.get()])`. Recommendations starts to return 503 for 5% of calls. What happens to checkout?',
      options: [
        {
          id: 'a',
          text: 'About 5% of checkouts fail, because `Promise.all` rejects when any one call rejects.',
          correct: true,
          why: '`Promise.all` joins the calls. The optional call is now as critical as pricing and inventory.',
        },
        {
          id: 'b',
          text: 'Checkouts succeed with no recommendations.',
          correct: false,
          why: 'That needs a fallback for the recommendations call, such as `catch(() => [])`, or `Promise.allSettled`.',
        },
        {
          id: 'c',
          text: 'Checkouts wait for recommendations to recover.',
          correct: false,
          why: 'A 503 is an answer, not a wait. `Promise.all` rejects at once with it.',
        },
        {
          id: 'd',
          text: 'Nothing, because the calls run in parallel.',
          correct: false,
          why: 'Parallel calls save time. They do not change which failures fail the request.',
        },
      ],
      explanation: 'A wait that joins optional and critical calls makes the optional call critical. Wrap each optional call with its own timeout and fallback.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The checkout SLO is 99.9% over 30 days, an error budget of 43.2 minutes. Checkout calls 7 dependencies in sequence.',
    },
    {
      kind: 'p',
      text: 'The agent design note claims 99.95% for checkout. The measured value in the last 30 days is 99.0%. You must find where the claim is wrong, and which design changes reach 99.9%.',
    },
  ],
  segments: [
    {
      id: '29.6.s1',
      heading: 'Serial chain',
      blocks: [
        {
          kind: 'p',
          text: 'If a request needs every dependency, use {{term:serial-availability}}: A = A1 × A2 × … × An. Downtime per 30 days = 43,200 minutes × (1 − A). Each {{term:dependency-availability|dependency availability}} counts.',
        },
        { kind: 'diagram', diagramId: 'd29-6-serial-chain', caption: 'Step through the chain. Seven good parts give a weak product.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'The formula assumes {{term:independent-failure|independent failures}}. Shared causes, such as one zone or one config push, make reality differ from it. Treat the result as an estimate, and compare it with the measured value.',
        },
      ],
    },
    {
      id: '29.6.s2',
      heading: 'Parallel redundancy',
      blocks: [
        {
          kind: 'p',
          text: 'If one of two independent providers is enough, use {{term:parallel-availability}}: A = 1 − (1 − A1)(1 − A2). Two providers at 99.9% give 99.9999%.',
        },
        { kind: 'diagram', diagramId: 'd29-6-parallel', caption: 'Left: two independent providers. Right: two replicas in one zone fail together.' },
        {
          kind: 'p',
          text: 'Redundancy helps only when failures are independent. Two copies in one zone, one Region, or one deploy have a {{term:correlated-failure}}. The failover logic is also one more component, and it must be tested.',
        },
        {
          kind: 'ask',
          question: 'The agent claims 99.9999% for "two inventory replicas". Both run in `use1-az1`. Is the claim correct?',
          answer:
            'No. A zone event stops both replicas at once, so the pair is about as available as the zone. Put the replicas in different zones, and calculate with the shared zone.',
        },
      ],
    },
    {
      id: '29.6.s3',
      heading: 'Critical and optional dependencies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:critical-dependency}} must answer for the request to succeed. An {{term:optional-dependency}} has a timeout and a fallback (26.6), so it leaves the product. Mark each dependency in the design.',
        },
        { kind: 'diagram', diagramId: 'd29-6-critical-path', caption: 'Recommendations is optional: a 150 ms timeout and an empty list on failure.' },
        {
          kind: 'p',
          text: 'A wait that joins critical and optional calls, such as one `Promise.all`, makes the optional call critical. A call with no timeout makes the request as slow as its slowest dependency.',
        },
      ],
    },
    {
      id: '29.6.s4',
      heading: 'Asynchronous decoupling',
      blocks: [
        {
          kind: 'p',
          text: 'Work that the user does not need before the response can leave the {{term:request-path}}. With {{term:asynchronous-decoupling}}, the request depends on the queue only, not on the worker and its dependencies.',
        },
        { kind: 'diagram', diagramId: 'd29-6-async-decouple', caption: 'Checkout sends a message and returns. The worker reserves stock later.' },
        {
          kind: 'p',
          text: 'The cost: the work completes later. It needs a freshness SLI (26.1) and a compensation path if it fails (13.6), such as a cancel and refund when stock is gone.',
        },
        {
          kind: 'ask',
          question: 'Why does the queue not add its own failure rate in the same way as inventory did?',
          answer:
            'It does add its own rate, but a managed queue such as SQS is usually far more available than a service chain. Checkout now depends on one highly available part instead of inventory and its database.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the design changes that meet 99.9%',
    problem: [
      {
        kind: 'p',
        text: 'Dependencies: gateway 99.99%, auth 99.95%, catalog, pricing, inventory, and the payment provider 99.9% each, recommendations 99.5%. All are in sequence and critical today.',
      },
    ],
    steps: [
      {
        text: 'Product of all seven: 0.9999 × 0.9995 × 0.999⁴ × 0.995 ≈ 99.04%. Downtime ≈ 43,200 × 0.0096 ≈ 413 minutes per 30 days.',
        fade: 1,
      },
      {
        text: 'Make recommendations optional with a timeout and a fallback. It leaves the product: ≈ 99.54%, 198 minutes.',
        fade: 0,
      },
      {
        text: 'Serve catalog and pricing from a local state-carrying copy (29.4). Both leave the request path: ≈ 99.74%, 112 minutes.',
        fade: 1,
      },
      {
        text: 'Make the inventory reservation asynchronous with a compensation: ≈ 99.84%, 69 minutes. This is still above the 43.2-minute budget.',
        fade: 0,
      },
      {
        text: 'Add a second, independent payment provider with failover. Payment becomes ≈ 99.9999%. Chain ≈ 99.94%, about 26 minutes.',
        fade: 2,
      },
      {
        text: 'State the assumptions: independent failures, a tested failover, and the cost of the second provider. Compare the result with the measured value after each change.',
        fade: 0,
      },
    ],
    result:
      'Checkout reaches about 99.94% with four changes. Only gateway, auth, and the payment pair stay on the critical path.',
  },
  failureModes: [
    {
      title: 'An optional dependency stops checkout',
      symptom: 'Checkout 5xx rises to 3.8% from 14:02. Payments and inventory are healthy.',
      signals:
        'Traces show `GET /recommendations` spans that end at the 2,000 ms timeout, inside the checkout span. Checkout p99 is 2.1 s. The errors are `RecommendationsTimeoutError`.',
      fix: 'First turn on the flag that removes recommendations from checkout (27.6). Then add a 150 ms timeout and a fallback, and remove it from the joined wait.',
    },
    {
      title: 'A redundancy claim with a shared failure domain',
      symptom: 'Both "redundant" inventory replicas fail at the same time.',
      signals:
        'The AWS Health event names `use1-az1`. Both replica Pods show `NodeNotReady` within one minute. Pod topology spread constraints are missing.',
      fix: 'Place the replicas in different zones with topology spread constraints. Calculate availability with the shared domain.',
    },
    {
      title: 'An SLO above the chain',
      symptom: 'The error budget is spent in the first 3 days of each 30-day window, with no single large incident.',
      signals:
        'A 99.0% chain loses about 14 minutes per day. The burn-rate alert fires every week from small failures in different dependencies.',
      fix: 'Change the design, as in the worked example, or set the SLO from the chain calculation.',
    },
  ],
  drill: {
    id: '29.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt:
      'Review the agent design note and the checkout handler. Mark the defects. Check the numbers in the note against the dependency list.',
    artifact: {
      title: 'design/checkout-availability.md, checkout/src/handler.ts, checkout/src/clients.ts',
      language: 'ts',
      lines: [
        '# Checkout availability (agent note)',
        '- Dependencies in sequence: gateway 99.99, auth 99.95, catalog 99.9, pricing 99.9,',
        '  recommendations 99.5, inventory 99.9, payment provider 99.9.',
        '- Each dependency is 99.9% or better, so checkout is 99.95% available.',
        '- Recommendations is optional and never blocks checkout.',
        '',
        '// checkout/src/handler.ts',
        'export async function checkout(req: Request, res: Response) {',
        '  const user = await auth.verify(req.headers.authorization);',
        '  const [cart, quote, recs] = await Promise.all([',
        '    catalog.getCart(user.id, req.body.cartId),',
        '    pricing.quote(req.body.cartId),',
        '    recommendations.forCart(req.body.cartId),',
        '  ]);',
        '  await inventory.reserve(cart.items);',
        '  const payment = await payments.charge({',
        '    amountCents: quote.totalCents,',
        '    token: req.body.paymentToken,',
        '    idempotencyKey: req.body.checkoutId,',
        '  });',
        '  res.status(201).json({ orderId: payment.orderId, recommendations: recs });',
        '}',
        '',
        '// checkout/src/clients.ts (HttpClient has no timeout unless timeoutMs is set)',
        'export const catalog = new HttpClient({ baseUrl: CATALOG_URL, timeoutMs: 300 });',
        'export const pricing = new HttpClient({ baseUrl: PRICING_URL, timeoutMs: 300 });',
        'export const recommendations = new HttpClient({ baseUrl: RECS_URL, retries: 2 });',
        'export const payments = new HttpClient({ baseUrl: PAY_URL, timeoutMs: 8000 });',
      ],
    },
    defects: [
      {
        lines: [2, 3, 4],
        title: 'The 99.95% claim is wrong: the listed dependencies give about 99.0%',
        why: 'A chain is a product, not the minimum. 0.9999 × 0.9995 × 0.999⁴ × 0.995 ≈ 99.04%, about 413 minutes per 30 days. That is ten times the 43.2-minute budget of a 99.9% SLO.',
        fix: 'Calculate the product in the note. List the design changes and their effect, as in the worked example.',
      },
      {
        lines: [5, 10, 13],
        title: 'The optional call is inside the same `Promise.all` as the critical calls',
        why: 'The note says recommendations never blocks checkout. `Promise.all` rejects when `recommendations.forCart` rejects, so a recommendations error fails the checkout.',
        fix: 'Call it outside the joined wait with its own fallback: `recommendations.forCart(id).catch(() => [])`, or use `Promise.allSettled`.',
      },
      {
        lines: [27],
        title: 'The recommendations client has no timeout, and it retries',
        why: 'With no `timeoutMs`, a slow recommendations service holds each checkout until it answers. Two retries make the wait up to three times longer.',
        fix: 'Set `timeoutMs: 150` and `retries: 0` for an optional call, and return the fallback on timeout.',
      },
    ],
    decoys: [
      {
        lines: [16, 28],
        why: 'The payment call is synchronous and has a long timeout. This is correct: checkout cannot confirm an order before the payment answer, and providers can take seconds. The idempotency key makes a retry safe.',
      },
      {
        lines: [9],
        why: 'Auth must answer before any other call, so it runs first and alone. This is correct.',
      },
    ],
    explanation:
      'The note and the code disagree twice. The number in the note is not the product of its own list. The note calls recommendations optional, but the code makes it critical, with no timeout to limit the damage.',
  },
  retrieval: [
    {
      id: '29.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. Checkout errors rise at 14:02. The data has noise and one false lead. Find the cause and select the first mitigation.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout-api 5xx rate',
                unit: '%',
                x: ['13:50', '13:55', '14:00', '14:02', '14:05', '14:10'],
                series: [{ label: '5xx', points: [0.1, 0.1, 0.1, 3.6, 3.8, 3.8] }],
                threshold: { value: 0.5, label: 'alert' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Deploy events and open alerts',
                language: 'log',
                lines: [
                  '2026-11-30T13:55:12Z deploy pricing-api v2.41.0 -> v2.42.0 status=succeeded',
                  '2026-11-30T13:58:40Z alert FIRING email-worker DLQ depth 1,204 (threshold 1,000)',
                  '2026-11-30T14:03:05Z alert FIRING checkout-api 5xx rate 3.6% (threshold 0.5%)',
                ],
              },
            },
          ],
          prompt: 'What do you check next?',
          options: [
            {
              id: 'a',
              text: 'Traces of failed checkouts from 14:02, to see which span fails.',
              correct: true,
              why: 'A trace of a failing request shows which dependency fails. It tests every hypothesis at once.',
            },
            {
              id: 'b',
              text: 'Roll back `pricing-api` at once, because it deployed 7 minutes before the errors.',
              correct: false,
              why: 'The deploy finished 7 minutes before the errors started. A deploy near an incident is a lead to test, not proof.',
            },
            {
              id: 'c',
              text: 'The email-worker DLQ, because it is the other firing alert.',
              correct: false,
              why: 'The email worker is not on the checkout request path. Its alert started earlier and is noise for this incident.',
            },
            {
              id: 'd',
              text: 'Restart all `checkout-api` Pods to refill the connection pool.',
              correct: false,
              why: 'No evidence points to the pool. A restart drops in-flight requests and hides the evidence.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'trace',
              title: 'POST /checkout, failed, 14:06:31',
              spans: [
                { name: 'POST /checkout', service: 'checkout-api', start: 0, duration: 2118, depth: 0, error: true },
                { name: 'POST /auth/verify', service: 'checkout-api', start: 2, duration: 14, depth: 1 },
                { name: 'GET /carts/{id}', service: 'checkout-api', start: 18, duration: 31, depth: 1 },
                { name: 'POST /quotes', service: 'checkout-api', start: 18, duration: 42, depth: 1 },
                { name: 'GET /recommendations', service: 'checkout-api', start: 18, duration: 2000, depth: 1, error: true },
              ],
            },
            {
              kind: 'metric',
              chart: {
                title: 'pricing-api p99 latency and 5xx',
                unit: 'ms / %',
                x: ['13:50', '13:55', '14:00', '14:02', '14:05', '14:10'],
                series: [
                  { label: 'p99 ms', points: [44, 46, 43, 45, 44, 46] },
                  { label: '5xx %', points: [0, 0, 0, 0, 0, 0] },
                ],
              },
            },
          ],
          prompt: 'What causes the checkout errors?',
          options: [
            {
              id: 'a',
              text: 'Recommendations calls time out at 2,000 ms, and the checkout fails with them because the calls are joined.',
              correct: true,
              why: 'The only failed child span is recommendations, at exactly the timeout. Inventory and payment never start, so the join rejected the request.',
            },
            {
              id: 'b',
              text: 'The `pricing-api` deploy made quotes fail.',
              correct: false,
              why: 'The quote span is 42 ms and succeeded. Pricing latency and errors are flat across the deploy. This is the false lead.',
            },
            {
              id: 'c',
              text: 'The payment provider is down.',
              correct: false,
              why: 'The trace has no payment span. The request failed before it reached payment.',
            },
            {
              id: 'd',
              text: 'The checkout database pool is exhausted.',
              correct: false,
              why: 'The cart and quote calls finished fast. Pool exhaustion shows as waits before calls, not one dependency at its timeout.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The flag `checkout.recommendations.enabled` exists and is on. The recommendations team says their cache cluster is failing over and needs about 20 minutes.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Turn off `checkout.recommendations.enabled`, so checkout skips the call.',
              correct: true,
              why: 'It removes the failing optional dependency in seconds, with no deploy. Checkout loses only the recommendations block.',
            },
            {
              id: 'b',
              text: 'Raise the recommendations timeout to 5,000 ms.',
              correct: false,
              why: 'The calls are failing, not slow-but-successful. A longer timeout makes each checkout wait longer and then fail anyway.',
            },
            {
              id: 'c',
              text: 'Roll back `pricing-api` to v2.41.0.',
              correct: false,
              why: 'Pricing is healthy. A rollback uses time and changes nothing for checkout.',
            },
            {
              id: 'd',
              text: 'Restart all `checkout-api` Pods to refill the connection pool.',
              correct: false,
              why: 'New Pods call the same failing service and fail the same way. The restart also drops in-flight checkouts.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'checkout-api 5xx rate after the flag change at 14:12',
                unit: '%',
                x: ['14:10', '14:12', '14:14', '14:16', '14:18'],
                series: [{ label: '5xx', points: [3.8, 3.7, 0.4, 0.1, 0.1] }],
                threshold: { value: 0.5, label: 'alert' },
              },
            },
          ],
          prompt: 'Which statement records the evidence and the next step correctly?',
          options: [
            {
              id: 'a',
              text: 'The 5xx rate returned to the 0.1% baseline within 5 minutes of the flag change. Next: a 150 ms timeout and a fallback, outside the joined wait.',
              correct: true,
              why: 'The recovery follows the action in time and confirms the cause. The follow-up makes recommendations optional in the code.',
            },
            {
              id: 'b',
              text: 'The incident is resolved. Turn the flag back on now that errors are low.',
              correct: false,
              why: 'Recommendations is still failing over. Turning the flag on brings the errors back.',
            },
            {
              id: 'c',
              text: 'The pricing rollback fixed it.',
              correct: false,
              why: 'Nobody rolled back pricing. The timeline shows the flag change at 14:12 and the drop right after it.',
            },
            {
              id: 'd',
              text: 'Close the incident and remove the flag.',
              correct: false,
              why: 'The flag is the safety switch until the code fix ships. Remove it only after the timeout and fallback are in production.',
            },
          ],
        },
      ],
      debrief: [
        'The email-worker alert was noise: not on the request path, and earlier than the errors.',
        'The pricing deploy was the false lead. Its own metrics were flat, and its span was fast.',
        'One trace of a failed request found the cause: an optional call at its timeout inside a joined wait.',
        'The first action was the fastest reversible one: a flag. The code fix comes after the impact stops.',
      ],
      explanation:
        'Test each lead against evidence from the failing requests. A deploy near the start time is a lead, and a trace decides it.',
    },
    {
      id: '29.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A request needs five dependencies in sequence: 99.99%, 99.95%, 99.9%, 99.9%, and 99.9%. They fail independently. How many minutes of failure do you expect in 30 days (43,200 minutes)?',
      unit: 'minutes',
      answer: 155,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        '0.9999 × 0.9995 ≈ 0.99940.',
        '0.999³ ≈ 0.99700.',
        'Product ≈ 0.99940 × 0.99700 ≈ 0.99640.',
        'Downtime ≈ 43,200 × (1 − 0.99640) ≈ 43,200 × 0.0036 ≈ 155 minutes.',
      ],
      explanation:
        'For small failure rates, the result is close to the sum of the failure rates: 0.01 + 0.05 + 0.1 × 3 = 0.36%. Use the sum to check the product.',
    },
    {
      id: '29.6.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'Checkout can use either of two independent payment providers, each 99.5% available, with a tested failover. How many minutes per 30 days (43,200 minutes) do you expect both to be down?',
      unit: 'minutes',
      answer: 1.08,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Each provider is down 0.5% of the time: 1 − 0.995 = 0.005.',
        'Both down at once, if independent: 0.005 × 0.005 = 0.000025.',
        'Downtime: 43,200 × 0.000025 ≈ 1.08 minutes.',
      ],
      explanation:
        'Parallel redundancy multiplies the failure rates. The result holds only if the failures are independent and the failover works. Shared card networks or one shared Region break the assumption.',
    },
    {
      id: '29.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An agent moves the inventory reservation from the checkout request path to a queue and a worker. What changes?',
      options: [
        {
          id: 'a',
          text: 'Checkout availability rises, but a reservation can fail after the order is confirmed, so a compensation and a freshness SLI are needed.',
          correct: true,
          why: 'The request path now ends at the queue. The work still can fail later, so the design needs a way to cancel and refund.',
        },
        {
          id: 'b',
          text: 'Checkout availability rises, and nothing else changes.',
          correct: false,
          why: 'The order is now confirmed before stock is reserved. Out-of-stock orders need a compensation path.',
        },
        {
          id: 'c',
          text: 'Checkout availability falls, because the queue adds a dependency.',
          correct: false,
          why: 'The queue replaces inventory and its database on the request path. A managed queue is usually far more available than them.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the worker still calls inventory.',
          correct: false,
          why: 'The worker calls inventory outside the request. Its failures delay work; they do not fail checkout.',
        },
      ],
      explanation: 'Asynchronous decoupling trades immediate consistency for availability. Design the late-failure path at the same time.',
    },
    {
      id: '29.6.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which review finding about a redundancy claim is correct?',
      options: [
        {
          id: 'a',
          text: '"Two replicas give 99.9999%" is wrong if both run in one zone, because a zone failure stops both.',
          correct: true,
          why: 'The parallel formula needs independent failures. A shared zone is a correlated cause.',
        },
        {
          id: 'b',
          text: '"Two replicas give 99.9999%" is always correct for replicas of 99.9% each.',
          correct: false,
          why: 'Only if they fail independently. Shared zones, deploys, or configs break that.',
        },
        {
          id: 'c',
          text: 'Redundancy never helps, because the failover logic can fail.',
          correct: false,
          why: 'A tested failover gives a large gain. The failover is one more part to include, not a reason to skip redundancy.',
        },
        {
          id: 'd',
          text: 'Three replicas in one zone are better than two replicas in two zones.',
          correct: false,
          why: 'All three share one zone failure. Two zones remove that shared cause.',
        },
      ],
      explanation: 'For each redundancy claim, ask which failure domain the copies share. The answer sets the real availability.',
    },
  ],
  checklist: [
    'The design lists each synchronous dependency with its availability and calculates the product.',
    'Each dependency is marked critical or optional, and each optional one has a timeout and a fallback.',
    'No wait joins an optional call with critical calls.',
    'Each redundancy claim names independent failure domains, and the failover is tested.',
    'Work that the user does not need before the response moves to a queue, with a freshness SLI and a compensation.',
  ],
  glossary: [
    'dependency-availability',
    'serial-availability',
    'parallel-availability',
    'independent-failure',
    'request-path',
    'asynchronous-decoupling',
  ],
};
