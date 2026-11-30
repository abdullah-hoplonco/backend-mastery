import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'authentication',
    term: 'Authentication (authn)',
    definition:
      'The check that answers "who is the caller?". The service verifies a credential, such as a session ID, a signed token, or a client certificate. A failed check returns 401.',
    aws: 'Amazon Cognito, IAM (for workloads)',
    gcp: 'Identity Platform, Cloud IAM',
    azure: 'Microsoft Entra ID',
  },
  {
    id: 'authorization',
    term: 'Authorization (authz)',
    definition:
      'The check that answers "can this caller do this action on this object?". It runs after authentication, for each request and each object. A failed check returns 403, or 404 to hide the object.',
    aws: 'Amazon Verified Permissions, IAM policies',
  },
  {
    id: 'server-session',
    term: 'Server session',
    definition:
      'A login state that the server keeps in a session store. The client holds only a random session ID, usually in a cookie. The server can end the session at once by deleting the row.',
  },
  {
    id: 'session-store',
    term: 'Session store',
    definition:
      'The datastore that maps a session ID to the user and the session data, such as Redis or a PostgreSQL table. Each authenticated request reads it once.',
    aws: 'Amazon ElastiCache, Amazon DynamoDB',
    gcp: 'Memorystore',
    azure: 'Azure Cache for Redis',
  },
  {
    id: 'bearer-token',
    term: 'Bearer token',
    definition:
      'A token that gives access to any party that holds it, with no other proof. It travels in the `Authorization: Bearer` header. A self-contained bearer token, such as a JWT, carries signed claims and stays valid until it expires.',
  },
  {
    id: 'token-revocation',
    term: 'Token revocation',
    definition:
      'Ending a credential before its expiry time. For a server session, it is one delete. For a self-contained token, it needs a server-side list or a short lifetime.',
  },
  {
    id: 'deny-list',
    term: 'Deny list (token)',
    definition:
      'A server-side list of token IDs (`jti`) or user IDs that the service rejects before their tokens expire. It brings back one store read per request, so teams use it for emergency revocation.',
  },
  {
    id: 'httponly-attribute',
    term: 'HttpOnly cookie attribute',
    definition:
      'A `Set-Cookie` attribute that tells the user agent not to expose the cookie to scripts. The cookie still goes out with each matching request.',
  },
  {
    id: 'samesite-attribute',
    term: 'SameSite cookie attribute',
    definition:
      'A `Set-Cookie` attribute that controls cross-site sending. `Strict` never sends the cookie cross-site. `Lax` sends it only on a top-level navigation with a safe method such as GET. `None` always sends it and needs `Secure`.',
  },
  {
    id: 'host-cookie-prefix',
    term: '__Host- cookie prefix',
    definition:
      'A cookie name prefix that the user agent enforces. A `__Host-` cookie must have `Secure` and `Path=/`, and must not have a `Domain` attribute, so only the exact host receives it.',
  },
  {
    id: 'session-fixation',
    term: 'Session fixation',
    definition:
      'An attack where the attacker plants a known session ID before the victim logs in. If the server keeps the same ID after login, the attacker uses the ID as the victim. Fix: issue a new session ID at login.',
  },
  {
    id: 'csrf',
    term: 'Cross-site request forgery (CSRF)',
    definition:
      'An attack where another site makes the user agent send a state-changing request to your service. The user agent adds the user cookie automatically, so the request runs as the user.',
  },
  {
    id: 'cors',
    term: 'Cross-origin resource sharing (CORS)',
    definition:
      'A set of response headers, such as `Access-Control-Allow-Origin`, that tell a user agent which other origins can read a response. It is a read policy for user agents. It is not access control, and it does not stop the request.',
  },
  {
    id: 'preflight-request',
    term: 'Preflight request',
    definition:
      'An `OPTIONS` request that a user agent sends before a cross-origin request with a non-simple method or header. The server answers with the methods, headers, and origins that it allows.',
  },
  {
    id: 'access-control-allow-credentials',
    term: 'Access-Control-Allow-Credentials',
    definition:
      'A CORS response header. With the value `true`, the user agent lets the calling origin read a response to a request that carried cookies. It is not valid with `Access-Control-Allow-Origin: *`.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-1-authn-authz',
    title: 'Two questions on one request path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'Bearer token', col: 0, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'who? → 401', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'invoices', sub: 'may? → 403/404', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'invoice rows', col: 3, row: 0 },
      { id: 'nt', kind: 'note', label: 'Object check', sub: 'stays in service', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'cl', to: 'gw', kind: 'sync', label: 'GET /inv/812' },
      { id: 'e2', from: 'gw', to: 'svc', kind: 'sync', label: 'sub=u-41' },
      { id: 'e3', from: 'svc', to: 'db', kind: 'sync', label: 'WHERE owner' },
      { id: 'e4', from: 'svc', to: 'nt', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The client sends `GET /invoices/812` with a token in the `Authorization` header.',
        active: ['cl', 'gw', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The gateway answers "who?". It verifies the token and passes the user ID on. A bad or missing token stops here with 401.',
        active: ['gw', 'svc', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The service answers "may?". It loads invoice 812 only if it belongs to the caller. The gateway cannot do this check, because it does not know the owner.',
        active: ['svc', 'db', 'e3', 'nt', 'e4'],
        packet: 'e3',
      },
      {
        caption: 'Invoice 812 belongs to another customer. The service returns 404, so the caller cannot learn that the invoice exists.',
        active: ['svc', 'db', 'e3'],
        failed: ['e3'],
      },
    ],
  },
  {
    id: 'd14-1-session-vs-token',
    title: 'Server session and bearer token',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'client', label: 'Client', sub: 'cookie sid=9f2…', col: 0, row: 0 },
      { id: 's1', kind: 'service', label: 'Service', col: 1, row: 0 },
      { id: 'st', kind: 'datastore', label: 'Session store', sub: '1 read / request', col: 1, row: 1 },
      { id: 'c2', kind: 'client', label: 'Client', sub: 'Bearer eyJ…', col: 2, row: 0 },
      { id: 's2', kind: 'service', label: 'Service', col: 3, row: 0 },
      { id: 'vl', kind: 'note', label: 'Verify locally', sub: 'no store read', col: 3, row: 1 },
      { id: 'r1', kind: 'note', label: 'Revoke: delete', sub: 'effect: now', col: 0, row: 2 },
      { id: 'r2', kind: 'note', label: 'Revoke: wait', sub: 'effect: at exp', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'c1', to: 's1', kind: 'sync', label: 'sid' },
      { id: 'a2', from: 's1', to: 'st', kind: 'sync', label: 'GET sess:9f2' },
      { id: 'b1', from: 'c2', to: 's2', kind: 'sync', label: 'token' },
      { id: 'b2', from: 's2', to: 'vl', kind: 'link' },
    ],
    groups: [
      { id: 'g1', label: 'Server session', col: 0, row: 0, w: 2, h: 3 },
      { id: 'g2', label: 'Self-contained token', col: 2, row: 0, w: 2, h: 3 },
    ],
    steps: [
      {
        caption: 'Session design: the client sends a random ID. The service reads the session row for each request.',
        active: ['c1', 's1', 'st', 'a1', 'a2'],
        packet: 'a2',
      },
      {
        caption: 'Revocation is one delete in the store. The next request finds no row and gets 401.',
        active: ['st', 'r1'],
      },
      {
        caption: 'Token design: the service checks the signature and the claims with a cached public key. No store read.',
        active: ['c2', 's2', 'vl', 'b1', 'b2'],
        packet: 'b1',
      },
      {
        caption: 'Nothing on the server can end this token. It works until `exp`, unless you add a deny list.',
        active: ['r2', 'b1'],
        failed: ['b1'],
      },
    ],
  },
  {
    id: 'd14-1-cookie-scope',
    title: 'Which hosts receive the session cookie',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'ua', kind: 'client', label: 'User agent', sub: 'sid cookie', col: 0, row: 1 },
      { id: 'app', kind: 'service', label: 'app.example.com', sub: 'login', col: 2, row: 0 },
      { id: 'api', kind: 'service', label: 'api.example.com', sub: 'sets the cookie', col: 2, row: 1 },
      { id: 'blog', kind: 'service', label: 'blog.example.com', sub: 'old CMS', col: 2, row: 2 },
      { id: 'n1', kind: 'note', label: 'No Domain attr', sub: 'host-only cookie', col: 3, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'ua', to: 'app', kind: 'sync', label: 'if Domain set' },
      { id: 'k2', from: 'ua', to: 'api', kind: 'sync', label: 'always' },
      { id: 'k3', from: 'ua', to: 'blog', kind: 'sync', label: 'if Domain set' },
    ],
    groups: [{ id: 'g', label: 'example.com', col: 2, row: 0, w: 2, h: 3 }],
    steps: [
      {
        caption: 'With no `Domain` attribute, the cookie is host-only. Only `api.example.com`, the host that set it, receives it.',
        active: ['ua', 'api', 'k2', 'n1'],
        packet: 'k2',
      },
      {
        caption: 'With `Domain=example.com`, the user agent sends the cookie to every subdomain, including hosts that other teams run.',
        active: ['ua', 'app', 'api', 'blog', 'k1', 'k2', 'k3'],
        packet: 'k3',
      },
      {
        caption: 'An attacker takes over the old blog CMS. Its access log now records valid session IDs for the API.',
        active: ['blog', 'k3'],
        failed: ['blog'],
      },
    ],
  },
  {
    id: 'd14-1-csrf',
    title: 'A forged request and the Origin check',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ua', kind: 'client', label: 'User agent', sub: 'logged in', col: 0, row: 0 },
      { id: 'ev', kind: 'external', label: 'evil.example', sub: 'attacker site', col: 0, row: 1 },
      { id: 'svc', kind: 'service', label: 'bank API', sub: 'checks Origin', col: 2, row: 0 },
    ],
    edges: [
      { id: 'f1', from: 'ev', to: 'ua', kind: 'async', label: 'hidden POST' },
      { id: 'f2', from: 'ua', to: 'svc', kind: 'sync', label: 'POST /transfer' },
      { id: 'f3', from: 'svc', to: 'ua', kind: 'reply', label: '403', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The user is logged in to the bank API and opens a page on the attacker site. The page contains a hidden POST to the bank API.',
        active: ['ev', 'ua', 'f1'],
        packet: 'f1',
      },
      {
        caption: 'The user agent sends `POST /transfer` and adds the session cookie, because the cookie belongs to the bank host.',
        active: ['ua', 'svc', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'The service reads `Origin: https://evil.example`. It is not on the allow-list, so the service rejects the request with 403 before any change.',
        active: ['svc', 'f2', 'f3'],
        failed: ['f2'],
        packet: 'f3',
      },
    ],
  },
  {
    id: 'd14-1-cors-check',
    title: 'CORS: the server decides who can read',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ua', kind: 'client', label: 'User agent', sub: 'cookie attached', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'api.example.com', col: 2, row: 0 },
      { id: 'al', kind: 'note', label: 'Allow-list', sub: 'app.example.com', col: 2, row: 1 },
    ],
    edges: [
      { id: 'o1', from: 'ua', to: 'svc', kind: 'sync', label: 'Origin' },
      { id: 'o2', from: 'svc', to: 'ua', kind: 'reply', label: 'ACAO', labelSide: 'b' },
      { id: 'o3', from: 'svc', to: 'al', kind: 'link' },
    ],
    steps: [
      {
        caption: 'A request from a page on `app.example.com` carries `Origin: https://app.example.com`. The service finds it on the exact allow-list.',
        active: ['ua', 'svc', 'al', 'o1', 'o3'],
        packet: 'o1',
      },
      {
        caption: 'The response has `Access-Control-Allow-Origin` with that origin, `Access-Control-Allow-Credentials: true`, and `Vary: Origin`. The user agent lets the page read it.',
        active: ['svc', 'ua', 'o2'],
        packet: 'o2',
      },
      {
        caption: 'A request from `evil-example.com` gets no allow headers. The user agent blocks the read. The service still ran the request, so CORS does not protect state changes.',
        active: ['svc', 'ua', 'o2'],
        failed: ['o2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.1',
  title: 'Authentication and authorization; sessions and tokens',
  minutes: 25,
  objectives: [
    'Compare server sessions and bearer tokens for revocation and risk, and find a CORS or cookie-attribute defect in a server config.',
    'Select 401 or 403 for an authentication failure and an authorization failure.',
    'Predict how long a stolen token stays usable, from its lifetime and the revocation design.',
  ],
  pretest: [
    {
      id: '14.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service issues JWT access tokens with a lifetime of 24 hours and keeps no revocation list. At 09:20 the security team disables a user account. The stolen token was issued at 08:55. Until when does the token work?',
      options: [
        {
          id: 'a',
          text: 'Until 08:55 the next day, when the `exp` claim passes.',
          correct: true,
          why: 'The service checks only the signature and the claims. Nothing on the server knows that the account is disabled, so the token works for its full lifetime.',
        },
        {
          id: 'b',
          text: 'Until 09:20, when the account is disabled.',
          correct: false,
          why: 'This is true for a server session, where the disable deletes the session row. A self-contained token is not checked against the account state.',
        },
        {
          id: 'c',
          text: 'Until the next key rotation of the issuer.',
          correct: false,
          why: 'Issuers keep the old public key published during rotation, so old tokens stay valid. Key rotation is also not a per-user action.',
        },
        {
          id: 'd',
          text: 'Until the user logs out on another device.',
          correct: false,
          why: 'A logout deletes the token on that device only. The stolen copy is a separate bearer credential, and the server has no record of it.',
        },
      ],
      explanation:
        'A self-contained {{term:bearer-token|bearer token}} is valid until `exp`. Disabling the account does not reach the token unless the service reads some server state for each request.',
    },
    {
      id: '14.1.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A request carries a valid token for user `u-41`. The user asks for an invoice that belongs to another customer. Which status code is correct?',
      options: [
        {
          id: 'a',
          text: '403, or 404 if the service must hide that the invoice exists.',
          correct: true,
          why: 'Authentication passed. Authorization failed for this object. 404 also stops the caller from learning which IDs exist.',
        },
        {
          id: 'b',
          text: '401 Unauthorized.',
          correct: false,
          why: 'Despite its name, 401 means "not authenticated". The token is valid, so 401 sends the client into a useless re-login loop.',
        },
        {
          id: 'c',
          text: '400 Bad Request.',
          correct: false,
          why: 'The request is well formed. A 400 hides a security decision as an input error and confuses the monitoring.',
        },
        {
          id: 'd',
          text: '200 with an empty body.',
          correct: false,
          why: 'A success code for a denied object breaks the error contract, and clients cannot tell "denied" from "empty".',
        },
      ],
      explanation:
        '401 answers "who are you?" with "unknown". 403 or 404 answers "may you?" with "no". Mixing them up breaks client retries and security alerts.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent replaced the server sessions of an internal support console with JWTs that live 24 hours. The design note says "stateless, no Redis read per request". There is no revocation list.',
    },
    {
      kind: 'p',
      text: 'At 09:00 a support engineer reports a stolen laptop. At 09:20 the security team disables the account. The next morning, the audit log shows API calls with the stolen token until 08:55, from an unknown network.',
    },
    {
      kind: 'p',
      text: 'You must decide what to ask the agent to change, and you must review its new cookie and CORS config before it ships.',
    },
  ],
  segments: [
    {
      id: '14.1.s1',
      heading: 'Two questions: who, and may',
      blocks: [
        {
          kind: 'p',
          text: '{{term:authentication|Authentication}} answers "who is the caller?". {{term:authorization|Authorization}} answers "can this caller do this action on this object?". They are separate checks, and they can run in separate places.',
        },
        {
          kind: 'p',
          text: 'A failed authentication returns 401. A failed authorization returns 403, or 404 when the service must hide that the object exists (04.2). A gateway can verify a token, but it cannot know who owns invoice 812. So the object check stays in the service.',
        },
        { kind: 'diagram', diagramId: 'd14-1-authn-authz', caption: 'Step through: the gateway answers "who?", and the service answers "may?".' },
        {
          kind: 'ask',
          question: 'An agent puts all checks in the API gateway and calls the service "trusted". What can a valid user do?',
          answer:
            'The gateway checks the token and maybe a scope. It does not check the owner of each object. So any valid user can read or change any object by ID. The service must check the object for each request.',
        },
      ],
    },
    {
      id: '14.1.s2',
      heading: 'Server sessions and bearer tokens',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:server-session|server session}} is a random ID with at least 128 bits from a secure random source. The ID points to a row in a {{term:session-store|session store}}. Revocation is one delete, but each request costs one store read.',
        },
        {
          kind: 'p',
          text: 'A self-contained {{term:bearer-token|bearer token}} carries signed claims. The service checks it with a cached key and no store read. But the token works until `exp`, so {{term:token-revocation|revocation}} needs extra design.',
        },
        { kind: 'diagram', diagramId: 'd14-1-session-vs-token', caption: 'The store read is the price of instant revocation.' },
        {
          kind: 'list',
          items: [
            'Short access tokens: 5–15 minutes. The revocation gap becomes the token lifetime.',
            'A refresh token that the server stores and can revoke. The client gets a new access token only while the refresh token is valid.',
            'A {{term:deny-list|deny list}} of token IDs or user IDs for emergency revocation. It adds a store read again, often to a small in-memory copy.',
          ],
        },
        {
          kind: 'table',
          head: ['Property', 'Server session', 'Self-contained token'],
          rows: [
            ['Revocation', 'Immediate: delete the row', 'At `exp`, or a deny list'],
            ['Cost per request', 'One store read (about 0.5 ms in one zone)', 'Signature check: about 0.05–0.2 ms of CPU'],
            ['Store outage', 'Every authenticated request fails', 'Verification continues'],
            ['Fits', 'One app, admin tools, strict revocation limits', 'Many services, many issuers, short lifetimes'],
          ],
        },
      ],
    },
    {
      id: '14.1.s3',
      heading: 'Cookie attributes on the server',
      blocks: [
        {
          kind: 'p',
          text: 'A session cookie needs `Secure`, {{term:httponly-attribute|HttpOnly}}, and {{term:samesite-attribute|SameSite}}. It needs a narrow `Path` and no wide `Domain`. A cookie with `Domain=example.com` goes to every subdomain, including a compromised one.',
        },
        { kind: 'diagram', diagramId: 'd14-1-cookie-scope', caption: 'Step through: a wide Domain sends the session ID to hosts you do not control.' },
        {
          kind: 'p',
          text: 'The {{term:host-cookie-prefix|__Host- prefix}} forces `Secure`, `Path=/`, and no `Domain`. Some clients treat a missing `SameSite` as `Lax`, and some do not, so always set it. Issue a new session ID at login to stop {{term:session-fixation|session fixation}}, and delete the row at logout.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Login response header',
            language: 'http',
            lines: [
              'HTTP/1.1 204 No Content',
              'Set-Cookie: __Host-sid=Yk3v0Qm8f2...; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=28800',
              'Cache-Control: no-store',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Never let a CDN or a shared cache store a response with `Set-Cookie` (05.2). Two users can then receive the same session ID. Send `Cache-Control: no-store` on login responses.',
        },
      ],
    },
    {
      id: '14.1.s4',
      heading: 'CSRF: two rules',
      blocks: [
        {
          kind: 'p',
          text: 'A user agent adds cookies automatically. So another site can make it send a state-changing request with the user session. This is {{term:csrf|CSRF}}. A token in the `Authorization` header is not sent automatically, so it has no CSRF risk.',
        },
        { kind: 'diagram', diagramId: 'd14-1-csrf', caption: 'Step through: the Origin check stops the forged POST.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Set `SameSite=Lax` or `Strict` on the session cookie. `Lax` blocks the cookie on a cross-site POST, but not on a top-level GET. So a GET must never change state (04.1).',
            'Check the `Origin` header on every state-changing request against an exact allow-list. Reject a missing or unknown origin.',
          ],
        },
        {
          kind: 'ask',
          question: 'The cookie has `SameSite=Lax`. The route `GET /account/email/change?to=x@evil.example` changes the email. Is it safe?',
          answer:
            'No. `Lax` sends the cookie on a top-level GET from another site. A link on any page changes the email of a logged-in user. The attacker then uses password reset to take the account.',
        },
      ],
    },
    {
      id: '14.1.s5',
      heading: 'CORS is a server response policy',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:cors|CORS}} headers of the server tell a user agent which other origins can read a response. For non-simple requests, the user agent first sends a {{term:preflight-request|preflight request}}. CORS does not stop a simple request: the server still runs it.',
        },
        { kind: 'diagram', diagramId: 'd14-1-cors-check', caption: 'Step through: an exact allow-list, and what CORS does not stop.' },
        {
          kind: 'list',
          items: [
            'Reflecting any `Origin` together with {{term:access-control-allow-credentials|Access-Control-Allow-Credentials}} `true` lets any site read authenticated data.',
            'A suffix match such as `endsWith("example.com")` also matches `evil-example.com`. Use an exact list.',
            'Never allow the origin `null`. Sandboxed and file pages send it, and an attacker can produce it.',
            'A reflected origin needs `Vary: Origin`, or a shared cache sends one origin\'s headers to another (04.3).',
            'CORS is not access control for scripts, servers, or `curl`. They ignore it.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Select a session design for an internal admin API',
    problem: [
      {
        kind: 'p',
        text: 'An internal admin API has 2,000 users. Peak traffic is 300 requests per second. The security policy says: a disabled account must stop working within 60 s. Select the design and write the decision note.',
      },
    ],
    steps: [
      { text: 'State the limit: a disabled account stops working within 60 s. Every option must meet it in the worst case.', fade: 0 },
      {
        text: 'Check a JWT with a 15-minute lifetime: the worst case is 15 minutes of access after the disable. It fails the 60 s limit without a deny list.',
        fade: 1,
      },
      {
        text: 'Calculate the session-store load: 300 requests per second gives 300 reads per second. One small Redis node serves more than 50,000 reads per second, so the load is small.',
        fade: 0,
      },
      {
        text: 'Select server sessions in Redis. Set the cookie `__Host-sid` with `Secure`, `HttpOnly`, and `SameSite=Strict`. Issue a new ID at login.',
        fade: 1,
      },
      { text: 'Add an idle timeout of 30 minutes and an absolute timeout of 8 hours. Disable deletes all session rows of the user.', fade: 0 },
      {
        text: 'Write the decision note: server sessions, because revocation is immediate and the store load is 300 reads per second. Rejected: 15-minute JWTs, because the worst case is 15 minutes.',
        fade: 2,
      },
    ],
    result:
      'Server sessions meet the 60 s limit with a small store load. A token design needs a deny list to meet it, and then it also reads a store on each request.',
  },
  failureModes: [
    {
      title: 'Revocation gap',
      symptom: 'A disabled user, or a stolen token, keeps calling the API for hours.',
      signals:
        'The audit log shows calls with `sub` of a disabled user. The token `exp` is far in the future, for example `"exp": 1796198100`, 23 hours after the disable. No 401 appears for that user.',
      fix: 'Use short access tokens of 5–15 minutes. Store refresh tokens on the server and revoke them on disable. Keep a deny list for emergency revocation of a user or a token ID.',
    },
    {
      title: 'Credentialed CORS to any origin',
      symptom: 'Any website can read the account data of a logged-in user through the user agent.',
      signals:
        'Responses carry `Access-Control-Allow-Origin` equal to the request `Origin` for every origin, plus `Access-Control-Allow-Credentials: true`. A test with `curl -H "Origin: https://evil-example.com"` gets the origin back.',
      fix: 'Use an exact allow-list of origins. No suffix match, no `null`, and credentials only for listed origins. Add `Vary: Origin`.',
    },
    {
      title: 'Session cookie cached or leaked',
      symptom: 'Users report that they see another account after login.',
      signals:
        'The CDN log shows `x-cache: Hit` on a response with `Set-Cookie`. Two client IPs use the same session ID within minutes.',
      fix: 'Send `Cache-Control: private, no-store` on login and session responses. Configure the CDN to never cache a response with `Set-Cookie`. Delete the exposed sessions.',
    },
  ],
  drill: {
    id: '14.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the server setup for the internal support console API. The console runs on `console.example.com`, and the API on `api.example.com`. Mark the defects.',
    artifact: {
      title: 'api/server.ts',
      language: 'ts',
      lines: [
        "import express from 'express';",
        "import cors from 'cors';",
        "import session from 'express-session';",
        "import { RedisStore } from 'connect-redis';",
        "import { redis } from './redis';",
        "import { requireUser, requireSameOrigin } from './auth';",
        "import { accounts } from './accounts';",
        '',
        'const app = express();',
        "app.set('trust proxy', 1); // one ALB in front of the pods",
        '',
        'app.use(cors({',
        '  origin: true, // console + partner portals; list changes often',
        '  credentials: true,',
        '}));',
        '',
        'app.use(session({',
        "  store: new RedisStore({ client: redis, prefix: 'sess:' }),",
        "  name: 'sid',",
        '  secret: process.env.SESSION_SECRET!,',
        '  resave: false,',
        '  saveUninitialized: false,',
        '  rolling: true, // idle timeout: each request moves the expiry',
        '  cookie: {',
        "    domain: '.example.com', // docs.example.com shows the user name",
        "    path: '/',",
        '    secure: true,',
        '    httpOnly: true,',
        '    maxAge: 30 * 60 * 1000, // 30 min idle',
        '  },',
        '}));',
        '',
        '// absolute timeout: 8 hours after login, whatever the activity',
        'app.use((req, res, next) => {',
        '  const started = req.session.loginAt;',
        '  if (started && Date.now() - started > 8 * 60 * 60 * 1000) {',
        '    return req.session.destroy(() => res.status(401).end());',
        '  }',
        '  next();',
        '});',
        '',
        "app.get('/account/email/confirm-change', requireUser, async (req, res) => {",
        '  // link from the console page; the new address is in the query',
        '  await accounts.setEmail(req.session.userId, String(req.query.to));',
        "  res.redirect('/account');",
        '});',
        '',
        "app.post('/logout', requireUser, requireSameOrigin, (req, res) => {",
        "  res.clearCookie('sid');",
        '  req.session.destroy(() => res.status(204).end());',
        '});',
      ],
    },
    defects: [
      {
        lines: [13, 14],
        title: 'CORS reflects any origin, with credentials',
        why: '`origin: true` copies the request `Origin` into `Access-Control-Allow-Origin`. With `credentials: true`, any website can read the responses of a logged-in support engineer, including customer data.',
        fix: "Use an exact list: `origin: ['https://console.example.com']`. Add partner origins one by one, after review. Never allow `null`.",
      },
      {
        lines: [24, 25],
        title: 'The session cookie goes to every subdomain and has no SameSite',
        why: '`Domain=.example.com` sends the session ID to every host under `example.com`, such as a docs site that another team runs. With no `sameSite`, some user agents send the cookie on cross-site requests, so CSRF is open.',
        fix: "Remove `domain` and name the cookie `__Host-sid`. Set `sameSite: 'strict'` for an internal console. Give the docs site its own login or a read-only API call.",
      },
      {
        lines: [42, 44],
        title: 'A GET request changes the account email',
        why: 'A GET is a safe method and must not change state. `SameSite=Lax` and many CSRF defenses do not cover a top-level GET. A link on any page changes the email of a logged-in engineer, and password reset then takes the account.',
        fix: 'Make it `POST /account/email` with an Origin check. Confirm the new address with a single-use token sent to it, and change the email only when that token comes back.',
      },
    ],
    decoys: [
      {
        lines: [29],
        why: 'A 30-minute idle timeout with `rolling: true` is a valid policy for an internal tool. The absolute limit comes from the middleware below.',
      },
      {
        lines: [36, 37],
        why: 'An absolute timeout of 8 hours, with destroy and 401, is correct. The session ends even for an active user, so a stolen cookie has a limit.',
      },
      {
        lines: [50],
        why: '`destroy` deletes the session row in Redis, so the session ID stops working at once on every device that holds it. This is correct.',
      },
    ],
    explanation:
      'All three defects pass a quick read, because each line looks like normal setup. Each one opens a cross-site path to a logged-in session. Check the CORS origin source, the cookie scope, and the method of every state-changing route.',
  },
  retrieval: [
    {
      id: '14.1.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A public mobile banking API has 3 million users and 25,000 requests per second at peak. Twelve backend services verify each request. Policy: a stolen session must stop working within 15 minutes after the user reports it. Which design do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Access tokens of 10 minutes, verified locally, plus refresh tokens stored on the server and revoked on report.',
          correct: true,
          why: 'The worst case is 10 minutes, inside the limit. Only refresh calls read the store, about once per 10 minutes per user. The API stays fast and revocable.',
        },
        {
          id: 'b',
          text: 'Access tokens of 24 hours, verified locally, with no store.',
          correct: false,
          why: 'The worst case is 24 hours, far outside the 15-minute limit. "Stateless" here means "cannot revoke".',
        },
        {
          id: 'c',
          text: 'Server sessions only, with one session-store read per request.',
          correct: false,
          why: 'This meets the limit, but each of the twelve services must read the store. The store becomes a hard dependency of every request in every service. Option a meets the limit with store reads only at refresh.',
        },
        {
          id: 'd',
          text: 'Access tokens of 24 hours plus a deny list that the service reads on each request.',
          correct: false,
          why: 'Each request reads the deny list, so the store cost is the same as sessions. The long lifetime adds risk when the deny-list update fails.',
        },
      ],
      explanation:
        'State the revocation limit first. Then pick the shortest token lifetime that meets it, and keep revocable state only where it is cheap: at refresh.',
    },
    {
      id: '14.1.r2',
      type: 'numeric',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Access tokens live 15 minutes. The API gateway uses a Lambda authorizer that checks the signature and `exp`, and caches its allow decision per token for 300 s. The service revokes the refresh token of a user. For an access token issued just before the revoke, how many minutes of use are possible, worst case?',
      unit: 'minutes',
      answer: 20,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'The refresh-token revoke stops new access tokens. It does not touch the access token that already exists.',
        'The access token passes the authorizer until `exp`: 15 minutes after issue.',
        'The authorizer runs only on a cache miss. If the last miss happens just before `exp`, the cached "allow" lives 5 more minutes.',
        'Total: 15 + 5 = 20 minutes after issue.',
      ],
      explanation:
        'A cached allow decision adds its TTL to the revocation gap, because the cache does not check `exp` again. For routes with a strict revocation limit, set a low authorizer cache TTL, or turn the cache off.',
    },
    {
      id: '14.1.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A web app has 40,000 users online at peak. Each user sends one request every 5 s. Each request reads the session from Redis, and 1 in 10 requests also writes it to extend the idle timeout. Estimate the Redis operations per second.',
      unit: 'ops/s',
      answer: 8800,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Requests: 40,000 ÷ 5 s = 8,000 requests per second.',
        'Reads: one per request, so 8,000 per second.',
        'Writes: 1 in 10, so 800 per second.',
        'Total: about 8,800 operations per second. One Redis node handles this, but it is now on the path of every request.',
      ],
      explanation:
        'Session-store load equals the authenticated request rate, plus the expiry writes. Use the number to size the store and to decide if the store outage risk is acceptable.',
    },
    {
      id: '14.1.r4',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which `Set-Cookie` attributes must a session cookie of a single-host API have? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`Secure`',
          correct: true,
          why: 'Without it, the user agent sends the session ID over plain HTTP, where any network hop can read it.',
        },
        {
          id: 'b',
          text: '`HttpOnly`',
          correct: true,
          why: 'Scripts cannot read the cookie, so an injected script cannot copy the session ID out.',
        },
        {
          id: 'c',
          text: '`SameSite=Lax` or `SameSite=Strict`',
          correct: true,
          why: 'It blocks the cookie on cross-site POST requests. Set it on purpose, because defaults differ between user agents.',
        },
        {
          id: 'd',
          text: '`Domain=example.com`',
          correct: false,
          why: 'This widens the cookie to every subdomain. A single-host API needs no `Domain` attribute at all.',
        },
        {
          id: 'e',
          text: '`Max-Age` of 30 days for convenience',
          correct: false,
          why: 'A long lifetime with no absolute timeout keeps a stolen cookie valid for a month. Use idle and absolute timeouts that match the risk.',
        },
      ],
      explanation:
        '`Secure`, `HttpOnly`, and `SameSite`, with no `Domain`, is the base. The `__Host-` prefix makes the user agent enforce part of it.',
    },
    {
      id: '14.1.r5',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent changed the CORS setup of the reports API. Mark the defects.',
      artifact: {
        title: 'reports/cors.ts',
        language: 'ts',
        lines: [
          "import cors from 'cors';",
          '',
          'const ALLOWED = new Set([',
          "  'https://app.example.com',",
          "  'https://admin.example.com',",
          ']);',
          '',
          'export const corsMiddleware = cors({',
          '  credentials: true,',
          "  methods: ['GET', 'POST'],",
          '  maxAge: 600, // cache preflight results for 10 minutes',
          '  origin(origin, cb) {',
          '    if (!origin) return cb(null, false); // no Origin: not a cross-site call',
          '    if (ALLOWED.has(origin)) return cb(null, true);',
          "    if (origin.endsWith('example.com')) return cb(null, true); // new subdomains",
          "    if (origin === 'null') return cb(null, true); // local file exports",
          '    return cb(null, false);',
          '  },',
          '});',
        ],
      },
      defects: [
        {
          lines: [15],
          title: 'Suffix match accepts other domains',
          why: '`endsWith(\'example.com\')` matches `https://evil-example.com` and `https://attacker.notexample.com`. With credentials, those sites can read user reports.',
          fix: 'Remove the suffix rule. Add each new subdomain to the exact list, after review.',
        },
        {
          lines: [16],
          title: 'The null origin is allowed with credentials',
          why: 'Sandboxed frames, redirects, and local files send `Origin: null`. An attacker can produce it from any site, so it works like a wildcard.',
          fix: 'Never allow `null`. Give the export tool a real origin or a separate token-based API.',
        },
      ],
      decoys: [
        {
          lines: [11],
          why: 'A preflight cache of 600 s is normal. It only removes repeated `OPTIONS` requests from listed origins.',
        },
        {
          lines: [13],
          why: 'Returning `false` adds no CORS headers. A server-to-server call has no `Origin` and does not use CORS, so this is correct.',
        },
      ],
      explanation:
        'The exact `Set` is correct. The two extra rules each turn the list into a wildcard for an attacker. The `cors` package adds `Vary: Origin` for a dynamic origin.',
    },
  ],
  checklist: [
    'The revocation time is stated, and the session or token design meets it in the worst case.',
    'The session cookie has `Secure`, `HttpOnly`, `SameSite`, and no wide `Domain`; the `__Host-` prefix is used where possible.',
    'All state-changing endpoints use non-GET methods and check `Origin` or a CSRF token.',
    'The CORS origin list is exact, with credentials only for listed origins, no `null`, and `Vary: Origin`.',
    'The session ID is new after login and deleted at logout, and login responses send `Cache-Control: no-store`.',
  ],
  glossary: [
    'authentication',
    'authorization',
    'server-session',
    'session-store',
    'bearer-token',
    'token-revocation',
    'deny-list',
    'httponly-attribute',
    'samesite-attribute',
    'host-cookie-prefix',
    'session-fixation',
    'csrf',
    'cors',
    'preflight-request',
    'access-control-allow-credentials',
  ],
};
