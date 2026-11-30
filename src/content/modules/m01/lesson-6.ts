import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd01-memory-layout',
    title: 'Memory of one Node.js process',
    cols: 3,
    rows: 2,
    groups: [
      { id: 'ml-g-proc', label: 'Process address space', col: 0, row: 0, w: 3, h: 2 },
      { id: 'ml-g-heap', label: 'V8 heap', col: 1, row: 0, w: 2, h: 1 },
    ],
    nodes: [
      { id: 'ml-code', kind: 'datastore', label: 'Code + libraries', sub: 'shared, read-only', col: 0, row: 0 },
      { id: 'ml-young', kind: 'datastore', label: 'Young generation', sub: 'new objects', col: 1, row: 0 },
      { id: 'ml-old', kind: 'datastore', label: 'Old generation', sub: 'long-lived objects', col: 2, row: 0 },
      { id: 'ml-stack', kind: 'datastore', label: 'Thread stacks', sub: 'frames, about 1 MB', col: 0, row: 1 },
      { id: 'ml-off', kind: 'datastore', label: 'Off-heap memory', sub: 'Buffers, native', col: 1, row: 1 },
      { id: 'ml-note', kind: 'note', label: 'RSS = all pages', sub: 'in physical RAM', col: 2, row: 1 },
    ],
    edges: [
      { id: 'ml-e-ref', from: 'ml-stack', to: 'ml-young', kind: 'link', label: 'points to' },
      { id: 'ml-e-pro', from: 'ml-young', to: 'ml-old', kind: 'async', label: 'promote' },
    ],
  },
  {
    id: 'd01-gc-generations',
    title: 'Generational garbage collection',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'gc-alloc', kind: 'process', label: 'Handler code', sub: 'allocates objects', col: 0, row: 0 },
      { id: 'gc-young', kind: 'datastore', label: 'Young gen', sub: 'small, fast GC', col: 1, row: 0 },
      { id: 'gc-old', kind: 'datastore', label: 'Old gen', sub: 'large, slower GC', col: 2, row: 0 },
      { id: 'gc-free', kind: 'note', label: 'Freed', sub: 'unreachable', col: 1, row: 1 },
      { id: 'gc-roots', kind: 'note', label: 'GC roots', sub: 'globals, stacks', col: 2, row: 1 },
    ],
    edges: [
      { id: 'gc-e-a', from: 'gc-alloc', to: 'gc-young', kind: 'async', label: 'new object' },
      { id: 'gc-e-f', from: 'gc-young', to: 'gc-free', kind: 'async', label: 'scavenge' },
      { id: 'gc-e-p', from: 'gc-young', to: 'gc-old', kind: 'async', label: 'survives 2 GCs' },
      { id: 'gc-e-r', from: 'gc-roots', to: 'gc-old', kind: 'link', label: 'reachable' },
    ],
    steps: [
      {
        caption: 'Each request allocates new objects in the young generation. Allocation is fast, because it only moves a pointer.',
        active: ['gc-alloc', 'gc-young'],
        packet: 'gc-e-a',
      },
      {
        caption: 'When the young generation is full, a scavenge copies the live objects and frees the rest. It pauses the thread for about 1–5 ms.',
        active: ['gc-young', 'gc-free'],
        packet: 'gc-e-f',
      },
      {
        caption: 'Objects that survive two scavenges move to the old generation.',
        active: ['gc-young', 'gc-old'],
        packet: 'gc-e-p',
      },
      {
        caption: 'A major GC marks every object that a root can reach, then frees the rest. Most marking runs on helper threads, but parts pause the main thread.',
        active: ['gc-roots', 'gc-old'],
        packet: 'gc-e-r',
      },
      {
        caption: 'A leak is an object that a root still reaches, though the code no longer needs it. The GC cannot free it, so the old generation grows.',
        active: ['gc-roots'],
        failed: ['gc-old'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'call-stack',
    term: 'Call stack',
    definition:
      'Memory per thread that holds one frame for each active function call, with its local values and return address. A frame is freed when its function returns.',
  },
  {
    id: 'heap',
    term: 'Heap',
    definition:
      'Process memory for objects whose lifetime the compiler cannot know. In a managed runtime, the garbage collector frees heap objects that nothing references.',
  },
  {
    id: 'garbage-collection',
    term: 'Garbage collection (GC)',
    definition:
      'Automatic memory management. The collector finds the objects that the program can still reach from its roots and frees all other objects.',
  },
  {
    id: 'generational-gc',
    term: 'Generational GC',
    definition:
      'A collector that keeps new objects in a small young area and collects it often, because most objects die young. Survivors move to an old area that is collected less often.',
  },
  {
    id: 'stop-the-world',
    term: 'Stop-the-world pause',
    definition:
      'A part of garbage collection during which the program threads do not run. The pause adds directly to the latency of every request in progress.',
  },
  {
    id: 'memory-leak',
    term: 'Memory leak (managed runtime)',
    definition:
      'Memory that stays reachable from a GC root although the program no longer needs it. The collector cannot free it, so memory use after each GC grows over time.',
  },
  {
    id: 'heap-snapshot',
    term: 'Heap snapshot',
    definition:
      'A file that records every object on the heap and the references between them. Two snapshots taken some time apart show which objects grow and what retains them.',
  },
];

export const lesson: Lesson = {
  id: '01.6',
  title: 'Heap, stack, garbage collection, and leaks',
  minutes: 24,
  objectives: [
    'Identify a memory leak from a memory-over-time graph, and tell it apart from load and cache warm-up.',
    'Name two probable causes of a leak in a service, and the evidence that confirms each cause.',
    'Estimate the time until a leaking process reaches its heap limit.',
  ],
  pretest: [
    {
      id: '01.6.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'In a garbage-collected runtime such as Node.js, Java, or Go, when can the collector free an object?',
      options: [
        { id: 'a', text: 'When no chain of references from a root reaches it', correct: true, why: 'The collector frees only unreachable objects. Roots are globals, stack frames, active timers, and similar references.' },
        { id: 'b', text: 'When the function that created it returns', correct: false, why: 'That is true for stack frames, not for heap objects. A heap object lives as long as something references it.' },
        { id: 'c', text: 'When the object is older than a set time', correct: false, why: 'Age decides only where the object lives (young or old area). An old object that is reachable stays.' },
        { id: 'd', text: 'When the program has not used it for some time', correct: false, why: 'The collector does not track use. An unused but reachable object stays forever. That is how leaks happen.' },
      ],
      explanation: 'Reachability, not use, decides what the collector keeps. A leak in a managed runtime is an object that is reachable but not needed.',
    },
    {
      id: '01.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A graph shows the heap used by a service. After each major GC, the low point is 10–15 MiB higher than the last low point. Traffic is flat. What is the most probable cause?',
      options: [
        { id: 'a', text: 'A memory leak', correct: true, why: 'The low point after GC is the live data. If it grows while load is flat, something keeps references that it should drop.' },
        { id: 'b', text: 'More traffic', correct: false, why: 'Traffic is flat in the question. Load-related memory goes up and down with traffic.' },
        { id: 'c', text: 'Normal GC behavior', correct: false, why: 'Normal GC gives a sawtooth with a flat floor. A rising floor is not normal.' },
        { id: 'd', text: 'The GC runs too seldom', correct: false, why: 'GC frequency changes the peaks, not the floor. The floor shows what the GC cannot free.' },
      ],
      explanation: 'Read the floor of the heap graph, not its peaks. A rising floor with flat traffic is the signature of a leak.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`catalog-api` pods run `node` under the `tini` init process, and they restart every 9–11 hours. Each restart shows exit code 134 and the message `JavaScript heap out of memory`. During the last hour before each crash, p99 latency rises from 40 ms to 900 ms.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'kubectl logs catalog-api-6d8f9-xk2lp --previous (end)',
        language: 'log',
        lines: [
          '<--- Last few GCs --->',
          '',
          '[1:0x63d9a40] 39212033 ms: Mark-Compact (reduce) 1150.2 (1167.6) -> 1149.6 (1167.9) MB, 1510.32 / 0.00 ms  (average mu = 0.081, current mu = 0.012) allocation failure; GC in old space requested',
          '[1:0x63d9a40] 39213648 ms: Mark-Compact 1150.4 (1167.9) -> 1149.9 (1168.1) MB, 1601.77 / 0.00 ms  (average mu = 0.052, current mu = 0.009) allocation failure; scavenge might not succeed',
          '',
          '<--- JS stacktrace --->',
          '',
          'FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory',
        ],
      },
    },
    {
      kind: 'p',
      text: 'Each major GC frees almost nothing: 1150 MB before, 1149 MB after. An agent proposes to raise the memory limit from 1.5 GiB to 4 GiB. You must decide if that is a fix, and find the probable cause.',
    },
  ],
  segments: [
    {
      id: '01.6.s1',
      heading: 'Stack and heap',
      blocks: [
        {
          kind: 'p',
          text: 'Each thread has a {{term:call-stack}}. Each function call adds a frame with its local values, and the frame is freed when the function returns. The stack has a fixed maximum size.',
        },
        {
          kind: 'p',
          text: 'Objects that outlive a call go on the {{term:heap}}. Many functions can reference one heap object. A collector must decide when the object is no longer needed.',
        },
        { kind: 'diagram', diagramId: 'd01-memory-layout', caption: 'The V8 heap is only part of the process memory. RSS also includes code, stacks, and off-heap buffers.' },
        {
          kind: 'table',
          head: ['Region', 'Freed when', 'Limit in Node.js', 'Error at the limit'],
          rows: [
            ['Call stack', 'The function returns', 'About 1 MB (V8 default)', '`RangeError: Maximum call stack size exceeded`'],
            ['V8 heap', 'GC finds it unreachable', '`--max-old-space-size`', '`FATAL ERROR: ... JavaScript heap out of memory`'],
            ['Off-heap (Buffers)', 'Its JS owner is collected', 'Container memory limit', 'Container killed for memory (exit 137)'],
          ],
        },
      ],
    },
    {
      id: '01.6.s2',
      heading: 'Garbage collection',
      blocks: [
        {
          kind: 'p',
          text: '{{term:garbage-collection|Garbage collection}} starts from roots: globals, stack frames, active timers, and event listeners. It marks every object that the roots reach and frees the rest.',
        },
        {
          kind: 'p',
          text: 'Most objects die young, for example the objects of one request. So V8, Java, and .NET use {{term:generational-gc}}. They collect the young area often and cheaply, and the old area less often.',
        },
        { kind: 'diagram', diagramId: 'd01-gc-generations', caption: 'Step through the life of an object, and see where a leak stays.' },
        {
          kind: 'p',
          text: 'Parts of each collection are a {{term:stop-the-world}} pause. A scavenge pauses for about 1–5 ms. On a large old generation that is almost full, a major GC can pause for more than a second.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Set `--max-old-space-size` to about 75% of the container memory limit. The rest is for code, stacks, and off-heap buffers. Go uses `GOMEMLIMIT` for the same purpose.',
        },
      ],
    },
    {
      id: '01.6.s3',
      heading: 'What a leak is in a managed runtime',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:memory-leak}} in a managed runtime is memory that is still reachable but not needed. The collector works correctly. The program keeps a reference that it should drop.',
        },
        {
          kind: 'list',
          items: [
            'A module-level `Map` used as a cache, with no maximum size and no eviction.',
            'An event listener added per request or per connection and never removed.',
            'A `setInterval` timer that is never cleared. It keeps its closure and everything the closure references.',
            'A metrics label with unbounded values, such as a user ID. The client keeps one series per value.',
            'A list of pending items, for example retries or promises, that grows faster than it drains.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a closure in a forgotten listener hold so much memory?',
          answer: 'The closure references the variables of its scope, for example `req` and `res`. Those reference the socket, its buffers, and the parsed body. One small listener can retain tens of KiB.',
        },
      ],
    },
    {
      id: '01.6.s4',
      heading: 'Read memory over time',
      blocks: [
        {
          kind: 'metric',
          chart: {
            title: 'Heap used, two services at flat traffic',
            unit: 'MiB',
            x: ['0m', '10m', '20m', '30m', '40m', '50m', '60m', '70m', '80m', '90m'],
            series: [
              { label: 'Service A: healthy', points: [210, 260, 310, 215, 265, 312, 212, 262, 309, 214] },
              { label: 'Service B: leak', points: [210, 260, 310, 235, 285, 335, 260, 310, 360, 285] },
            ],
          },
        },
        {
          kind: 'table',
          head: ['Shape', 'Meaning'],
          rows: [
            ['Sawtooth with a flat floor', 'Healthy GC: each major GC returns to the same live size'],
            ['Floor rises after each major GC, traffic flat', 'Leak: live data grows without a reason'],
            ['Fast rise after start, then flat', 'Cache warm-up to its bound, not a leak'],
            ['Rises and falls with traffic', 'Working set of in-flight requests, not a leak'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why read heap used after GC, and not RSS, to find a leak?',
          answer: 'RSS falls slowly, because the allocator keeps freed pages for reuse. Heap used after a major GC is the live data. It shows the leak earlier and with less noise.',
        },
      ],
    },
    {
      id: '01.6.s5',
      heading: 'Confirm the cause',
      blocks: [
        {
          kind: 'p',
          text: 'Take two {{term:heap-snapshot|heap snapshots}} 15–30 minutes apart, then compare them. Sort by the growth in retained size. Then read the retainer path: the chain of references from a root to the growing objects.',
        },
        {
          kind: 'list',
          items: [
            'Start Node.js with `--heapsnapshot-signal=SIGUSR2`, then send `kill -USR2 <pid>` to write a snapshot.',
            'Add `--heapsnapshot-near-heap-limit=1` to write one snapshot automatically before a heap crash.',
            'Watch the logs for `MaxListenersExceededWarning`. It means that more than 10 listeners for one event exist on one emitter.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A snapshot pauses the process for seconds and can need about twice the heap size in extra memory. Use one instance only, and remove it from load balancer rotation while it writes the snapshot. Otherwise, the snapshot itself can cause a crash.',
        },
      ],
    },
  ],
  worked: {
    title: 'From the graph to the time of the crash',
    problem: [
      {
        kind: 'p',
        text: 'Heap used after major GC grows from 420 MiB to 900 MiB in 12 hours. Traffic follows its normal daily pattern. The container limit is 1.5 GiB, and `--max-old-space-size=1152`.',
      },
    ],
    steps: [
      { text: 'Read the shape: the floor rises at night too, when traffic is low. Load does not explain it, so it is a leak.', fade: 0 },
      { text: 'Find the rate: (900 − 420) / 12 h = 40 MiB per hour.', fade: 1 },
      { text: 'Find the time to the heap limit: (1,152 − 900) / 40 = about 6.3 hours.', fade: 1 },
      { text: 'Predict the last hour: GC runs more often and frees less. CPU and p99 latency rise. Then the process stops with `JavaScript heap out of memory`.', fade: 2 },
      { text: 'Name the probable causes to check first: an unbounded cache, and listeners or timers that are never removed. Confirm with two heap snapshots.', fade: 2 },
      { text: 'Choose the response: a rolling restart every 4 hours is a temporary measure for the incident. The fix removes the reference that grows.', fade: 0 },
    ],
    result: 'The process reaches its heap limit in about 6 hours. A larger memory limit only delays the crash. Find the growing objects with two snapshots and remove their root.',
  },
  failureModes: [
    {
      title: 'Heap limit crash on a schedule',
      symptom: 'Pods crash every N hours and restart. After each restart, the service is healthy until the heap fills again.',
      signals:
        'The log ends with `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`. Heap after GC rises in a straight line between restarts. When `node` runs under an init process such as `tini`, Kubernetes shows exit code 134 (`SIGABRT`).',
      fix: 'Find the growing objects with two heap snapshots. Bound every cache, and remove listeners and timers when their connection closes.',
    },
    {
      title: 'GC thrash before the crash',
      symptom: 'In the last hour before a crash, CPU use rises and p99 latency grows by 10–20 times. Throughput falls, though traffic is normal.',
      signals:
        'GC trace lines show `average mu = 0.081`: the program runs only 8% of the time. The rate of `nodejs_gc_duration_seconds_sum{kind="major"}` rises sharply.',
      fix: 'Alert when GC time is above about 10% of wall time. Treat it as an early leak warning, and restart the instance before users see the latency.',
    },
    {
      title: 'Heap limit above the container limit',
      symptom: 'The container dies with no JavaScript error and no stack trace. In-flight requests fail at once.',
      signals:
        '`kubectl describe pod` shows `Last State: Terminated`, `Reason: OOMKilled`, `Exit Code: 137`. The application log has no `heap out of memory` line, because the kernel sent `SIGKILL`.',
      fix: 'Set `--max-old-space-size` to about 75% of the container limit. Count off-heap buffers in the memory budget.',
    },
  ],
  drill: {
    id: '01.6.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote this price cache and a live price stream for `catalog-api`. The catalog has 2 million SKUs and 30 currencies. Find the code that leaks memory.',
    artifact: {
      title: 'src/prices/service.ts',
      language: 'ts',
      lines: [
        "import type { EventEmitter } from 'node:events';",
        "import type { Request, Response } from 'express';",
        "import { fetchPrice, type Price } from './pricing-client';",
        '',
        '// In-memory price cache to reduce calls to the pricing service.',
        'const priceCache = new Map<string, Price & { expiresAt: number }>();',
        '',
        'export async function getPrice(sku: string, currency: string): Promise<Price> {',
        '  const key = `${sku}:${currency}`;',
        '  const hit = priceCache.get(key);',
        '  if (hit && hit.expiresAt > Date.now()) return hit;',
        '  const price = await fetchPrice(sku, currency);',
        '  priceCache.set(key, { ...price, expiresAt: Date.now() + 60_000 });',
        '  return price;',
        '}',
        '',
        '// Server-sent events: push live price changes for one SKU.',
        'export function streamPrices(bus: EventEmitter) {',
        '  return (req: Request, res: Response) => {',
        "    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });",
        "    const heartbeat = setInterval(() => res.write(': ping\\n\\n'), 15_000);",
        '    const onUpdate = (e: Price) => {',
        '      if (e.sku === req.params.sku) res.write(`data: ${JSON.stringify(e)}\\n\\n`);',
        '    };',
        "    bus.on('price-updated', onUpdate);",
        '  };',
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 13],
        title: 'Cache with a TTL check but no eviction',
        why: 'Expired entries are never deleted, and the key space is 2 million SKUs × 30 currencies. The `Map` grows until the heap limit. The TTL check only decides whether to refetch.',
        fix: 'Use a bounded LRU cache with a maximum entry count and a TTL, for example `lru-cache` with `max` and `ttl`.',
      },
      {
        lines: [25],
        title: 'Listener never removed when the client disconnects',
        why: 'Each connection adds a listener to a shared emitter. After the client leaves, the listener and its closure still retain `req`, `res`, and the socket. Memory grows with every connection ever opened.',
        fix: "Add `req.on('close', () => { bus.off('price-updated', onUpdate); clearInterval(heartbeat); })`.",
      },
      {
        lines: [21],
        title: 'Heartbeat timer never cleared',
        why: 'An active timer is a GC root. It keeps its closure and `res` alive after the client disconnects, and it writes to a closed socket every 15 s.',
        fix: 'Clear the interval in the same `close` handler that removes the listener.',
      },
    ],
    decoys: [
      { lines: [11], why: 'The TTL check is correct. It returns a fresh entry and refetches a stale one. The defect is that nothing deletes stale entries.' },
      { lines: [20], why: 'These are the correct headers for server-sent events. A long-lived response is the intended design.' },
    ],
    explanation: 'In a managed runtime, a leak is a reference that stays. Check every module-level collection for a bound, and every listener and timer for a removal on close.',
  },
  retrieval: [
    {
      id: '01.6.r1',
      proofs: ['a', 'c'],
      type: 'drill',
      exercise: 'drill',
      prompt: 'Run the first 30 minutes of a memory incident on `catalog-api`. Each step gives you new evidence.',
      steps: [
        {
          id: 's1',
          situation: [
            { kind: 'p', text: 'Alert: pod memory is at 85% of its limit on 3 of 6 `catalog-api` pods. You open the memory dashboard for the last 24 hours.' },
            {
              kind: 'metric',
              chart: {
                title: 'catalog-api pod xk2lp: heap after major GC and request rate',
                unit: 'MiB / req/s',
                x: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
                series: [
                  { label: 'Heap after major GC (MiB)', points: [410, 445, 480, 520, 555, 590, 630, 665, 700, 740, 775, 810] },
                  { label: 'Requests per second', points: [120, 60, 40, 90, 300, 420, 450, 430, 380, 300, 220, 150] },
                ],
              },
            },
          ],
          prompt: 'What does the chart show?',
          options: [
            { id: 'a', text: 'A leak: the heap floor rises at a steady rate, also at night when traffic is low.', correct: true, why: 'The floor grows about 36 MiB every 2 hours, whatever the traffic does. Load cannot explain it.' },
            { id: 'b', text: 'Load: the heap follows the request rate.', correct: false, why: 'The request rate rises and falls, but the heap only rises. This mistake leads to scaling out instead of a fix.' },
            { id: 'c', text: 'Cache warm-up that will soon stop.', correct: false, why: 'Warm-up is fast after start, then flat. This line has grown at the same rate for 24 hours.' },
            { id: 'd', text: 'Normal GC: the heap grows until the next major GC.', correct: false, why: 'The series is the heap after major GC, which is the floor. Normal GC gives a flat floor.' },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl logs catalog-api-6d8f9-xk2lp | grep Warning',
                language: 'log',
                lines: [
                  '(node:1) MaxListenersExceededWarning: Possible EventEmitter memory leak detected. 11 price-updated listeners added to [EventEmitter]. MaxListeners is 10. Use emitter.setMaxListeners() to increase limit',
                ],
              },
            },
            {
              kind: 'table',
              head: ['Constructor', 'New', 'Deleted', 'Size delta'],
              rows: [
                ['`Socket`', '2,280', '4', '+5.2 MB'],
                ['`ServerResponse`', '2,280', '3', '+3.6 MB'],
                ['`(closure)` onUpdate', '2,290', '0', '+0.3 MB'],
                ['`Map` priceCache entries', '1,210', '1,180', '+0.1 MB'],
              ],
            },
          ],
          prompt: 'You compared two heap snapshots from one pod, taken 30 minutes apart. The pod served traffic between the snapshots. Which cause fits the evidence?',
          options: [
            { id: 'a', text: 'Listeners added per stream connection and never removed. They retain closed sockets and responses.', correct: true, why: 'The new `Socket` and `ServerResponse` counts match the new `onUpdate` closures, and almost none are deleted. The warning names the same event.' },
            { id: 'b', text: 'The price cache grows without a bound.', correct: false, why: 'The cache entries are almost balanced: 1,210 new and 1,180 deleted. The growth is in sockets and responses.' },
            { id: 'c', text: 'The GC is too slow, so the heap needs to be larger.', correct: false, why: 'The objects are reachable, so no collector can free them. A larger heap only delays the crash.' },
            { id: 'd', text: 'A native addon leaks memory outside the heap.', correct: false, why: 'The growth is in JavaScript objects on the V8 heap. A native leak would show in RSS but not in the snapshot.' },
          ],
        },
        {
          id: 's3',
          situation: [
            { kind: 'p', text: 'The heap limit is 880 MiB. At about 18 MiB per hour, the first pod reaches it in about 4 hours. The fix needs a code change, a review, and a deploy: about 3 hours.' },
          ],
          prompt: 'What do you do now?',
          options: [
            { id: 'a', text: 'Restart the pods one at a time now as a temporary measure. Start the fix, and watch the heap floor until it ships.', correct: true, why: 'A rolling restart resets the leaked memory with no outage. A new pod needs about a day to reach the limit again, which covers the 3-hour fix. Tell the incident channel that the restart is not the fix.' },
            { id: 'b', text: 'Raise the memory limit to 4 GiB and close the incident.', correct: false, why: 'This hides the leak and delays the crash. GC pauses also grow on a larger heap, so latency gets worse first.' },
            { id: 'c', text: 'Call `bus.setMaxListeners(0)` to remove the warning.', correct: false, why: 'This removes the evidence, not the leak. The listeners still retain sockets.' },
            { id: 'd', text: 'Take heap snapshots on all 6 pods to collect more evidence.', correct: false, why: 'Each snapshot pauses a pod and needs extra memory. On pods at 85% of the limit, this can crash them all.' },
          ],
        },
      ],
      debrief: [
        'Read the floor of the heap graph against traffic. A floor that rises at night is a leak.',
        'Two snapshots and their retainers name the objects that grow. Match the counts to find the root.',
        'A rolling restart is a valid temporary measure during an incident. Say clearly that it is not the fix.',
      ],
      explanation: 'A memory incident has three decisions: is it a leak, what retains the memory, and how to protect users until the fix ships.',
    },
    {
      id: '01.6.r2',
      proofs: ['a'],
      type: 'match',
      exercise: 'recall',
      prompt: 'Match each memory-over-time shape to its meaning.',
      pairs: [
        { id: 'a', left: 'Sawtooth with a flat floor', right: 'Healthy GC' },
        { id: 'b', left: 'Floor rises after each major GC while traffic is flat', right: 'Leak' },
        { id: 'c', left: 'Fast rise after deploy, then flat', right: 'Bounded cache warm-up' },
        { id: 'd', left: 'Rises and falls with the request rate', right: 'Working set of in-flight requests' },
      ],
      explanation: 'Only a rising floor that load does not explain is a leak. The other shapes are normal behavior.',
    },
    {
      id: '01.6.r3',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt: 'The heap after major GC of a service is 700 MiB and grows by 25 MiB per hour. The heap limit is 1,200 MiB. In about how many hours does the process reach the limit?',
      unit: 'hours',
      answer: 20,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'Free space: 1,200 − 700 = 500 MiB.',
        'Time: 500 / 25 = 20 hours.',
        'Latency suffers earlier, because GC thrash starts as the heap gets close to the limit.',
      ],
      explanation: 'A linear leak gives a predictable crash time. Use it to decide how urgent the fix is and when a temporary restart must happen.',
    },
    {
      id: '01.6.r4',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt: 'A container has a 2 GiB memory limit. Node.js runs with `--max-old-space-size=4096`. A leak grows the heap past 2 GiB. What do you see?',
      options: [
        { id: 'a', text: 'The kernel kills the container: `OOMKilled`, exit code 137, and no JavaScript error in the log.', correct: true, why: 'The container reaches its memory limit before V8 reaches its heap limit. The kernel sends `SIGKILL`, so Node.js prints nothing.' },
        { id: 'b', text: 'V8 prints `JavaScript heap out of memory` and exits with 134.', correct: false, why: 'V8 prints that only at its own heap limit of 4 GiB, which the process never reaches.' },
        { id: 'c', text: 'V8 reads the container limit and runs GC harder.', correct: false, why: 'The explicit flag sets the heap limit to 4 GiB. V8 does not lower it to fit the container.' },
        { id: 'd', text: 'The process swaps to disk and continues slowly.', correct: false, why: 'Kubernetes nodes usually run without swap for containers, and the memory limit is a hard limit.' },
      ],
      explanation: 'Keep the heap limit below the container limit, at about 75%. Then a leak ends with a clear V8 error and an optional snapshot, not a silent kill.',
    },
    {
      id: '01.6.r5',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps to confirm a leak and find its cause in order.',
      items: [
        { id: 'a', text: 'Plot heap after major GC against the request rate for at least a day.' },
        { id: 'b', text: 'Choose one instance, and remove it from rotation while it writes a first heap snapshot.' },
        { id: 'c', text: 'Return the instance to traffic for 15–30 minutes, then take a second snapshot the same way.' },
        { id: 'd', text: 'Compare the snapshots, sort by retained size growth, and read the retainer path to a root.' },
        { id: 'e', text: 'Remove the reference in code, and confirm that the floor of the heap graph stays flat.' },
      ],
      explanation: 'The graph proves the leak. The snapshots name the objects and their root. The same graph confirms the fix.',
    },
    {
      id: '01.6.r6',
      proofs: ['a'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which statement about the call stack and the heap is correct?',
      options: [
        { id: 'a', text: 'A stack frame is freed when its function returns. A heap object stays until nothing reachable references it.', correct: true, why: 'Stack memory follows the call structure. Heap memory follows references, so only the GC can free it.' },
        { id: 'b', text: 'All threads of a process share one stack.', correct: false, why: 'Each thread has its own stack. Threads share the heap.' },
        { id: 'c', text: 'Deep recursion fills the heap and causes `JavaScript heap out of memory`.', correct: false, why: 'Deep recursion fills the stack. Node.js throws `RangeError: Maximum call stack size exceeded`.' },
        { id: 'd', text: 'The GC scans and frees stack frames.', correct: false, why: 'The GC reads stack frames as roots. It does not free them; function return does.' },
      ],
      explanation: 'The stack is per thread and has a fixed size. The heap is shared and managed by the GC.',
    },
  ],
  checklist: [
    'Every module-level collection (`Map`, `Set`, array) has a maximum size or an eviction rule.',
    'Every listener, timer, and subscription that a request or connection creates is removed on close or error.',
    'Metric labels have bounded values: no user IDs, request IDs, or raw URLs.',
    '`--max-old-space-size` (or `GOMEMLIMIT`, or `-Xmx`) is about 75% of the container memory limit.',
    'Dashboards show heap after GC and GC time share, not only RSS.',
    'The runbook says how to take a heap snapshot safely: one instance, with free memory, out of rotation while it writes.',
  ],
  glossary: ['call-stack', 'heap', 'garbage-collection', 'generational-gc', 'stop-the-world', 'memory-leak', 'heap-snapshot'],
};
