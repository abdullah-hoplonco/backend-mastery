import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'partial-failure',
    term: 'Partial failure',
    definition:
      'A state where some parts of a distributed system work and other parts do not. A call can succeed, fail, or get no reply, and the caller often cannot tell which.',
  },
  {
    id: 'failure-model',
    term: 'Failure model',
    definition:
      'A statement of how a component can fail: crash-stop, crash-recovery, omission, timing, or Byzantine. A design is correct only for the failure models that it names.',
  },
  {
    id: 'crash-stop-failure',
    term: 'Crash-stop failure',
    definition:
      'The node stops and does not come back. Callers get a refused connection or a timeout. It is the easiest failure to detect.',
  },
  {
    id: 'crash-recovery-failure',
    term: 'Crash-recovery failure',
    definition:
      'The node stops and later restarts. Data on its disk survives, but its memory is lost: caches, in-memory dedupe sets, and leases that it thought it held.',
  },
  {
    id: 'omission-failure',
    term: 'Omission failure',
    definition:
      'The node or the link drops some requests or replies, but not all of them. The caller sees a timeout or a reset for a part of its calls.',
  },
  {
    id: 'fail-slow',
    term: 'Fail-slow (timing failure)',
    definition:
      'The node replies with correct data, but too late. A slow disk, CPU throttling, or a long pause can cause it. Health checks often do not see it.',
  },
  {
    id: 'byzantine-failure',
    term: 'Byzantine failure',
    definition:
      'The node replies with wrong data, for example corrupt values with status 200. In service design it usually comes from a bug, bad memory, or a bad config, not from an attacker.',
  },
  {
    id: 'failure-detector',
    term: 'Failure detector',
    definition:
      'A component that marks a node as dead after missed heartbeats or timeouts. A short limit gives false alarms. A long limit gives slow detection.',
  },
  {
    id: 'phi-accrual-detector',
    term: 'Phi accrual failure detector',
    definition:
      'A failure detector that learns the normal heartbeat intervals of a node and gives a suspicion level (phi) instead of a fixed timeout. Cassandra and Akka use it.',
  },
  {
    id: 'gray-failure',
    term: 'Gray failure',
    definition:
      'A partial fault that one observer sees and another does not. For example, the health check sees "healthy" while callers see errors or slow replies.',
  },
  {
    id: 'differential-observability',
    term: 'Differential observability',
    definition:
      'The condition where different observers of one component see different health. It is the defining property of a gray failure.',
  },
  {
    id: 'network-partition',
    term: 'Network partition',
    definition:
      'A network fault that splits nodes into groups that cannot reach each other. The nodes on both sides stay alive and can continue to accept requests.',
  },
  {
    id: 'asymmetric-partition',
    term: 'Asymmetric partition',
    definition:
      'A partition where A can reach B, but B cannot reach A. Heartbeats can arrive in one direction while replies are lost in the other.',
  },
  {
    id: 'correlated-failure',
    term: 'Correlated failure',
    definition:
      'One cause that breaks many parts that a design treats as independent: one zone, one shared dependency, one config push, or one expired certificate.',
  },
  {
    id: 'anomaly-mitigation',
    term: 'ALB anomaly mitigation',
    definition:
      'An ALB option for the weighted random routing algorithm. It lowers the traffic share of a target that returns more 5xx responses or connection errors than the other targets.',
    aws: 'Target group attribute load_balancing.algorithm.anomaly_mitigation',
    gcp: 'Outlier detection on backend services',
    azure: 'No direct equivalent; use health probes',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd18-1-call-outcomes',
    title: 'Three different faults, one view for the caller',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ord', kind: 'client', label: 'order service', sub: 'caller', col: 0, row: 0 },
      { id: 'pay', kind: 'service', label: 'payments', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', col: 2, row: 0 },
      { id: 'see', kind: 'note', label: 'caller sees', sub: 'timeout, no reply', col: 0, row: 1 },
    ],
    edges: [
      { id: 'req', from: 'ord', to: 'pay', kind: 'sync', label: 'POST /charges' },
      { id: 'ins', from: 'pay', to: 'db', kind: 'sync', label: 'INSERT' },
      { id: 'ok', from: 'db', to: 'pay', kind: 'reply', label: 'COMMIT ok', labelSide: 'b' },
      { id: 'rep', from: 'pay', to: 'ord', kind: 'reply', label: '201', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Normal path: the order service sends the request, payments writes the charge, and the caller gets 201.',
        active: ['ord', 'pay', 'db', 'req', 'ins', 'ok', 'rep'],
        packet: 'req',
      },
      {
        caption: 'Fault 1: the network loses the request. Payments does nothing. The caller waits until its timeout.',
        active: ['ord', 'req', 'see'],
        failed: ['req'],
        packet: 'req',
      },
      {
        caption: 'Fault 2: payments commits the charge and then crashes before it replies. The charge exists, but the caller sees a reset or a timeout.',
        active: ['pay', 'db', 'ins', 'ok', 'see'],
        failed: ['pay'],
        packet: 'ok',
      },
      {
        caption: 'Fault 3: payments replies, but the network drops the reply. The caller again sees a timeout.',
        active: ['pay', 'ord', 'rep', 'see'],
        failed: ['rep'],
        packet: 'rep',
      },
      {
        caption: 'In all three faults the caller sees the same thing. Only an idempotent retry or a status read can find the real outcome.',
        active: ['ord', 'see'],
      },
    ],
  },
  {
    id: 'd18-1-failure-models',
    title: 'What the caller sees, by failure model',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'c', kind: 'client', label: 'caller', col: 0, row: 2 },
      { id: 'a', kind: 'service', label: 'A: crash-stop', sub: 'ECONNREFUSED', col: 2, row: 0 },
      { id: 'b', kind: 'service', label: 'B: omission', sub: 'some timeouts', col: 2, row: 1 },
      { id: 't', kind: 'service', label: 'C: fail-slow', sub: '200 after 4 s', col: 2, row: 2 },
      { id: 'z', kind: 'service', label: 'D: Byzantine', sub: '200, wrong data', col: 2, row: 3 },
      { id: 'r', kind: 'service', label: 'E: crash-recover', sub: 'memory lost', col: 2, row: 4 },
    ],
    edges: [
      { id: 'ca', from: 'c', to: 'a', kind: 'sync' },
      { id: 'cb', from: 'c', to: 'b', kind: 'sync' },
      { id: 'ct', from: 'c', to: 't', kind: 'sync' },
      { id: 'cz', from: 'c', to: 'z', kind: 'sync' },
      { id: 'cr', from: 'c', to: 'r', kind: 'sync' },
    ],
    failures: ['a', 'b', 't', 'z', 'r'],
  },
  {
    id: 'd18-1-detector',
    title: 'A timeout cannot tell slow from dead',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'svc', kind: 'service', label: 'inventory-3', sub: 'heartbeat 1 s', col: 0, row: 0 },
      { id: 'mon', kind: 'process', label: 'failure monitor', col: 2, row: 0 },
      { id: 'short', kind: 'note', label: 'short timeout', sub: 'false alarms', col: 0, row: 1 },
      { id: 'phi', kind: 'note', label: 'phi accrual', sub: 'learns intervals', col: 1, row: 1 },
      { id: 'long', kind: 'note', label: 'long timeout', sub: 'slow detection', col: 2, row: 1 },
    ],
    edges: [{ id: 'hb', from: 'svc', to: 'mon', kind: 'async', label: 'heartbeat' }],
    steps: [
      {
        caption: 'The node sends a heartbeat every second. The monitor marks it dead when no heartbeat arrives within its limit.',
        active: ['svc', 'mon', 'hb'],
        packet: 'hb',
      },
      {
        caption: 'A garbage-collection pause delays one heartbeat by 1.2 s. A 1 s limit marks a healthy node dead and moves its load to the other nodes.',
        active: ['svc', 'mon', 'short'],
        failed: ['hb'],
      },
      {
        caption: 'A 30 s limit ignores normal pauses. But when the node really crashes, callers send it requests for 30 s before anything reacts.',
        active: ['mon', 'long'],
        failed: ['svc'],
      },
      {
        caption: 'A phi accrual detector learns the normal intervals and their spread. A node with noisy heartbeats gets a longer effective limit than a node with steady ones.',
        active: ['mon', 'phi'],
      },
    ],
  },
  {
    id: 'd18-1-gray-failure',
    title: 'Gray failure: healthy for the checker, slow for the callers',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'round robin', col: 1, row: 0 },
      { id: 'i1', kind: 'service', label: 'payments-1', sub: 'p99 180 ms', col: 0, row: 1 },
      { id: 'i2', kind: 'service', label: 'payments-2', sub: 'p99 180 ms', col: 1, row: 1 },
      { id: 'i3', kind: 'service', label: 'payments-3', sub: 'disk write 4 s', col: 2, row: 1 },
      { id: 'n3', kind: 'note', label: 'healthz 200', sub: 'in 2 ms', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'alb', to: 'i1', kind: 'sync', label: '1/3 traffic' },
      { id: 'e2', from: 'alb', to: 'i2', kind: 'sync', label: '1/3 traffic' },
      { id: 'e3', from: 'alb', to: 'i3', kind: 'sync', label: '1/3 traffic' },
      { id: 'hc', from: 'alb', to: 'i3', kind: 'sync', label: 'GET /healthz', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The ALB sends an equal share of requests to each instance. All three are registered and healthy.',
        active: ['alb', 'i1', 'i2', 'i3', 'e1', 'e2', 'e3'],
        packet: 'e1',
      },
      {
        caption: 'The health check calls `/healthz` on payments-3. The route returns a static 200 in 2 ms, so the ALB keeps the instance in service.',
        active: ['alb', 'i3', 'hc', 'n3'],
        packet: 'hc',
      },
      {
        caption: 'Real requests to payments-3 write to its slow disk and take 4 s. One third of the callers see slow replies.',
        active: ['alb', 'i3', 'e3'],
        failed: ['e3', 'i3'],
        packet: 'e3',
      },
      {
        caption: 'The checker and the callers see different health. This is differential observability, and nothing removes the instance on its own.',
        active: ['n3', 'i3', 'e3', 'hc'],
        failed: ['i3'],
      },
    ],
  },
  {
    id: 'd18-1-partition',
    title: 'A network partition: both sides stay alive',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sa', kind: 'service', label: 'ledger-a', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'primary', col: 1, row: 0 },
      { id: 'sb', kind: 'service', label: 'ledger-b', col: 3, row: 0 },
      { id: 'na', kind: 'note', label: 'alive', sub: 'serves zone a', col: 0, row: 1 },
      { id: 'nb', kind: 'note', label: 'alive', sub: 'cannot reach DB', col: 3, row: 1 },
    ],
    edges: [
      { id: 'la', from: 'sa', to: 'db', kind: 'sync', label: 'SQL' },
      { id: 'lb', from: 'sb', to: 'db', kind: 'sync', label: 'SQL' },
    ],
    groups: [
      { id: 'za', label: 'zone a', col: 0, row: 0, w: 2, h: 2 },
      { id: 'zb', label: 'zone b', col: 2, row: 0, w: 2, h: 2 },
    ],
    steps: [
      {
        caption: 'Normal state: both service instances reach the primary database in zone a.',
        active: ['sa', 'sb', 'db', 'la', 'lb'],
        packet: 'lb',
      },
      {
        caption: 'The link between the zones fails. Both instances stay alive and keep their health checks green, but ledger-b cannot reach the database.',
        active: ['sb', 'db', 'lb', 'na', 'nb'],
        failed: ['lb'],
      },
      {
        caption: 'Callers in zone b now get errors from a live process. A check that only asks "is the process up?" does not see the partition.',
        active: ['sb', 'nb', 'zb'],
        failed: ['lb'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '18.1',
  title: 'Failure models and partial failure',
  minutes: 23,
  objectives: [
    'Classify the failures in five incident descriptions by failure model.',
    'Predict what a caller sees for each failure model: a fast error, a timeout, a slow reply, or a wrong reply.',
    'Diagnose a gray failure from per-instance metrics, and select the first mitigation.',
  ],
  pretest: [
    {
      id: '18.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The order service sends `POST /charges` to the payment service. After 2 s the call ends with a timeout and no reply. What does the order service know?',
      options: [
        {
          id: 'a',
          text: 'Nothing about the charge. The request can be lost, still in progress, or complete.',
          correct: true,
          why: 'A lost request, a crash after the commit, and a lost reply all look the same to the caller. The outcome is unknown until the caller reads the status or retries with an idempotency key.',
        },
        {
          id: 'b',
          text: 'The charge failed, so it is safe to charge again with a new request.',
          correct: false,
          why: 'This is the mistake that causes double charges. The server can have committed the charge and lost only the reply.',
        },
        {
          id: 'c',
          text: 'The payment service crashed.',
          correct: false,
          why: 'A crash is one possible cause. A slow reply, a lost packet, or a long pause give the same timeout.',
        },
        {
          id: 'd',
          text: 'The network lost the request, because a crash would give a connection error.',
          correct: false,
          why: 'A crash after the request was sent also gives a timeout or a reset. The type of error does not prove where the fault was.',
        },
      ],
      explanation:
        'Across a network, "no reply" is a third outcome next to success and failure. Every design that calls another service must say what it does with it.',
    },
    {
      id: '18.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An ALB sends traffic round robin to 12 instances. On one instance, each disk write takes 4 s. Its `/healthz` route returns a static 200 in 2 ms. What happens to the service latency?',
      options: [
        {
          id: 'a',
          text: 'The p99 rises to about 4 s and the p50 stays the same, because about 8% of requests go to the slow instance.',
          correct: true,
          why: 'One of 12 instances gets about 8.3% of requests. That is more than 1%, so the p99 falls inside the slow group. The median request goes to a fast instance.',
        },
        {
          id: 'b',
          text: 'Nothing: the ALB removes the instance after two failed health checks.',
          correct: false,
          why: 'The health check does not fail. The static route does not touch the disk, so the ALB sees a healthy target.',
        },
        {
          id: 'c',
          text: 'All requests become slow, because the ALB waits for the slowest instance.',
          correct: false,
          why: 'Each request goes to one target. Only the requests routed to the slow instance wait.',
        },
        {
          id: 'd',
          text: 'Requests to that instance fail with 502 at once.',
          correct: false,
          why: 'The instance accepts connections and replies with correct data. It is slow, not broken, so the ALB returns its replies.',
        },
      ],
      explanation:
        'A slow node that passes its health check stays in rotation. Its share of traffic sets how far up the percentiles the damage reaches.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A payments API runs on 12 instances behind an ALB with round-robin routing. At 09:12 the network-attached disk of one instance starts to need 4 s for each write. Its `GET /healthz` still returns 200 in 2 ms.',
    },
    {
      kind: 'p',
      text: 'The ALB keeps that instance in service. The service p99 goes from 180 ms to 4.2 s, and the p50 stays at 40 ms. The dashboard shows 12 of 12 healthy targets. You must decide what failed and what to do first.',
    },
  ],
  segments: [
    {
      id: '18.1.s1',
      heading: 'Partial failure',
      blocks: [
        {
          kind: 'p',
          text: 'Inside one process, a function call returns or throws. Across a network, some parts of the system work and others do not. This is {{term:partial-failure}}. A remote call has three outcomes: success, failure, and no reply.',
        },
        {
          kind: 'p',
          text: 'With no reply, the caller cannot know if the server did the work. Lesson 05.5 named this the {{term:unknown-outcome}}. Step through three different faults that give the caller the same view.',
        },
        { kind: 'diagram', diagramId: 'd18-1-call-outcomes', caption: 'A lost request, a crash after the commit, and a lost reply all end in a timeout.' },
        {
          kind: 'ask',
          question: 'The caller retries after the timeout in fault 2. What happens if the request has no idempotency key?',
          answer:
            'Payments receives a new request and commits a second charge. The first charge exists, because the crash came after the commit. The customer pays twice.',
        },
      ],
    },
    {
      id: '18.1.s2',
      heading: 'Failure models and what the caller sees',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:failure-model}} states how a part can fail. Each model gives the caller a different view, and each needs a different detector. A design is correct only for the models that it names.',
        },
        {
          kind: 'table',
          head: ['Model', 'Example', 'Caller sees', 'Detect with'],
          rows: [
            ['{{term:crash-stop-failure|Crash-stop}}', 'Process exits and stays down', '`ECONNREFUSED` or connect timeout', 'Health check, missed heartbeats'],
            ['{{term:crash-recovery-failure|Crash-recovery}}', 'Worker restarts after an OOM kill', 'Errors for a short time, then lost in-memory state', 'Restart count, uptime reset'],
            ['{{term:omission-failure|Omission}}', 'NIC drops 2% of packets; idle socket closed by one side', 'Some timeouts or `ECONNRESET`', 'Error rate split per target'],
            ['{{term:fail-slow|Timing (fail-slow)}}', 'Slow disk, CPU throttling, long pause', 'Correct reply, too late', 'Latency split per target'],
            ['{{term:byzantine-failure|Byzantine (arbitrary)}}', 'Bad memory, bug, wrong config', '200 with wrong data', 'Checksums, invariants, reconciliation'],
          ],
        },
        { kind: 'diagram', diagramId: 'd18-1-failure-models', caption: 'One caller, five failure models, five different views.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A crash-recovery node can come back with an old belief, for example "I hold the lock". Memory state such as leases, dedupe sets, and caches must be treated as lost after a restart.',
        },
      ],
    },
    {
      id: '18.1.s3',
      heading: 'A timeout cannot tell slow from dead',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:failure-detector}} marks a node dead after missed heartbeats or timeouts. It cannot see inside the node. It only sees that a reply is late.',
        },
        {
          kind: 'list',
          items: [
            'A short limit gives false alarms. It removes slow but healthy nodes, such as a node in a garbage-collection pause, and moves their load to the others.',
            'A long limit gives slow detection. Callers send requests to a dead node until the limit ends.',
            'The limit must be longer than the normal pauses of the node. Measure them: {{term:event-loop-lag}} p99.9, GC pauses, and {{term:cpu-throttling}}.',
          ],
        },
        { kind: 'diagram', diagramId: 'd18-1-detector', caption: 'Step through a short limit, a long limit, and an adaptive detector.' },
        {
          kind: 'p',
          text: 'A {{term:phi-accrual-detector}} records the intervals between heartbeats. It calculates how improbable the current silence is, as a suspicion value phi. Cassandra marks a node down at phi 8 by default.',
        },
        {
          kind: 'ask',
          question: 'Heartbeats arrive every 500 ms. The event-loop lag p99.9 of the node is 900 ms. What does a limit of one missed heartbeat cause?',
          answer:
            'At least once in every 1,000 heartbeats, a normal pause delays one by more than 500 ms. The detector then declares a healthy node dead. If the node holds a role, such as the writer, a failover starts with no real fault.',
        },
      ],
    },
    {
      id: '18.1.s4',
      heading: 'Gray failure',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:gray-failure}} is a partial fault that one observer sees and another does not. The health check sees "healthy", and the callers see errors or slow replies. This is {{term:differential-observability}}.',
        },
        { kind: 'diagram', diagramId: 'd18-1-gray-failure', caption: 'Step through the view of the checker and the view of the callers.' },
        {
          kind: 'p',
          text: 'A fail-slow node is often worse than a dead node, because nothing removes it. The routing algorithm can also make a gray failure worse.',
        },
        {
          kind: 'table',
          head: ['Routing', 'Slow node', 'Node that fails fast with 500'],
          rows: [
            ['Round robin', 'Gets its equal share; the tail rises', 'Gets its equal share of errors'],
            ['Least outstanding requests', 'Gets less traffic, because requests pile up on it', 'Gets more traffic, because it finishes fast and looks idle'],
            ['Weighted random with {{term:anomaly-mitigation}}', 'No change unless slow replies become errors', 'Gets a lower weight after more 5xx than its peers'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Error-based ejection does not see latency. To remove a fail-slow node, first turn slow into an error. Give each request a timeout at the caller or proxy. Make the local health check fail above a latency limit.',
        },
      ],
    },
    {
      id: '18.1.s5',
      heading: 'Partitions and correlated failure',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:network-partition}} splits nodes into groups that cannot reach each other. Both sides stay alive. In an {{term:asymmetric-partition}}, A can reach B, but B cannot reach A.',
        },
        { kind: 'diagram', diagramId: 'd18-1-partition', caption: 'A live process on the wrong side of a partition still fails its callers.' },
        {
          kind: 'p',
          text: 'A {{term:correlated-failure}} breaks many "independent" parts at once. Common causes are one zone, one shared dependency, one bad config push, and one expired certificate. They break the redundancy math.',
        },
        {
          kind: 'ask',
          question: 'Two replicas each have 99% availability. When is the pair 99.99% available, and when is it not?',
          answer:
            'Only if the replicas fail independently: the pair fails when both fail, 0.01 × 0.01 = 0.0001. If both replicas are in one zone, or get the same config push at the same time, one cause takes both down. Then the pair is close to 99%.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify an incident and select the first action',
    problem: [
      {
        kind: 'p',
        text: 'The order service logs `ECONNRESET` on 3% of its calls to inventory. Inventory runs 6 nodes behind an internal NLB. The inventory dashboard shows 6 of 6 healthy targets, and the inventory logs show no errors.',
      },
      {
        kind: 'metric',
        chart: {
          title: 'Order service: ECONNRESET rate per inventory target',
          unit: '%',
          x: ['10:00', '10:05', '10:10', '10:15', '10:20'],
          series: [
            { label: 'inventory-4', points: [0, 0.2, 17.6, 18.1, 18.0] },
            { label: 'other 5 targets (max)', points: [0, 0, 0.1, 0, 0] },
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List each observer and what it sees. Callers: 3% resets. Health checks: 6 of 6 healthy. Inventory logs: no errors, so the requests never reach the handler.',
        fade: 0,
      },
      {
        text: 'Split the caller error rate by target. inventory-4 has 18% resets and the others have 0%. One node of six at 18% gives the 3% total.',
        fade: 0,
      },
      {
        text: 'Map the evidence to a model: one node drops a part of its requests with no reply. This is an omission failure on one node, and a gray failure.',
        fade: 1,
      },
      {
        text: 'Check the scope: one node, so not a zone, a shared dependency, or a deploy to all nodes. Compare the image version and config of inventory-4 with the others.',
        fade: 1,
      },
      {
        text: 'State the detection gap: the NLB health check opens a new connection to a static route. It never reuses an idle connection, which is the path that resets.',
        fade: 1,
      },
      {
        text: 'Select the first mitigation: deregister inventory-4 from the target group. Confirm that the reset rate drops to 0%. Then investigate the node.',
        fade: 2,
      },
    ],
    result:
      'It is a gray omission failure on inventory-4. Deregistering one node stops the impact in about a minute. The later check finds an old image with a 5 s keep-alive timeout, shorter than the caller pool idle time (04.6).',
  },
  failureModes: [
    {
      title: 'Fail-slow node stays in rotation',
      symptom: 'The service p99 rises to seconds while the p50 stays flat. All targets show healthy.',
      signals:
        'One instance has a p99 about 20 times higher than the others in the access logs grouped by target. Its health check returns 200. The `HealthyHostCount` metric does not change.',
      fix: 'Give each request a timeout so that slow becomes an error, then route on request results with anomaly mitigation or outlier ejection. Add a latency limit to the local health signal.',
    },
    {
      title: 'Fast-failing node attracts traffic',
      symptom: 'After a bad config on one node, the error rate is much higher than one node share.',
      signals:
        'With least-outstanding-requests routing, one node of five serves 40% of requests. Its replies take 1 ms and all are 500. Its health check is a static 200.',
      fix: 'Count 5xx responses in the health decision, for example with anomaly mitigation or outlier ejection. Make the health check run the code path that reads the config.',
    },
    {
      title: 'Correlated failure breaks redundancy',
      symptom: 'All replicas fail in the same minute, although the design claims 99.99% from independent copies.',
      signals:
        'The alert shows "0 of 4 healthy" one minute after one config push, or at the expiry time of one certificate. All replicas are in one zone or one deploy wave.',
      fix: 'Stagger changes across replicas, spread replicas across failure domains, and alert on certificate expiry 30 days before the date.',
    },
  ],
  drill: {
    id: '18.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the health and failover design for `ledger-api`. Review it. Mark each line that gives a wrong availability claim or a wrong failure decision.',
    artifact: {
      title: 'docs/ledger-api-health.md (agent design note)',
      language: 'markdown',
      lines: [
        '# Health and failover for ledger-api',
        '',
        '## Deployment',
        '- 2 instances of ledger-api (m7g.large), both in subnet private-a (eu-west-1a).',
        '- The deploy pipeline pushes config to both instances in one step.',
        '- Each instance has 99% measured availability, so the pair gives 1 - 0.01^2 = 99.99%.',
        '',
        '## Health',
        '- GET /healthz returns 200 {"status":"ok"} from an Express route with no dependencies.',
        '- This check detects all instance failures, so the ALB never routes to a bad instance.',
        '',
        '```hcl',
        'resource "aws_lb_target_group" "ledger" {',
        '  name                 = "ledger-api"',
        '  port                 = 8080',
        '  protocol             = "HTTP"',
        '  vpc_id               = var.vpc_id',
        '  deregistration_delay = 30',
        '',
        '  health_check {',
        '    path                = "/healthz"',
        '    matcher             = "200"',
        '    interval            = 10',
        '    timeout             = 5',
        '    healthy_threshold   = 3',
        '    unhealthy_threshold = 2',
        '  }',
        '}',
        '```',
        '',
        '## Failover of the writer role',
        '- One instance holds the ledger writer role. A monitor process watches it.',
        '- The writer sends a heartbeat to the monitor every 500 ms.',
        '- The monitor promotes the other instance after 1 missed heartbeat.',
        '- Measured event-loop lag of ledger-api: p99 120 ms, p99.9 900 ms (nightly export job).',
        '- Result: failover in under 1 s.',
      ],
    },
    defects: [
      {
        lines: [9, 10],
        title: 'A static health route cannot detect a slow or failing request path',
        why: 'The route touches no disk, no database, and no pool. A fail-slow or omission fault on one instance passes the check. The claim on line 10 is false, and the ALB keeps the bad instance.',
        fix: 'Make the check exercise local resources with a time limit, such as a pool acquire and a small local write under 500 ms. Do not call shared dependencies (05.3). Remove the "detects all failures" claim.',
      },
      {
        lines: [4, 5, 6],
        title: 'The 99.99% claim assumes independence that the deployment does not have',
        why: 'Both instances share one zone and one config push. A zone fault or a bad push takes both down at once, so the pair is close to 99%, not 99.99%.',
        fix: 'Put the instances in two zones, deploy config to one instance at a time with a health gate, and state the correlated failures that remain.',
      },
      {
        lines: [33, 34, 36],
        title: 'The failover limit is shorter than the normal pauses of the writer',
        why: 'A 900 ms lag at p99.9 delays a 500 ms heartbeat often. One missed heartbeat then promotes the other instance while the old writer still runs. That gives two writers. The "under 1 s" result on line 36 is the cost of the false alarms, not a benefit.',
        fix: 'Set the limit above the measured pauses, for example 3 missed heartbeats at 1 s, or use a phi accrual detector. Fence the old writer (18.6), and move the export job off the event loop.',
      },
    ],
    decoys: [
      {
        lines: [23, 25, 26],
        why: 'An interval of 10 s with 2 failures to remove and 3 successes to add is a normal setting. It removes a dead target in about 20 s.',
      },
      {
        lines: [18],
        why: 'A deregistration delay of 30 s lets in-flight requests finish during a deploy. It is a normal value for short API requests.',
      },
    ],
    explanation:
      'The three defects interact. The health check cannot see a slow node, the redundancy fails as one unit, and the failover fires on normal pauses. Each claim in a design note needs the failure model that it covers.',
  },
  retrieval: [
    {
      id: '18.1.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 09:12 the p99 of the payments API rises from 180 ms to 4.2 s. The p50 stays at 40 ms. The ALB has 12 targets. Diagnose, mitigate, and record the timeline.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'p99 target_processing_time by target (ALB access logs, Athena)',
                unit: 's',
                x: ['09:00', '09:05', '09:10', '09:15', '09:20', '09:25'],
                series: [
                  { label: '10.0.3.27 (i-0c4e7a19f2b3d5e68)', points: [0.17, 0.18, 0.9, 4.1, 4.2, 4.2] },
                  { label: 'other 11 targets (max)', points: [0.18, 0.18, 0.19, 0.18, 0.19, 0.18] },
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'HealthyHostCount, target group payments',
                unit: 'targets',
                x: ['09:00', '09:05', '09:10', '09:15', '09:20', '09:25'],
                series: [{ label: 'healthy', points: [12, 12, 12, 12, 12, 12] }],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'ALB access log and instance log, 09:14',
                language: 'log',
                lines: [
                  'https 2026-11-30T09:14:03.512345Z app/payments-alb/50dc6c495c0c9188 203.0.113.24:51544 10.0.3.27:8080 0.000 4.012 0.000 201 201 512 334 "POST https://pay.example.com:443/v1/payments HTTP/1.1" "okhttp/4.12.0" TLS_AES_128_GCM_SHA256 TLSv1.3 ...',
                  'https 2026-11-30T09:14:03.530112Z app/payments-alb/50dc6c495c0c9188 198.51.100.7:40122 10.0.1.14:8080 0.000 0.038 0.000 201 201 498 334 "POST https://pay.example.com:443/v1/payments HTTP/1.1" "okhttp/4.12.0" TLS_AES_128_GCM_SHA256 TLSv1.3 ...',
                  '{"level":"warn","time":"2026-11-30T09:14:07.611Z","host":"i-0c4e7a19f2b3d5e68","msg":"journal append slow","err":"write timeout after 4000 ms","path":"/var/lib/payments/journal"}',
                ],
              },
            },
          ],
          prompt: 'Which failure model fits the evidence?',
          options: [
            {
              id: 'a',
              text: 'A fail-slow gray failure on one instance: its disk writes are slow, and its health check still passes.',
              correct: true,
              why: 'Only one target is slow, the replies are correct but late, and the health count stays at 12. The instance log names the slow local journal write.',
            },
            {
              id: 'b',
              text: 'A crash-stop failure of one instance.',
              correct: false,
              why: 'A crashed instance would fail its health checks and return no replies. This instance returns 201 after 4 s.',
            },
            {
              id: 'c',
              text: 'A network partition between the ALB and one zone.',
              correct: false,
              why: 'A partition would affect all targets in that zone and would fail their health checks. The other 11 targets are fast.',
            },
            {
              id: 'd',
              text: 'A Byzantine failure: the instance returns wrong data.',
              correct: false,
              why: 'Nothing shows wrong data. The status codes and sizes match the fast instance. The fault is in the timing.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'Each instance keeps a warm pool of 20 database connections. Traffic is 1,500 requests per second. The ALB uses round robin.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Deregister i-0c4e7a19f2b3d5e68 from the target group, then confirm that the p99 returns to about 180 ms.',
              correct: true,
              why: 'Removing one instance of 12 costs about 8% of capacity and removes the whole slow group. It is fast and reversible. The disk investigation can follow.',
            },
            {
              id: 'b',
              text: 'Restart all instances to refill their connection pools.',
              correct: false,
              why: 'The disk fault is on one host and stays after a restart. Eleven healthy instances lose their warm pools and their in-flight requests, and the slow instance comes back with the same disk.',
            },
            {
              id: 'c',
              text: 'Raise the ALB idle timeout from 60 s to 120 s.',
              correct: false,
              why: 'No connection is idle for 60 s, and no request fails on the idle timeout. The fault is in the disk of one instance.',
            },
            {
              id: 'd',
              text: 'Scale out by 4 instances.',
              correct: false,
              why: 'The bad instance still gets 1 of 16 shares, which is 6% of requests. That is still above 1%, so the p99 stays near 4 s.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'After deregistration at 09:31, the p99 is 182 ms at 09:34. You write the incident timeline.',
            },
          ],
          prompt: 'Which timeline is correct and complete?',
          options: [
            {
              id: 'a',
              text: '09:16 detect: p99 alert 4.2 s, p50 flat. 09:24 diagnose: one target slow in access logs, journal write timeouts, health 12/12. 09:31 mitigate: deregister i-0c4e. 09:34 verify: p99 182 ms.',
              correct: true,
              why: 'Each line has a time, an action, and its evidence. Verification uses the user-facing p99, the same signal that detected the incident.',
            },
            {
              id: 'b',
              text: '09:16 detect: p99 alert. 09:24 root cause: EBS volume degraded. 09:40 fix: replace the volume. 09:45 verify: health checks green.',
              correct: false,
              why: 'It has no mitigation step, and the fix came later than needed. Health checks were green during the whole incident, so they cannot verify recovery.',
            },
            {
              id: 'c',
              text: '09:16 detect: health check alert. 09:24 diagnose: slow instance. 09:31 mitigate: deregister. 09:34 verify: p99 182 ms.',
              correct: false,
              why: 'No health check alert fired, because the check stayed green. A wrong detect line hides the detection gap, which is the main lesson for the postmortem.',
            },
            {
              id: 'd',
              text: '09:16 detect: p99 alert. 09:31 mitigate: deregister. 09:34 verify: p99 182 ms.',
              correct: false,
              why: 'The diagnose line and its evidence are missing. Without them, a reader cannot see why the team removed this instance and not another.',
            },
          ],
        },
      ],
      debrief: [
        'Per-target latency found the instance in one step. The health count stayed at 12, which is the sign of a gray failure.',
        'The first action removed one instance. It was fast, cheap, and reversible. Restarting all instances would have hurt the healthy ones and kept the fault.',
        'The timeline records detect, diagnose, mitigate, and verify with evidence. The detection gap becomes a follow-up item: a latency limit in the local health signal.',
      ],
      explanation:
        'A gray failure shows as one outlier in a per-target split while aggregate health is green. Remove the one bad node first, then find its cause.',
    },
    {
      id: '18.1.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd18-1-failure-models',
      prompt: 'Match each incident description to its failure model.',
      pairs: [
        {
          id: 'a',
          left: 'The inventory process exits after a fatal error, and nothing restarts it. Callers get `ECONNREFUSED` at once.',
          right: 'Crash-stop',
        },
        {
          id: 'b',
          left: 'A worker restarts 20 s after an OOM kill. Its in-memory dedupe set is empty, and it processes 300 messages a second time.',
          right: 'Crash-recovery',
        },
        {
          id: 'c',
          left: 'A faulty NIC on one host drops 2% of packets in one direction. Some calls to it never get a reply.',
          right: 'Omission',
        },
        {
          id: 'd',
          left: 'The network disk of one instance needs 4 s per write. Its replies are correct, but late.',
          right: 'Timing (fail-slow)',
        },
        {
          id: 'e',
          left: 'After a memory fault, a cache node returns 200 with corrupt values for some keys.',
          right: 'Byzantine (arbitrary)',
        },
      ],
      explanation:
        'Classify by what the caller sees and what survives: no connection, lost memory, lost messages, late correct replies, or wrong replies. Each model needs its own detector.',
    },
    {
      id: '18.1.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'Two replicas each have 99% availability and fail independently. The service is up when at least one replica is up. How many minutes per 30-day month is the pair down?',
      unit: 'minutes',
      answer: 4.32,
      tolerance: { kind: 'abs', value: 0.5 },
      steps: [
        'Each replica is down 1% of the time: 0.01.',
        'If the failures are independent, both are down 0.01 × 0.01 = 0.0001 of the time.',
        'A 30-day month has 30 × 24 × 60 = 43,200 minutes.',
        'Downtime: 43,200 × 0.0001 = 4.32 minutes.',
      ],
      explanation:
        'The number holds only for independent failures. With one zone or one config push for both replicas, the pair downtime is close to the single-replica value of 432 minutes.',
    },
    {
      id: '18.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An ALB uses least-outstanding-requests routing to 5 instances. A bad config makes one instance return 500 to every request in 1 ms. Its health check is a static 200. What share of the traffic does that instance get?',
      options: [
        {
          id: 'a',
          text: 'Much more than 20%, because it finishes requests fast and always has the fewest outstanding requests.',
          correct: true,
          why: 'The algorithm prefers the target with the fewest open requests. A node that fails in 1 ms is almost always idle, so it attracts more traffic and the error rate grows.',
        },
        {
          id: 'b',
          text: 'About 20%, the same as each other instance.',
          correct: false,
          why: 'That is the behavior of round robin. Least outstanding requests reacts to how fast each target finishes.',
        },
        {
          id: 'c',
          text: 'Almost none, because the ALB stops routing to targets that return 500.',
          correct: false,
          why: 'Least outstanding requests does not look at status codes. Only the health check or anomaly mitigation removes a target, and the health check passes.',
        },
        {
          id: 'd',
          text: 'Less than 20%, because errors make the instance look busy.',
          correct: false,
          why: 'A fast error does not keep a request open. The instance looks less busy, not more.',
        },
      ],
      explanation:
        'A node that fails fast looks like the best node to a load-aware algorithm. The health decision must count real errors, not only a static route.',
    },
    {
      id: '18.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'c'],
      prompt:
        'A monitor marks a node dead after 2 missed heartbeats at an interval of 1 s. The node has stop-the-world GC pauses of up to 2.5 s twice per hour. What happens, and what is the better setting?',
      options: [
        {
          id: 'a',
          text: 'The monitor declares the node dead about twice per hour with no real fault. Set the limit above the longest normal pause, for example 5 s, or use a phi accrual detector.',
          correct: true,
          why: 'A 2.5 s pause misses two heartbeats. A limit above the measured pauses stops the false alarms, at the cost of slower detection of a real crash.',
        },
        {
          id: 'b',
          text: 'Nothing, because a GC pause is not a failure.',
          correct: false,
          why: 'The monitor cannot see why heartbeats stop. A pause and a crash look the same from outside.',
        },
        {
          id: 'c',
          text: 'Lower the interval to 100 ms so that the monitor gets more samples.',
          correct: false,
          why: 'During a 2.5 s pause the node sends no heartbeats at any interval. A shorter interval with the same count limit detects the pause sooner and makes the false alarms worse.',
        },
        {
          id: 'd',
          text: 'Raise the limit to 10 minutes so that no false alarm can happen.',
          correct: false,
          why: 'This stops false alarms, but a real crash then stays undetected for 10 minutes. The limit must balance both errors.',
        },
      ],
      explanation:
        'Every failure detector trades false alarms against detection time. Base the limit on measured pauses, and state the detection time in the design.',
    },
  ],
  checklist: [
    'The design names the failure models that it handles: crash, omission, slow reply, or wrong reply.',
    'The health signal can see a slow or failing request path on the instance, not only a live process.',
    'Each redundancy claim states which failures are correlated: zone, config push, shared dependency, certificate.',
    'The failure-detector limit is longer than the measured normal pauses, and the design states the detection time.',
    'The runbook for one bad node removes that node first. It does not restart all nodes.',
  ],
  glossary: [
    'partial-failure',
    'failure-model',
    'crash-stop-failure',
    'crash-recovery-failure',
    'omission-failure',
    'fail-slow',
    'byzantine-failure',
    'failure-detector',
    'phi-accrual-detector',
    'gray-failure',
    'differential-observability',
    'network-partition',
    'asymmetric-partition',
    'correlated-failure',
    'anomaly-mitigation',
  ],
};
