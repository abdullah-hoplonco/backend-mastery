import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'retry-amplification',
    term: 'Retry amplification',
    definition:
      'The growth of load on a dependency when several layers retry the same failure. With n layers of k attempts each, the bottom layer gets up to k^n attempts per original request.',
  },
  {
    id: 'retry-layer',
    term: 'Retry layer',
    definition:
      'Any place in a call chain that can repeat a call. Examples: service code, an HTTP client interceptor, an SDK, a proxy, the edge, a queue, a job runner, or the user.',
  },
  {
    id: 'hidden-retry',
    term: 'Hidden retry',
    definition:
      'A retry layer that is not visible in the service code, such as SDK defaults, sidecar proxy retries, edge origin retries, or queue redelivery.',
    aws: 'SDK standard mode (3 attempts); CloudFront origin connection attempts (default 3); Lambda async retries (default 2)',
    gcp: 'Cloud Client Libraries retry settings; Pub/Sub redelivery',
    azure: 'Azure SDK retry policy (3 retries by default); Service Bus max delivery count',
  },
  {
    id: 'single-layer-retry',
    term: 'Single-layer retry rule',
    definition:
      'Only the layer directly above the failing dependency retries a given error class. All other layers make 1 attempt for it and do not retry the error that the retrying layer returns.',
  },
  {
    id: 'timeout-triggered-duplicate',
    term: 'Timeout-triggered duplicate',
    definition:
      'A retry that starts because the per-attempt timeout ended while the first attempt still runs. The dependency then does the same work two or more times.',
  },
  {
    id: 'synchronized-retries',
    term: 'Synchronized retries',
    definition:
      'Retries from many clients that start at the same moments, because the clients failed together and use the same fixed backoff. They show as load spikes at 1 s, 2 s, and 4 s.',
  },
  {
    id: 'work-amplification',
    term: 'Work amplification',
    definition:
      'The ratio of work that a dependency does to the work that the original requests need. Retries, duplicates, and fan-out all increase it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-3-retry-tree',
    title: 'Three retry layers multiply the load',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'mob', kind: 'client', label: 'mobile clients', sub: '2,000/s', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'API', sub: '3 attempts', col: 1, row: 0 },
      { id: 'prof', kind: 'service', label: 'profile handler', sub: '3 attempts', col: 2, row: 0 },
      { id: 'sdk', kind: 'process', label: 'DynamoDB SDK', sub: '3 attempts', col: 2, row: 1 },
      { id: 'ddb', kind: 'datastore', label: 'DynamoDB', sub: 'throttled', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'mob', to: 'api', kind: 'sync', label: '×1' },
      { id: 'e1', from: 'api', to: 'prof', kind: 'sync', label: '×3' },
      { id: 'e2', from: 'prof', to: 'sdk', kind: 'sync', label: '×9' },
      { id: 'e3', from: 'sdk', to: 'ddb', kind: 'sync', label: '×27' },
    ],
    groups: [{ id: 'g', label: 'profile process', col: 2, row: 0, w: 1, h: 2 }],
    steps: [
      {
        caption: 'Normal state: each layer makes one attempt. DynamoDB gets one read per mobile request.',
        active: ['mob', 'api', 'prof', 'sdk', 'ddb', 'e0', 'e1', 'e2', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'DynamoDB throttles. The SDK makes 3 attempts for each call from the handler before it gives up.',
        active: ['sdk', 'ddb', 'e3'],
        failed: ['ddb'],
        packet: 'e3',
      },
      {
        caption: 'The handler sees the error and calls the SDK again, 3 times. That is 9 attempts at DynamoDB for each call from the API.',
        active: ['prof', 'sdk', 'e2', 'e3'],
        failed: ['ddb'],
        packet: 'e2',
      },
      {
        caption: 'The API also makes 3 attempts. Each mobile request now causes up to 27 reads at the throttled table.',
        active: ['api', 'prof', 'e1', 'e2', 'e3', 'ddb'],
        failed: ['ddb'],
        packet: 'e1',
      },
    ],
  },
  {
    id: 'd18-3-storm-loop',
    title: 'The feedback loop of timeout-triggered retries',
    cols: 2,
    rows: 2,
    nodes: [
      { id: 'n1', kind: 'note', label: 'dependency slow', sub: 'p99 above timeout', col: 0, row: 0 },
      { id: 'n2', kind: 'note', label: 'attempts time out', sub: 'work still runs', col: 1, row: 0 },
      { id: 'n3', kind: 'note', label: 'retries add load', sub: 'same work again', col: 1, row: 1 },
      { id: 'n4', kind: 'note', label: 'queue grows', sub: 'more wait time', col: 0, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'n1', to: 'n2', kind: 'async' },
      { id: 'l2', from: 'n2', to: 'n3', kind: 'async' },
      { id: 'l3', from: 'n3', to: 'n4', kind: 'async' },
      { id: 'l4', from: 'n4', to: 'n1', kind: 'async' },
    ],
    steps: [
      {
        caption: 'A trigger makes the dependency slow: a hot key, a slow query, or a deploy.',
        active: ['n1'],
      },
      {
        caption: 'More attempts reach the per-attempt timeout. The caller gives up, but the dependency still does the work.',
        active: ['n1', 'n2', 'l1'],
        packet: 'l1',
      },
      {
        caption: 'The caller retries. The dependency now does the same work two or three times.',
        active: ['n2', 'n3', 'l2'],
        packet: 'l2',
      },
      {
        caption: 'The extra work fills its queue, so more requests wait longer. The loop closes, and it can continue after the trigger ends (26.7).',
        active: ['n3', 'n4', 'n1', 'l3', 'l4'],
        failed: ['n1'],
        packet: 'l4',
      },
    ],
  },
  {
    id: 'd18-3-single-layer',
    title: 'Retry at one layer only',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'mob', kind: 'client', label: 'mobile clients', sub: '2,000/s', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'API', sub: '1 attempt', col: 1, row: 0 },
      { id: 'prof', kind: 'service', label: 'profile handler', sub: '1 attempt', col: 2, row: 0 },
      { id: 'sdk', kind: 'process', label: 'DynamoDB SDK', sub: '3 attempts', col: 2, row: 1 },
      { id: 'ddb', kind: 'datastore', label: 'DynamoDB', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'mob', to: 'api', kind: 'sync', label: '×1' },
      { id: 'e1', from: 'api', to: 'prof', kind: 'sync', label: '×1' },
      { id: 'e2', from: 'prof', to: 'sdk', kind: 'sync', label: '×1' },
      { id: 'e3', from: 'sdk', to: 'ddb', kind: 'sync', label: '×3' },
      { id: 'r1', from: 'prof', to: 'api', kind: 'reply', label: '503 no-retry', labelSide: 'b' },
    ],
    groups: [{ id: 'g', label: 'profile process', col: 2, row: 0, w: 1, h: 2 }],
    steps: [
      {
        caption: 'Only the SDK retries a throttle, because it sits directly above DynamoDB and knows the error type.',
        active: ['sdk', 'ddb', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'When the SDK gives up, the handler returns 503 with a problem type that says "do not retry".',
        active: ['prof', 'api', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The API makes 1 attempt for this error. The worst case at DynamoDB is now 3 reads per mobile request, not 27.',
        active: ['mob', 'api', 'prof', 'sdk', 'ddb', 'e0', 'e1', 'e2', 'e3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.3',
  title: 'Retry amplification across layers',
  minutes: 23,
  objectives: [
    'Calculate retry amplification in a three-layer call chain, and find a retry-storm defect.',
    'Find the hidden retry layers in a call chain: SDK, proxy or edge, queue redelivery, and the client.',
    'Predict the request rate at the lowest dependency during an outage, from the attempts at each layer.',
  ],
  pretest: [
    {
      id: '18.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Three layers each make up to 3 attempts. The lowest dependency rejects every call. How many attempts reach it for one original request?',
      options: [
        {
          id: 'a',
          text: '27',
          correct: true,
          why: 'Each attempt of a layer triggers the full attempt count of the layer below it: 3 × 3 × 3 = 27.',
        },
        {
          id: 'b',
          text: '9',
          correct: false,
          why: 'This adds the attempts (3 + 3 + 3) instead of multiplying them. Each upper attempt repeats all lower attempts.',
        },
        {
          id: 'c',
          text: '3',
          correct: false,
          why: 'This counts only the lowest layer. The two layers above repeat it.',
        },
        {
          id: 'd',
          text: '6',
          correct: false,
          why: 'This counts only the retries of the two lowest layers. The attempts multiply across all layers.',
        },
      ],
      explanation: 'Retry layers multiply, they do not add. The worst case is the product of the attempt counts.',
    },
    {
      id: '18.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A team adds exponential backoff with full jitter to every retry layer. What does it change during a full outage of the dependency?',
      options: [
        {
          id: 'a',
          text: 'It spreads the attempts over time. The total number of attempts stays the same.',
          correct: true,
          why: 'Backoff and jitter decide when an attempt starts, not if it starts. The multiplier comes from the attempt counts.',
        },
        {
          id: 'b',
          text: 'It removes the amplification, because clients wait between attempts.',
          correct: false,
          why: 'Every planned attempt still happens, only later. The dependency gets the same total work.',
        },
        {
          id: 'c',
          text: 'It doubles the number of attempts.',
          correct: false,
          why: 'Backoff does not add attempts. It only adds waits between them.',
        },
        {
          id: 'd',
          text: 'Nothing: jitter only matters for logging.',
          correct: false,
          why: 'Jitter stops clients from retrying at the same moments. It removes spikes, but not the total.',
        },
      ],
      explanation: 'To decrease the total, decrease the attempts: retry at one layer, and add a retry budget (18.4).',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Mobile clients call the API at 2,000 requests per second. Each request reads one profile item from DynamoDB. The API makes 3 attempts to the profile service, the profile handler makes 3 attempts, and the DynamoDB SDK client makes 3 attempts.',
    },
    {
      kind: 'p',
      text: 'A viral profile makes one partition reach its limit of 3,000 read units per second, and DynamoDB throttles. Read requests to the table go from 2,000 to 41,000 per second. The profile service pool fills, and its other endpoints fail too.',
    },
  ],
  segments: [
    {
      id: '18.3.s1',
      heading: 'The multiplier',
      blocks: [
        {
          kind: 'p',
          text: 'Each layer with k attempts multiplies the load on the layer below when the call fails. With n layers, the bottom gets up to k^n attempts: 3 × 3 × 3 = 27. This is {{term:retry-amplification}}.',
        },
        { kind: 'diagram', diagramId: 'd18-3-retry-tree', caption: 'Step through the layers from the bottom up.' },
        {
          kind: 'p',
          text: 'With a failure rate p for each attempt, one layer sends (1 − p^k) / (1 − p) attempts on average. At p = 0.5 and k = 3, that is 1.75 attempts. At p = 1, it is k. {{term:exponential-backoff|Backoff}} spreads the attempts in time, but it does not decrease their count.',
        },
        {
          kind: 'ask',
          question: 'The scenario shows 41,000 reads per second, not 54,000. Why is the real number below the worst case?',
          answer:
            'Not every attempt fails. Some reads hit other partitions that are not throttled, and some retries succeed. The worst case assumes that every attempt fails, so it is the upper limit for capacity planning.',
        },
      ],
    },
    {
      id: '18.3.s2',
      heading: 'Hidden layers',
      blocks: [
        {
          kind: 'p',
          text: 'Many {{term:retry-layer|retry layers}} are not in the service code. A {{term:hidden-retry}} comes from a default value, a platform setting, or another team. Count each one in the multiplier.',
        },
        {
          kind: 'table',
          head: ['Layer', 'Default attempts', 'Where it is set', 'Owner'],
          rows: [
            ['AWS SDK for JavaScript v3', '3 (`maxAttempts`), `standard` mode', 'Client constructor', 'Service team'],
            ['axios-retry', '`retries: 3` = 4 attempts', 'Interceptor config', 'Service team'],
            ['p-retry', '`retries: 10` = 11 attempts', 'Call site', 'Service team'],
            ['Istio sidecar', '2 retries on connect failure and 503', 'VirtualService', 'Platform team'],
            ['CloudFront origin', '3 connection attempts', 'Distribution origin', 'Edge team'],
            ['SQS redelivery', 'Until `maxReceiveCount`', 'Redrive policy', 'Queue owner'],
            ['Lambda asynchronous invoke', '2 retries = 3 attempts', 'Event invoke config', 'Function owner'],
            ['Users and mobile apps', 'A "retry" button, a pull to refresh', 'App code', 'App team'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Read the unit. Some libraries count "retries" and some count "attempts". `retries: 3` means 4 attempts, and `maxAttempts: 3` means 3 attempts.',
        },
      ],
    },
    {
      id: '18.3.s3',
      heading: 'Timeout-triggered duplicates',
      blocks: [
        {
          kind: 'p',
          text: 'A per-attempt timeout below the dependency p99 starts a retry while the first attempt still runs. This is a {{term:timeout-triggered-duplicate}}. The dependency does the same work twice, and the caller does not count it as a failure.',
        },
        { kind: 'diagram', diagramId: 'd18-3-storm-loop', caption: 'Step through the loop that turns a slowdown into a {{term:retry-storm}}.' },
        {
          kind: 'p',
          text: 'Under load, the loop feeds itself. The {{term:work-amplification}} grows while the useful work stays the same. A circuit breaker can stop the loop (26.3), and lesson 26.7 teaches the recovery when it continues after the trigger.',
        },
        {
          kind: 'ask',
          question: 'A non-idempotent call gets a timeout-triggered duplicate. What does the caller need so that the duplicate is safe?',
          answer:
            'An {{term:idempotency-key}} that is the same for all attempts of one logical operation. The dependency then returns the first result instead of doing the work again.',
        },
      ],
    },
    {
      id: '18.3.s4',
      heading: 'Retry at one layer',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:single-layer-retry|single-layer retry rule}}: retry at the layer directly above the failing dependency. That layer knows the error type and whether the call is idempotent. Set the other layers to 1 attempt for that error.',
        },
        { kind: 'diagram', diagramId: 'd18-3-single-layer', caption: 'The same chain with one retrying layer.' },
        {
          kind: 'list',
          items: [
            'When the retrying layer gives up, it returns an error that upper layers do not retry. Examples: 503 with a "do not retry" problem type, or a gRPC status that the callers do not retry.',
            'Each error class gets its own retrying layer. A throttle is retried by the SDK, and a connect failure can be retried by the proxy.',
            'Add {{term:retry-jitter|full jitter}} to the one remaining layer. It prevents {{term:synchronized-retries}} from clients that failed together.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Stacked retries turn a partial outage into a full outage. The extra attempts fill pools and queues in every layer, so endpoints that do not use the failing dependency also fail.',
        },
      ],
    },
  ],
  worked: {
    title: 'Calculate the attempt rate at DynamoDB, before and after the fix',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario: 2,000 mobile requests per second, and DynamoDB throttles the hot partition. The profile service also consumes `profile-updated` messages from SQS. Its handler throws on any error, and the queue has `maxReceiveCount = 5`.',
      },
    ],
    steps: [
      {
        text: 'List the layers on the read path and their attempts: API 3, profile handler 3, SDK 3.',
        fade: 0,
      },
      {
        text: 'Worst case, every attempt fails: multiplier 3 × 3 × 3 = 27.',
        fade: 1,
      },
      {
        text: 'Offered attempts: 2,000 × 27 = 54,000 reads per second, against a partition that accepts 3,000 read units per second.',
        fade: 1,
      },
      {
        text: 'Find the hidden layer: SQS delivers each failed message up to 5 times. Each delivery runs the handler with its 3 × 3 attempts, so up to 45 reads per message.',
        fade: 0,
      },
      {
        text: 'Apply the rule: API 1, profile handler 1, SDK 3. The worst case is 2,000 × 3 = 6,000 reads per second.',
        fade: 2,
      },
      {
        text: 'State what the fix does not do: the hot key still throttles. The key design must change, for example with a cache or write sharding (10.3).',
        fade: 0,
      },
    ],
    result:
      'The fix decreases the worst case from 54,000 to 6,000 attempts per second, a factor of 9. The throttle stays, but it no longer fills the profile pool and breaks the other endpoints.',
  },
  failureModes: [
    {
      title: 'Stacked retries',
      symptom: 'A partial fault of one dependency becomes a full outage of the services above it.',
      signals:
        'The request rate at the bottom dependency rises 10 to 30 times while the entry request rate is flat. Retry counters rise at more than one layer in the same minute.',
      fix: 'Retry at one layer per error class. Set the other layers to 1 attempt, and return a "do not retry" error when the retrying layer gives up.',
    },
    {
      title: 'Timeout-triggered duplicates',
      symptom: 'The dependency does more work than the callers request, even with no errors.',
      signals:
        'The dependency logs two or three copies of one request ID within one second. The caller p50 sits at the per-attempt timeout.',
      fix: 'Set the per-attempt timeout above the dependency p99.9. Send an idempotency key that is the same for all attempts.',
    },
    {
      title: 'Synchronized retries',
      symptom: 'Load arrives in waves after a short fault, and each wave causes new errors.',
      signals:
        'The request-rate graph shows spikes at 1 s, 2 s, and 4 s after the trigger. The backoff config has no random part.',
      fix: 'Use full jitter on the backoff (05.7): a random delay between 0 and the backoff value.',
    },
  ],
  drill: {
    id: '18.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent made the profile service "resilient to DynamoDB throttling". Review the change. Mark each line that multiplies load on a failing dependency.',
    artifact: {
      title: 'profile/clients.ts, profile/get-profile.ts, profile/consumer.ts',
      language: 'ts',
      lines: [
        '// profile/clients.ts',
        "import axios from 'axios';",
        "import axiosRetry from 'axios-retry';",
        "import { DynamoDBClient } from '@aws-sdk/client-dynamodb';",
        "import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';",
        '',
        'export const prefsApi = axios.create({ baseURL: process.env.PREFS_URL, timeout: 800 });',
        'axiosRetry(prefsApi, {',
        '  retries: 3,',
        '  retryDelay: (n) => Math.random() * Math.min(2000, 100 * 2 ** n), // full jitter, cap 2 s',
        '  retryCondition: axiosRetry.isNetworkOrIdempotentRequestError,',
        '});',
        '',
        'const ddb = new DynamoDBClient({',
        "  region: 'eu-west-1',",
        '  maxAttempts: 10, // DynamoDB throttles under load: keep trying',
        '});',
        'export const docs = DynamoDBDocumentClient.from(ddb);',
        '',
        '// profile/get-profile.ts (GET /profiles/:id; the API gives this route a 1 s deadline)',
        "import pRetry from 'p-retry';",
        "import { GetCommand } from '@aws-sdk/lib-dynamodb';",
        '',
        'export async function getProfile(id: string) {',
        "  const item = await docs.send(new GetCommand({ TableName: 'profiles', Key: { pk: `PROFILE#${id}` } }));",
        '  const prefs = await pRetry(() => prefsApi.get(`/v1/prefs/${id}`), { retries: 3 });',
        '  return { ...item.Item, prefs: prefs.data };',
        '}',
        '',
        '// profile/consumer.ts (Lambda, SQS queue profile-updated, redrive maxReceiveCount = 10)',
        "import type { SQSHandler } from 'aws-lambda';",
        '',
        'export const handler: SQSHandler = async (event) => {',
        '  for (const record of event.Records) {',
        '    try {',
        '      const msg = JSON.parse(record.body);',
        '      const profile = await getProfile(msg.profileId);',
        '      await searchIndex.upsert(profile);',
        '    } catch (err) {',
        "      logger.error({ err, messageId: record.messageId }, 'profile sync failed');",
        '      throw err; // SQS redelivers the message',
        '    }',
        '  }',
        '};',
      ],
    },
    defects: [
      {
        lines: [9, 26],
        title: 'Two in-process retry layers are stacked',
        why: '`pRetry` with `retries: 3` makes 4 attempts, and each one goes through axios-retry with 4 attempts. One call can make 16 attempts at the prefs service. The p-retry defaults also wait 1 s, 2 s, and 4 s with no jitter, past the 1 s route deadline.',
        fix: 'Keep one retry layer: remove `pRetry`, or set axios-retry to 0 retries. Fit the remaining attempts inside the route deadline.',
      },
      {
        lines: [16],
        title: 'Ten SDK attempts against a throttled table, under a 1 s deadline',
        why: 'Throttling retries in the SDK use a longer backoff base and a cap of 20 s, so 10 attempts can wait many seconds. The caller has left after 1 s, and each attempt hits the throttled partition again.',
        fix: 'Use the default 3 attempts or fewer on the request path, and fail fast with a "do not retry" error. Fix the hot key itself.',
      },
      {
        lines: [30, 41],
        title: 'The queue repeats the whole chain on any error',
        why: 'The handler throws on every error, including throttles and bad input. With `maxReceiveCount = 10`, each message runs the full chain up to 10 times: up to 10 × (SDK attempts + 16 prefs attempts).',
        fix: 'Classify errors. Send permanent errors to the DLQ at once, retry transient ones a few times, and lower `maxReceiveCount` to about 3. Use partial batch responses so that one failure does not repeat the batch.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: 'Exponential backoff with full jitter and a 2 s cap is the correct delay shape. The problem in this file is the number of layers, not the delay.',
      },
      {
        lines: [11],
        why: 'The default condition retries network errors, and it retries 5xx responses only for idempotent methods. A GET of preferences is idempotent.',
      },
    ],
    explanation:
      'Each layer looks reasonable alone. Together, one queue message can cause more than 100 calls to dependencies that are already failing. Count the attempts across all layers, including the SDK and the queue.',
  },
  retrieval: [
    {
      id: '18.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'The entry rate is 500 requests per second. The mobile app makes 2 attempts, the API 3, the order service 3, and the database SDK 3. The database rejects every call. Estimate the attempts per second at the database.',
      unit: 'attempts/s',
      answer: 27000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Multiply the attempts of all layers: 2 × 3 × 3 × 3 = 54.',
        'Multiply by the entry rate: 500 × 54 = 27,000 attempts per second.',
        'Compare it with the capacity of the database. A store that handles 2,000 calls per second gets more than 13 times its capacity.',
      ],
      explanation:
        'The user retry counts too. Any layer that repeats a call, including the app, multiplies the load on every layer below it.',
    },
    {
      id: '18.3.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the steps of a retry review for a call chain in order.',
      items: [
        { id: 'a', text: 'Draw the call chain from the user to the lowest dependency.' },
        { id: 'b', text: 'At each hop, find every retry layer: code, client interceptor, SDK, proxy, edge, queue, and user.' },
        { id: 'c', text: 'Calculate the worst-case multiplier as the product of the attempt counts.' },
        { id: 'd', text: 'Compare the worst-case attempt rate with the capacity of the lowest dependency.' },
        { id: 'e', text: 'Select one retrying layer for each error class, and set the others to 1 attempt.' },
        { id: 'f', text: 'Check that the retrying layer returns a "do not retry" error when it gives up.' },
      ],
      explanation:
        'You cannot fix a multiplier that you have not counted. The hidden layers are the step that reviews miss most often.',
    },
    {
      id: '18.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A client sets a per-attempt timeout of 200 ms with 3 attempts. The dependency has a p50 of 80 ms and a p99 of 350 ms, with no errors. What happens under normal load?',
      options: [
        {
          id: 'a',
          text: 'More than 1% of calls start a second attempt while the first still runs, so the dependency does that work twice.',
          correct: true,
          why: 'Every call slower than 200 ms times out, and that is more than 1% of calls. The first attempt is not cancelled on the server, so the retry adds a duplicate.',
        },
        {
          id: 'b',
          text: 'Nothing, because the dependency returns no errors.',
          correct: false,
          why: 'The timeout creates failures from the view of the caller. The dependency does not need to return an error.',
        },
        {
          id: 'c',
          text: 'The p99 of the caller falls to 200 ms.',
          correct: false,
          why: 'Calls that time out start a new attempt, which also takes time. The caller tail grows, it does not fall to the timeout.',
        },
        {
          id: 'd',
          text: 'The dependency cancels the first attempt when the second one arrives.',
          correct: false,
          why: 'The dependency sees two separate requests. Without an idempotency key, it cannot know that they are one operation.',
        },
      ],
      explanation:
        'A per-attempt timeout below the dependency p99 makes duplicates part of normal traffic. Under load, the duplicates make the dependency slower, which makes more duplicates.',
    },
    {
      id: '18.3.r4',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'A chain is API → order service → DynamoDB. Which layer should retry a DynamoDB `ProvisionedThroughputExceededException`?',
      options: [
        {
          id: 'a',
          text: 'The SDK client in the order service, because it sits directly above DynamoDB. The order service and the API make 1 attempt for this error.',
          correct: true,
          why: 'The SDK knows the error type and has backoff and a retry quota for throttles. One layer gives a bounded worst case.',
        },
        {
          id: 'b',
          text: 'The API, because it is closest to the user and sees the whole request.',
          correct: false,
          why: 'The API repeats the whole order call, including work that succeeded, and it multiplies the SDK attempts below it.',
        },
        {
          id: 'c',
          text: 'Every layer, with a smaller count each, such as 2 attempts.',
          correct: false,
          why: 'Small counts still multiply: 2 × 2 × 3 = 12. The rule is one layer per error class.',
        },
        {
          id: 'd',
          text: 'No layer, because a throttle must never be retried.',
          correct: false,
          why: 'A throttle is a retryable error. A few attempts with backoff often succeed. The risk is retries at several layers.',
        },
      ],
      explanation:
        'Retry where the error is understood and the cost of one attempt is smallest: directly above the dependency.',
    },
    {
      id: '18.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which of these are hidden retry layers that a code review of the service handler can miss? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The AWS SDK default of 3 attempts.',
          correct: true,
          why: 'The default applies when the client config does not set `maxAttempts`, so no line in the code shows it.',
        },
        {
          id: 'b',
          text: 'SQS redelivery up to `maxReceiveCount`.',
          correct: true,
          why: 'The redrive policy is in the queue config, often in another repository. Each redelivery runs the full handler again.',
        },
        {
          id: 'c',
          text: 'Istio sidecar retries on connect failures and 503.',
          correct: true,
          why: 'The mesh retries by default, outside the service code. It is a layer between two services.',
        },
        {
          id: 'd',
          text: 'A `for` loop with 3 attempts in the handler.',
          correct: false,
          why: 'This retry is visible in the handler code. It is a layer to count, but not a hidden one.',
        },
        {
          id: 'e',
          text: 'CloudFront origin connection attempts.',
          correct: true,
          why: 'The distribution tries to connect to the origin up to 3 times by default. It is set in the edge config.',
        },
      ],
      explanation: 'Look for retries in SDK defaults, queue settings, mesh config, and edge config, not only in the code.',
    },
  ],
  checklist: [
    'You can list every retry layer in the call chain, including SDK, proxy, edge, queue, and user.',
    'The design states the worst-case multiplier, and the lowest dependency survives that attempt rate.',
    'Exactly one layer retries each error class. The others make 1 attempt for it.',
    'The per-attempt timeout is above the dependency p99.9, so normal latency does not cause duplicates.',
    'The retrying layer returns a "do not retry" error when it gives up.',
  ],
  glossary: [
    'retry-amplification',
    'retry-layer',
    'hidden-retry',
    'single-layer-retry',
    'timeout-triggered-duplicate',
    'synchronized-retries',
    'work-amplification',
  ],
};
