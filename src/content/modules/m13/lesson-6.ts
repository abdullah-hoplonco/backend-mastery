import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'saga',
    term: 'Saga',
    definition:
      'A multi-step business flow across services, built from local transactions. When a later step fails, compensating transactions undo the business effect of the earlier steps.',
  },
  {
    id: 'compensating-transaction',
    term: 'Compensating transaction',
    definition:
      'A step that undoes the business effect of an earlier saga step, such as a refund for a charge. It does not erase history. It must be idempotent and retriable.',
  },
  {
    id: 'semantic-lock',
    term: 'Semantic lock',
    definition:
      'A status on a row, such as `pending`, that tells other readers that a saga is still in progress for it. Other flows treat the row with care until the saga ends.',
  },
  {
    id: 'compensable-step',
    term: 'Compensable step',
    definition: 'A saga step that a compensating transaction can undo, such as a stock reservation or a shipment slot reservation.',
  },
  {
    id: 'pivot-step',
    term: 'Pivot step',
    definition:
      'The point of no return in a saga. If it succeeds, the saga must complete. Steps after it are retriable, and no earlier step is compensated any more.',
  },
  {
    id: 'retriable-step',
    term: 'Retriable step',
    definition:
      'A saga step after the pivot. It cannot fail for a business reason, so the saga retries it until it succeeds. An email or a shipment confirmation are examples.',
  },
  {
    id: 'choreography',
    term: 'Choreography',
    definition:
      'A saga style where each service reacts to events from the others. No single component holds the flow state, the timeouts, or the owner of each compensation.',
  },
  {
    id: 'orchestration',
    term: 'Orchestration',
    definition:
      'A saga style where one coordinator stores the flow state, calls each step, sets each timeout, and runs the compensations.',
  },
  {
    id: 'workflow-engine',
    term: 'Workflow engine',
    definition:
      'A service that runs orchestrations durably. It stores the state of each execution, retries steps, and keeps timers that survive restarts.',
    aws: 'AWS Step Functions (Standard, Express)',
    gcp: 'Workflows',
    azure: 'Durable Functions; Logic Apps',
  },
  {
    id: 'durable-execution',
    term: 'Durable execution',
    definition:
      'A model where workflow code runs as if it never stops. The engine records each step result in a history, and after a crash it rebuilds the state from that history. Temporal is an example.',
  },
  {
    id: 'deterministic-replay',
    term: 'Deterministic replay',
    definition:
      'The way a durable-execution engine rebuilds state: it runs the workflow code again against the history. The code must make the same decisions in the same order every time.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-6-saga-steps',
    title: 'A saga with compensations',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'st', kind: 'service', label: 'Stock', sub: 'local tx', col: 0, row: 0 },
      { id: 'pay', kind: 'service', label: 'Payment', sub: 'local tx', col: 1, row: 0 },
      { id: 'sh', kind: 'service', label: 'Shipping', sub: 'local tx', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'compensations', sub: 'reverse order', col: 1, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'st', to: 'pay', kind: 'async', label: 'reserved' },
      { id: 'f2', from: 'pay', to: 'sh', kind: 'async', label: 'charged' },
      { id: 'b1', from: 'sh', to: 'pay', kind: 'async', label: 'refund', labelSide: 'b' },
      { id: 'b2', from: 'pay', to: 'st', kind: 'async', label: 'release', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Stock reserves the items in its own database and marks them `pending`. This is a local transaction.',
        active: ['st', 'f1'],
        packet: 'f1',
      },
      {
        caption: 'Payment charges the card in its own database and with the provider.',
        active: ['pay', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'Shipping cannot create the shipment. No transaction covers all three services, so nothing rolls back by itself.',
        active: ['sh'],
        failed: ['sh'],
      },
      {
        caption: 'The saga runs the compensations in reverse order. First Payment refunds the charge.',
        active: ['sh', 'pay', 'b1', 'n'],
        packet: 'b1',
      },
      {
        caption: 'Then Stock releases the reservation. The business effect is undone, but the history of both steps stays.',
        active: ['pay', 'st', 'b2', 'n'],
        packet: 'b2',
      },
    ],
  },
  {
    id: 'd13-6-step-types',
    title: 'Step types and their order',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 's1', kind: 'process', label: 'reserve stock', col: 0, row: 0 },
      { id: 's2', kind: 'process', label: 'reserve slot', sub: 'carrier', col: 1, row: 0 },
      { id: 's3', kind: 'process', label: 'charge card', col: 2, row: 0 },
      { id: 's4', kind: 'process', label: 'confirm + email', col: 3, row: 0 },
      { id: 't1', kind: 'note', label: 'compensable', sub: 'undo: release', col: 0, row: 1 },
      { id: 't2', kind: 'note', label: 'compensable', sub: 'undo: release', col: 1, row: 1 },
      { id: 't3', kind: 'note', label: 'pivot', sub: 'no return', col: 2, row: 1 },
      { id: 't4', kind: 'note', label: 'retriable', sub: 'retry to success', col: 3, row: 1 },
    ],
    edges: [
      { id: 'o1', from: 's1', to: 's2', kind: 'link' },
      { id: 'o2', from: 's2', to: 's3', kind: 'link' },
      { id: 'o3', from: 's3', to: 's4', kind: 'link' },
      { id: 'k1', from: 's1', to: 't1', kind: 'link' },
      { id: 'k2', from: 's2', to: 't2', kind: 'link' },
      { id: 'k3', from: 's3', to: 't3', kind: 'link' },
      { id: 'k4', from: 's4', to: 't4', kind: 'link' },
    ],
  },
  {
    id: 'd13-6-step-markers',
    title: 'Checkout saga steps with hidden types',
    cols: 4,
    rows: 1,
    nodes: [
      { id: 'a', kind: 'process', label: 'A reserve stock', col: 0, row: 0 },
      { id: 'b', kind: 'process', label: 'B reserve slot', col: 1, row: 0 },
      { id: 'c', kind: 'process', label: 'C charge card', col: 2, row: 0 },
      { id: 'd', kind: 'process', label: 'D send email', col: 3, row: 0 },
    ],
    edges: [
      { id: 'm1', from: 'a', to: 'b', kind: 'link' },
      { id: 'm2', from: 'b', to: 'c', kind: 'link' },
      { id: 'm3', from: 'c', to: 'd', kind: 'link' },
    ],
  },
  {
    id: 'd13-6-choreo-vs-orch',
    title: 'Choreography and orchestration',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cs', kind: 'service', label: 'Stock', col: 0, row: 0 },
      { id: 'ct', kind: 'queue', label: 'order-events', sub: 'topic', col: 0, row: 1 },
      { id: 'cp', kind: 'service', label: 'Payment', col: 1, row: 0 },
      { id: 'ch', kind: 'service', label: 'Shipping', col: 1, row: 2 },
      { id: 'oo', kind: 'service', label: 'orchestrator', sub: 'flow state', col: 2, row: 1 },
      { id: 'os', kind: 'service', label: 'Stock', col: 3, row: 0 },
      { id: 'op', kind: 'service', label: 'Payment', col: 3, row: 1 },
      { id: 'oh', kind: 'service', label: 'Shipping', col: 3, row: 2 },
    ],
    edges: [
      { id: 'c1', from: 'cs', to: 'ct', kind: 'async', label: 'reserved' },
      { id: 'c2', from: 'ct', to: 'cp', kind: 'async' },
      { id: 'c3', from: 'cp', to: 'ct', kind: 'async', label: 'charged', labelSide: 'b' },
      { id: 'c4', from: 'ct', to: 'ch', kind: 'async' },
      { id: 'o1', from: 'oo', to: 'os', kind: 'sync', label: 'reserve' },
      { id: 'o2', from: 'oo', to: 'op', kind: 'sync', label: 'charge' },
      { id: 'o3', from: 'oo', to: 'oh', kind: 'sync', label: 'ship' },
    ],
    groups: [
      { id: 'gc', label: 'choreography', col: 0, row: 0, w: 2, h: 3 },
      { id: 'go', label: 'orchestration', col: 2, row: 0, w: 2, h: 3 },
    ],
    steps: [
      {
        caption: 'Choreography: Stock publishes `reserved`. Payment reacts and publishes `charged`. Shipping reacts to `charged`.',
        active: ['gc', 'cs', 'ct', 'cp', 'ch', 'c1', 'c2', 'c3', 'c4'],
        packet: 'c3',
      },
      {
        caption: 'If Shipping fails, it must publish an event that Payment and Stock react to. If nobody wrote that path, the order stays charged and not shipped.',
        active: ['ch', 'ct'],
        failed: ['ch'],
      },
      {
        caption: 'Orchestration: one coordinator calls each step, stores the state, and sets each timeout.',
        active: ['go', 'oo', 'os', 'op', 'oh', 'o1', 'o2', 'o3'],
        packet: 'o2',
      },
      {
        caption: 'If Shipping fails, the orchestrator runs the compensations it holds. Each stuck flow is visible in one place.',
        active: ['oo', 'oh', 'op', 'os'],
        failed: ['oh'],
      },
    ],
  },
  {
    id: 'd13-6-engine',
    title: 'Workflow engine',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'h', kind: 'datastore', label: 'history', sub: 'inputs + outputs', col: 0, row: 0 },
      { id: 'e', kind: 'service', label: 'workflow engine', sub: 'Step Functions', col: 1, row: 0 },
      { id: 'n', kind: 'note', label: 'retries + timers', sub: 'survive restarts', col: 2, row: 0 },
      { id: 'w', kind: 'process', label: 'task workers', col: 1, row: 1 },
      { id: 'x', kind: 'external', label: 'card API', col: 2, row: 1 },
    ],
    edges: [
      { id: 'eh', from: 'e', to: 'h', kind: 'sync', label: 'each state' },
      { id: 'ew', from: 'e', to: 'w', kind: 'sync', label: 'task' },
      { id: 'wx', from: 'w', to: 'x', kind: 'sync', label: 'charge + key' },
    ],
  },
];

export const lesson: Lesson = {
  id: '13.6',
  title: 'Sagas: orchestration and choreography',
  minutes: 25,
  objectives: [
    'Select a workflow engine or choreography for a multi-step flow, and order its steps and compensations.',
    'Find a missing or non-idempotent compensation, and a step that cannot be undone placed before a step that can fail.',
    'Write a decision note for the orchestration model, with the rejected option and its cost.',
  ],
  pretest: [
    {
      id: '13.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Four services handle an order through events: reserve stock, charge card, create shipment, send confirmation. Shipping fails for 0.4% of orders and logs an error. No service listens for a shipping failure. What happens to those orders?',
      options: [
        {
          id: 'a',
          text: 'The customer is charged, the stock stays reserved, and nothing is shipped. Nobody is told.',
          correct: true,
          why: 'Each service finished its own step. No component owns the flow, so no component starts the refund or the stock release.',
        },
        {
          id: 'b',
          text: 'The charge rolls back, because the order did not complete.',
          correct: false,
          why: 'The charge committed in another service and with the card provider. No transaction spans the services.',
        },
        {
          id: 'c',
          text: 'The message broker retries the shipment until it succeeds.',
          correct: false,
          why: 'Retries help with transient errors. A business failure, such as no carrier for the address, fails on every attempt.',
        },
      ],
      explanation:
        'A multi-step flow across services needs an owner for each failure path. Without one, a failure leaves the earlier steps in place.',
    },
    {
      id: '13.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Why do most designs reject a two-phase commit across the order, payment, and shipping services?',
      options: [
        {
          id: 'a',
          text: 'It blocks: if one participant or the coordinator fails at the wrong moment, the others hold locks and wait.',
          correct: true,
          why: 'Participants that voted yes cannot decide alone. Their locks stay until the coordinator recovers, which can stop the whole flow.',
        },
        {
          id: 'b',
          text: 'It cannot guarantee atomicity.',
          correct: false,
          why: 'Atomicity is the point of two-phase commit. The cost is availability and blocking, not a lack of atomicity.',
        },
        {
          id: 'c',
          text: 'Databases do not support it.',
          correct: false,
          why: 'PostgreSQL supports `PREPARE TRANSACTION`. The problem is that external APIs, such as a card provider, do not take part.',
        },
      ],
      explanation:
        'A saga gives up isolation and atomic rollback. In return, each service commits locally and the flow keeps moving when one service is slow.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An order flow spans four services: reserve stock, charge card, create shipment, send confirmation. An agent wired it with events, so each service reacts to the event of the service before it.',
    },
    {
      kind: 'p',
      text: 'Shipment creation fails for 0.4% of orders, and no service owns the refund. Each month, 1,900 orders are charged and never shipped. Support finds them only from customer complaints. You must order the steps, select the model, and write the decision note.',
    },
  ],
  segments: [
    {
      id: '13.6.s1',
      heading: 'Why a saga',
      blocks: [
        {
          kind: 'p',
          text: 'Each service has its own database, so one ACID transaction cannot cover all steps. Two-phase commit across services blocks when the coordinator or a participant fails, and card APIs do not take part. So most designs reject it.',
        },
        {
          kind: 'p',
          text: 'A {{term:saga|saga}} runs a sequence of local transactions. Each step has a {{term:compensating-transaction|compensating transaction}} that undoes its business effect. Other readers can see the middle states, so a step marks its rows `pending`: a {{term:semantic-lock|semantic lock}}.',
        },
        { kind: 'diagram', diagramId: 'd13-6-saga-steps', caption: 'Step through a failed shipment and its compensations.' },
      ],
    },
    {
      id: '13.6.s2',
      heading: 'Step types and order',
      blocks: [
        {
          kind: 'list',
          items: [
            'A {{term:compensable-step|compensable step}} can be undone, such as a stock reservation.',
            'The {{term:pivot-step|pivot step}} is the point of no return. After it succeeds, the saga must complete.',
            'A {{term:retriable-step|retriable step}} comes after the pivot. It cannot fail for a business reason, so it retries until success.',
          ],
        },
        { kind: 'diagram', diagramId: 'd13-6-step-types', caption: 'Compensable steps first, then the pivot, then retriable steps.' },
        {
          kind: 'p',
          text: 'Put effects that cannot be undone, such as an email or a payout, after the pivot. Compensations run in reverse order. They must be idempotent and retriable, and they must not fail for a business reason.',
        },
        {
          kind: 'ask',
          question: 'Shipment creation can fail because no carrier serves the address. Why is it wrong to place it after the card charge?',
          answer:
            'A step after the pivot must not fail for a business reason. If it does, the saga must refund the charge, and the charge was not the pivot after all. Move a compensable "reserve shipment slot" step before the charge.',
        },
      ],
    },
    {
      id: '13.6.s3',
      heading: 'Choreography or orchestration',
      blocks: [
        {
          kind: 'p',
          text: 'In {{term:choreography|choreography}}, each service reacts to events. No one place holds the flow state, the timeouts, or the owner of a compensation. In {{term:orchestration|orchestration}}, one coordinator stores the state, calls each step, sets each timeout, and runs the compensations.',
        },
        { kind: 'diagram', diagramId: 'd13-6-choreo-vs-orch', caption: 'Step through the same failure in both styles.' },
        {
          kind: 'table',
          head: ['Choose', 'When'],
          rows: [
            ['Choreography', 'Two or three steps, clear owners, no long waits, and teams that own their own reactions'],
            ['Orchestration', 'More steps, timeouts or long waits, compensations, or a need to see each stuck flow'],
          ],
        },
      ],
    },
    {
      id: '13.6.s4',
      heading: 'Workflow engines: two facts that change a review',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:workflow-engine|workflow engine}} stores the flow state, retries each step, and keeps timers that survive restarts. Step Functions Standard runs up to 1 year with exactly-once workflow execution. Express runs up to 5 minutes.',
        },
        { kind: 'diagram', diagramId: 'd13-6-engine', caption: 'The engine records each state in the history and calls the task workers.' },
        {
          kind: 'list',
          items: [
            'Task retries repeat calls. Exactly-once applies to the workflow, not to the tasks, so each task call needs a stable {{term:idempotency-key|idempotency key}}, such as `order:{id}:charge`.',
            'In {{term:durable-execution|durable execution}} engines, such as Temporal or Durable Functions, {{term:deterministic-replay|deterministic replay}} runs the workflow code again. That code must not call the clock, random values, or the network directly.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The execution history stores each state input and output. Everyone with read access to the history sees them. Never put card numbers, CVCs, or secrets in workflow state.',
        },
      ],
    },
  ],
  worked: {
    title: 'Order the checkout saga and select the model',
    problem: [
      {
        kind: 'p',
        text: 'Checkout has four steps: reserve stock, charge card, create shipment, send confirmation. The carrier can take up to 3 days to confirm. Order the steps and the compensations, and select the model.',
      },
    ],
    steps: [
      {
        text: 'Classify the steps. Reserve stock is compensable. The charge is the pivot. Shipment and confirmation are retriable.',
        fade: 1,
      },
      {
        text: 'Check the rule. Shipment creation can fail for a business reason, so it is not retriable. Add a compensable "reserve shipment slot" step before the charge.',
        fade: 2,
      },
      {
        text: 'Order: reserve stock → reserve shipment slot → charge card → confirm shipment → send confirmation.',
        fade: 0,
      },
      { text: 'List the compensations in reverse: release the slot, then release the stock.', fade: 1 },
      { text: 'Set the keys: each call uses `order:{id}:{step}`, and so does each compensation.', fade: 0 },
      {
        text: 'Select orchestration with Step Functions Standard: five steps, compensations, timeouts, and a 3-day carrier wait. Express stops at 5 minutes.',
        fade: 0,
      },
      {
        text: 'Write the decision note. Reject choreography, because no component would own the compensations or show stuck orders.',
        fade: 2,
      },
    ],
    result:
      'Nothing that cannot be undone runs before the last step that can fail. Each compensation has an owner and a key. The orchestrator makes every stuck order visible.',
  },
  failureModes: [
    {
      title: 'Missing compensation',
      symptom: 'Customers are charged for orders that never ship.',
      signals:
        'A growing count of orders with `payment = captured` and `shipment = failed` older than 1 h. No refund events exist for them.',
      fix: 'Give each compensation an owner, and alert on sagas that stay in one state longer than its timeout.',
    },
    {
      title: 'Compensation runs twice',
      symptom: 'Customers get two refunds for one failed order.',
      signals: 'The provider shows two refunds for one order. The refund task retried after a timeout, with no idempotency key.',
      fix: 'Give each compensation step its own key, such as `order:{id}:refund`, and check the status before a retry.',
    },
    {
      title: 'Non-deterministic workflow code',
      symptom: 'After a deploy, running workflows stop moving. New workflows run as normal.',
      signals:
        'Workers log a nondeterminism error for each old execution, and workflow task failures rise. The new code added a step before an existing step, so replay does not match the history.',
      fix: 'Version workflow changes so running executions keep the old path. Use the engine APIs for time and side effects.',
    },
  ],
  drill: {
    id: '13.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the order workflow as a Step Functions state machine. The design note is at the top. Review the note and the definition. Mark every line with a defect.',
    artifact: {
      title: 'Order workflow: design note and ASL definition (agent output)',
      language: 'json',
      lines: [
        '// Design note: "Order workflow"',
        '// State machine type: STANDARD. The carrier can take up to 3 days to confirm.',
        '// Input: { orderId, items, total, address, payment: { cardNumber, cvc, expiry } }',
        '// Each task is a Lambda function. Errors retry as configured below.',
        '{',
        '  "Comment": "Order workflow",',
        '  "StartAt": "ReserveStock",',
        '  "States": {',
        '    "ReserveStock": {',
        '      "Type": "Task",',
        '      "Resource": "arn:aws:states:::lambda:invoke",',
        '      "Parameters": { "FunctionName": "reserve-stock", "Payload": { "orderId.$": "$.orderId", "items.$": "$.items",',
        '        "idempotencyKey.$": "States.Format(\'order:{}:reserve\', $.orderId)" } },',
        '      "ResultPath": "$.reservation",',
        '      "Retry": [{ "ErrorEquals": ["States.TaskFailed"], "IntervalSeconds": 2, "MaxAttempts": 3, "BackoffRate": 2.0 }],',
        '      "Next": "ChargeCard"',
        '    },',
        '    "ChargeCard": {',
        '      "Type": "Task",',
        '      "Resource": "arn:aws:states:::lambda:invoke",',
        '      "Parameters": { "FunctionName": "charge-card", "Payload": { "orderId.$": "$.orderId", "amount.$": "$.total",',
        '        "card.$": "$.payment" } },',
        '      "ResultPath": "$.charge",',
        '      "Retry": [{ "ErrorEquals": ["States.ALL"], "IntervalSeconds": 5, "MaxAttempts": 3, "BackoffRate": 2.0 }],',
        '      "Next": "CreateShipment"',
        '    },',
        '    "CreateShipment": {',
        '      "Type": "Task",',
        '      "Resource": "arn:aws:states:::lambda:invoke.waitForTaskToken",',
        '      "Parameters": { "FunctionName": "create-shipment", "Payload": { "orderId.$": "$.orderId", "address.$": "$.address",',
        '        "taskToken.$": "$$.Task.Token" } },',
        '      "TimeoutSeconds": 259200,',
        '      "ResultPath": "$.shipment",',
        '      "Catch": [{ "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "OrderFailed" }],',
        '      "Next": "SendConfirmation"',
        '    },',
        '    "SendConfirmation": {',
        '      "Type": "Task",',
        '      "Resource": "arn:aws:states:::lambda:invoke",',
        '      "Parameters": { "FunctionName": "send-confirmation", "Payload": { "orderId.$": "$.orderId", "idempotencyKey.$": "States.Format(\'order:{}:confirm\', $.orderId)" } },',
        '      "Retry": [{ "ErrorEquals": ["States.ALL"], "IntervalSeconds": 30, "MaxAttempts": 10, "BackoffRate": 2.0 }],',
        '      "End": true',
        '    },',
        '    "OrderFailed": { "Type": "Fail", "Error": "ShipmentFailed", "Cause": "Carrier rejected the shipment" }',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [21, 24],
        title: 'The charge retries with no idempotency key',
        why: '`States.ALL` also matches a timeout or a Lambda error after the provider already charged. Each retry is a new charge, so one order can be charged up to 4 times. The reserve step has a key; the charge step does not.',
        fix: 'Pass `idempotencyKey` = `order:{orderId}:charge` to the charge call, and retry only transient errors.',
      },
      {
        lines: [34, 44],
        title: 'A shipment failure ends the workflow with no compensation',
        why: 'The `Catch` goes straight to a `Fail` state. The card stays charged and the stock stays reserved. This is the scenario defect, now inside the orchestrator. `ChargeCard` also has no `Catch`, so a declined card leaves the stock reserved.',
        fix: 'Route the `Catch` to `RefundCharge`, then `ReleaseStock`, each with its own key and retries, and only then to `OrderFailed`. Add a `Catch` on `ChargeCard` that goes to `ReleaseStock`. Better: reserve a shipment slot before the charge.',
      },
      {
        lines: [3, 22],
        title: 'Card number and CVC in the workflow state',
        why: 'The state input and every task input are stored in the execution history. Everyone who can read executions sees the full card number and the CVC. Storing a CVC after authorization is also forbidden by PCI DSS.',
        fix: 'Tokenize the card before the workflow starts. Pass only a payment-method token, and give history access to as few roles as possible.',
      },
    ],
    decoys: [
      {
        lines: [2],
        why: 'STANDARD is correct for a flow that waits up to 3 days. An Express workflow stops at 5 minutes.',
      },
      {
        lines: [32],
        why: '`TimeoutSeconds: 259200` is 3 days, which matches the carrier wait. Without it, the task token wait could last up to the 1-year limit.',
      },
    ],
    explanation:
      'The definition looks complete: retries on every task, a catch, a timeout, and the right type. But the charge is not safe to retry, the failure path undoes nothing, and the state holds card data. For each step, ask what a retry repeats, who undoes it, and who can read its input.',
  },
  retrieval: [
    {
      id: '13.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A checkout flow has five steps, two compensations, and a carrier wait of up to 3 days. Support must see every order that is stuck. Which model do you select?',
      options: [
        {
          id: 'a',
          text: 'Orchestration in a workflow engine, such as Step Functions Standard.',
          correct: true,
          why: 'One coordinator owns the state, the 3-day timer, and each compensation. Every stuck execution is visible in one place.',
        },
        {
          id: 'b',
          text: 'Choreography with events between the services.',
          correct: false,
          why: 'Five steps with compensations and long waits spread the flow logic across services. No component owns the timeouts or shows the stuck orders.',
        },
        {
          id: 'c',
          text: 'Step Functions Express, because it costs less per execution.',
          correct: false,
          why: 'Express workflows stop at 5 minutes. A 3-day wait cannot run in one.',
        },
        {
          id: 'd',
          text: 'A two-phase commit across the services.',
          correct: false,
          why: 'It blocks when one participant fails, and the card provider and carrier cannot take part.',
        },
      ],
      explanation:
        'Choose choreography for short flows with clear owners. Choose orchestration when the flow has many steps, long waits, compensations, or a need to see each stuck flow.',
    },
    {
      id: '13.6.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Fill in the decision note for the checkout flow. Complete each blank: Decision: ___. Context: ___. Rejected option: ___, because ___. Cost of the decision: ___. Revisit when: ___.',
      modelAnswer: [
        'Decision: orchestrate the checkout saga in Step Functions Standard.',
        'Context: five steps, two compensations, a carrier wait of up to 3 days, and 1,900 charged-but-not-shipped orders each month with choreography.',
        'Rejected option: choreography, because no service owns the compensations or the timeouts, and stuck orders are not visible.',
        'Cost: a central component to operate, per-state-transition billing, and coupling of the flow to one team.',
        'Revisit when: the flow drops to two or three steps with no long waits, or transition cost becomes a large share of the order cost.',
      ],
      rubric: [
        { id: 'a', text: 'States the decision: orchestration, with the engine and its type.' },
        { id: 'b', text: 'Gives context with facts: step count, compensations, the long wait, and the current failure count.' },
        { id: 'c', text: 'Names choreography as the rejected option, with the reason: no owner for compensations or timeouts.' },
        { id: 'd', text: 'States a real cost of the decision, such as operations, billing per transition, or coupling.' },
        { id: 'e', text: 'Gives a revisit trigger that someone can check.' },
      ],
      passCount: 4,
      explanation:
        'A decision note names what you chose, what you rejected, and what you pay. The revisit trigger tells a later reader when the decision stops being right.',
    },
    {
      id: '13.6.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt:
        'The saga is: reserve stock → reserve shipment slot → charge card → confirm shipment → send confirmation. The charge is declined. Put the actions that follow in order.',
      items: [
        { id: 'a', text: 'Record the charge step as failed. The pivot did not succeed, so the saga compensates.' },
        { id: 'b', text: 'Release the shipment slot, with the key `order:{id}:release-slot`.' },
        { id: 'c', text: 'Release the stock reservation, with the key `order:{id}:release-stock`.' },
        { id: 'd', text: 'Set the order to `cancelled` and remove the `pending` mark.' },
      ],
      explanation:
        'Compensations run in reverse order of the forward steps. The order status changes last, so readers see `pending` until the saga ends.',
    },
    {
      id: '13.6.r4',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd13-6-step-markers',
      prompt: 'The diagram shows the checkout saga steps A to D. Match each step to its type.',
      pairs: [
        { id: 'a', left: 'A reserve stock', right: 'Compensable: undo by releasing the stock' },
        { id: 'b', left: 'B reserve slot', right: 'Compensable: undo by releasing the carrier slot' },
        { id: 'c', left: 'C charge card', right: 'Pivot: after success, the saga must complete' },
        { id: 'd', left: 'D send email', right: 'Retriable: retry until success, never undone' },
      ],
      explanation:
        'Steps that can be undone come first. The pivot comes next. Effects that cannot be undone, such as an email, come after the pivot.',
    },
    {
      id: '13.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team deploys a new version of a Temporal workflow. It adds a fraud-check activity before the existing charge activity. Executions that started before the deploy are still waiting for the carrier. What happens to them?',
      options: [
        {
          id: 'a',
          text: 'Their replay does not match the history, and workers report a nondeterminism error. Those executions stop moving.',
          correct: true,
          why: 'The history records a charge as the next step, but the new code schedules a fraud check. Replay detects the mismatch and fails the workflow task.',
        },
        {
          id: 'b',
          text: 'They run the fraud check at once, then continue.',
          correct: false,
          why: 'The engine does not change the past steps of running executions. It replays them, and the new code no longer matches.',
        },
        {
          id: 'c',
          text: 'They keep the old code automatically.',
          correct: false,
          why: 'Workers run the code they have. Keeping the old path needs explicit versioning, such as a patch marker.',
        },
      ],
      explanation:
        'Workflow code that replays must stay deterministic across deploys. Use the versioning API of the engine for every change to the step order.',
    },
    {
      id: '13.6.r6',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'An agent offers four versions of the `RefundCharge` compensation. Which one do you approve?',
      options: [
        {
          id: 'a',
          text: 'Call refund with the key `order:{id}:refund`. Retry with backoff until it succeeds, with no exit for a business reason. Alert if it is not done in 1 h.',
          correct: true,
          why: 'The key makes a retry safe, the retries make it finish, and the alert makes a stuck refund visible to a person.',
        },
        {
          id: 'b',
          text: 'Call refund once. If it fails, log the error and end the workflow.',
          correct: false,
          why: 'A compensation must finish. A single attempt leaves the customer charged after a transient error.',
        },
        {
          id: 'c',
          text: 'Call refund with a new random key on each retry, up to 10 times.',
          correct: false,
          why: 'A timeout followed by a retry with a new key can refund twice.',
        },
        {
          id: 'd',
          text: 'Check the order total first, and skip the refund if the total changed.',
          correct: false,
          why: 'A compensation must not fail or skip for a business reason. The charge happened, so the refund must happen.',
        },
      ],
      explanation:
        'A compensation is idempotent, retriable, and cannot fail for a business reason. If it still cannot finish, a person must know.',
    },
  ],
  checklist: [
    'Does each step that can be undone have an owner and an idempotent compensation?',
    'Is every effect that cannot be undone after the pivot step, and can no step after the pivot fail for a business reason?',
    'Does every step and every wait have a timeout, and is there an alert on sagas stuck in one state?',
    'Does each task call use a stable idempotency key, and is replayed workflow code deterministic?',
    'Do workflow inputs, outputs, and history leave out secrets and card data?',
  ],
  glossary: [
    'saga',
    'compensating-transaction',
    'semantic-lock',
    'compensable-step',
    'pivot-step',
    'retriable-step',
    'choreography',
    'orchestration',
    'workflow-engine',
    'durable-execution',
    'deterministic-replay',
  ],
};
