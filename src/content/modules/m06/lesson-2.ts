import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'rest-resource',
    term: 'Resource (REST)',
    definition:
      'A thing that an API names with a URI, such as one order or one customer. Clients act on it with HTTP methods. The URI is a noun, and the ID in it is stable and opaque.',
  },
  {
    id: 'resource-collection',
    term: 'Collection',
    definition:
      'A resource that contains other resources of one kind, such as `/orders`. A `GET` lists its members, and a `POST` creates a new member.',
  },
  {
    id: 'resource-representation',
    term: 'Representation',
    definition:
      'The state of a resource as the API sends or receives it, for example a JSON body. A `PUT` sends a full representation, and the server replaces the stored state with it.',
  },
  {
    id: 'sub-resource',
    term: 'Sub-resource',
    definition:
      'A resource under a parent resource that it belongs to, such as `/orders/{id}/items`. An action can also be a sub-resource, such as `POST /orders/{id}/cancellation`.',
  },
  {
    id: 'json-merge-patch',
    term: 'JSON Merge Patch',
    definition:
      'A partial-update format (RFC 7396, media type `application/merge-patch+json`). Fields in the body replace the stored fields, `null` removes a field, and absent fields do not change. Arrays are replaced as a whole.',
  },
  {
    id: 'if-match',
    term: 'If-Match header',
    definition:
      'A request header that carries the ETag that the client last read. The server applies the write only if the current ETag is the same. Otherwise it returns 412.',
  },
  {
    id: 'status-412',
    term: '412 Precondition Failed',
    definition:
      'The status code for a conditional request whose condition is false, for example an `If-Match` ETag that is no longer current. The client must read again before it writes.',
  },
  {
    id: 'status-428',
    term: '428 Precondition Required',
    definition:
      'The status code that a server sends when a write must be conditional but has no `If-Match` header (RFC 6585). It forces clients to use conditional writes.',
  },
  {
    id: 'status-409',
    term: '409 Conflict',
    definition:
      'The status code for a request that conflicts with the current state of the resource. An example is a cancel request for an order that has shipped. The same request fails again until the state changes.',
  },
  {
    id: 'status-202',
    term: '202 Accepted',
    definition:
      'The status code for a request that the server accepted but has not finished. The response points to an operation resource where the client can read the result later.',
  },
  {
    id: 'operation-resource',
    term: 'Operation resource',
    definition:
      'A resource that represents a long-running task, such as `/operations/9`. It has a status (running, succeeded, failed) and a link to the result. The client polls it with `GET`.',
    aws: 'Pattern used by many AWS APIs, for example Step Functions DescribeExecution',
    gcp: 'google.longrunning.Operation',
    azure: 'Azure-AsyncOperation header pattern',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-2-resource-tree',
    title: 'Resources, collections, and an action sub-resource',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'orders', kind: 'note', label: '/orders', sub: 'collection', col: 0, row: 0 },
      { id: 'order', kind: 'note', label: '/orders/{id}', sub: 'item', col: 1, row: 0 },
      { id: 'items', kind: 'note', label: 'items', sub: '/orders/{id}/items', col: 2, row: 0 },
      { id: 'cust', kind: 'note', label: '/customers/{id}', sub: 'item', col: 0, row: 1 },
      { id: 'cancel', kind: 'note', label: 'cancellation', sub: 'action resource', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'orders', to: 'order', kind: 'link', label: 'contains' },
      { id: 'l2', from: 'order', to: 'items', kind: 'link', label: 'owns' },
      { id: 'l3', from: 'order', to: 'cancel', kind: 'link', label: 'action' },
      { id: 'l4', from: 'cust', to: 'orders', kind: 'link', label: '?customer_id=' },
    ],
  },
  {
    id: 'd06-2-if-match',
    title: 'Two writers with If-Match',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ca', kind: 'client', label: 'Client A', sub: 'support tool', col: 0, row: 0 },
      { id: 'cb', kind: 'client', label: 'Client B', sub: 'partner sync', col: 0, row: 1 },
      { id: 'svc', kind: 'service', label: 'Orders svc', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'orders.version', col: 2, row: 0 },
    ],
    edges: [
      { id: 'pa', from: 'ca', to: 'svc', kind: 'sync', label: 'PUT' },
      { id: 'ra', from: 'svc', to: 'ca', kind: 'reply', label: 'reply', labelSide: 'b' },
      { id: 'pb', from: 'cb', to: 'svc', kind: 'sync', label: 'PUT' },
      { id: 'rb', from: 'svc', to: 'cb', kind: 'reply', label: 'reply', labelSide: 'b' },
      { id: 'w', from: 'svc', to: 'db', kind: 'sync', label: 'UPDATE if v7' },
    ],
    steps: [
      {
        caption: 'Both clients read order 123. Each reply has `ETag: "v7"`.',
        active: ['ca', 'cb', 'svc', 'ra', 'rb'],
        packet: 'ra',
      },
      {
        caption: 'Client A sends `PUT` with `If-Match: "v7"`.',
        active: ['ca', 'svc', 'pa'],
        packet: 'pa',
      },
      {
        caption: 'The service writes only if the version is still 7. The row becomes version 8, and A gets 200 with `ETag: "v8"`.',
        active: ['svc', 'db', 'w'],
        packet: 'w',
      },
      {
        caption: 'Client B sends `PUT` with `If-Match: "v7"`, 300 ms later.',
        active: ['cb', 'svc', 'pb'],
        packet: 'pb',
      },
      {
        caption: 'The version is now 8, so the condition is false. B gets 412 and must read the order again.',
        active: ['svc', 'cb', 'rb'],
        packet: 'rb',
        failed: ['pb'],
      },
      {
        caption: 'Without `If-Match`, the write of B replaces the change of A. Nobody gets an error: this is a lost update.',
        active: ['svc', 'db', 'w'],
        failed: ['w'],
      },
    ],
  },
  {
    id: 'd06-2-async-operation',
    title: 'A long operation returns 202 and an operation resource',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'limit 29 s', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Exports svc', col: 2, row: 0 },
      { id: 'ops', kind: 'datastore', label: 'Operations', sub: 'status table', col: 3, row: 0 },
      { id: 'wk', kind: 'process', label: 'Worker', sub: 'runs 3 min', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync', label: 'POST, then GET' },
      { id: 'e2', from: 'gw', to: 'svc', kind: 'sync', label: 'forward' },
      { id: 'e3', from: 'svc', to: 'ops', kind: 'sync', label: 'insert op' },
      { id: 'e4', from: 'svc', to: 'wk', kind: 'async', label: 'start job' },
      { id: 'e5', from: 'wk', to: 'ops', kind: 'sync', label: 'status' },
      { id: 'e6', from: 'gw', to: 'cl', kind: 'reply', label: '202 + op URL', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The client sends `POST /v1/exports`. The export takes about 3 minutes, which is longer than the 29 s gateway limit.',
        active: ['cl', 'gw', 'svc', 'e1', 'e2'],
        packet: 'e1',
      },
      {
        caption: 'The service inserts operation 9 with status `running` and starts a job for the worker.',
        active: ['svc', 'ops', 'wk', 'e3', 'e4'],
        packet: 'e4',
      },
      {
        caption: 'The service returns `202 Accepted` with `Location: /v1/operations/9` in about 100 ms.',
        active: ['gw', 'cl', 'e6'],
        packet: 'e6',
      },
      {
        caption: 'The worker finishes and writes status `succeeded` and a link to the result file.',
        active: ['wk', 'ops', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'The client polls `GET /v1/operations/9`. It gets 200 with the status and, at the end, the result link. No request runs longer than the gateway limit.',
        active: ['cl', 'gw', 'svc', 'ops', 'e1'],
        packet: 'e1',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.2',
  title: 'Resource modeling and REST semantics',
  minutes: 25,
  objectives: [
    'Find three REST contract defects in an agent-written OpenAPI spec.',
    'Model an action such as "cancel" as a sub-resource or a state change, and give the reason.',
    'Predict the result of two concurrent PUT requests on one resource, with and without If-Match.',
  ],
  pretest: [
    {
      id: '06.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler implements `PUT /v1/orders/{id}` as a full replacement. A client sends `PUT` with the body `{"status": "cancelled"}` only. What happens to the stored shipping address?',
      options: [
        {
          id: 'a',
          text: 'It becomes null or the default value, because the body did not contain it.',
          correct: true,
          why: '`PUT` replaces the full representation. A field that is absent from the body is absent from the new state.',
        },
        {
          id: 'b',
          text: 'It stays the same, because the client did not send it.',
          correct: false,
          why: 'That is the behavior of a partial update such as `PATCH`. A full replacement does not keep old fields.',
        },
        {
          id: 'c',
          text: 'The server rejects the request with 400, because fields are missing.',
          correct: false,
          why: 'Only if the schema marks the fields as required and the server validates the body. Without a `required` list, the body is valid.',
        },
        {
          id: 'd',
          text: 'The server returns 409, because the status changed.',
          correct: false,
          why: '409 is for a conflict with the current state. Nothing here checks the state transition.',
        },
      ],
      explanation:
        'A `PUT` body is the full new state. The contract must make every writable field required, or use `PATCH` for partial changes.',
    },
    {
      id: '06.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Two clients read order 123 at the same time. Each changes a different field and sends `PUT` 300 ms apart. Neither sends `If-Match`. What is the final state?',
      options: [
        {
          id: 'a',
          text: 'The second write wins. The change of the first client is lost, and both clients got 200.',
          correct: true,
          why: 'Each `PUT` carries the full state that its client read. The second one replaces the first change with the old value. Nothing signals the loss.',
        },
        {
          id: 'b',
          text: 'Both changes are kept, because they changed different fields.',
          correct: false,
          why: 'A full replacement writes every field. The second body contains the old value of the field that the first client changed.',
        },
        {
          id: 'c',
          text: 'The database rejects the second write with a lock error.',
          correct: false,
          why: 'Each `UPDATE` runs alone and commits. Row locks last only for one transaction, not between a read and a later write.',
        },
        {
          id: 'd',
          text: 'The second client gets 409 Conflict.',
          correct: false,
          why: 'The server can detect the conflict only if the client says which version it read, with `If-Match`.',
        },
      ],
      explanation:
        'Read, change, and write without a version check is a lost update. `ETag` on read and `If-Match` on write turn it into a visible 412.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent spec has `PUT /v1/orders/{id}`, and its handler accepts a partial body. A support tool sends `{"status": "cancelled"}` with `PUT`. The handler replaces the full order, so the shipping address becomes null.',
    },
    {
      kind: 'p',
      text: 'In one week, 1,300 orders lose their address. Warehouse staff find the problem when labels print with no address. The contract named the method, but it did not state what the method does to absent fields.',
    },
  ],
  segments: [
    {
      id: '06.2.s1',
      heading: 'Resources, collections, and URIs',
      blocks: [
        {
          kind: 'p',
          text: 'A URI names a {{term:rest-resource|resource}} with a noun. A {{term:resource-collection|collection}} has a plural name, such as `/orders`. The ID is stable and opaque: clients must not parse it or build it from other fields.',
        },
        {
          kind: 'p',
          text: 'Nest a {{term:sub-resource}} only when it belongs to the parent, and only one level deep. Order items belong to one order: `/orders/{id}/items`. To list the orders of one customer, use `/customers/{id}/orders` or the filter `/orders?customer_id=`. Each order keeps one canonical URI: `/orders/{id}`.',
        },
        { kind: 'diagram', diagramId: 'd06-2-resource-tree', caption: 'Ownership gives nesting. A filter is the other way to list related items.' },
      ],
    },
    {
      id: '06.2.s2',
      heading: 'Methods on resources',
      blocks: [
        {
          kind: 'p',
          text: 'Each method has one meaning on a resource. `POST` to a collection creates an item and returns 201 with a `Location` header. `PUT` replaces the full {{term:resource-representation|representation}}. `PATCH` changes a part of it.',
        },
        {
          kind: 'table',
          head: ['Method', 'Target', 'Success code', 'Idempotent'],
          rows: [
            ['`GET`', 'Collection or item', '200', 'Yes (and safe)'],
            ['`POST`', 'Collection', '201 + `Location`', 'No'],
            ['`PUT`', 'Item: full replacement', '200 or 204', 'Yes'],
            ['`PATCH`', 'Item: partial change', '200 or 204', 'Not by definition'],
            ['`DELETE`', 'Item', '204', 'Yes'],
          ],
        },
        {
          kind: 'p',
          text: 'A second `DELETE` on the same item can return 404. The effect on the server is the same, so `DELETE` is still idempotent, as lesson 04.1 shows. The response code can differ between calls.',
        },
      ],
    },
    {
      id: '06.2.s3',
      heading: 'PUT, PATCH, and lost updates',
      blocks: [
        {
          kind: 'p',
          text: 'A `PUT` body without a field clears that field. For partial changes, use `PATCH` with {{term:json-merge-patch|JSON Merge Patch}}. It changes only the fields in the body, and `null` removes a field.',
        },
        {
          kind: 'p',
          text: 'Two clients that read and then write overwrite each other. A {{term:conditional-request|conditional request}} stops this. The `GET` response carries an `ETag`, and the write sends it back in {{term:if-match|If-Match}}. On a mismatch, the server returns {{term:status-412|412 Precondition Failed}}.',
        },
        { kind: 'diagram', diagramId: 'd06-2-if-match', caption: 'Step through two writers with If-Match, then without it.' },
        {
          kind: 'p',
          text: 'Clients can forget the header. The server can then send {{term:status-428|428 Precondition Required}} for each write without `If-Match`. In the database, the write checks the version in the same statement: `UPDATE ... WHERE id = $1 AND version = $2`.',
        },
        {
          kind: 'ask',
          question: 'Why must the version check be in the `UPDATE` statement, and not in a `SELECT` before it?',
          answer:
            'Between a `SELECT` and the `UPDATE`, another write can commit. The check then passes on old data. A condition inside the `UPDATE` is checked and applied in one step. Zero updated rows means 412. Lesson 09.6 shows this race in detail.',
        },
      ],
    },
    {
      id: '06.2.s4',
      heading: 'Actions and long-running operations',
      blocks: [
        {
          kind: 'p',
          text: 'Some actions are not create, read, update, or delete, for example "cancel an order". Model the action as a sub-resource, such as `POST /orders/{id}/cancellation`. Or model it as a state field with a list of allowed transitions. An invalid transition returns {{term:status-409|409 Conflict}}.',
        },
        {
          kind: 'p',
          text: 'Work that can run longer than the gateway timeout must not run inside the request. The service returns {{term:status-202|202 Accepted}} with a link to an {{term:operation-resource|operation resource}}. The client polls that resource until the status is final.',
        },
        { kind: 'diagram', diagramId: 'd06-2-async-operation', caption: 'Step through a 3-minute export behind a 29 s gateway.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A long request behind a gateway often ends as a 504 while the work continues. The client then retries and starts a second job. Return 202 for any operation whose p99 can come near the gateway limit.',
        },
      ],
    },
  ],
  worked: {
    title: 'Review and rewrite an orders API',
    problem: [
      {
        kind: 'p',
        text: 'An agent proposes these six operations for an orders API. Review them and rewrite the paths. The order can be cancelled only before it ships.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'agent proposal: orders paths',
          language: 'text',
          lines: [
            'GET  /v1/getOrders?customer=c_81                  → 200',
            'POST /v1/orders                                   → 200 { order }',
            'PUT  /v1/orders/{id}   "updates the given fields"   → 200',
            'POST /v1/orders/{id}/cancel                       → 200',
            'POST /v1/orders/{id}/delete                       → 200',
            'GET  /v1/orders/{id}/items/{itemId}/product/{productId}/reviews → 200',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List the resources: orders, order items, the cancellation of an order, products, and product reviews.',
        fade: 0,
      },
      {
        text: 'Find the verbs in the paths. `/getOrders` becomes `GET /v1/orders?customer_id=`. `/delete` becomes `DELETE /v1/orders/{id}`. Reviews belong to a product, not to an order item: `GET /v1/products/{id}/reviews`.',
        fade: 0,
      },
      {
        text: 'Check the create response. `POST /v1/orders` must return 201 with `Location: /v1/orders/{id}`, not 200.',
        fade: 1,
      },
      {
        text: 'Check the `PUT` schema. "Updates the given fields" is a partial update. Make `PUT` a full replacement with all writable fields required. Add `PATCH` with `application/merge-patch+json` for partial changes.',
        fade: 1,
      },
      {
        text: 'Model the cancel action as `POST /v1/orders/{id}/cancellation` → 201. If the order has shipped, return 409 with type `order-already-shipped`.',
        fade: 2,
      },
      {
        text: 'Write one defect report: "Blocker. `PUT /v1/orders/{id}` accepts a partial body and replaces the order. Impact: absent fields become null, which loses addresses. Fix: required fields on `PUT`, and `PATCH` for partial changes."',
        fade: 0,
      },
    ],
    result:
      'The rewritten API has nouns in the paths and 201 with `Location` on create. It has a full-replacement `PUT`, a merge-patch `PATCH`, and a cancellation sub-resource with a 409 rule.',
  },
  failureModes: [
    {
      title: 'PUT used as a partial update',
      symptom: 'Fields that the client did not send become null. Customers and support staff report lost data.',
      signals:
        'Audit rows show fields set to null right after a `PUT`. The request bodies in the logs contain one or two fields only.',
      fix: 'The `PUT` schema marks all writable fields as required, and the server validates it. Partial changes use `PATCH` with JSON Merge Patch.',
    },
    {
      title: 'Lost update with no If-Match',
      symptom: 'A change disappears minutes after a user saved it. Both writers got 200.',
      signals:
        'The access log shows two `PUT /v1/orders/123 200` lines within 300 ms from different clients. The audit log shows the second write restored an old value.',
      fix: 'Send `ETag` on `GET`. Accept `If-Match` on `PUT` and `PATCH`. Return 412 on a mismatch and 428 when the header is missing.',
    },
    {
      title: 'Long operation runs inside the request',
      symptom: 'Clients get 504, but the work finishes later. Client retries start duplicate jobs.',
      signals:
        'API Gateway logs show 504 at 29 s. The worker log shows `export 77 completed` 40 s after the request started, and a second export for the same input.',
      fix: 'Return 202 Accepted with an operation resource. The client polls the operation, and no request holds the gateway for the full duration.',
    },
  ],
  drill: {
    id: '06.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent wrote this OpenAPI contract for the orders API. Review it. Mark each line that has a defect.',
    artifact: {
      title: 'api/orders.openapi.yaml (excerpt, agent output, PR #812)',
      language: 'yaml',
      lines: [
        'openapi: 3.1.0',
        'info: { title: Orders API, version: 1.4.0 }',
        'paths:',
        '  /v1/orders:',
        '    post:',
        '      operationId: createOrder',
        '      requestBody:',
        '        required: true',
        '        content:',
        '          application/json:',
        "            schema: { $ref: '#/components/schemas/OrderCreate' }",
        '      responses:',
        "        '200':",
        '          description: Order created.',
        '          content:',
        '            application/json:',
        "              schema: { $ref: '#/components/schemas/Order' }",
        "        '422': { $ref: '#/components/responses/Problem' }",
        '  /v1/orders/{id}:',
        '    parameters:',
        '      - { name: id, in: path, required: true, schema: { type: string } }',
        '    get:',
        '      operationId: getOrder',
        '      responses:',
        "        '200':",
        '          description: The order. ETag holds the current version.',
        '          headers: { ETag: { schema: { type: string } } }',
        '    put:',
        '      operationId: updateOrder',
        '      description: Updates only the given fields of the order.',
        '      parameters:',
        '        - { name: If-Match, in: header, required: true, schema: { type: string } }',
        '      requestBody:',
        '        required: true',
        '        content:',
        '          application/json:',
        "            schema: { $ref: '#/components/schemas/OrderUpdate' }",
        '      responses:',
        "        '200': { description: Order updated. }",
        "        '412': { $ref: '#/components/responses/Problem' }",
        "        '428': { $ref: '#/components/responses/Problem' }",
        '    delete:',
        '      operationId: deleteOrder',
        '      responses:',
        "        '204': { description: Order deleted. }",
        "        '404': { $ref: '#/components/responses/Problem' }",
        '  /v1/orders/{id}/confirm:',
        '    get:',
        '      operationId: confirmOrder',
        '      description: Confirms the order and reserves stock. Used by the email link.',
        '      responses:',
        "        '200': { description: Order confirmed. }",
        "        '409': { $ref: '#/components/responses/Problem' }",
        'components:',
        '  schemas:',
        '    OrderUpdate:',
        '      type: object',
        '      properties:',
        "        shipping_address: { $ref: '#/components/schemas/Address' }",
        '        contact_email: { type: string, format: email }',
        '        notes: { type: string, maxLength: 500 }',
      ],
    },
    defects: [
      {
        lines: [47, 48, 50],
        title: 'A GET that changes state',
        why: '`GET` must be safe. This one confirms the order and reserves stock. Link scanners, prefetchers, crawlers, and retries call `GET` freely, so orders get confirmed with no user action.',
        fix: 'Model the action as `POST /v1/orders/{id}/confirmation`. The email link opens a page that sends the `POST`, or carries a one-time token that the `POST` checks.',
      },
      {
        lines: [30, 56, 57, 58],
        title: 'PUT described as a partial update, with no required fields',
        why: 'The description says "only the given fields", but `PUT` means full replacement, and `OrderUpdate` has no `required` list. Generated clients and other services will send partial bodies, and a replacing handler clears the absent fields.',
        fix: 'Make `PUT` a full replacement: add `required: [shipping_address, contact_email, notes]`. Add `PATCH` with `application/merge-patch+json` for partial changes.',
      },
      {
        lines: [13, 14],
        title: 'Create returns 200 with no Location header',
        why: 'A create must return 201 with `Location` that points to the new order. With 200, clients cannot tell a create from other outcomes, and they must parse the body to find the new ID.',
        fix: "Return `'201'` with `headers: { Location: { schema: { type: string, format: uri-reference } } }`.",
      },
    ],
    decoys: [
      {
        lines: [45, 46],
        why: '`DELETE` returns 204 the first time and 404 after that. The effect is the same, so the operation is still idempotent. This is correct.',
      },
      {
        lines: [32, 41],
        why: 'A required `If-Match` header with a 428 response is the correct way to force conditional writes and stop lost updates.',
      },
    ],
    explanation:
      'Each defect is a mismatch between a method and its meaning. A `GET` has a side effect, a `PUT` acts as a partial update, and a create does not say "created". Each one passes a quick read, because the syntax is valid OpenAPI.',
  },
  retrieval: [
    {
      id: '06.2.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd06-2-resource-tree',
      prompt: 'Match each operation on the orders API to its correct request and success response.',
      pairs: [
        { id: 'a', left: 'Create an order', right: '`POST /orders` → 201 + `Location`' },
        { id: 'b', left: 'Change only the notes of order 7', right: '`PATCH /orders/7` (merge patch) → 200' },
        { id: 'c', left: 'Cancel order 7 before it ships', right: '`POST /orders/7/cancellation` → 201' },
        { id: 'd', left: 'Start an export that runs 3 minutes', right: '`POST /exports` → 202 + operation link' },
        { id: 'e', left: 'Remove order 7', right: '`DELETE /orders/7` → 204' },
      ],
      explanation:
        'Create is `POST` to a collection with 201. A partial change is `PATCH`. An action is a sub-resource. Long work is 202 with an operation. Removal is `DELETE` with 204.',
    },
    {
      id: '06.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Order 123 has `ETag: "v7"`. Client A and client B both send `PUT` with `If-Match: "v7"`, 300 ms apart. The server checks the version inside the `UPDATE`. What do they get?',
      options: [
        {
          id: 'a',
          text: 'A gets 200 with `ETag: "v8"`. B gets 412 Precondition Failed.',
          correct: true,
          why: 'The first write changes the version to 8. The condition of B (version 7) is then false, so the server rejects it.',
        },
        {
          id: 'b',
          text: 'Both get 200, and the second write wins.',
          correct: false,
          why: 'This is the result without `If-Match`. With a version check in the `UPDATE`, the second write updates zero rows.',
        },
        {
          id: 'c',
          text: 'Both get 412, because they used the same ETag.',
          correct: false,
          why: 'The first write finds version 7, which matches. Only later writes with the old ETag fail.',
        },
        {
          id: 'd',
          text: 'B gets 428 Precondition Required.',
          correct: false,
          why: '428 means that the `If-Match` header is missing. B sent the header, but its value is old, so the answer is 412.',
        },
      ],
      explanation:
        'Conditional writes make a lost update visible. The losing client reads the new state, applies its change again, and retries with the new ETag.',
    },
    {
      id: '06.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A stored order has `{"notes": "leave at door", "shipping_address": {"line1": "Main St 5", "line2": null}}`. A client sends `PATCH` with `application/merge-patch+json` and the body `{"notes": null, "shipping_address": {"line2": "Apt 4"}}`. What is the result?',
      options: [
        {
          id: 'a',
          text: '`notes` is removed. `shipping_address` keeps `line1` and gets `line2: "Apt 4"`.',
          correct: true,
          why: 'In JSON Merge Patch, `null` removes a field. A nested object is merged field by field, so `line1` stays.',
        },
        {
          id: 'b',
          text: '`notes` becomes the JSON value null, and `shipping_address` becomes `{"line2": "Apt 4"}`.',
          correct: false,
          why: 'Merge patch does not store null, it removes the field. It also merges nested objects, it does not replace them.',
        },
        {
          id: 'c',
          text: 'The request fails, because merge patch cannot change nested objects.',
          correct: false,
          why: 'Merge patch works on nested objects. It cannot change single array elements: an array in the body replaces the whole array.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because `PATCH` needs `If-Match`.',
          correct: false,
          why: 'A server can require `If-Match` and return 428 without it. That is a contract choice, not a part of the merge patch format.',
        },
      ],
      explanation:
        'Know the patch format before you approve a `PATCH` endpoint. With merge patch, a client cannot store an explicit null, and it must send the full array to change one element.',
    },
    {
      id: '06.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt:
        'Report generation for `POST /v1/reports` takes 40 to 90 s. The route sits behind Amazon API Gateway with a 29 s limit. Which contract is correct?',
      options: [
        {
          id: 'a',
          text: 'Return 202 Accepted with a link to `/v1/operations/{id}`. The client polls the operation until it is final.',
          correct: true,
          why: 'No request runs longer than the gateway limit. A client retry can read the status instead of starting a second report.',
        },
        {
          id: 'b',
          text: 'Ask for a quota increase to a 120 s integration timeout.',
          correct: false,
          why: 'A long request holds connections at each hop, and a client timeout or a retry still starts a second job. Many clients also stop waiting before 120 s.',
        },
        {
          id: 'c',
          text: 'Return 201 Created at once with the report URL, and fill the report later.',
          correct: false,
          why: '201 says the resource exists now. A client that reads the URL at once gets a missing or partial report.',
        },
        {
          id: 'd',
          text: 'Keep the request open and stream progress bytes to stop the timeout.',
          correct: false,
          why: 'Even where the gateway can stream a response, a disconnect loses the result. The client has no status to read, so its retry starts a second report.',
        },
      ],
      explanation:
        'When work can exceed the gateway limit, the contract separates the start of the work from its result. The operation resource holds the state.',
    },
    {
      id: '06.2.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent models order cancellation as `PATCH /v1/orders/{id}` with `{"status": "cancelled"}`. The handler sets the status with no other check. Shipped orders cannot be cancelled. What is the main defect?',
      options: [
        {
          id: 'a',
          text: 'The handler does not check the state transition. A shipped order can be set to cancelled, and the contract has no 409 for this.',
          correct: true,
          why: 'A state field needs a list of allowed transitions. An invalid one must return 409 Conflict with a problem type.',
        },
        {
          id: 'b',
          text: '`PATCH` can never change a status field.',
          correct: false,
          why: 'A state field with allowed transitions is a valid model. The defect is the missing transition check, not the method.',
        },
        {
          id: 'c',
          text: 'The endpoint must use `PUT` for a status change.',
          correct: false,
          why: '`PUT` replaces the full order. That makes the change larger and adds the partial-body risk.',
        },
        {
          id: 'd',
          text: 'Cancellation must be `DELETE /v1/orders/{id}`.',
          correct: false,
          why: 'A cancelled order still exists for billing and audit. `DELETE` removes the resource, which is a different meaning.',
        },
      ],
      explanation:
        'Both models work: a cancellation sub-resource or a state field. Each needs the transition rule and a 409 for an invalid transition.',
    },
  ],
  checklist: [
    'Paths use nouns. A verb is permitted only as a named action sub-resource.',
    'A `POST` create returns 201 and a `Location` header.',
    '`PUT` schemas mark all writable fields as required. Partial changes use `PATCH` with a named format.',
    'Mutable resources send an `ETag` and accept `If-Match`. A mismatch returns 412, and a missing header returns 428.',
    'An action on a state field lists the allowed transitions and returns 409 for an invalid one.',
    'An operation that can exceed the gateway timeout returns 202 and an operation resource.',
  ],
  glossary: [
    'rest-resource',
    'resource-collection',
    'resource-representation',
    'sub-resource',
    'json-merge-patch',
    'if-match',
    'status-412',
    'status-428',
    'status-409',
    'status-202',
    'operation-resource',
  ],
};
