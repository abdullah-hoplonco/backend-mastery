import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'circuit-breaker',
    term: 'Circuit breaker',
    definition:
      'A client-side guard for one dependency. It counts call outcomes, and when too many fail or are slow, it stops the calls for a time and fails fast.',
    aws: 'In-process library, or an Envoy-based proxy with outlier detection',
    gcp: 'Cloud Service Mesh `outlierDetection` and `circuitBreakers`',
    azure: 'API Management backend circuit breaker rules',
  },
  {
    id: 'closed-state',
    term: 'Closed state (breaker)',
    definition: 'The normal breaker state. Calls go through, and the breaker counts their outcomes in a sliding window.',
  },
  {
    id: 'open-state',
    term: 'Open state (breaker)',
    definition:
      'The breaker state in which calls fail at once with no network call. The caller runs its fallback. The state ends after the open-state wait.',
  },
  {
    id: 'half-open-state',
    term: 'Half-open state (breaker)',
    definition:
      'The breaker state after the open-state wait. A few trial calls go through. If they succeed, the breaker closes. If one fails, it opens again.',
  },
  {
    id: 'trial-call',
    term: 'Trial call',
    definition: 'A real call that a half-open breaker lets through to test if the dependency has recovered.',
  },
  {
    id: 'minimum-number-of-calls',
    term: 'Minimum number of calls (breaker)',
    definition:
      'The number of calls that the breaker window must hold before the breaker can open. Set it from the per-instance call rate, or the breaker never opens.',
  },
  {
    id: 'failure-rate-threshold',
    term: 'Failure-ratio threshold',
    definition: 'The share of failed calls in the window, for example 50%, at which the breaker opens.',
  },
  {
    id: 'slow-call-threshold',
    term: 'Slow-call threshold',
    definition:
      'A duration, for example 1 s, above which a call counts as slow. A breaker can open on the share of slow calls, before any call times out.',
  },
  {
    id: 'open-state-wait',
    term: 'Open-state wait',
    definition:
      'The time that a breaker stays open before it goes half-open, for example 30 s. Add jitter, so that all instances do not test the dependency at the same second.',
  },
  {
    id: 'breaker-error-filter',
    term: 'Error filter (breaker)',
    definition:
      'The rule that decides which errors count as failures. Count timeouts, connection errors, 5xx, and 429. Do not count 400 or 404, which are not signs of a sick dependency.',
  },
  {
    id: 'bulkhead',
    term: 'Bulkhead',
    definition:
      'A separate concurrency limit for each dependency. When the slots are full, a new call fails at once. One slow dependency then uses only its own slots.',
    aws: 'In-process semaphore, or Envoy `circuit_breakers` thresholds per cluster',
    gcp: 'Cloud Service Mesh `circuitBreakers` (maxRequests, maxPendingRequests)',
    azure: 'Istio-based service mesh add-on for AKS: connection pool settings',
  },
  {
    id: 'envoy-circuit-breaking',
    term: 'Envoy circuit breaking',
    definition:
      'Envoy per-cluster caps: `max_connections`, `max_pending_requests`, `max_requests`, and `max_retries`. It is a concurrency cap, so in this course it is a bulkhead, not a breaker.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-3-slow-dependency',
    title: 'One slow dependency fills a shared pool',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'co', kind: 'process', label: 'POST /checkout', sub: '20 req/s', col: 0, row: 0 },
      { id: 'cart', kind: 'process', label: 'GET /cart', sub: 'no tax call', col: 0, row: 2 },
      { id: 'pool', kind: 'queue', label: 'Shared pool', sub: '50 sockets', col: 1, row: 1 },
      { id: 'tax', kind: 'external', label: 'tax-service', sub: '80 ms → 8 s', col: 2, row: 0 },
      { id: 'cs', kind: 'service', label: 'cart-service', sub: '20 ms', col: 2, row: 2 },
    ],
    edges: [
      { id: 's1', from: 'co', to: 'pool', kind: 'sync', label: 'tax calls' },
      { id: 's2', from: 'cart', to: 'pool', kind: 'sync', label: 'cart calls', labelSide: 'b' },
      { id: 's3', from: 'pool', to: 'tax', kind: 'sync' },
      { id: 's4', from: 'pool', to: 'cs', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'Normal: 20 tax calls/s × 0.08 s = 1.6 calls in flight. The pool has plenty of free sockets for cart calls.',
        active: ['co', 'pool', 'tax', 's1', 's3'],
        packet: 's3',
      },
      {
        caption: 'At 11:20 `tax-service` slows to 8 s. Each tax call now holds its socket 100 times longer.',
        active: ['tax', 's3'],
        failed: ['tax'],
      },
      {
        caption: 'Tax calls want 20 × 8 = 160 sockets. The pool has 50, so it is full within seconds, and new calls wait in the pool queue.',
        active: ['pool', 's1', 's3'],
        failed: ['pool'],
      },
      {
        caption: '`GET /cart` never calls `tax-service`, but its calls wait in the same pool queue. Every endpoint now reaches the timeout.',
        active: ['cart', 's2', 'pool', 'cs'],
        failed: ['s2'],
      },
    ],
  },
  {
    id: 'd26-3-breaker-states',
    title: 'Circuit-breaker states',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'closed', kind: 'process', label: 'Closed', sub: 'calls go through', col: 0, row: 0 },
      { id: 'open', kind: 'process', label: 'Open', sub: 'fail fast', col: 2, row: 0 },
      { id: 'half', kind: 'process', label: 'Half-open', sub: 'few trial calls', col: 1, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'closed', to: 'open', kind: 'sync', label: '≥ 50% of ≥ 20' },
      { id: 't2', from: 'open', to: 'half', kind: 'sync', label: 'wait 30 s' },
      { id: 't3', from: 'half', to: 'closed', kind: 'sync', label: 'trial ok' },
      { id: 't4', from: 'half', to: 'open', kind: 'sync', label: 'trial fails', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Closed: calls go through. The breaker counts failures and slow calls in a sliding window, for example 10 s.',
        active: ['closed'],
      },
      {
        caption: 'The window holds at least 20 calls, and 50% or more failed or were slow. The breaker opens.',
        active: ['closed', 'open', 't1'],
        packet: 't1',
      },
      {
        caption: 'Open: calls fail at once with no network call, and the caller runs its fallback. After 30 s, the breaker goes half-open.',
        active: ['open', 'half', 't2'],
        packet: 't2',
      },
      {
        caption: 'Half-open: a few trial calls go through. If they succeed, the breaker closes. If one fails, it opens again for another wait.',
        active: ['half', 'closed', 'open', 't3', 't4'],
        packet: 't3',
      },
    ],
  },
  {
    id: 'd26-3-breaker-placement',
    title: 'Where the breaker sits in the call',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'process', label: 'Handler', sub: 'deadline 3 s', col: 0, row: 0 },
      { id: 'r', kind: 'process', label: 'Retry', sub: 'skip if open', col: 1, row: 0 },
      { id: 'b', kind: 'process', label: 'Breaker', sub: 'per dependency', col: 2, row: 0 },
      { id: 'c', kind: 'process', label: 'HTTP client', sub: 'timeout 1 s', col: 3, row: 0 },
      { id: 'd', kind: 'external', label: 'tax-service', col: 3, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'h', to: 'r', kind: 'sync' },
      { id: 'p2', from: 'r', to: 'b', kind: 'sync' },
      { id: 'p3', from: 'b', to: 'c', kind: 'sync' },
      { id: 'p4', from: 'c', to: 'd', kind: 'sync', label: 'one attempt' },
    ],
    steps: [
      {
        caption: 'The handler owns the request deadline of 3 s. Every layer below must finish inside it.',
        active: ['h'],
      },
      {
        caption: 'The retry layer sits outside the breaker. It treats a "breaker open" error as not retryable, so it does not loop on a fast failure.',
        active: ['r', 'p1', 'p2'],
        packet: 'p2',
      },
      {
        caption: 'Each dependency has its own breaker in each instance. One breaker for several dependencies lets one sick dependency block all of them.',
        active: ['b', 'p3'],
      },
      {
        caption: 'The per-call timeout is shorter than the caller deadline. Then the breaker records the slow call while the caller still waits.',
        active: ['c', 'd', 'p4'],
        packet: 'p4',
      },
    ],
  },
  {
    id: 'd26-3-bulkhead',
    title: 'A bulkhead per dependency',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'h', kind: 'process', label: 'Handlers', col: 0, row: 1 },
      { id: 'bt', kind: 'queue', label: 'tax slots', sub: 'limit 10', col: 1, row: 0 },
      { id: 'bc', kind: 'queue', label: 'cart slots', sub: 'limit 20', col: 1, row: 1 },
      { id: 'bp', kind: 'queue', label: 'payments slots', sub: 'limit 30', col: 1, row: 2 },
      { id: 'tax', kind: 'external', label: 'tax-service', sub: 'slow: 8 s', col: 2, row: 0 },
      { id: 'cart', kind: 'service', label: 'cart-service', col: 2, row: 1 },
      { id: 'pay', kind: 'external', label: 'payments', col: 2, row: 2 },
    ],
    edges: [
      { id: 'k1', from: 'h', to: 'bt', kind: 'sync' },
      { id: 'k2', from: 'h', to: 'bc', kind: 'sync' },
      { id: 'k3', from: 'h', to: 'bp', kind: 'sync' },
      { id: 'k4', from: 'bt', to: 'tax', kind: 'sync' },
      { id: 'k5', from: 'bc', to: 'cart', kind: 'sync' },
      { id: 'k6', from: 'bp', to: 'pay', kind: 'sync' },
    ],
    groups: [{ id: 'inst', label: 'checkout-api instance', col: 0, row: 0, w: 2, h: 3 }],
    steps: [
      {
        caption: 'Each dependency gets its own slots. The limits come from normal in-flight calls × 3 to 5.',
        active: ['bt', 'bc', 'bp'],
      },
      {
        caption: '`tax-service` slows to 8 s. Its 10 slots fill, and call 11 fails at once. The handler runs the tax fallback.',
        active: ['h', 'bt', 'tax', 'k1', 'k4'],
        failed: ['bt'],
      },
      {
        caption: 'Cart and payments calls use their own slots, so they keep their normal latency.',
        active: ['bc', 'bp', 'cart', 'pay', 'k2', 'k3', 'k5', 'k6'],
        packet: 'k5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.3',
  title: 'Circuit breakers and bulkheads',
  minutes: 24,
  objectives: [
    'Predict system behavior with and without a circuit breaker when a dependency slows down.',
    'Calculate the in-flight calls that a slow dependency holds with Little’s law, and size a bulkhead.',
    'Find breaker settings that never open, or that open on client errors.',
  ],
  pretest: [
    {
      id: '26.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service calls a dependency 20 times per second, with a 10 s timeout. Case 1: the dependency refuses connections at once. Case 2: the dependency answers after 8 s. Which case harms the caller more?',
      options: [
        {
          id: 'a',
          text: 'Case 2. Each slow call holds a socket and memory for 8 s, so the calls pile up.',
          correct: true,
          why: 'A refused connection frees its resources in milliseconds. A slow call holds them for the full wait, so about 160 calls are in flight.',
        },
        {
          id: 'b',
          text: 'Case 1, because every call fails.',
          correct: false,
          why: 'Every call fails, but fast. The caller can return an error or a fallback at once, and other work keeps its resources.',
        },
        {
          id: 'c',
          text: 'They are the same, because both cases fail every call.',
          correct: false,
          why: 'The outcome is the same, but the cost per call differs by about 1,000 times in held time.',
        },
        {
          id: 'd',
          text: 'Case 2 is better, because the calls finally succeed.',
          correct: false,
          why: 'The caller usually has a deadline of a few seconds. An 8 s answer arrives after the user has gone.',
        },
      ],
      explanation: 'Slow is worse than down. The held time, not the error count, decides how much of the caller a sick dependency takes.',
    },
    {
      id: '26.3.p2',
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'One instance sends 20 calls/s to a dependency. The dependency latency rises to 8 s. How many calls are in flight from this instance, on average?',
      unit: 'calls',
      answer: 160,
      tolerance: { kind: 'ratio', factor: 1.25 },
      steps: ['Little’s law: in flight = arrival rate × time in the system.', '20 calls/s × 8 s = 160 calls.'],
      explanation: 'At the normal 80 ms, the same rate gives 1.6 calls in flight. The slowdown multiplies the held resources by 100.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`checkout-api` runs 20 instances at 400 requests/s in total. Each checkout calls `tax-service` (p99 80 ms) with a 10 s timeout. In one instance, all outbound calls share one pool of 50 sockets.',
    },
    {
      kind: 'p',
      text: 'At 11:20, `tax-service` p99 goes to 8 s. In 3 minutes, `checkout-api` p99 is 10 s on all endpoints, also on `GET /cart`, which never calls `tax-service`. You must predict this, select the protection, and review the agent code that adds it.',
    },
  ],
  segments: [
    {
      id: '26.3.s1',
      heading: 'Slow is worse than down',
      blocks: [
        {
          kind: 'p',
          text: 'A fast failure frees its socket and its memory at once. A slow call holds them for the full timeout. {{term:littles-law|Little’s law}} gives the held calls: in flight = arrival rate × latency.',
        },
        { kind: 'diagram', diagramId: 'd26-3-slow-dependency', caption: 'Step through the slowdown of one dependency.' },
        {
          kind: 'p',
          text: 'At 20 calls/s per instance and 80 ms, about 2 calls are in flight. At 8 s, 160 calls want sockets, and the pool has 50. Calls to other dependencies wait in the same pool queue, so the whole service shows {{term:pool-exhaustion}}.',
        },
        {
          kind: 'ask',
          question: 'Why does a longer timeout make this incident worse, not better?',
          answer:
            'Each slow call holds its socket until the timeout. A 10 s timeout holds it 10 times longer than a 1 s timeout, so the pool fills faster and stays full. The caller has also left after its own deadline.',
        },
      ],
    },
    {
      id: '26.3.s2',
      heading: 'Circuit-breaker states',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:circuit-breaker}} watches the outcomes of calls to one dependency. In the {{term:closed-state}}, calls go through, and the breaker counts outcomes in a sliding window. In the {{term:open-state}}, it fails fast with no call, and the caller returns a fallback.',
        },
        {
          kind: 'p',
          text: 'After the {{term:open-state-wait}}, the breaker goes to the {{term:half-open-state}}. A few {{term:trial-call|trial calls}} go through. Success closes the breaker, and a failure opens it again.',
        },
        { kind: 'diagram', diagramId: 'd26-3-breaker-states', caption: 'Step through one open and close cycle.' },
        {
          kind: 'table',
          head: ['Setting', 'Typical value', 'Review question'],
          rows: [
            ['{{term:failure-rate-threshold|Failure-ratio threshold}}', '50%', 'Does it count the right errors?'],
            ['{{term:slow-call-threshold|Slow-call threshold}}', '1 s, with a 50% slow ratio', 'Is it lower than the caller deadline?'],
            ['{{term:minimum-number-of-calls|Minimum number of calls}}', '20 in the window', 'Can one instance reach it at its own rate?'],
            ['Window', '10 s sliding', 'Is it short enough to react in seconds?'],
            ['Open-state wait', '30 s, with jitter', 'Do all instances test at the same second?'],
          ],
        },
      ],
    },
    {
      id: '26.3.s3',
      heading: 'What counts, and where it sits',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:breaker-error-filter|error filter}} counts timeouts, connection errors, 5xx, and 429 as failures. It does not count 400 or 404: a bad input is not a sick dependency. A breaker that counts 404 opens when users send bad requests.',
        },
        { kind: 'diagram', diagramId: 'd26-3-breaker-placement', caption: 'Step through the layers of one outbound call.' },
        {
          kind: 'list',
          items: [
            'The {{term:per-attempt-timeout|per-call timeout}} is shorter than the caller {{term:deadline}} (18.2).',
            'Use one breaker per dependency in each instance.',
            'Set the minimum number of calls from the per-instance rate, not from the fleet rate.',
            'The retry policy treats a "breaker open" error as not retryable.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A breaker timeout of 10 s under a 3 s caller deadline records slow calls 7 s after the user has gone. The breaker opens late, and the sockets stay held for the full 10 s.',
        },
      ],
    },
    {
      id: '26.3.s4',
      heading: 'Bulkheads',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:bulkhead}} gives each dependency its own concurrency limit. One slow dependency then uses only its own slots. When the slots are full, the call fails at once and the fallback runs.',
        },
        { kind: 'diagram', diagramId: 'd26-3-bulkhead', caption: 'Step through a slowdown with a bulkhead per dependency.' },
        {
          kind: 'p',
          text: 'Size it from Little’s law with headroom: normal in-flight calls × 3 to 5. In an Envoy proxy, {{term:envoy-circuit-breaking}} caps connections, pending requests, and retries per cluster. In this course, that is a bulkhead.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Envoy cluster: a bulkhead for tax-service',
            language: 'yaml',
            lines: [
              'clusters:',
              '  - name: tax-service',
              '    circuit_breakers:',
              '      thresholds:',
              '        - priority: DEFAULT',
              '          max_connections: 10',
              '          max_pending_requests: 5',
              '          max_requests: 10',
              '          max_retries: 2',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'A breaker stops calls after failures. A bulkhead caps concurrent calls. Why do you usually want both?',
          answer:
            'The breaker needs a full window of evidence before it opens, which takes seconds. During that time, the bulkhead limits the damage to its own slots. After it opens, the breaker stops load on the sick dependency, which the bulkhead alone does not do.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict checkout-api with no protection, a bulkhead, and a breaker',
    problem: [
      {
        kind: 'p',
        text: 'Per instance: 20 checkout calls/s to `tax-service`, normal latency 80 ms, now 8 s. Shared pool: 50 sockets. Predict the behavior with no protection, with a bulkhead of 10 for `tax-service`, and with a breaker.',
      },
    ],
    steps: [
      { text: 'Normal in-flight calls to `tax-service`: 20 × 0.08 = 1.6 per instance.', fade: 1 },
      { text: 'Slow: 20 × 8 = 160 calls want sockets. The shared pool has 50, so it is full within a few seconds.', fade: 1 },
      {
        text: 'No protection: every endpoint waits for a socket, p99 reaches the timeout, and memory grows with the waiting requests.',
        fade: 0,
      },
      {
        text: 'Bulkhead of 10 for `tax-service`: call 11 and up fail at once and use the fallback. `GET /cart` keeps its sockets and its normal latency.',
        fade: 0,
      },
      {
        text: 'Breaker: 10 s window, minimum 20 calls, opens at 50% slow calls, and slow means above 1 s. After t seconds, the window holds about 20 × (10 − t) fast calls and 20 × (t − 1) slow calls. The slow share passes 50% at t ≈ 5.5 s.',
        fade: 2,
      },
      {
        text: 'Open: checkout uses the fallback tax table. After 30 s with jitter, one trial call tests `tax-service`.',
        fade: 0,
      },
    ],
    result:
      'With no protection, one slow dependency takes the whole service. The bulkhead protects other endpoints at once. The breaker stops the load on `tax-service` after about 5.5 s. A library that records a slow call only when it ends waits for the call timeout instead.',
  },
  failureModes: [
    {
      title: 'The breaker never opens',
      symptom: 'During a full `tax-service` outage, checkout p99 equals the timeout for 20 minutes.',
      signals:
        'The breaker-state metric stays `closed`. The minimum is 100 calls per 10 s window, and each instance sends only 50 in that window. The setting was copied from the fleet rate.',
      fix: 'Set the minimum number of calls from the per-instance rate, for example 20 for 50 calls per window. Alert when the breaker state metric is missing.',
    },
    {
      title: 'The breaker opens on client errors',
      symptom: 'Customers in some regions get the fallback tax while `tax-service` is healthy.',
      signals:
        'The breaker opens during a burst of `404 no tax rule for region` responses. `tax-service` p99 and 5xx are normal. The breaker counts every rejected promise.',
      fix: 'Count only timeouts, connection errors, 5xx, and 429. In opossum, return true from `errorFilter` for 4xx other than 429.',
    },
    {
      title: 'Synchronized half-open',
      symptom: '`tax-service` CPU spikes every 30 s while it recovers, and the breakers open again.',
      signals:
        'All 20 instances go half-open at the same second. Each sends several trial calls at once, and a cold dependency fails them.',
      fix: 'Allow one or few trial calls per instance, and add random jitter to the open-state wait.',
    },
  ],
  drill: {
    id: '26.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent added a circuit breaker to the outbound calls of `checkout-api`. The checkout request deadline is 3 s. Review the module. Mark each line that lets one sick dependency hurt the service.',
    artifact: {
      title: 'checkout/outbound.ts',
      language: 'ts',
      lines: [
        '// checkout/outbound.ts (agent output). Checkout request deadline: 3 s, set at the gateway.',
        "import https from 'node:https';",
        "import axios from 'axios';",
        "import CircuitBreaker from 'opossum';",
        "import type { Cart } from './types';",
        '',
        'const agent = new https.Agent({ keepAlive: true, maxSockets: 50 });',
        'const http = axios.create({ httpsAgent: agent });',
        '',
        'async function callDependency(url: string, body?: unknown) {',
        "  const res = await http.request({ url, method: body ? 'POST' : 'GET', data: body });",
        '  return res.data;',
        '}',
        '',
        '// One breaker protects all downstream calls.',
        'export const breaker = new CircuitBreaker(callDependency, {',
        '  timeout: 10_000, // fail a call after 10 s',
        '  errorThresholdPercentage: 50,',
        '  rollingCountTimeout: 10_000,',
        '  volumeThreshold: 20,',
        '  resetTimeout: 30_000, // half-open after 30 s; opossum sends one trial call',
        '});',
        '',
        'async function fire(url: string, body?: unknown) {',
        '  try {',
        '    return await breaker.fire(url, body);',
        "  } catch (e) { if ((e as { code?: string }).code === 'EOPENBREAKER') throw e; } // open: no retry",
        '  return breaker.fire(url, body); // one retry',
        '}',
        '',
        '// tax-service answers 404 when it has no tax rule for a region.',
        'export const quoteTax = (cart: Cart) => fire(`${TAX_URL}/v1/quote`, cart);',
        'export const getCart = (id: string) => fire(`${CART_URL}/v1/carts/${id}`);',
        'export const getPrices = (skus: string[]) => fire(`${PRICING_URL}/v1/prices`, { skus });',
      ],
    },
    defects: [
      {
        lines: [17],
        title: 'The breaker timeout is longer than the caller deadline',
        why: 'A call can run 7 s after the caller has gone. A slow call counts as a failure only when it times out after 10 s. So the breaker opens late, and each call holds a socket for 10 s.',
        fix: 'Set the per-call timeout well inside the deadline, for example 1 s, and pass an `AbortSignal` so the request really stops.',
      },
      {
        lines: [7, 15, 16, 32, 33, 34],
        title: 'One breaker and one pool for three dependencies',
        why: 'A slow `tax-service` fills the 50 shared sockets, so cart and pricing calls wait too. When the shared breaker opens, it also blocks the healthy cart and pricing calls.',
        fix: 'Create one breaker per dependency, and give each one its own concurrency limit (opossum `capacity`, or a separate agent with its own `maxSockets`).',
      },
      {
        lines: [11, 31],
        title: 'Client errors count as failures',
        why: 'axios rejects every non-2xx response, and the breaker has no `errorFilter`. A burst of 404 for regions with no tax rule opens the breaker, although `tax-service` is healthy.',
        fix: 'Add `errorFilter: (e) => e.response?.status >= 400 && e.response.status < 500 && e.response.status !== 429`, so 4xx except 429 do not count.',
      },
    ],
    decoys: [
      {
        lines: [21],
        why: '`resetTimeout: 30000` with one trial call is a normal half-open setting. Jitter is still useful across 20 instances, but the value itself is not a defect.',
      },
      {
        lines: [27],
        why: 'The retry stops on `EOPENBREAKER`, the error code of an opossum breaker that is open. This is correct: a fast "open" failure is not retryable, so the retry does not loop.',
      },
    ],
    explanation:
      'The defects interact. The long timeout holds shared sockets for 10 s. The shared pool spreads the slowdown to all three dependencies. The shared breaker then cuts off the healthy ones too. The 404 rule adds false trips on a normal day.',
  },
  retrieval: [
    {
      id: '26.3.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An instance sends 30 calls/s to `pricing-service` through a shared pool of 100 sockets. The call timeout is 5 s. `pricing-service` latency goes from 50 ms to 5 s. Breaker: one per dependency, 10 s window, minimum 20 calls, opens at 50% slow calls above 1 s. What happens in this instance?',
      options: [
        {
          id: 'a',
          text: 'For a few seconds, pricing calls fill the pool. Then the breaker opens, pricing calls fail fast with the fallback, and the pool recovers.',
          correct: true,
          why: 'Slow calls fill the window in about 5.5 s. Once open, the breaker makes no pricing calls, so the sockets free up for other dependencies.',
        },
        {
          id: 'b',
          text: 'Nothing changes for other endpoints, because pricing has its own breaker.',
          correct: false,
          why: 'The breaker needs seconds of evidence. Until it opens, 30 × 5 = 150 calls want 100 shared sockets, so other dependencies wait too. A bulkhead closes this gap.',
        },
        {
          id: 'c',
          text: 'The breaker never opens, because no call has failed with an error.',
          correct: false,
          why: 'This breaker also counts slow calls. A call above 1 s counts as slow, so it opens before any timeout.',
        },
        {
          id: 'd',
          text: 'The pool stays full until `pricing-service` recovers.',
          correct: false,
          why: 'This is the behavior with no breaker. With an open breaker, no new pricing calls take sockets.',
        },
      ],
      explanation:
        'A breaker limits how long a slowdown hurts, but not the first seconds. A bulkhead limits how much it hurts. Predict both phases in a review.',
    },
    {
      id: '26.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'One instance sends 25 calls/s to `pricing-service`, with a normal latency of 120 ms. You size a bulkhead as normal in-flight calls × 4. What limit do you set?',
      unit: 'concurrent calls',
      answer: 12,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: ['Normal in flight: 25 × 0.12 = 3 calls.', 'With headroom × 4: 3 × 4 = 12 concurrent calls.'],
      explanation:
        'The limit is far above the normal 3, so normal bursts pass. It is far below the 25 × 5 = 125 calls that a 5 s slowdown would hold.',
    },
    {
      id: '26.3.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd26-3-breaker-states',
      prompt: 'Match each part of the breaker diagram with its behavior.',
      pairs: [
        { id: 'a', left: 'Closed', right: 'Calls go through, and the breaker counts outcomes' },
        { id: 'b', left: 'Open', right: 'Calls fail at once with no network call' },
        { id: 'c', left: 'Half-open', right: 'A few trial calls test the dependency' },
        { id: 'd', left: 'Edge "≥ 50% of ≥ 20"', right: 'Failure ratio and minimum number of calls' },
      ],
      explanation:
        'The minimum number of calls stops a trip on a tiny sample. The half-open state lets the breaker close with no human action.',
    },
    {
      id: '26.3.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the layers of one outbound call in order, from the request handler to the dependency.',
      items: [
        { id: 'a', text: 'Handler that holds the 3 s request deadline' },
        { id: 'b', text: 'Retry layer that stops on a "breaker open" error' },
        { id: 'c', text: 'Circuit breaker for this one dependency' },
        { id: 'd', text: 'HTTP client call with a 1 s timeout' },
        { id: 'e', text: 'The dependency' },
      ],
      explanation:
        'The retry sits outside the breaker, so each attempt passes the breaker and an open breaker stops the retry. The timeout sits at the call, inside the deadline.',
    },
    {
      id: '26.3.r5',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        '`pricing-service` often slows to 3–6 s for 30–90 s during its batch jobs. It rarely returns errors. `checkout-api` has a cached price table as a fallback. Which protection do you specify?',
      options: [
        {
          id: 'a',
          text: 'Both: a bulkhead caps pricing calls at once, and a breaker on slow calls stops the load for the rest of the event.',
          correct: true,
          why: 'The bulkhead protects other dependencies in the first seconds. The breaker then stops sending calls that hold slots and add load to a busy dependency.',
        },
        {
          id: 'b',
          text: 'A breaker on errors only.',
          correct: false,
          why: 'The dependency slows but rarely fails. A breaker that counts only errors never opens.',
        },
        {
          id: 'c',
          text: 'A bulkhead only.',
          correct: false,
          why: 'The service stays up, but every call that gets a slot still waits seconds and adds load to the busy dependency for the full event.',
        },
        {
          id: 'd',
          text: 'Raise the timeout to 10 s, so that the slow calls succeed.',
          correct: false,
          why: 'The checkout deadline is shorter, so the answers arrive after the user has gone. Each call also holds a socket longer.',
        },
      ],
      explanation:
        'Select the protection from the failure shape. Slow events need a slow-call breaker and a bulkhead. Error events need an error breaker. Both need a fallback for the open state.',
    },
  ],
  checklist: [
    'Each dependency has its own breaker and its own concurrency limit.',
    'The per-call timeout is shorter than the caller deadline.',
    'The breaker counts only timeouts, connection errors, 5xx, and 429.',
    'The minimum number of calls is reachable at the per-instance rate.',
    'The retry policy stops on a "breaker open" error, and the open state has a fallback.',
  ],
  glossary: [
    'circuit-breaker',
    'closed-state',
    'open-state',
    'half-open-state',
    'trial-call',
    'minimum-number-of-calls',
    'failure-rate-threshold',
    'slow-call-threshold',
    'open-state-wait',
    'breaker-error-filter',
    'bulkhead',
    'envoy-circuit-breaking',
  ],
};
