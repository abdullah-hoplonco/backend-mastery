import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd04-proxy-retry',
    title: 'A proxy retry after an upstream timeout',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'API client', sub: 'checkout-worker', col: 0, row: 1 },
      { id: 'px', kind: 'balancer', label: 'nginx proxy', sub: 'read timeout 10s', col: 1, row: 1 },
      { id: 'u1', kind: 'service', label: 'orders pod 1', sub: '10.0.8.21', col: 3, row: 0 },
      { id: 'u2', kind: 'service', label: 'orders pod 2', sub: '10.0.8.22', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'px', kind: 'sync', label: 'POST /orders' },
      { id: 'e2', from: 'px', to: 'u1', kind: 'sync', label: 'attempt 1' },
      { id: 'e3', from: 'px', to: 'u2', kind: 'sync', label: 'attempt 2' },
      { id: 'e4', from: 'px', to: 'cl', kind: 'reply', label: '504', labelSide: 'b' },
    ],
    groups: [{ id: 'g-orders', label: 'orders upstream', col: 3, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'The client sends `POST /v1/orders` to the proxy.',
        active: ['cl', 'px', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The proxy forwards the request to pod 1. Pod 1 writes the order to the database, but its response is slow.',
        active: ['px', 'u1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The proxy read timeout expires. The proxy does not know if pod 1 committed the order or not.',
        active: ['px', 'u1'],
        failed: ['e2'],
      },
      {
        caption: 'For an idempotent request such as GET or PUT, nginx sends the same request to pod 2. With the `non_idempotent` flag, nginx also resends a POST, and pod 2 can create a second order.',
        active: ['px', 'u2', 'e3'],
        failed: ['e3'],
        packet: 'e3',
      },
      {
        caption: 'With default settings, nginx does not send attempt 2 for a POST that it already sent. It returns `504 Gateway Timeout` to the client.',
        active: ['px', 'cl', 'e4'],
        packet: 'e4',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'http-method',
    term: 'HTTP method',
    definition:
      'The verb of an HTTP request, such as `GET`, `PUT` or `POST`. It tells every component on the path what the request intends to do to the resource.',
  },
  {
    id: 'safe-method',
    term: 'Safe method',
    definition:
      'A method for which the client does not request a change of state on the server: `GET`, `HEAD`, `OPTIONS` and `TRACE`. The server can still write logs and metrics.',
  },
  {
    id: 'idempotent-method',
    term: 'Idempotent method',
    definition:
      'A method for which many identical requests have the same intended effect on the server as one request. The safe methods, `PUT` and `DELETE` are idempotent. The responses can differ.',
  },
  {
    id: 'upstream',
    term: 'Upstream',
    definition:
      'The server that a proxy or a load balancer forwards a request to. In nginx, an `upstream` block lists these servers.',
    aws: 'ALB target group',
    gcp: 'Backend service',
    azure: 'Application Gateway backend pool',
  },
];

export const lesson: Lesson = {
  id: '04.1',
  title: 'Method semantics: safe and idempotent',
  minutes: 20,
  objectives: [
    'Identify which methods are safe and idempotent. Find a GET that changes state.',
    'Predict when a proxy or a client retries a request after a timeout.',
    'Find a PUT or DELETE handler that does not keep the idempotent contract.',
  ],
  pretest: [
    {
      id: '04.1.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which statement about a safe HTTP method is correct?',
      options: [
        {
          id: 'a',
          text: 'The client does not request a change of state. The server can still write logs and metrics.',
          correct: true,
          why: 'This is the RFC 9110 definition. Safety is about what the client asks for, not about every byte the server writes.',
        },
        {
          id: 'b',
          text: 'The server must not write anything, not even a log line.',
          correct: false,
          why: 'Logs, metrics and audit rows are permitted side effects. A team that believes this rule removes useful logging from GET handlers.',
        },
        {
          id: 'c',
          text: 'The request does not need authentication.',
          correct: false,
          why: 'Safety and access control are separate. A GET for private data needs authentication and is still safe.',
        },
        {
          id: 'd',
          text: 'The request cannot fail, so clients never need to retry it.',
          correct: false,
          why: 'A safe request can time out or get a 503 like any other request. Safety only tells the client that a retry is harmless.',
        },
      ],
      explanation:
        'A **safe** method asks for no change of state. Machines on the path depend on this: they send GET requests freely, retry them and cache them.',
    },
    {
      id: '04.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A billing email contains the link `GET /v1/subscriptions/8812/cancel?token=9f2c`. The GET handler cancels the plan. Customers report cancellations that they did not make. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'A mail security scanner opens every link in the email to check it for malware.',
          correct: true,
          why: 'Scanners send GET requests to links before the person reads the email. The handler treats the scan as a cancel action.',
        },
        {
          id: 'b',
          text: 'A shared cache served an old cancel response to the customer.',
          correct: false,
          why: 'A cached response stops the handler from running, so it prevents a state change. It does not cause one.',
        },
        {
          id: 'c',
          text: 'The HTTP client of the customer retried the request.',
          correct: false,
          why: 'A retry needs a first request. The customers say that they did not open the link at all.',
        },
        {
          id: 'd',
          text: 'The token leaked through TLS because the query string is not encrypted.',
          correct: false,
          why: 'TLS encrypts the full path and query string. Only the host name is visible in the handshake.',
        },
      ],
      explanation:
        'Many automatic clients send GET requests to any URL they find, because GET is safe by contract. A state change on GET breaks that contract.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A billing service sends a monthly email with the link `GET /v1/subscriptions/8812/cancel?token=9f2c`. An agent wrote the handler. The GET cancels the plan and returns a confirmation.',
    },
    {
      kind: 'p',
      text: 'In the first week, support gets 340 tickets. Customers say that the plan was cancelled, but they did not click anything. The access log shows each cancel request about 2 seconds after the email send. The requests come from the address ranges of a mail security scanner.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'access.log (nginx, combined format)',
        language: 'log',
        lines: [
          '198.51.100.23 - - [12/Nov/2026:09:14:03 +0000] "GET /v1/subscriptions/8812/cancel?token=9f2c HTTP/1.1" 200 1432 "-" "SafeLinkScanner/3.2"',
          '198.51.100.24 - - [12/Nov/2026:09:14:03 +0000] "GET /v1/subscriptions/9035/cancel?token=c1a8 HTTP/1.1" 200 1432 "-" "SafeLinkScanner/3.2"',
          '203.0.113.71 - - [12/Nov/2026:11:02:40 +0000] "GET /v1/subscriptions/8812/cancel?token=9f2c HTTP/1.1" 410 88 "-" "okhttp/4.12.0"',
        ],
      },
    },
  ],
  segments: [
    {
      id: '04.1.s1',
      heading: 'Two properties: safe and idempotent',
      blocks: [
        {
          kind: 'p',
          text: 'Each request has an {{term:http-method}}. The method tells every component on the path what the request intends to do. RFC 9110 defines two properties for methods.',
        },
        {
          kind: 'list',
          items: [
            '**Safe**: a {{term:safe-method}} does not ask for a change of state. The server can still write logs or increment metrics.',
            '**Idempotent**: for an {{term:idempotent-method}}, many identical requests have the same intended effect as one request. The responses can be different.',
          ],
        },
        {
          kind: 'table',
          head: ['Method', 'Safe', 'Idempotent', 'Typical use'],
          rows: [
            ['`GET`', 'Yes', 'Yes', 'Read a resource'],
            ['`HEAD`', 'Yes', 'Yes', 'Read the headers only'],
            ['`OPTIONS`', 'Yes', 'Yes', 'Ask what the server supports'],
            ['`PUT`', 'No', 'Yes', 'Replace the resource with the request body'],
            ['`DELETE`', 'No', 'Yes', 'Remove the resource'],
            ['`POST`', 'No', 'No', 'Create a resource, or run an action'],
            ['`PATCH`', 'No', 'No (by definition)', 'Change part of a resource'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'All safe methods are idempotent. Not all idempotent methods are safe: a `DELETE` changes state, but a second `DELETE` changes nothing more.',
        },
      ],
    },
    {
      id: '04.1.s2',
      heading: 'Who depends on these properties',
      blocks: [
        {
          kind: 'p',
          text: 'The properties are a contract with machines. Proxies, HTTP clients, caches and crawlers read the method and act on it. They do not ask your service first.',
        },
        {
          kind: 'list',
          items: [
            'A proxy such as nginx retries an idempotent request on the next {{term:upstream}} after an error or a timeout.',
            'An HTTP client can resend an idempotent request when a reused connection closes before the response arrives. RFC 9112 permits this.',
            'A cache can store a GET response and serve it again. Your handler does not run for that request.',
            'Crawlers, link scanners and monitoring probes send GET requests to any URL that they find.',
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd04-proxy-retry',
          caption: 'Step through the diagram. The proxy cannot see what happened on pod 1, so it uses the method to decide.',
        },
        {
          kind: 'ask',
          question: 'Why can the proxy not retry the POST after the timeout?',
          answer:
            'A timeout does not tell the proxy what happened on pod 1. Pod 1 can have committed the order and failed only to send the response. A second POST can then create a second order. For an idempotent request, a second attempt has the same effect as one, so the retry is harmless.',
        },
      ],
    },
    {
      id: '04.1.s3',
      heading: 'Idempotent means the same effect, not the same response',
      blocks: [
        {
          kind: 'p',
          text: 'A second `DELETE /v1/carts/7/items/3` can return 404 after the first one returned 204. The method is still idempotent. The state after both requests is the same: the item does not exist.',
        },
        {
          kind: 'p',
          text: 'The handler code decides if the contract is true. The method name does not make code idempotent. A PUT handler that inserts a row on each call breaks the contract. A {{term:retry}} by a client or a proxy then adds duplicate rows.',
        },
        {
          kind: 'table',
          head: ['Handler', 'Idempotent?', 'Reason'],
          rows: [
            ['`PUT /users/9/email` sets the email to the body value', 'Yes', 'N calls give the same final state'],
            ['`PUT /carts/7/items` inserts a new row', 'No', 'Each retry adds one more row'],
            ['`PATCH` with JSON Merge Patch `{"plan":"pro"}`', 'Yes, in practice', 'It sets fields to fixed values'],
            ['`PATCH` with JSON Patch `{"op":"add","path":"/tags/-"}`', 'No', 'Each call appends to the array'],
            ['`POST /orders` with an {{term:idempotency-key}}', 'No, but a retry is harmless', 'The server stores the key and the first result'],
          ],
        },
        {
          kind: 'ask',
          question: 'What happens if a client retries `POST /v1/payments` after a timeout, and the API has no idempotency key?',
          answer:
            'The server cannot tell the retry from a new payment. If the first attempt committed, the customer pays two times. Lessons 05.7 and 06.5 show how an idempotency key closes this gap.',
        },
      ],
    },
    {
      id: '04.1.s4',
      heading: 'A GET that changes state',
      blocks: [
        {
          kind: 'p',
          text: 'A GET that changes state breaks the safe contract. The damage comes from clients that you do not control.',
        },
        {
          kind: 'list',
          items: [
            'Mail security scanners open every link in an email. A cancel link on GET cancels the plan before the customer reads the email.',
            'A shared cache can answer the next GET from storage. The state change then happens for the first caller only.',
            'Retries and prefetching clients send the same GET more than one time.',
            'A token in the URL goes into access logs, proxy logs and analytics tools.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A state change on GET is a data risk, not a style problem. Any crawler or scanner that finds the URL can cancel, confirm or delete data.',
        },
        {
          kind: 'p',
          text: 'The fix has two parts. The GET returns a document that describes the action and does not change anything. A POST, with the token in the body, performs the action. Scanners send GET only, so they change nothing.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify the routes of an agent-written cart service',
    problem: [
      {
        kind: 'p',
        text: 'An agent produced this route table for a cart service. An nginx proxy in front of the service retries idempotent requests on timeout. Classify each route and find the routes that break their contract.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'cart-service route table (agent output)',
          language: 'text',
          lines: [
            'GET    /v1/carts/:id             read the cart',
            'GET    /v1/carts/:id/checkout    create an order from the cart, return the order id',
            'PUT    /v1/carts/:id/items/:sku  set the quantity of the sku to body.qty',
            'POST   /v1/carts/:id/items       add an item, return the new line id',
            'DELETE /v1/carts/:id/items/:sku  remove the sku line',
            'PUT    /v1/carts/:id/coupon      body.code; increment coupon.uses by 1',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Start from the method contract. GET must be safe. PUT and DELETE must be idempotent. POST has no retry guarantee.',
        fade: 0,
      },
      {
        text: '`GET /v1/carts/:id` only reads. It is safe and idempotent. No finding.',
        fade: 0,
      },
      {
        text: '`GET /v1/carts/:id/checkout` creates an order. It breaks the safe contract. A crawler, a retry or a cache changes the result. Change it to `POST /v1/carts/:id/checkout`.',
        fade: 1,
      },
      {
        text: '`PUT .../items/:sku` sets a quantity to a fixed value, so a retry gives the same state. `DELETE .../items/:sku` is also correct, even when the second call returns 404.',
        fade: 1,
      },
      {
        text: '`PUT .../coupon` increments a counter on each call. A proxy retry counts one use two times. Make the PUT set the coupon on the cart only, and count uses at checkout, one time per order.',
        fade: 2,
      },
      {
        text: '`POST .../items` is not idempotent, so nginx does not retry it. A client that retries it still needs an idempotency key. Record this as a follow-up for the API spec.',
        fade: 0,
      },
    ],
    result:
      'Two findings: the checkout GET (blocker: a state change on a safe method) and the coupon PUT (major: not idempotent under retry). One follow-up: an idempotency key for the item POST.',
  },
  failureModes: [
    {
      title: 'State change on GET, triggered by link scanners',
      symptom:
        'Actions happen without the user: plans cancel, invites become used, email addresses become confirmed. Support reports actions that nobody did.',
      signals:
        'Access log lines for the action URL arrive 1 to 5 seconds after the email send. They come from scanner address ranges with a scanner user agent, for example `"GET /v1/subscriptions/8812/cancel?token=9f2c HTTP/1.1" 200 1432 "-" "SafeLinkScanner/3.2"`. The real user later gets 410.',
      fix: 'Make the GET read-only. Move the action to a POST with the token in the body. Make tokens single-use and short-lived.',
    },
    {
      title: 'Proxy retry of a POST creates duplicates',
      symptom: 'Customers see two orders for one checkout. The time between the two orders is about one proxy read timeout, for example 10 seconds.',
      signals:
        'The nginx error log shows a timeout and then the same request on a second upstream: `upstream timed out (110: Connection timed out) while reading response header from upstream, request: "POST /v1/orders HTTP/1.1", upstream: "http://10.0.8.21:8080/v1/orders"`. The config has `proxy_next_upstream error timeout non_idempotent;`.',
      fix: 'Remove `non_idempotent` from `proxy_next_upstream`. Add idempotency keys to POST endpoints that clients retry.',
    },
    {
      title: 'A PUT handler that appends',
      symptom: 'Duplicate rows appear only under load or packet loss, when clients retry after timeouts.',
      signals:
        'Rows with identical payloads have `created_at` values 1 to 30 seconds apart. Client logs show `ECONNRESET` or a timeout, and then a second PUT with the same body.',
      fix: 'Make the PUT replace the full state of the resource. Put a unique constraint on the natural key. Write with an upsert, so that a repeated write updates the same row.',
    },
  ],
  drill: {
    id: '04.1.d',
    proofs: ['b'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote these handlers for an invite and cart service. A proxy in front of the service retries idempotent requests on timeout. Mark the lines that break the method contract.',
    artifact: {
      title: 'routes/invites-and-carts.ts (agent output)',
      language: 'ts',
      lines: [
        "import { Router } from 'express';",
        "import { db, metrics } from '../deps';",
        '',
        'export const router = Router();',
        '',
        '// Link in the invite email: https://api.example.com/v1/invites/<token>/accept',
        "router.get('/v1/invites/:token/accept', async (req, res) => {",
        '  const invite = await db.invites.findByToken(req.params.token);',
        "  if (!invite || invite.usedAt) return res.status(410).json({ error: 'invite_used' });",
        '  await db.members.insert({ orgId: invite.orgId, email: invite.email });',
        '  await db.invites.markUsed(invite.id);',
        '  res.redirect(303, `/v1/orgs/${invite.orgId}`);',
        '});',
        '',
        "router.get('/v1/carts/:id', async (req, res) => {",
        "  metrics.increment('cart_read_total');",
        '  res.json(await db.carts.get(req.params.id));',
        '});',
        '',
        '// Add an item to the cart. Body: { sku, qty }',
        "router.put('/v1/carts/:id/items', async (req, res) => {",
        '  await db.cartItems.insert({ cartId: req.params.id, sku: req.body.sku, qty: req.body.qty });',
        '  res.status(200).json(await db.carts.get(req.params.id));',
        '});',
        '',
        "router.delete('/v1/carts/:id/items/:sku', async (req, res) => {",
        '  const removed = await db.cartItems.delete(req.params.id, req.params.sku);',
        '  if (removed === 0) return res.status(404).end();',
        '  res.status(204).end();',
        '});',
      ],
    },
    defects: [
      {
        lines: [7, 10, 11],
        title: 'The invite GET adds a member and uses the invite',
        why: 'GET must be safe. Mail scanners open the invite link first, so the scanner accepts the invite. The real user then gets 410 `invite_used`.',
        fix: 'Make the GET return the invite details only. Accept the invite with `POST /v1/invites/:token/accept`, sent by an authenticated user.',
      },
      {
        lines: [21, 22],
        title: 'The PUT inserts a new row on each call',
        why: 'PUT must be idempotent, so the proxy retries it on timeout. Each retry inserts one more cart line, and the customer pays for duplicates.',
        fix: 'Use `PUT /v1/carts/:id/items/:sku` that sets the quantity with an upsert on `(cart_id, sku)`. Or use POST with an idempotency key.',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: 'A metric increment is a permitted side effect of a safe method. The client did not ask for a change of state.',
      },
      {
        lines: [28],
        why: 'A second DELETE that returns 404 keeps the idempotent contract. The final state is the same: the line does not exist.',
      },
    ],
    explanation:
      'Read each handler and ask two questions. Does a GET change state? Does a repeated PUT or DELETE change the state again? The metric write and the 404 are correct.',
  },
  retrieval: [
    {
      id: '04.1.r1',
      proofs: ['a'],
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      prompt: 'Which methods are idempotent by definition in RFC 9110? Select all that apply.',
      options: [
        { id: 'a', text: '`GET`', correct: true, why: 'All safe methods are idempotent.' },
        { id: 'b', text: '`PUT`', correct: true, why: 'PUT replaces the resource with the body. N identical calls give the same state.' },
        { id: 'c', text: '`DELETE`', correct: true, why: 'After the first DELETE, the resource does not exist. More calls change nothing.' },
        {
          id: 'd',
          text: '`POST`',
          correct: false,
          why: 'POST has no idempotent guarantee. Each call can create a new resource. Proxies do not retry it by default.',
        },
        {
          id: 'e',
          text: '`PATCH`',
          correct: false,
          why: 'PATCH is not idempotent by definition. Some patch formats are idempotent in practice, but a proxy cannot know which format you use.',
        },
        { id: 'f', text: '`HEAD`', correct: true, why: 'HEAD is a safe method, so it is also idempotent.' },
      ],
      explanation:
        'The idempotent methods are the safe methods (`GET`, `HEAD`, `OPTIONS`, `TRACE`) plus `PUT` and `DELETE`. `POST` and `PATCH` are not.',
    },
    {
      id: '04.1.r2',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client sends `DELETE /v1/files/42`. The server deletes the file and returns 204, but the response is lost. The client retries, and the server returns 404. Does the endpoint keep the idempotent contract?',
      options: [
        {
          id: 'a',
          text: 'Yes. The state after both requests is the same: file 42 does not exist.',
          correct: true,
          why: 'Idempotency is about the effect on the server, not about identical responses.',
        },
        {
          id: 'b',
          text: 'No. The second response differs from the first one.',
          correct: false,
          why: 'This mixes up the response with the effect. A team that believes this adds complex code to return 204 again, with no gain.',
        },
        {
          id: 'c',
          text: 'No. The server must store the first response and send it again.',
          correct: false,
          why: 'That describes an idempotency key for a non-idempotent POST. A DELETE does not need it.',
        },
        {
          id: 'd',
          text: 'Only if the client sends the same request ID header both times.',
          correct: false,
          why: 'A request ID helps logging. It does not change the method contract.',
        },
      ],
      explanation:
        'An idempotent method promises the same intended effect after N identical requests. The status code of a repeated request can change.',
    },
    {
      id: '04.1.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'nginx proxies `POST /v1/orders` with the default `proxy_next_upstream error timeout`. The request reaches pod 1, and pod 1 does not answer before `proxy_read_timeout`. What does nginx do?',
      options: [
        {
          id: 'a',
          text: 'It returns `504 Gateway Timeout` and does not send the POST to another pod.',
          correct: true,
          why: 'Since nginx 1.9.13, a non-idempotent request that already went to an upstream is not passed to the next server, unless `non_idempotent` is set.',
        },
        {
          id: 'b',
          text: 'It sends the POST to pod 2, because `timeout` is in the list.',
          correct: false,
          why: 'This is true for idempotent methods, or with the `non_idempotent` flag. Engineers who expect it may add that flag and create duplicate orders.',
        },
        {
          id: 'c',
          text: 'It returns `502 Bad Gateway`.',
          correct: false,
          why: 'nginx uses 502 for a connection error or an invalid response. A read timeout gives 504.',
        },
        {
          id: 'd',
          text: 'It waits until pod 1 answers, because POST requests have no timeout.',
          correct: false,
          why: '`proxy_read_timeout` applies to all methods. The default is 60 s.',
        },
      ],
      explanation:
        'Proxies use the method to decide on retries. If the connect step fails before nginx sends the request, nginx can still try the next server, because pod 1 never saw the POST.',
    },
    {
      id: '04.1.r4',
      proofs: ['b'],
      type: 'match',
      exercise: 'review',
      prompt: 'Match each handler to its contract status.',
      pairs: [
        {
          id: 'a',
          left: '`GET /v1/reports/9` that writes an audit row',
          right: 'Safe: an audit write is a permitted side effect',
        },
        {
          id: 'b',
          left: '`GET /v1/links/9/confirm` that confirms an email address',
          right: 'Breaks safe: state change on GET',
        },
        {
          id: 'c',
          left: '`PUT /v1/users/9/plan` with body `{"plan":"pro"}`',
          right: 'Idempotent: sets a fixed value',
        },
        {
          id: 'd',
          left: '`PUT /v1/counters/9` that adds 1 on each call',
          right: 'Breaks idempotent: each retry adds 1',
        },
        {
          id: 'e',
          left: '`POST /v1/orders` with no idempotency key',
          right: 'Not idempotent by contract: needs a key',
        },
      ],
      explanation:
        'Judge the handler by its effect on state. A GET can log. A PUT must set, not add. A POST needs a key before a client can retry it.',
    },
    {
      id: '04.1.r5',
      proofs: ['b'],
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A team makes the email confirmation link read-only and moves the action to a POST. The link still carries a one-time token in the query string. Which risk remains?',
      options: [
        {
          id: 'a',
          text: 'The token goes into access logs, proxy logs and analytics tools, where many people can read it.',
          correct: true,
          why: 'URLs are logged at many hops. A token in the body of the POST, or a short-lived token, decreases the exposure.',
        },
        {
          id: 'b',
          text: 'TLS does not encrypt the query string, so the network can read the token.',
          correct: false,
          why: 'TLS encrypts the full request line, including the query string. Only the host name is visible in the handshake.',
        },
        {
          id: 'c',
          text: 'GET requests cannot carry tokens, so the link fails.',
          correct: false,
          why: 'A GET can carry a token in the query string. The problem is where the URL is stored, not if it works.',
        },
        {
          id: 'd',
          text: 'Every GET response is cached, so the next user gets the same token.',
          correct: false,
          why: 'Caching depends on the response headers. A response with `Cache-Control: no-store` is not stored.',
        },
      ],
      explanation:
        'Moving the action to POST fixes the safety contract. Tokens in URLs are a separate exposure, because many systems log the full URL.',
    },
  ],
  checklist: [
    'Every GET, HEAD and OPTIONS handler only reads state. Logs and metrics are the only writes.',
    'Every PUT and DELETE handler gives the same final state when it runs two times with the same input.',
    'No action link (cancel, confirm, accept, unsubscribe) performs the action on GET.',
    'Proxy retry settings exclude non-idempotent methods, for example no `non_idempotent` flag in nginx `proxy_next_upstream`.',
    'POST endpoints that clients retry have an idempotency key in the spec.',
    'One-time tokens do not appear in URLs that go to logs.',
  ],
  glossary: ['http-method', 'safe-method', 'idempotent-method', 'upstream'],
};
