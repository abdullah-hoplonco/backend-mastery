import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'load-test',
    term: 'Load test',
    definition:
      'A test that sends a planned request load to a system and measures latency, errors, and resource use. It answers one question, such as "does p99 stay under 300 ms at 1,600 requests per second?".',
    aws: 'Distributed Load Testing on AWS (AWS Solutions)',
    gcp: 'No managed service; reference architecture with Locust on GKE',
    azure: 'Azure Load Testing',
  },
  {
    id: 'open-workload-model',
    term: 'Open workload model',
    definition:
      'A load model in which requests arrive at a set rate, whatever the response time. Public traffic behaves like this: new users do not wait for other users to finish.',
  },
  {
    id: 'closed-workload-model',
    term: 'Closed workload model',
    definition:
      'A load model with a fixed set of users. Each user waits for a response before it sends the next request. When the server slows down, the offered load drops.',
  },
  {
    id: 'virtual-user',
    term: 'Virtual user (VU)',
    definition:
      'One simulated client in a load generator. In k6, a VU runs the test function in a loop. In an open model, VUs are a resource pool that the executor uses to start each arrival.',
  },
  {
    id: 'coordinated-omission',
    term: 'Coordinated omission',
    definition:
      'A measurement error in which the load generator waits during a server stall and does not send the requests that real users would send. Their latency is never recorded, so the test p99 is too low.',
  },
  {
    id: 'arrival-rate-executor',
    term: 'Arrival-rate executor',
    definition:
      'A k6 executor that starts iterations at a set rate, such as `constant-arrival-rate` or `ramping-arrival-rate`. It gives an open workload model.',
  },
  {
    id: 'dropped-iterations',
    term: 'Dropped iterations',
    definition:
      'The k6 metric `dropped_iterations` counts arrivals that an arrival-rate executor could not start, because no VU was free. A non-zero value means the offered load was lower than planned.',
  },
  {
    id: 'soak-test',
    term: 'Soak test',
    definition:
      'A load test at normal peak for hours. It finds problems that need time: memory leaks, connection leaks, disk growth, and burst credits that run out.',
  },
  {
    id: 'breakpoint-test',
    term: 'Breakpoint test',
    definition:
      'A load test that raises the arrival rate step by step until the system fails its latency or error limit. It finds the planning rate and the first resource that saturates.',
  },
  {
    id: 'warm-up-exclusion',
    term: 'Warm-up exclusion',
    definition:
      'The rule that the first minutes of a test, with cold caches, JIT compilation, and pool creation, do not count in the result. The plan states the length of the warm-up.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd24-open-closed',
    title: 'Closed and open workload models',
    cols: 4,
    rows: 4,
    groups: [
      { id: 'gc', label: 'closed: 3 fixed users', col: 0, row: 0, w: 2, h: 3 },
      { id: 'go', label: 'open: fixed arrival rate', col: 2, row: 0, w: 2, h: 3 },
    ],
    nodes: [
      { id: 'u1', kind: 'external', label: 'user 1', col: 0, row: 0 },
      { id: 'u2', kind: 'external', label: 'user 2', col: 0, row: 1 },
      { id: 'u3', kind: 'external', label: 'user 3', col: 0, row: 2 },
      { id: 'sc', kind: 'service', label: 'service', sub: 'slows down', col: 1, row: 1 },
      { id: 'ar', kind: 'external', label: 'arrivals', sub: '2,000 per s', col: 2, row: 1 },
      { id: 'so', kind: 'service', label: 'service', sub: 'slows down', col: 3, row: 1 },
      { id: 'nc', kind: 'note', label: 'load drops', sub: 'users wait', col: 1, row: 3 },
      { id: 'no', kind: 'note', label: 'load stays', sub: 'queue grows', col: 3, row: 3 },
    ],
    edges: [
      { id: 'c1', from: 'u1', to: 'sc', kind: 'sync' },
      { id: 'c2', from: 'u2', to: 'sc', kind: 'sync', label: 'wait' },
      { id: 'c3', from: 'u3', to: 'sc', kind: 'sync' },
      { id: 'r2', from: 'sc', to: 'u2', kind: 'reply', labelSide: 'b' },
      { id: 'o1', from: 'ar', to: 'so', kind: 'async', label: 'every 0.5 ms' },
    ],
    steps: [
      {
        caption: 'Closed model: each user sends one request and waits for the reply before the next one.',
        active: ['gc', 'u1', 'u2', 'u3', 'sc', 'c1', 'c2', 'c3', 'r2'],
        packet: 'c2',
      },
      {
        caption: 'When the service slows down, each user waits longer, so the users send fewer requests. The offered load drops.',
        active: ['sc', 'nc', 'r2'],
        failed: ['sc'],
        packet: 'r2',
      },
      {
        caption: 'Open model: requests arrive at a set rate, whatever the response time. This is how public traffic behaves.',
        active: ['go', 'ar', 'so', 'o1'],
        packet: 'o1',
      },
      {
        caption: 'When the service slows down, arrivals continue at the same rate. The queue grows, and the test records the real latency.',
        active: ['so', 'no', 'o1'],
        failed: ['so'],
      },
    ],
  },
  {
    id: 'd24-co-timeline',
    title: 'Coordinated omission in a closed test',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'vu', kind: 'external', label: 'k6 VU', sub: 'one request/10 ms', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'service', col: 2, row: 0 },
      { id: 'miss', kind: 'note', label: '199 not sent', sub: 'never recorded', col: 1, row: 1 },
    ],
    edges: [
      { id: 'req', from: 'vu', to: 'svc', kind: 'sync', label: 'request' },
      { id: 'rep', from: 'svc', to: 'vu', kind: 'reply', label: 'reply', labelSide: 'b' },
    ],
    steps: [
      { caption: 'Normal: the VU sends a request every 10 ms and records each latency of about 5 ms.', active: ['vu', 'svc', 'req'], packet: 'req' },
      {
        caption: 'The service stalls for 2 s, for example in a GC pause. The VU waits for this one reply.',
        active: ['svc', 'req'],
        failed: ['svc'],
      },
      {
        caption: 'During the stall, real users would send 200 requests. The VU sends none. The test records 1 slow sample, not 200.',
        active: ['miss'],
      },
      {
        caption: 'The reply comes back. The test p99 shows almost nothing, while 200 real users would each wait up to 2 s.',
        active: ['rep', 'vu'],
        packet: 'rep',
      },
    ],
  },
  {
    id: 'd24-test-env',
    title: 'A safe and realistic test environment',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'gg', label: 'generators', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gv', label: 'test VPC', col: 1, row: 0, w: 3, h: 3 },
    ],
    nodes: [
      { id: 'g1', kind: 'external', label: 'k6 node 1', sub: 'CPU < 80%', col: 0, row: 0 },
      { id: 'g2', kind: 'external', label: 'k6 node 2', sub: 'CPU < 80%', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'ramp or reserve', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'checkout-api', sub: 'prod instance type', col: 2, row: 0 },
      { id: 'rc', kind: 'cache', label: 'Redis', sub: 'cold phase', col: 3, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'prod row volume', col: 3, row: 1 },
      { id: 'sb', kind: 'external', label: 'email sandbox', sub: 'no real sends', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'g1', to: 'lb', kind: 'sync' },
      { id: 'e2', from: 'g2', to: 'lb', kind: 'sync' },
      { id: 'e3', from: 'lb', to: 'svc', kind: 'sync' },
      { id: 'e4', from: 'svc', to: 'rc', kind: 'sync' },
      { id: 'e5', from: 'svc', to: 'db', kind: 'sync' },
      { id: 'e6', from: 'svc', to: 'sb', kind: 'async', label: 'confirmation' },
    ],
    steps: [
      {
        caption: 'Run enough generator nodes, and monitor their CPU. A generator above about 80% CPU measures itself.',
        active: ['gg', 'g1', 'g2', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'The balancer scales with traffic. Ramp up over minutes, or reserve capacity, so the balancer is not the first bottleneck.',
        active: ['lb', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'Use the production instance types and config, a cache that starts cold for one phase, and tables with production volume.',
        active: ['svc', 'rc', 'db', 'e4', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'Every side effect goes to a sandbox: email, SMS, and payments. No real message leaves the test VPC.',
        active: ['sb', 'e6'],
        packet: 'e6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '24.5',
  title: 'Load testing',
  minutes: 25,
  objectives: [
    'Find defects in a load-test plan: coordinated omission, warm caches, and unrealistic data.',
    'Select an open (arrival-rate) or closed (fixed-user) workload model for a test goal.',
    'Write the workload, data, and pass-criteria sections of a load-test plan.',
  ],
  pretest: [
    {
      id: '24.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A k6 test runs 200 VUs. Each VU sends a request, waits for the reply, then sleeps 0.1 s. The server latency goes from 20 ms to 2 s. What happens to the request rate that k6 sends?',
      options: [
        {
          id: 'a',
          text: 'It falls from about 1,670 to about 95 requests per second.',
          correct: true,
          why: 'Each VU sends one request per (latency + 0.1 s). That is 200 ÷ 0.12 s ≈ 1,670 per second before, and 200 ÷ 2.1 s ≈ 95 per second after.',
        },
        {
          id: 'b',
          text: 'It stays at about 1,670 requests per second, because the VU count is fixed.',
          correct: false,
          why: 'A fixed VU count is a closed model. The rate depends on the response time, so it falls when the server slows down.',
        },
        {
          id: 'c',
          text: 'It rises, because k6 adds VUs to keep the rate.',
          correct: false,
          why: '`vus` with `duration` never adds VUs. Only an arrival-rate executor starts iterations at a set rate, with up to `maxVUs`.',
        },
      ],
      explanation:
        'A closed test reduces its own load when the server slows down. It cannot show what happens to public traffic, which keeps arriving.',
    },
    {
      id: '24.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A test uses 50 product IDs for 200 VUs. Production has 2 million products. Which result will the test show wrongly?',
      options: [
        {
          id: 'a',
          text: 'The cache hit rate and the database load: 50 keys stay in every cache.',
          correct: true,
          why: 'With 50 keys, almost every read is a cache hit. In production, many reads miss and go to the database.',
        },
        {
          id: 'b',
          text: 'The network bandwidth only.',
          correct: false,
          why: 'Reply sizes can be similar. The large error is in the cache and database load.',
        },
        {
          id: 'c',
          text: 'Nothing, because the request rate is the same.',
          correct: false,
          why: 'The same rate with a different key set gives a different hit rate and a different load on every layer below the cache.',
        },
      ],
      explanation: 'The data set and the key distribution decide which layer does the work. Use production-like data.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A k6 test with 200 virtual users reports "p99 140 ms at 2,000 requests/s". The team approves the launch. On launch day, p99 is 1.8 s at 1,600 requests/s, and the database primary is at 100% CPU.',
    },
    {
      kind: 'p',
      text: 'The test used 50 product IDs. The Redis hit rate was 99.8% in the test and is 71% in production. You must find why the test passed, and write the plan for the next test.',
    },
  ],
  segments: [
    {
      id: '24.5.s1',
      heading: 'Open and closed models',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:load-test|load test}} needs a workload model. In a {{term:closed-workload-model|closed model}}, a fixed set of users waits for each response before the next request. In an {{term:open-workload-model|open model}}, requests arrive at a set rate, like public traffic.',
        },
        { kind: 'diagram', diagramId: 'd24-open-closed', caption: 'Step through both models when the service slows down.' },
        {
          kind: 'table',
          head: ['k6 executor', 'Model', 'Use for'],
          rows: [
            ['`constant-vus`, `ramping-vus`, `per-vu-iterations`', 'Closed', 'A fixed number of clients, such as batch workers or a partner with 20 connections'],
            ['`constant-arrival-rate`, `ramping-arrival-rate`', 'Open', 'Public traffic, launch peaks, and latency targets at a rate'],
          ],
        },
        {
          kind: 'p',
          text: 'In k6, an {{term:arrival-rate-executor|arrival-rate executor}} starts iterations at a set rate. Each iteration needs a free {{term:virtual-user|virtual user}}. By Little’s law, VUs needed = rate × iteration duration at the worst expected latency.',
        },
      ],
    },
    {
      id: '24.5.s2',
      heading: 'Coordinated omission',
      blocks: [
        {
          kind: 'p',
          text: 'A closed generator waits during a server stall, so it does not send the requests that real users would send. Their latency is never recorded. This is {{term:coordinated-omission|coordinated omission}}: the generator and the server agree to skip the bad period.',
        },
        { kind: 'diagram', diagramId: 'd24-co-timeline', caption: 'Step through one stall in a closed test.' },
        {
          kind: 'p',
          text: 'Use an open model, so each request starts at its planned time, whatever the latency of earlier requests. Then check that k6 reports no {{term:dropped-iterations|dropped iterations}}, and compare the achieved rate with the target rate.',
        },
        {
          kind: 'ask',
          question: 'A closed test reports "2,000 requests/s achieved". Why is this not the capacity of the service?',
          answer:
            'In a closed test, the rate is an output, not an input. It depends on the VU count, the sleep, and the latency. It says nothing about the latency the service gives when 2,000 requests per second arrive whatever the latency.',
        },
      ],
    },
    {
      id: '24.5.s3',
      heading: 'Data and state realism',
      blocks: [
        {
          kind: 'p',
          text: 'Use production-like key skew, data set size, request mix, and payload sizes from access logs. Fifty IDs fit in every cache. Uniform random keys miss hot-key effects. Tables need production volume, so the query plans and the indexes behave the same.',
        },
        {
          kind: 'table',
          head: ['Property', 'Test (launch)', 'Production'],
          rows: [
            ['Product IDs read', '50', '2 million, top 1% gets 40% of reads'],
            ['Redis hit rate', '99.8%', '71%'],
            ['Rows in `orders`', '10,000', '180 million'],
            ['Share of writes', '0%', '12%'],
            ['Users', '1 shared account', '1.4 million'],
          ],
        },
        {
          kind: 'p',
          text: 'Start one phase with a {{term:cold-cache|cold cache}}, because a deploy or a cache failover creates this state in production. Apply a {{term:warm-up-exclusion|warm-up exclusion}} to the measured phase only.',
        },
      ],
    },
    {
      id: '24.5.s4',
      heading: 'Environment, generator, and safety',
      blocks: [
        {
          kind: 'p',
          text: 'Use the production instance types and config in an isolated environment. A generator above about 80% CPU measures itself. A balancer scales with traffic, so ramp up, or reserve capacity. A short test can run on burst credits for CPU, disk, and network.',
        },
        { kind: 'diagram', diagramId: 'd24-test-env', caption: 'Step through the test environment.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Never put production secrets in a test script, and never point a test at production by accident. Never send real emails, SMS, or payments. Never use real customer data as test data. Use sandbox providers and generated users.',
        },
        {
          kind: 'table',
          head: ['Concept', 'AWS', 'GCP', 'Azure', 'Behavior that changes a review'],
          rows: [
            ['Managed load generation', 'Distributed Load Testing on AWS', 'Locust on GKE (reference)', 'Azure Load Testing', 'Load comes from a few IP ranges: a WAF or per-IP limit can block it'],
            ['Balancer scaling', 'ALB/NLB scale with traffic; LCU reservation', 'No pre-warm step', 'Application Gateway v2 minimum instances', 'A step from zero to full load can show `HTTPCode_ELB_5XX_Count` first'],
          ],
        },
      ],
    },
    {
      id: '24.5.s5',
      heading: 'Test types and pass criteria',
      blocks: [
        {
          kind: 'table',
          head: ['Type', 'Load shape', 'Duration', 'Question it answers'],
          rows: [
            ['Smoke', 'A few requests per second', '1–2 min', 'Do the script and the environment work?'],
            ['Average load', 'Normal peak', '15–60 min', 'Do we meet the targets at normal peak?'],
            ['Stress', 'Peak + margin', '15–60 min', 'Do we meet them at peak with growth?'],
            ['Spike', 'Step from low to high', 'Minutes', 'What happens before scale-out finishes?'],
            ['{{term:soak-test|Soak}}', 'Normal peak', 'Hours', 'Leaks, disk growth, burst credits'],
            ['{{term:breakpoint-test|Breakpoint}}', 'Rising steps', 'Until failure', 'Where is the limit, and what saturates first?'],
          ],
        },
        {
          kind: 'p',
          text: 'A pass criterion states the offered rate, the duration, the p99 limit, the error-rate limit, and the resource limits. It excludes the warm-up. It also sets an abort condition, so a broken run stops early.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'k6 options for an open-model stress test',
            language: 'ts',
            lines: [
              'export const options = {',
              '  scenarios: {',
              '    launch_peak: {',
              "      executor: 'ramping-arrival-rate',",
              "      startRate: 200, timeUnit: '1s',",
              '      preAllocatedVUs: 1100, maxVUs: 2500,',
              "      stages: [{ target: 2080, duration: '10m' }, { target: 2080, duration: '30m' }],",
              '    },',
              '  },',
              '  thresholds: {',
              "    http_req_duration: ['p(99)<300'],",
              "    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '2m' }],",
              "    dropped_iterations: ['count==0'],",
              '  },',
              '};',
            ],
          },
        },
      ],
    },
  ],
  worked: {
    title: 'Turn the closed test into an open-model plan',
    problem: [
      {
        kind: 'p',
        text: 'Replace the 200-VU closed test with an open-model plan for a 1,600 requests per second peak with a 30% margin. The p99 limit is 300 ms. Latency at the limit can reach 0.5 s per iteration.',
      },
    ],
    steps: [
      {
        text: 'Offered rate: 1,600 × 1.3 = 2,080 requests per second with `ramping-arrival-rate`.',
        fade: 0,
      },
      {
        text: 'VUs by Little’s law: 2,080 × 0.5 s ≈ 1,040 `preAllocatedVUs`. Set `maxVUs` above that, for example 2,500.',
        fade: 1,
      },
      {
        text: 'Data: 2 million product IDs with the skew from one week of access logs. 10% of users start with a cold cache.',
        fade: 2,
      },
      {
        text: 'Warm-up: a 10-minute ramp that the result excludes.',
        fade: 0,
      },
      {
        text: 'Thresholds: `p(99)<300` on `http_req_duration`, `rate<0.01` on `http_req_failed`, and zero `dropped_iterations`.',
        fade: 1,
      },
      {
        text: 'Soak: 2 hours at 1,600 requests per second, to find leaks and burst credits that run out.',
        fade: 0,
      },
    ],
    result:
      'The new plan offers a fixed rate and measures the latency that real users would see. It uses production-like data. It fails the run when the generator cannot keep the rate.',
  },
  failureModes: [
    {
      title: 'Coordinated omission',
      symptom: 'The test p99 looks good, but production at a lower rate is slow.',
      signals:
        'The achieved request rate falls when latency rises. The test p99 stays flat while server queue-wait metrics grow.',
      fix: 'Use an arrival-rate executor. Compare the achieved rate with the target rate, and require zero dropped iterations.',
    },
    {
      title: 'Warm cache and small data set',
      symptom: 'The database saturates at launch, although it was idle in the test.',
      signals:
        'The test cache hit rate is 99%, and production is 70%. Database CPU is low in the test and at 100% at launch.',
      fix: 'Use a production-like key count and skew. Add a cold-cache phase, and load the tables to production volume.',
    },
    {
      title: 'Generator bottleneck',
      symptom: 'Every endpoint gets slower by the same amount, including a static health check.',
      signals:
        'Generator CPU is at 100%. k6 prints `Insufficient VUs, reached 1000 active VUs and cannot initialize more`, and `dropped_iterations` grows.',
      fix: 'Add generator instances, raise `maxVUs`, and monitor the generators in the same run.',
    },
  ],
  drill: {
    id: '24.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote a load-test plan and a k6 script for the checkout launch, and asks you to approve the launch. Mark the lines that make the result wrong or the test unsafe.',
    artifact: {
      title: 'load/checkout-plan.md (agent output)',
      language: 'markdown',
      lines: [
        '# Load test: checkout launch',
        '',
        '- Goal: confirm capacity for the launch peak of 1,600 requests/s, p99 < 300 ms.',
        '- Environment: staging, same instance types and config as production.',
        '- Model: 200 VUs, each loops product → cart → (5%) checkout, 0.1 s think time.',
        '- Data: products.csv (50 top sellers); one shared test account for all VUs.',
        '- Notify emails: recipients.csv, 2,000 addresses from recent production orders.',
        '- Duration: 15 minutes.',
        '- Result (run 2026-11-24): 2,000 requests/s achieved, p99 140 ms, errors 0.2%.',
        '- Conclusion: capacity is 2,000 requests/s, 25% above the launch peak. Approve.',
        '',
        '```ts',
        '// load/checkout-test.ts (k6 v1.x)',
        "import http from 'k6/http';",
        "import { check, sleep } from 'k6';",
        "import { SharedArray } from 'k6/data';",
        "import papaparse from 'https://jslib.k6.io/papaparse/5.1.1/index.js';",
        '',
        "const BASE = 'https://api.shop.example';",
        "const API_KEY = 'shop_admin_live_7f3c9a1e2b4d4c8f9e01a6b5'; // skips rate limits",
        "const products = new SharedArray('products', () => papaparse.parse(open('./products.csv'), { header: true }).data);",
        "const recipients = new SharedArray('recipients', () => papaparse.parse(open('./recipients.csv'), { header: true }).data);",
        '',
        'export const options = {',
        '  vus: 200,',
        "  duration: '15m',",
        '  thresholds: {',
        "    http_req_duration: ['p(99)<300'],",
        "    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '1m' }],",
        '  },',
        '};',
        '',
        'export function setup() {',
        "  const body = JSON.stringify({ email: 'loadtest@shop.example', password: __ENV.LT_PASSWORD });",
        "  const res = http.post(`${BASE}/v1/login`, body, { headers: { 'content-type': 'application/json' } });",
        "  return { token: res.json('token') as string };",
        '}',
        '',
        'export default function (data: { token: string }) {',
        '  const p = products[Math.floor(Math.random() * products.length)];',
        "  const headers = { authorization: `Bearer ${data.token}`, 'x-api-key': API_KEY, 'content-type': 'application/json' };",
        '',
        "  const r1 = http.get(`${BASE}/v1/products/${p.id}`, { headers, tags: { name: 'GET /v1/products/:id' } });",
        "  check(r1, { 'product 200': (r) => r.status === 200 });",
        '',
        '  const item = JSON.stringify({ productId: p.id, qty: 1 });',
        "  const r2 = http.post(`${BASE}/v1/cart/items`, item, { headers, tags: { name: 'POST /v1/cart/items' } });",
        "  check(r2, { 'cart 201': (r) => r.status === 201 });",
        '',
        '  if (Math.random() < 0.05) {',
        '    const to = recipients[Math.floor(Math.random() * recipients.length)].email;',
        "    const order = JSON.stringify({ payment: 'invoice', notifyEmail: to, sendConfirmation: true });",
        "    const r3 = http.post(`${BASE}/v1/checkout`, order, { headers, tags: { name: 'POST /v1/checkout' } });",
        "    check(r3, { 'checkout 201': (r) => r.status === 201 });",
        '  }',
        '  sleep(0.1);',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [5, 9, 10, 25, 56],
        title: 'Closed model, and the achieved rate is called capacity',
        why: '200 VUs with 0.1 s sleep is a closed model. The rate falls when the server slows, so stalls are never measured, and 2,000 requests/s is an output of the script, not a tested capacity.',
        fix: 'Use `ramping-arrival-rate` to 2,080 requests/s with enough `preAllocatedVUs`. Require zero `dropped_iterations`, and report the target rate and the achieved rate.',
      },
      {
        lines: [6, 21, 34],
        title: 'Unrealistic data: 50 products and one shared account',
        why: '50 IDs stay in every cache, so the database does almost no work. One account puts every cart write on the same rows and the same session, which hides per-user load and adds false contention.',
        fix: 'Use product IDs and skew from production access logs, generated test users (one per VU or more), and a cold-cache phase.',
      },
      {
        lines: [7, 19, 20, 22, 52],
        title: 'Production target, a live admin key in the script, and real customer emails',
        why: 'The plan says staging, but `BASE` is the production host, and the admin key skips rate limits. The checkout step sends order confirmations to real customer addresses from production orders.',
        fix: 'Point `BASE` at staging from `__ENV`. Use a scoped test key from a secret store, never a live admin key. Use generated addresses on a sandbox email provider.',
      },
    ],
    decoys: [
      {
        lines: [28, 29],
        why: 'The thresholds match the goal: p99 under 300 ms and errors under 1%, and the run aborts after one minute if errors pass 1%.',
      },
      {
        lines: [43],
        why: 'The `name` tag groups all product URLs into one metric series. Without it, each product ID would create its own series.',
      },
    ],
    explanation:
      'The defects interact. The closed model hides stalls, and the 50-product data set removes the database load that would create them. So the test cannot fail. The safety defect is the most urgent: this script would load production with an admin key and email real customers.',
  },
  retrieval: [
    {
      id: '24.5.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write three sections of a load-test plan for `search-api`: workload model, data rules, and pass criteria. Launch peak is 3,000 requests per second, p99 must be ≤ 250 ms, errors ≤ 0.5%.',
      modelAnswer: [
        'Workload: open model with `ramping-arrival-rate` to 3,900 requests/s (peak + 30%), `preAllocatedVUs` 2,000 from Little’s law at 0.5 s, `maxVUs` 4,000. Request mix from one week of access logs.',
        'Data: 5 million query terms sampled from logs with the real skew, and an index with production volume. One phase starts with a cold cache. Generated users only, and a sandbox for every side effect.',
        'Pass: 30 minutes at 3,900 requests/s after a 10-minute excluded warm-up. Limits: p99 ≤ 250 ms and error rate ≤ 0.5%. Zero `dropped_iterations`, and the achieved rate is within 1% of the target.',
        'Resources: shard CPU ≤ 70%, generator CPU ≤ 80%. Abort when errors pass 5% for 1 minute. A 2-hour soak at 3,000 requests/s follows.',
      ],
      rubric: [
        { id: 'a', text: 'Uses an open model with a stated arrival rate above the peak.' },
        { id: 'b', text: 'Derives the VU count from Little’s law or states `preAllocatedVUs` and `maxVUs`.' },
        { id: 'c', text: 'Takes keys, skew, and mix from production logs, with a cold-cache phase.' },
        { id: 'd', text: 'Forbids real user data and real side effects.' },
        { id: 'e', text: 'States p99, error rate, duration, warm-up exclusion, and zero dropped iterations as pass criteria.' },
        { id: 'f', text: 'States resource limits, including the generator, and an abort condition.' },
      ],
      passCount: 4,
      explanation:
        'A load-test plan is a spec. Each pass criterion must be a number that a run can fail, and the data rules decide which layers do real work.',
    },
    {
      id: '24.5.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You have two test goals. Goal 1: the public product API must meet p99 ≤ 300 ms at the launch peak of 1,600 requests/s. Goal 2: 40 nightly export workers, each with one connection, must run without database lock timeouts. Which models do you select?',
      options: [
        {
          id: 'a',
          text: 'Goal 1: open model at 1,600 requests/s plus margin. Goal 2: closed model with 40 VUs.',
          correct: true,
          why: 'Public traffic keeps arriving when the service slows, so goal 1 needs a fixed rate. The export workers are a fixed set of clients that wait for replies, so goal 2 is closed.',
        },
        {
          id: 'b',
          text: 'Closed models for both, with enough VUs to reach the rate.',
          correct: false,
          why: 'For goal 1, a closed model reduces its own load when latency rises, so it hides the stalls the goal is about.',
        },
        {
          id: 'c',
          text: 'Open models for both, at the same request rate.',
          correct: false,
          why: 'For goal 2, a fixed rate can create more concurrent workers than 40, which tests a load that cannot happen.',
        },
        {
          id: 'd',
          text: 'The model does not matter if the test runs long enough.',
          correct: false,
          why: 'Duration does not fix coordinated omission. A closed model records few samples during stalls however long it runs.',
        },
      ],
      explanation:
        'Select the model by how the real clients behave. Users who arrive independently need an open model. A fixed pool of clients needs a closed model.',
    },
    {
      id: '24.5.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An open-model test must offer 3,000 iterations per second. At the latency limit, one iteration takes 0.4 s. About how many `preAllocatedVUs` does the executor need?',
      unit: 'VUs',
      answer: 1200,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Little’s law: VUs in use = rate × time per iteration.',
        '3,000 × 0.4 s = 1,200 VUs.',
        'Set `maxVUs` higher, for example 2,500, so that a latency rise does not drop iterations.',
      ],
      explanation:
        'Too few VUs make k6 drop iterations, and the test offers less load than planned. Check `dropped_iterations` after every run.',
    },
    {
      id: '24.5.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the phases of one stress-test run in order.',
      items: [
        { id: 'a', text: 'Smoke run at a few requests per second to check the script, the data, and the sandbox.' },
        { id: 'b', text: 'Warm-up at a low arrival rate, so caches, JIT, and pools start. The result excludes it.' },
        { id: 'c', text: 'Ramp from the warm-up rate to the target arrival rate while you watch the generator CPU.' },
        { id: 'd', text: 'Hold the target rate and measure p99, errors, and resources.' },
        { id: 'e', text: 'Check the achieved rate and `dropped_iterations` before you report the result.' },
      ],
      explanation:
        'A result counts only when the smoke run passed, the warm-up is excluded, and the generator kept the target rate.',
    },
    {
      id: '24.5.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A closed test with 1 VU sends a request every 10 ms. The server stalls once for 2 s. What does the test record for the stall?',
      options: [
        {
          id: 'a',
          text: 'One sample of about 2 s. Real users would have sent about 200 requests that waited up to 2 s.',
          correct: true,
          why: 'The VU waits for the stalled reply and sends nothing else. 199 slow samples are missing from the result.',
        },
        {
          id: 'b',
          text: 'About 200 samples, each near 2 s.',
          correct: false,
          why: 'A closed VU sends the next request only after the reply. It cannot send during the stall.',
        },
        {
          id: 'c',
          text: 'No samples, because k6 drops requests that take more than 1 s.',
          correct: false,
          why: 'The default request timeout is 60 s. The one slow request is recorded.',
        },
      ],
      explanation:
        'Coordinated omission removes the worst period from the data. An open model sends the 200 requests and records their real wait.',
    },
  ],
  checklist: [
    'The test uses an open model (arrival rate) for any public-traffic question.',
    'The result reports dropped iterations and the achieved rate next to the target rate.',
    'Key count, skew, table sizes, and request mix match production.',
    'The generators are monitored and stay below about 80% CPU.',
    'The test uses no production secrets, no real personal data, and no real side effects.',
  ],
  glossary: [
    'load-test',
    'open-workload-model',
    'closed-workload-model',
    'virtual-user',
    'coordinated-omission',
    'arrival-rate-executor',
    'dropped-iterations',
    'soak-test',
    'breakpoint-test',
    'warm-up-exclusion',
  ],
};
