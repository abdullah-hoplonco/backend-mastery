import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'shadow-traffic',
    term: 'Shadow traffic',
    definition:
      'Copies of real production requests sent to a new system while users get only the response of the old system. It tests correctness and performance with no user impact.',
  },
  {
    id: 'request-mirroring',
    term: 'Request mirroring',
    definition:
      'A proxy feature that sends a copy of each matching request to a second target and discards the response of the copy. Envoy and Istio send the copy and do not wait for it.',
    aws: 'No ALB mirroring; Envoy or Istio on Amazon EKS, or NGINX mirror',
    gcp: 'Application Load Balancer request mirroring; Cloud Service Mesh',
    azure: 'Istio-based service mesh add-on for AKS',
  },
  {
    id: 'mirror-percentage',
    term: 'Mirror percentage',
    definition:
      'The share of matching requests that a proxy copies to the shadow target. In Istio it is the `mirrorPercentage` field of a VirtualService route.',
  },
  {
    id: 'shadow-mode',
    term: 'Shadow mode',
    definition:
      'A mode of the new system in which it serves a copied request with no side effects: no events, emails, charges, or webhooks. Permissions enforce it, and a proxy signal turns it on.',
  },
  {
    id: 'in-process-experiment',
    term: 'In-process experiment',
    definition:
      'A shadow method in which the old service calls both the old and the new path and compares the results. The new path must run asynchronously with a timeout.',
  },
  {
    id: 'request-replay',
    term: 'Request replay',
    definition:
      'A shadow method that sends captured production requests to the new system offline. It adds no live load, but the data can change between capture and replay.',
  },
  {
    id: 'shadow-comparator',
    term: 'Comparator',
    definition:
      'The component that pairs the old and the new result of one request, normalizes both, and records a match or a diff. It pairs results by request ID.',
  },
  {
    id: 'compare-normalization',
    term: 'Normalization (compare)',
    definition:
      'Rules that remove expected differences before a compare: generated timestamps and IDs, the order of unordered lists, and precision beyond the contract.',
  },
  {
    id: 'noise-baseline',
    term: 'Noise baseline',
    definition:
      'The diff rate of the old system compared with itself, from the same request sent twice. Diffs at this rate are nondeterminism, not migration defects.',
  },
  {
    id: 'diff-class',
    term: 'Diff class',
    definition:
      'The category of a remaining diff: expected change, bug, nondeterminism, or data lag. Only the bug class blocks the next migration step.',
  },
  {
    id: 'shadow-exit-criteria',
    term: 'Exit criteria (shadow)',
    definition:
      'The numeric conditions that end a shadow phase, such as an unexplained diff rate under 0.1% for 7 days, route coverage, and a p99 target.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd34-shadow-flow',
    title: 'A shadow read through a mirroring proxy',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Clients', col: 0, row: 1 },
      { id: 'px', kind: 'balancer', label: 'Envoy sidecar', sub: 'Istio mirror', col: 1, row: 1 },
      { id: 'old', kind: 'service', label: 'shop-monolith', sub: 'old', col: 2, row: 0 },
      { id: 'new', kind: 'service', label: 'catalog-service', sub: 'shadow', col: 2, row: 2 },
      { id: 'cmp', kind: 'process', label: 'comparator', col: 3, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'cl', to: 'px', kind: 'sync', label: 'GET /catalog' },
      { id: 'm2', from: 'px', to: 'old', kind: 'sync', label: 'primary' },
      { id: 'm3', from: 'old', to: 'px', kind: 'reply', label: 'response', labelSide: 'b' },
      { id: 'm4', from: 'px', to: 'new', kind: 'async', label: 'mirror copy' },
      { id: 'm5', from: 'old', to: 'cmp', kind: 'async', label: 'hash + id' },
      { id: 'm6', from: 'new', to: 'cmp', kind: 'async', label: 'hash + id' },
    ],
    steps: [
      {
        caption: 'The request reaches the proxy. The proxy forwards it to the old system and waits for the reply.',
        active: ['cl', 'px', 'old', 'm1', 'm2'],
        packet: 'm2',
      },
      {
        caption: 'The old response goes back to the user. The user never sees the new response.',
        active: ['old', 'px', 'cl', 'm3'],
        packet: 'm3',
      },
      {
        caption: 'The proxy sends a copy to the new system and does not wait. It discards the shadow response.',
        active: ['px', 'new', 'm4'],
        packet: 'm4',
      },
      {
        caption: 'Both systems send a response hash and the request ID to the comparator. It pairs the two results by request ID.',
        active: ['old', 'new', 'cmp', 'm5', 'm6'],
        packet: 'm6',
      },
    ],
  },
  {
    id: 'd34-shadow-isolation',
    title: 'Shadow mode: no side effects, measured load',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'px', kind: 'balancer', label: 'Envoy sidecar', sub: 'host + -shadow', col: 0, row: 1 },
      { id: 'new', kind: 'service', label: 'catalog-service', sub: 'shadow mode', col: 1, row: 1 },
      { id: 'stub', kind: 'process', label: 'pricing stub', col: 1, row: 2 },
      { id: 'topic', kind: 'queue', label: 'catalog-events', sub: 'prod topic', col: 2, row: 0 },
      { id: 'rep', kind: 'datastore', label: 'read replica', sub: 'shared, +load', col: 2, row: 2 },
      { id: 'email', kind: 'external', label: 'email vendor', col: 3, row: 1 },
      { id: 'price', kind: 'external', label: 'pricing API', sub: 'shared key', col: 3, row: 2 },
    ],
    edges: [
      { id: 'i1', from: 'px', to: 'new', kind: 'async', label: 'mirror' },
      { id: 'i2', from: 'new', to: 'topic', kind: 'async', label: 'publish' },
      { id: 'i3', from: 'new', to: 'email', kind: 'sync', label: 'send' },
      { id: 'i4', from: 'new', to: 'rep', kind: 'sync', label: 'reads' },
      { id: 'i5', from: 'new', to: 'stub', kind: 'sync', label: 'prices' },
      { id: 'i6', from: 'new', to: 'price', kind: 'sync', label: 'no call' },
    ],
    groups: [
      { id: 'g-shadow', label: 'shadow path', col: 0, row: 1, w: 2, h: 2 },
      { id: 'g-prod', label: 'production', col: 2, row: 0, w: 2, h: 3 },
    ],
    failures: ['i2', 'i3', 'i6'],
    steps: [
      {
        caption: 'The proxy sends the copy with `-shadow` added to the host value. The service turns on shadow mode from this signal.',
        active: ['px', 'new', 'i1'],
        packet: 'i1',
      },
      {
        caption: 'In shadow mode, the task role has no right to publish to production topics or to send email. Permissions block the side effect if a code flag fails.',
        active: ['new', 'topic', 'email', 'i2', 'i3'],
        failed: ['i2', 'i3'],
      },
      {
        caption: 'Shadow reads add load to the shared replica. Size the mirror share from the replica headroom.',
        active: ['new', 'rep', 'i4'],
        packet: 'i4',
      },
      {
        caption: 'A stub answers price calls in shadow mode. The shared vendor key keeps its full rate limit for production.',
        active: ['new', 'stub', 'price', 'i5', 'i6'],
        failed: ['i6'],
        packet: 'i5',
      },
    ],
  },
  {
    id: 'd34-diff-funnel',
    title: 'From raw diffs to classified diffs',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'n1', kind: 'note', label: 'All diffs', sub: '31% of pairs', col: 0, row: 0 },
      { id: 'p1', kind: 'process', label: 'normalize', sub: 'time, order, IDs', col: 1, row: 0 },
      { id: 'p2', kind: 'process', label: 'minus noise', sub: 'baseline, lag', col: 2, row: 0 },
      { id: 'n2', kind: 'note', label: 'Classified', sub: 'small rest', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'p1', kind: 'async' },
      { id: 'e2', from: 'p1', to: 'p2', kind: 'async' },
      { id: 'e3', from: 'p2', to: 'n2', kind: 'async' },
    ],
    steps: [
      { caption: 'The raw compare reports 31% of pairs as different. Most of these diffs are format noise.', active: ['n1'] },
      {
        caption: 'Normalization removes generated timestamps and request IDs, sorts unordered lists, and rounds to the contract precision.',
        active: ['p1', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The noise baseline removes diffs that the old system also shows against itself. The lag rule skips recently changed records.',
        active: ['p2', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Each remaining diff gets a class: expected change, bug, nondeterminism, or data lag. A person reviews the bugs.',
        active: ['n2', 'e3'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '34.3',
  title: 'Shadow traffic and comparison',
  minutes: 25,
  objectives: [
    'Design a shadow read that compares the old and new systems.',
    'Estimate the added load of a shadow on shared dependencies, and the cost of the comparison logs.',
    'Predict the effect of a slow or failing shadow target on the primary path for three mirror methods.',
  ],
  pretest: [
    {
      id: '34.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Istio mirrors 10% of `GET /catalog/*` from the monolith to `catalog-service`. The p99 of `catalog-service` rises from 80 ms to 3 s. They share no database. What happens to the p99 that users of the monolith see?',
      options: [
        {
          id: 'a',
          text: 'It does not change. The proxy sends the copy without waiting and discards its response.',
          correct: true,
          why: 'Envoy mirroring is fire-and-forget. The user response comes only from the primary route, so a slow shadow target does not delay it.',
        },
        {
          id: 'b',
          text: 'It rises for the 10% of requests that are mirrored.',
          correct: false,
          why: 'This would be true for a mirror that waits, such as an in-process experiment that awaits the new path. Envoy does not wait.',
        },
        {
          id: 'c',
          text: 'It rises to 3 s for all requests.',
          correct: false,
          why: 'The proxy never makes the primary request wait for the copy, so no user request takes the shadow latency.',
        },
        {
          id: 'd',
          text: 'Users get the faster of the two responses.',
          correct: false,
          why: 'A mirror never returns the shadow response. That is a hedged request, a different pattern.',
        },
      ],
      explanation:
        'A proxy mirror protects the primary path from shadow latency. Shared dependencies, such as a replica or a vendor rate limit, are the remaining risk.',
    },
    {
      id: '34.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A team plans to use VPC Traffic Mirroring to compare the HTTPS responses of the old and the new system. Will it work?',
      options: [
        {
          id: 'a',
          text: 'No. It copies network packets, not HTTP requests, and the TLS payload stays encrypted.',
          correct: true,
          why: 'VPC Traffic Mirroring sends VXLAN copies of packets to a monitoring target. It does not decrypt TLS, does not replay requests, and cannot pair responses.',
        },
        {
          id: 'b',
          text: 'Yes. It sends each request to the new system and keeps both responses.',
          correct: false,
          why: 'It never sends anything to the new system as a request. It only copies packets to a collector.',
        },
        {
          id: 'c',
          text: 'Yes, if the ALB terminates TLS first.',
          correct: false,
          why: 'Even with plain HTTP behind the ALB, the copies are packets for analysis. Something must still rebuild and replay requests and pair the responses.',
        },
        {
          id: 'd',
          text: 'No, because ALB mirroring must be enabled first.',
          correct: false,
          why: 'An ALB has no request mirroring feature. On AWS you mirror with Envoy, Istio, NGINX, or in the service code.',
        },
      ],
      explanation: 'A shadow compare needs request-level copies and response pairing. Packet mirroring is for network analysis and security tools.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The monolith serves `GET /catalog/*` at 4,000 requests/s at peak. An agent configures a 100% {{term:request-mirroring|mirror}} to `catalog-service`. The {{term:shadow-comparator|comparator}} logs both full responses of every request.',
    },
    {
      kind: 'p',
      text: 'On day 1, the shared read replica goes from 55% to 92% CPU. The pricing vendor returns 429 to the monolith, because both systems use one API key.',
    },
    {
      kind: 'p',
      text: 'The comparator reports that 31% of responses differ. Most diffs are timestamp formats. A real price-rounding bug is in the same list, and nobody sees it.',
    },
  ],
  segments: [
    {
      id: '34.3.s1',
      heading: 'What a shadow answers',
      blocks: [
        {
          kind: 'p',
          text: '{{term:shadow-traffic|Shadow traffic}} sends a copy of real requests to the new system. The user gets only the old response. It tests correctness on real inputs and performance on real load, with no user impact. A {{term:shadow-comparator|comparator}} pairs the two results by request ID.',
        },
        { kind: 'diagram', diagramId: 'd34-shadow-flow', caption: 'Step through one shadow read.' },
        {
          kind: 'p',
          text: 'A read shadow is safe when the new system has no side effects. A write shadow needs an isolated store and no outbound actions. Most migrations shadow reads, and they check writes with reconciliation (lesson 34.4).',
        },
        {
          kind: 'ask',
          question: 'Why do the old and the new service both send a hash to the comparator, instead of the proxy sending both responses?',
          answer:
            'Envoy and Istio discard the shadow response, so the proxy has only one of the two. Each service reports its own result with the shared `x-request-id`, and the comparator joins them.',
        },
      ],
    },
    {
      id: '34.3.s2',
      heading: 'Where to mirror',
      blocks: [
        {
          kind: 'p',
          text: 'A proxy with {{term:request-mirroring|request mirroring}} needs no code change; in Istio you set `mirror` and a {{term:mirror-percentage|mirror percentage}}. An {{term:in-process-experiment|in-process experiment}} calls both paths in the service and compares there. A {{term:request-replay|request replay}} sends captured requests offline.',
        },
        {
          kind: 'table',
          head: ['Method', 'Code change', 'Effect on the primary path', 'Pairing'],
          rows: [
            ['Envoy or Istio `mirror`', 'none', 'none: fire-and-forget', 'comparator joins by request ID'],
            ['NGINX `mirror`', 'none', 'a slow mirror target can delay the client', 'comparator joins by request ID'],
            ['In-process experiment', 'yes', 'none, if the new path runs async with a timeout', 'in the service'],
            ['Replay of captured requests', 'none in production', 'none: runs offline', 'replay tool; data may have changed'],
            ['ALB', '—', 'no mirror feature', '—'],
            ['VPC Traffic Mirroring', 'none', 'none', 'packets only; TLS stays encrypted'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'AWS App Mesh reached end of support on 30 September 2026. A new design uses Istio or plain Envoy on Amazon EKS, NGINX, or an in-process experiment.',
        },
      ],
    },
    {
      id: '34.3.s3',
      heading: 'Side effects and isolation',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:shadow-mode|shadow mode}}, the new system must not send emails, charge cards, publish events, or call webhooks. Enforce it with permissions: the shadow role has no right to publish to production topics. A code flag alone can fail. The signal must be one that the proxy really sends: Envoy and Istio add `-shadow` to the host value, not a custom header.',
        },
        { kind: 'diagram', diagramId: 'd34-shadow-isolation', caption: 'Step through the controls that keep a shadow harmless.' },
        {
          kind: 'p',
          text: 'Shared dependencies get the added load: replicas, connection limits, and third-party rate limits. Measure the headroom of each one before you select the mirror share. Stub third-party calls in shadow mode.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Shadow requests carry real user data and real credentials. The new system, the comparator, and their logs need the same access controls as production. Never log `Authorization` or `Cookie` headers.',
        },
      ],
    },
    {
      id: '34.3.s4',
      heading: 'Compare with a noise baseline',
      blocks: [
        {
          kind: 'p',
          text: 'Apply {{term:compare-normalization|normalization}} before the compare: remove generated timestamps and request IDs, sort unordered lists, and round to the contract precision. Send some requests to the old system twice to measure the {{term:noise-baseline|noise baseline}}. Then give each remaining diff a {{term:diff-class|class}}: expected change, bug, nondeterminism, or data lag.',
        },
        { kind: 'diagram', diagramId: 'd34-diff-funnel', caption: 'Each stage removes noise, so the real diffs become visible.' },
        {
          kind: 'p',
          text: 'Data lag gives false diffs on records that changed within the CDC lag. Skip records updated in the last 2 × lag. Set numeric {{term:shadow-exit-criteria|exit criteria}}. Examples: unexplained diff rate under 0.1% for 7 days, the top and the rare routes covered, and the new p99 within its target.',
        },
        {
          kind: 'ask',
          question: 'The diff rate is 31% and flat for a week. What does a flat, high rate usually mean?',
          answer:
            'A flat, high rate signals systematic noise, such as a timestamp format or list order on every response. Real bugs usually affect some routes or some records. Look at the top diff fields first, then add normalization rules.',
        },
      ],
    },
  ],
  worked: {
    title: 'Size and design the `/catalog/*` shadow',
    problem: [
      {
        kind: 'p',
        text: 'Size a shadow for `GET /catalog/*` at 4,000 requests/s peak and design its compare. The shared replica runs 5,000 queries/s at 55% CPU. The new service runs 3 replica queries per request. Each response is about 8 KB. CloudWatch Logs standard ingestion costs $0.50 per GB in us-east-1; check the current price page.',
      },
    ],
    steps: [
      { text: 'Select a 25% mirror: 0.25 × 4,000 = 1,000 shadow requests/s.', fade: 0 },
      {
        text: 'Replica load: 1,000 × 3 = 3,000 queries/s more. CPU per query/s is 55% ÷ 5,000. So the replica goes to about 55% × 8,000 ÷ 5,000 = 88%. Select 10%, or a separate replica.',
        fade: 1,
      },
      {
        text: 'Log cost with full bodies: 2 × 8 KB × 1,000/s × 86,400 s ≈ 1.4 TB per day. At $0.50 per GB, that is about $690 per day, or about $20,700 per month.',
        fade: 1,
      },
      {
        text: 'Log only a 100-byte hash pair per request, and the full pair for diffs only. The volume is 100 B × 1,000/s × 86,400 s ≈ 8.6 GB per day, about $4 per day.',
        fade: 0,
      },
      { text: 'Stub the pricing vendor in shadow mode, so the shared API key keeps its full rate limit for production.', fade: 0 },
      {
        text: 'Write the normalization rules: drop `generatedAt` and `requestId`, sort tag lists, and round prices to 2 decimals. Write the exit criteria: unexplained diffs under 0.1% for 7 days, route coverage, and a p99 target.',
        fade: 2,
      },
    ],
    result:
      'A 10% mirror or a separate replica keeps the shared replica under its limit. Hash-only logs cost about $4 per day instead of about $690 per day.',
  },
  failureModes: [
    {
      title: 'Shadow side effects',
      symptom: 'Recommendation counts double. Some customers get a second "recently viewed" email.',
      signals:
        'The production `catalog-events` topic has events with `source = catalog-service` while the service is only in shadow. The email vendor dashboard shows twice the usual rate of "recently viewed" emails.',
      fix: 'Deny the shadow task role the rights to publish and send. Detect shadow mode from the proxy signal, the `-shadow` host suffix, and test it with a mirrored request.',
    },
    {
      title: 'A shared dependency overloads',
      symptom: 'Old-system latency rises after the mirror starts, although the old code did not change.',
      signals:
        'Replica CPU and `DatabaseConnections` step up at the minute the mirror starts. The vendor returns `429 Too Many Requests` to the monolith. Both systems share one API key.',
      fix: 'Lower the mirror share, use a separate replica for the shadow, and stub third-party calls in shadow mode.',
    },
    {
      title: 'Noise hides real diffs',
      symptom: 'The team stops reading the diff report, and a real price-rounding bug reaches the weighted shift.',
      signals: 'The diff rate is high and flat. The top diff fields are `generatedAt` and the order of `tags`. Real diffs are a fraction of a percent of the list.',
      fix: 'Add normalization rules and a noise baseline. Review the remaining diffs by class, and block the next step on the bug class only.',
    },
  ],
  drill: {
    id: '34.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent built the shadow for `GET /catalog/*`: the design note, the Istio VirtualService, the shadow-mode code, and the comparator. The monolith peak is 4,000 requests/s. Mark the lines with defects.',
    artifact: {
      title: 'docs/catalog-shadow.md, k8s/catalog-mirror.yaml, catalog-service/src/shadow.ts, comparator/worker.ts',
      language: 'text',
      lines: [
        '# FILE 1: docs/catalog-shadow.md (agent design note, excerpt)',
        '- Goal: compare GET /catalog/* responses of shop-monolith and catalog-service on real traffic for 14 days.',
        '- Mirror: Istio VirtualService on the monolith host (FILE 2). All callers reach the monolith through mesh sidecars. Envoy discards the mirror responses.',
        '- catalog-service reads from the shared replica shop-ro-1: 55% CPU at 5,000 queries/s at peak; 3 queries per request.',
        '- Shadow mode: catalog-service turns off event publishing and email when x-shadow is true (FILE 3).',
        '- Both services send {requestId, side, route, status, headers, body} to the SQS queue shadow-compare.',
        '- Exit: unexplained diff rate < 0.1% for 7 days, all top-50 routes covered, catalog-service p99 <= 120 ms.',
        '',
        '# FILE 2: k8s/catalog-mirror.yaml',
        'apiVersion: networking.istio.io/v1',
        'kind: VirtualService',
        'metadata:',
        '  name: shop-monolith',
        '  namespace: shop',
        'spec:',
        '  hosts:',
        '    - shop-monolith.shop.svc.cluster.local',
        '  http:',
        '    - match:',
        '        - uri:',
        '            prefix: /catalog/',
        '          method:',
        '            exact: GET',
        '      route:',
        '        - destination:',
        '            host: shop-monolith.shop.svc.cluster.local',
        '            port:',
        '              number: 8080',
        '      mirror:',
        '        host: catalog-service.shop.svc.cluster.local',
        '        port:',
        '          number: 8080',
        '      mirrorPercentage:',
        '        value: 100.0',
        '      timeout: 2s',
        '    - route:',
        '        - destination:',
        '            host: shop-monolith.shop.svc.cluster.local',
        '            port:',
        '              number: 8080',
        '',
        '# FILE 3: catalog-service/src/shadow.ts',
        "import type { Request } from 'express';",
        "import { events } from './events';",
        '',
        '// Shadow mode turns off side effects: no events, no email.',
        'export function isShadow(req: Request): boolean {',
        "  return req.header('x-shadow') === 'true';",
        '}',
        '',
        'export async function publishViewed(req: Request, itemId: string): Promise<void> {',
        '  if (isShadow(req)) return;',
        "  await events.publish('catalog-events', { type: 'item.viewed', itemId, userId: req.user?.id });",
        '}',
        '',
        '# FILE 4: comparator/worker.ts (one SQS message = one CompareRecord)',
        "import { createHash } from 'node:crypto';",
        "import { redis } from './redis';",
        "import { metrics } from './metrics';",
        "import { logger } from './logger'; // pino to stdout; Fluent Bit ships to CloudWatch Logs /shadow/catalog",
        '',
        'interface CompareRecord {',
        "  requestId: string; side: 'old' | 'new'; route: string;",
        '  status: number; headers: Record<string, string>; body: unknown;',
        '}',
        '',
        "const IGNORED = new Set(['generatedAt', 'requestId']);",
        '',
        'function normalize(v: unknown): unknown {',
        '  if (Array.isArray(v)) return v.map(normalize);',
        "  if (v !== null && typeof v === 'object') {",
        '    const out: Record<string, unknown> = {};',
        '    for (const k of Object.keys(v).sort()) {',
        '      if (!IGNORED.has(k)) out[k] = normalize((v as Record<string, unknown>)[k]);',
        '    }',
        '    return out;',
        '  }',
        '  return v;',
        '}',
        '',
        "const digest = (v: unknown) => createHash('sha256').update(JSON.stringify(normalize(v))).digest('hex');",
        '',
        'export async function handle(rec: CompareRecord): Promise<void> {',
        '  const key = `cmp:${rec.requestId}`;',
        '  const [, , pair] = await redis.multi()',
        '    .hSet(key, rec.side, JSON.stringify(rec))',
        '    .expire(key, 120)',
        '    .hGetAll(key)',
        '    .exec();',
        '  const sides = pair as unknown as Record<string, string>;',
        '  if (!sides.old || !sides.new) return; // wait for the other side',
        '  await redis.del(key);',
        '  const oldRec = JSON.parse(sides.old) as CompareRecord;',
        '  const newRec = JSON.parse(sides.new) as CompareRecord;',
        '  const same = oldRec.status === newRec.status && digest(oldRec.body) === digest(newRec.body);',
        "  metrics.increment(same ? 'shadow.match' : 'shadow.diff', { route: rec.route });",
        '  if (!same) {',
        '    logger.info({',
        "      msg: 'shadow diff', requestId: rec.requestId, route: rec.route,",
        '      request: { headers: oldRec.headers },',
        '      old: oldRec.body, new: newRec.body,',
        '    });',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [5, 48],
        title: 'Shadow mode depends on a header that Istio never sends',
        why: 'The VirtualService adds no `x-shadow` header, and Envoy marks a mirrored request only by adding `-shadow` to the host value. `isShadow` is always false, so every mirrored request publishes a real `item.viewed` event to the production topic.',
        fix: "Detect shadow mode from the proxy signal: `req.hostname.endsWith('-shadow')`. Also deny the shadow task role the right to publish to `catalog-events` and to send email, so a code defect cannot cause the side effect.",
      },
      {
        lines: [6, 100],
        title: 'The comparator logs request headers with credentials',
        why: 'The record carries all request headers, and the diff log writes them to CloudWatch Logs. `Authorization` and `Cookie` values of real users then sit in a log group with wider access than production. This is a security defect.',
        fix: 'Do not send headers in the record. If a header matters for the compare, send an allow list such as `accept-language`, and never `Authorization` or `Cookie`.',
      },
      {
        lines: [4, 34],
        title: 'A 100% mirror overloads the shared replica',
        why: 'At 4,000 requests/s and 3 queries per request, the shadow adds 12,000 queries/s to a replica that runs 5,000 queries/s at 55% CPU. The replica saturates, and the old system that shares it slows down.',
        fix: 'Start at a share the replica can carry, for example 10% (1,200 queries/s, about 68% CPU), or give the shadow its own replica.',
      },
    ],
    decoys: [
      {
        lines: [67, 74],
        why: 'Removing `generatedAt` and `requestId` before the hash is correct normalization. These fields differ on every response by design, and they are not part of the contract under test.',
      },
    ],
    explanation:
      'Each defect crosses files. The note promises a signal that the YAML never sends. The note shows a replica that the mirror share overloads. The note schema leaks credentials into the logs. A shadow must be harmless to users, to shared systems, and to user data.',
  },
  retrieval: [
    {
      id: '34.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A shadow mirrors 10% of 4,000 requests/s. The comparator logs both full responses, 6 KB each, for every pair. CloudWatch Logs ingestion costs $0.50 per GB. What is the ingestion cost for a 30-day month?',
      unit: 'USD per month',
      answer: 6220,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Shadow rate: 0.10 × 4,000 = 400 pairs/s.',
        'Bytes per second: 400 × 2 × 6 KB = 4.8 MB/s. Per day: 4.8 MB × 86,400 ≈ 415 GB.',
        'Cost per day: 415 GB × $0.50 ≈ $207. Per month: $207 × 30 ≈ $6,220. This is the us-east-1 list price; check the current price page.',
      ],
      explanation:
        'Full bodies at shadow rate cost thousands of dollars per month. Log a hash pair for every request and the full pair only for diffs.',
    },
    {
      id: '34.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A shared read replica runs 5,000 queries/s at 55% CPU. A shadow mirrors 20% of 4,000 requests/s, and each shadow request runs 2 replica queries. Assume CPU grows in proportion to queries. What CPU percentage does the replica reach?',
      unit: '%',
      answer: 72.6,
      tolerance: { kind: 'abs', value: 4 },
      steps: [
        'Shadow requests: 0.20 × 4,000 = 800/s. Added queries: 800 × 2 = 1,600/s.',
        'CPU per query/s: 55% ÷ 5,000 = 0.011%.',
        'New CPU: 0.011% × 6,600 = 72.6%.',
      ],
      explanation:
        'Linear growth is a first estimate; real CPU rises faster near saturation, and connection limits can fail first. Leave headroom for the daily peak.',
    },
    {
      id: '34.3.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a short shadow-read design for `GET /catalog/*`. Context: 4,000 requests/s peak, a shared replica at 55% CPU, one shared pricing API key, and CDC lag up to 5 s. Cover the mirror method and share, isolation, comparison, and exit criteria.',
      modelAnswer: [
        'Mirror: Istio `mirror` on the monolith route at 10%, fire-and-forget. Raise the share only with a separate replica.',
        'Isolation: shadow mode from the `-shadow` host suffix. The shadow task role cannot publish to production topics or send email. Pricing calls go to a stub.',
        'Comparison: both services send a hash of the normalized body with `x-request-id`. Normalize `generatedAt`, `requestId`, list order, and price precision. Skip records updated in the last 10 s. Log full bodies only for diffs, with no credential headers.',
        'Exit: unexplained diff rate under 0.1% for 7 days, the top 50 routes and the rare routes covered, new p99 within 120 ms.',
      ],
      rubric: [
        { id: 'a', text: 'States the mirror method and a share sized from the replica headroom.' },
        { id: 'b', text: 'Enforces shadow mode with permissions and a signal that the proxy sends, and stubs the shared vendor.' },
        { id: 'c', text: 'Defines normalization, a noise or lag rule, and logs with no credentials.' },
        { id: 'd', text: 'Gives numeric exit criteria with route coverage and a latency target.' },
      ],
      passCount: 3,
      explanation:
        'A shadow design says how the copy is made and why it is harmless. It also says how a diff becomes a decision, and when the shadow phase ends.',
    },
    {
      id: '34.3.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'The monolith and `catalog-service` run on Amazon ECS behind an ALB. There is no service mesh. The team wants to shadow `GET /catalog/*` on real load for 14 days. Select a mirror method and give the reason.',
      options: [
        {
          id: 'a',
          text: 'An in-process experiment in the monolith: sample 10%, call the new service asynchronously with a 300 ms timeout, and send both hashes to the comparator.',
          correct: true,
          why: 'It needs no new infrastructure, it tests real load, and the async call with a timeout keeps the primary path safe. The cost is a small, removable code change.',
        },
        {
          id: 'b',
          text: 'Turn on request mirroring on the ALB.',
          correct: false,
          why: 'An ALB has no request mirroring feature. A plan that depends on it fails at the first apply.',
        },
        {
          id: 'c',
          text: 'Use VPC Traffic Mirroring on the monolith tasks.',
          correct: false,
          why: 'It copies packets, not requests. It cannot send requests to the new service or pair HTTPS responses.',
        },
        {
          id: 'd',
          text: 'Add AWS App Mesh to both services and use its mirror route.',
          correct: false,
          why: 'App Mesh reached end of support on 30 September 2026. A new design must not depend on it.',
        },
        {
          id: 'e',
          text: 'Replay one day of captured requests offline.',
          correct: false,
          why: 'A replay adds no live load, so it does not test real performance for 14 days. The data can also change between capture and replay, which adds false diffs.',
        },
      ],
      explanation:
        'Select the mirror method from what the platform has. Each method has a cost: code change, a new proxy hop, or no live load.',
    },
    {
      id: '34.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The shadow target becomes slow: its p99 rises to 4 s. Which statement about the primary path is correct for the three mirror methods?',
      options: [
        {
          id: 'a',
          text: 'Istio mirror: no added latency. NGINX `mirror`: the client can wait for the slow mirror. In-process experiment that awaits the new path: users wait up to 4 s.',
          correct: true,
          why: 'Envoy does not wait for the copy. NGINX can hold the main request while mirror subrequests run. Code that awaits the new path puts its latency on the user.',
        },
        {
          id: 'b',
          text: 'All three methods add no latency, because the shadow response is discarded.',
          correct: false,
          why: 'Discarding the response is not the same as not waiting for it. NGINX and synchronous experiment code can both wait.',
        },
        {
          id: 'c',
          text: 'All three methods add up to 4 s, because the request is sent twice.',
          correct: false,
          why: 'Envoy and Istio send the copy and do not wait. Only methods that wait add the shadow latency.',
        },
        {
          id: 'd',
          text: 'Only the Istio mirror adds latency, because the sidecar is on the request path.',
          correct: false,
          why: 'The sidecar adds a fraction of a millisecond per hop. It does not wait for the mirror target.',
        },
      ],
      explanation:
        'Before you start a shadow, check whether the method waits for the copy. If it waits, a slow new system becomes a user-facing incident.',
    },
    {
      id: '34.3.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'The new service reads a CDC copy with a lag of up to 5 s. The comparator reports diffs on records that users edited a few seconds before. Which rule removes these false diffs without hiding real ones?',
      options: [
        {
          id: 'a',
          text: 'Skip records updated in the last 2 × lag, here 10 s, and count how many are skipped.',
          correct: true,
          why: 'The copy cannot show changes newer than the lag. A margin of 2 × lag covers lag spikes, and the skip count shows that the rule does not hide too much.',
        },
        {
          id: 'b',
          text: 'Ignore all diffs on fields that users can edit.',
          correct: false,
          why: 'This hides real bugs in exactly the fields that matter most.',
        },
        {
          id: 'c',
          text: 'Raise the noise baseline until the diff rate is under 0.1%.',
          correct: false,
          why: 'The baseline is a measurement, not a setting. Raising it on purpose hides real diffs.',
        },
        {
          id: 'd',
          text: 'Compare only once per day, at night.',
          correct: false,
          why: 'Night traffic does not cover the peak routes and rare inputs. Lag can also be present at night.',
        },
      ],
      explanation: 'Data lag is a diff class of its own. Remove it with a time rule tied to the measured lag, and keep the number of skipped records visible.',
    },
  ],
  checklist: [
    'Is shadow mode enforced by permissions, and does its signal come from the proxy?',
    'What load does the shadow add to each shared dependency and to each third-party rate limit?',
    'Does the comparator log only hashes and diffs, with no credentials or personal data?',
    'Is there a noise baseline, and a skip rule for records changed within the CDC lag?',
    'Are the exit criteria numeric, with route coverage and a latency target?',
  ],
  glossary: [
    'shadow-traffic',
    'request-mirroring',
    'mirror-percentage',
    'shadow-mode',
    'in-process-experiment',
    'request-replay',
    'shadow-comparator',
    'compare-normalization',
    'noise-baseline',
    'diff-class',
    'shadow-exit-criteria',
  ],
};
