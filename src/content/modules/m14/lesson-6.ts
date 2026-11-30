import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'service-identity',
    term: 'Service identity',
    definition:
      'A credential that names one workload, such as `billing-api` in `prod`, and that no other workload holds. Logs and policies can then say which service called.',
    aws: 'IAM role per workload',
    gcp: 'Service account per workload',
    azure: 'Managed identity per workload',
  },
  {
    id: 'private-ca',
    term: 'Private CA',
    definition:
      'A certificate authority that only your organization trusts. It issues short-lived certificates for internal services and mTLS.',
    aws: 'AWS Private CA',
    gcp: 'Certificate Authority Service',
    azure: 'Key Vault certificates with an issuer',
  },
  {
    id: 'spiffe-id',
    term: 'SPIFFE ID',
    definition:
      'A standard workload name in URI form, such as `spiffe://prod.example/ns/billing/sa/api`. It travels in the URI SAN of an X.509 certificate or in the `sub` of a JWT.',
  },
  {
    id: 'workload-identity',
    term: 'Workload identity',
    definition:
      'A platform feature that gives a workload short-lived credentials for its own identity, with no key in its config. Examples: IAM roles for EC2, ECS, EKS, and Lambda.',
    aws: 'IAM roles with temporary STS credentials',
    gcp: 'Workload Identity Federation, attached service accounts',
    azure: 'Managed identities',
  },
  {
    id: 'audience-bound-token',
    term: 'Audience-bound token',
    definition:
      'A token whose `aud` claim names one target service. The target rejects tokens with another audience, so a token for service X does not work on service Y.',
  },
  {
    id: 'sigv4',
    term: 'SigV4',
    definition:
      'The AWS request-signing method. The caller signs each request with temporary credentials, and AWS checks the signature, the time, and the IAM policy.',
    aws: 'AWS Signature Version 4',
  },
  {
    id: 'certificate-renewal',
    term: 'Certificate renewal',
    definition:
      'Getting a new certificate before the old one expires, and loading it with no restart. For short-lived certificates it must run automatically, at about two-thirds of the lifetime.',
    aws: 'AWS Private CA with ACM managed renewal',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-6-shared-key',
    title: 'One shared key, fourteen holders',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 's1', kind: 'service', label: 'billing', col: 0, row: 0 },
      { id: 's2', kind: 'service', label: 'payouts', col: 1, row: 0 },
      { id: 's3', kind: 'service', label: 'reports', col: 2, row: 0 },
      { id: 'key', kind: 'note', label: 'Same key', sub: 'INTERNAL_API_KEY', col: 1, row: 1 },
      { id: 's4', kind: 'service', label: 'search', col: 0, row: 2 },
      { id: 's5', kind: 'service', label: 'email', col: 1, row: 2 },
      { id: 's6', kind: 'service', label: 'ledger', sub: '/internal/refunds', col: 2, row: 2 },
    ],
    edges: [
      { id: 'k1', from: 's1', to: 'key', kind: 'link' },
      { id: 'k2', from: 's2', to: 'key', kind: 'link' },
      { id: 'k3', from: 's3', to: 'key', kind: 'link' },
      { id: 'k4', from: 's4', to: 'key', kind: 'link' },
      { id: 'k5', from: 's5', to: 'key', kind: 'link' },
      { id: 'k6', from: 's6', to: 'key', kind: 'link' },
    ],
    failures: ['key'],
  },
  {
    id: 'd14-6-mtls',
    title: 'mTLS with a caller allow-list',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cr', kind: 'service', label: 'billing-api', sub: 'caller', col: 0, row: 0 },
      { id: 'ce', kind: 'service', label: 'ledger', sub: 'callee', col: 2, row: 0 },
      { id: 'ca', kind: 'external', label: 'Private CA', sub: 'certs live 24 h', col: 1, row: 1 },
      { id: 'al', kind: 'note', label: 'SAN allow-list', sub: 'per route', col: 2, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'ca', to: 'cr', kind: 'async', label: 'cert' },
      { id: 'm2', from: 'ca', to: 'ce', kind: 'async', label: 'cert' },
      { id: 'm3', from: 'cr', to: 'ce', kind: 'sync', label: 'TLS + cert' },
      { id: 'm4', from: 'ce', to: 'al', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The private CA issues each workload a short-lived certificate. The URI SAN holds the SPIFFE ID of the workload.',
        active: ['ca', 'cr', 'ce', 'm1', 'm2'],
        packet: 'm1',
      },
      {
        caption: 'In the TLS handshake, both sides present certificates. The callee checks the chain to the private CA.',
        active: ['cr', 'ce', 'm3'],
        packet: 'm3',
      },
      {
        caption: 'Then the callee checks the caller SPIFFE ID against the allow-list for the route. `billing-api` may call `POST /v1/entries`.',
        active: ['ce', 'al', 'm4'],
      },
      {
        caption: 'A valid certificate of `reports` reaches a route that it may not call. The chain is fine, but the SAN is not on the list, so the callee returns 403.',
        active: ['cr', 'ce', 'm3', 'al'],
        failed: ['m3'],
      },
    ],
  },
  {
    id: 'd14-6-workload-token',
    title: 'Short-lived, audience-bound token',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cr', kind: 'service', label: 'billing-api', sub: 'token cache', col: 0, row: 0 },
      { id: 'iss', kind: 'external', label: 'Token issuer', sub: 'internal STS', col: 0, row: 1 },
      { id: 'ce', kind: 'service', label: 'ledger', sub: 'verify aud', col: 2, row: 0 },
    ],
    edges: [
      { id: 't1', from: 'cr', to: 'iss', kind: 'sync', label: 'aud=ledger' },
      { id: 't2', from: 'iss', to: 'cr', kind: 'reply', label: 'JWT, 1 h', labelSide: 'b' },
      { id: 't3', from: 'cr', to: 'ce', kind: 'sync', label: 'Bearer' },
    ],
    steps: [
      { caption: 'The caller proves its own identity to the issuer with a signed assertion or a platform credential. It asks for a token for `ledger`.', active: ['cr', 'iss', 't1'], packet: 't1' },
      { caption: 'The issuer returns a JWT with `sub` = the caller and `aud` = ledger, valid for 1 hour. The caller caches it.', active: ['iss', 'cr', 't2'], packet: 't2' },
      { caption: 'The caller sends the token on each call. The callee verifies it as in 14.3, including `aud`, and checks `sub` against its route allow-list.', active: ['cr', 'ce', 't3'], packet: 't3' },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.6',
  title: 'Service-to-service authentication',
  minutes: 23,
  objectives: [
    'Select mTLS or short-lived signed tokens for service calls, and find a shared static credential.',
    'Estimate the token-issuer load for a fleet, with and without a token cache.',
    'Find a design that trusts the network location as identity.',
  ],
  pretest: [
    {
      id: '14.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Internal services accept any request from inside the VPC with no credential. An attacker gets code execution in the image-resize service through a library bug. What can the attacker call?',
      options: [
        {
          id: 'a',
          text: 'Every internal route of every service, including refunds and user exports.',
          correct: true,
          why: 'The only check is the network location, and the compromised workload is inside it. One foothold reaches everything.',
        },
        {
          id: 'b',
          text: 'Only the routes that the image-resize service normally calls.',
          correct: false,
          why: 'Nothing records or enforces which routes a caller normally uses. With no caller identity, no route allow-list is possible.',
        },
        {
          id: 'c',
          text: 'Nothing, because security groups block it.',
          correct: false,
          why: 'Security groups usually allow the whole VPC range between services. Even narrow groups only limit ports, not routes.',
        },
        {
          id: 'd',
          text: 'Nothing, because traffic inside the VPC is encrypted.',
          correct: false,
          why: 'Encryption hides traffic from observers. It does not say who may send a request.',
        },
      ],
      explanation: 'Network location is not identity. Each service needs its own credential, and each callee needs a per-caller allow-list.',
    },
    {
      id: '14.6.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A callee uses {{term:mtls|mTLS}} and accepts any client certificate that chains to the company private CA. Is that enough?',
      options: [
        {
          id: 'a',
          text: 'No. It proves that the caller is some company workload, not which one. The callee must check the SAN against an allow-list.',
          correct: true,
          why: 'Every workload has a certificate from the same CA. Without a SAN check, every workload can call every route.',
        },
        {
          id: 'b',
          text: 'Yes, because the CA issues certificates only to trusted workloads.',
          correct: false,
          why: 'Trusted to exist is not the same as allowed to call this route. A compromised workload has a valid certificate.',
        },
        {
          id: 'c',
          text: 'Yes, if the certificates live less than 24 hours.',
          correct: false,
          why: 'Short lifetime limits the damage of a stolen certificate. It does not limit which workloads can call.',
        },
        {
          id: 'd',
          text: 'No, the callee must also check the client IP address.',
          correct: false,
          why: 'IP addresses of pods change, and a compromised workload has a valid IP. Identity comes from the certificate SAN.',
        },
      ],
      explanation: 'The chain check is authentication. The SAN allow-list per route is authorization.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Fourteen services share one `INTERNAL_API_KEY`. Any holder can call any internal route, including `POST /internal/refunds` on the ledger.',
    },
    {
      kind: 'p',
      text: 'One service logs its request headers. The key appears in the log platform, which 300 people can read. Rotation needs 14 coordinated deploys, so the team has not rotated the key in 26 months.',
    },
  ],
  segments: [
    {
      id: '14.6.s1',
      heading: 'Why a shared static key fails',
      blocks: [
        { kind: 'diagram', diagramId: 'd14-6-shared-key', caption: 'Every holder is every caller.' },
        {
          kind: 'list',
          items: [
            'No per-caller {{term:service-identity|identity}}: logs cannot say who called.',
            'No per-route rule: it cannot say "service A may call only route X".',
            'No expiry, and rotation needs all holders at once.',
            '"Inside the VPC" is not identity: one compromised workload reaches everything.',
          ],
        },
        {
          kind: 'ask',
          question: 'The key leaked to a log that 300 people read. What is the minimum response?',
          answer:
            'Rotate the key, which here means 14 deploys. Search the access logs of every internal route for use from unknown hosts. Then remove the key and give each service its own identity, so the next leak affects one caller only.',
        },
      ],
    },
    {
      id: '14.6.s2',
      heading: 'mTLS',
      blocks: [
        {
          kind: 'p',
          text: 'With mTLS, both sides present certificates from a {{term:private-ca|private CA}} (03.7). The server checks the chain. Then it checks the caller identity in the certificate {{term:subject-alternative-name|SAN}}, such as the {{term:spiffe-id|SPIFFE ID}} `spiffe://prod.example/ns/billing/sa/api`.',
        },
        { kind: 'diagram', diagramId: 'd14-6-mtls', caption: 'Step through: the chain check, then the SAN allow-list.' },
        {
          kind: 'p',
          text: 'Certificates live hours to days, so {{term:certificate-renewal|certificate renewal}} must be automatic. TLS that ends at a proxy ends the identity there. The proxy must forward the verified identity on a hop that only it can reach.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'An AWS ALB in mTLS verify mode sends the client certificate data in `X-Amzn-Mtls-Clientcert-*` headers. The target must accept these headers only from the ALB. A path that skips the ALB lets any caller write them.',
        },
      ],
    },
    {
      id: '14.6.s3',
      heading: 'Short-lived signed tokens',
      blocks: [
        {
          kind: 'p',
          text: 'The caller gets a token from an issuer, through OAuth client credentials or a cloud {{term:workload-identity|workload identity}}. The token names the caller in `sub` and the target in `aud`. It lives minutes to one hour.',
        },
        { kind: 'diagram', diagramId: 'd14-6-workload-token', caption: 'Step through: get, cache, send, verify.' },
        {
          kind: 'p',
          text: 'The callee verifies it like 14.3, including `aud`. So an {{term:audience-bound-token|audience-bound token}} for service X does not work on service Y. Tokens pass through proxies, and they can carry user context through token exchange.',
        },
        {
          kind: 'p',
          text: 'Cloud short version: an IAM role gives temporary credentials, 1 hour by default for an assumed role. {{term:sigv4|SigV4}} signs each request with them. M16 teaches IAM in full.',
        },
      ],
    },
    {
      id: '14.6.s4',
      heading: 'Selection and the confused deputy',
      blocks: [
        {
          kind: 'table',
          head: ['Option', 'Identity', 'Rotation', 'Proxy fit', 'When the CA or issuer is down'],
          rows: [
            ['mTLS', 'Strong, at the transport', 'Automatic renewal; hours to days', 'Ends at each TLS proxy', 'New certs fail; current certs work until expiry'],
            ['Signed tokens', 'At the app layer; needs clock sync', 'Short tokens; issuer key rotation', 'Passes through proxies', 'Cached tokens work until `exp`'],
            ['Both', 'Transport and app layer', 'Both systems', 'Token carries identity past the proxy', 'Two dependencies'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:confused-deputy|confused deputy}} appears when service B calls C with its own wide identity for any user request. C cannot tell which user asked. Fix: pass the user context, or exchange the user token for a narrower one.',
        },
      ],
    },
  ],
  worked: {
    title: 'Replace the shared key for a fleet',
    problem: [
      {
        kind: 'p',
        text: 'Replace the shared key from the scenario. The fleet has 300 pods. Each pod calls 4 internal services, at 200 calls per second per pod in total.',
      },
    ],
    steps: [
      { text: 'List the caller-to-callee pairs and the routes that each pair needs, from the access logs of the last 30 days.', fade: 0 },
      { text: 'Select tokens with `aud` per callee and a 1-hour lifetime. Tokens pass the L7 proxies in the path, and mTLS identity would end there.', fade: 0 },
      { text: 'Estimate the issuer load with a cache: 300 × 4 = 1,200 tokens, refreshed every 55 minutes. 1,200 ÷ 3,300 s is about 0.4 requests per second.', fade: 1 },
      { text: 'Estimate the load with a new token per call: 300 × 200 = 60,000 requests per second. This rejects that design.', fade: 1 },
      { text: 'Add a per-route allow-list of caller `sub` values in each callee.', fade: 2 },
      { text: 'Remove the old key after the logs show zero use for 7 days. Then rotate it once more, in case a copy remains.', fade: 0 },
    ],
    result:
      'Each service gets its own short-lived token for each callee. With a cache, the issuer sees under 1 request per second. Without it, 60,000 per second.',
  },
  failureModes: [
    {
      title: 'Token per request overloads the issuer',
      symptom: 'Internal calls fail with auth errors at peak traffic.',
      signals:
        'The issuer request rate equals the fleet call rate. The issuer returns 429, and callers log `token request failed: 429 Too Many Requests`.',
      fix: 'Cache tokens until about 5 minutes before `exp`, and refresh with jitter (05.7).',
    },
    {
      title: 'Spoofed identity header',
      symptom: 'A request that never passed the load balancer acts as a trusted caller.',
      signals:
        'Requests with `X-Amzn-Mtls-Clientcert-Subject` or a custom `x-caller` header reach the service from a pod IP, not from the load balancer subnet.',
      fix: 'Accept identity headers only from the load balancer. Block other network paths to the port, and strip the headers at the edge.',
    },
    {
      title: 'Certificate expiry outage',
      symptom: 'All calls between two services fail at the same minute.',
      signals:
        'Logs show `Error: certificate has expired` (`CERT_HAS_EXPIRED`) on every call. The certificate `notAfter` equals the start time of the errors.',
      fix: 'Renew automatically at about two-thirds of the lifetime, reload with no restart, and alert on days to expiry.',
    },
  ],
  drill: {
    id: '14.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent moved the ledger service from the shared key to mTLS and tokens. The design note says: "Callers present certificates from the company private CA and internal STS tokens with aud=ledger." Mark the defects.',
    artifact: {
      title: 'ledger/server.ts and billing/ledger-client.ts',
      language: 'ts',
      lines: [
        '// ledger/server.ts',
        "import https from 'node:https';",
        "import { createRemoteJWKSet, jwtVerify } from 'jose';",
        "import { app } from './app'; // app.ts mounts authenticate() before all routes",
        "import { loadCerts, watchCerts } from './certs';",
        '',
        "const JWKS = createRemoteJWKSet(new URL('https://sts.internal.example/.well-known/jwks.json'));",
        '',
        'const server = https.createServer({',
        '  ...loadCerts(), // key, cert, and ca from /var/run/certs',
        '  requestCert: true,',
        '  rejectUnauthorized: false, // some callers have no certificate yet',
        '}, app);',
        'watchCerts(server); // calls server.setSecureContext() when the files are renewed',
        'server.listen(8443);',
        '',
        'export const authenticate: RequestHandler = async (req, res, next) => {',
        '  const auth = req.headers.authorization;',
        "  if (auth?.startsWith('Bearer ')) {",
        '    try {',
        '      const { payload } = await jwtVerify(auth.slice(7), JWKS, {',
        "        issuer: 'https://sts.internal.example',",
        "        algorithms: ['ES256'],",
        '      });',
        '      req.caller = String(payload.sub);',
        '      return next();',
        '    } catch {',
        '      return res.status(401).end();',
        '    }',
        '  }',
        '  // fallback for old callers until they move to tokens',
        "  if (req.headers['x-internal-key'] === process.env.INTERNAL_API_KEY) {",
        "    req.caller = 'legacy';",
        '    return next();',
        '  }',
        '  res.status(401).end();',
        '};',
        '',
        '// billing/ledger-client.ts',
        'let cached: { token: string; exp: number } | undefined;',
        '',
        'export async function ledgerToken(): Promise<string> {',
        '  const now = Math.floor(Date.now() / 1000);',
        '  if (cached && cached.exp - now > 60) return cached.token; // refresh 60 s before exp',
        "  const body = await sts.clientCredentials({ audience: 'ledger' }); // private_key_jwt",
        '  cached = { token: body.access_token, exp: now + body.expires_in };',
        '  return cached.token;',
        '}',
      ],
    },
    defects: [
      {
        lines: [11, 12],
        title: 'Client certificates are requested but never checked',
        why: 'With `rejectUnauthorized: false`, the TLS layer accepts a missing or untrusted certificate. No code reads `req.socket.authorized` or the peer SAN, so the mTLS in the design note does nothing.',
        fix: 'Set `rejectUnauthorized: true`. In a middleware, read `getPeerCertificate().subjectaltname` and check the SPIFFE ID against a per-route allow-list.',
      },
      {
        lines: [21, 22, 23, 24],
        title: 'The token check has no audience',
        why: 'The STS issues tokens for every internal service with the same keys. A token that `reports` got for the search service passes here, so any service can call the ledger.',
        fix: "Add `audience: 'ledger'`, and check `payload.sub` against the allowed callers of each route.",
      },
      {
        lines: [31, 32, 33],
        title: 'The shared key still works as a fallback',
        why: 'Any request with the old key passes, and the key is in a log that 300 people read. If a later cleanup removes `INTERNAL_API_KEY` from the env, a request with no header also passes, because `undefined === undefined`. The migration adds new checks but keeps the old hole open.',
        fix: 'Log each fallback use with the source, set a removal date, and remove the fallback when the use is zero. Rotate the key at once in the meantime.',
      },
    ],
    decoys: [
      {
        lines: [44],
        why: 'Refreshing the cached token 60 s before `exp` is correct. The issuer sees about one request per hour per caller and callee.',
      },
      {
        lines: [14],
        why: '`setSecureContext` loads renewed certificates with no restart. This is what short-lived certificates need.',
      },
      {
        lines: [45],
        why: '`private_key_jwt` authenticates the caller to the STS with a private key, not with a shared secret.',
      },
    ],
    explanation:
      'A migration review asks: does every new check run, and is the old path closed? Here the mTLS check is off, the token check accepts any audience, and the old key still works.',
  },
  retrieval: [
    {
      id: '14.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Service calls pass through an L7 gateway that ends TLS. The callee must know both the calling service and the end user, for audit. The platform has no service mesh. Which design do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Audience-bound tokens: the caller exchanges the user token for a token with the user and the caller, `aud` = callee.',
          correct: true,
          why: 'Tokens pass through the gateway, and one token carries both identities. The callee verifies `aud`, `sub`, and the actor.',
        },
        {
          id: 'b',
          text: 'mTLS between the caller and the gateway only.',
          correct: false,
          why: 'The caller identity ends at the gateway. The callee sees only the gateway, and no user.',
        },
        {
          id: 'c',
          text: 'A shared key per callee, plus a `x-user-id` header.',
          correct: false,
          why: 'The key has no per-caller identity, and the callee must trust a header that any holder can write.',
        },
        {
          id: 'd',
          text: 'Allow-list the gateway IP addresses in the callee.',
          correct: false,
          why: 'Network location is not identity. Every caller behind the gateway looks the same.',
        },
      ],
      explanation:
        'mTLS is strong per hop. Tokens carry identity across hops and can carry the user. With a TLS-ending proxy and a user context need, tokens fit better.',
    },
    {
      id: '14.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'A fleet has 500 pods. Each pod calls 6 internal services. Tokens are audience-bound, live 1 hour, and each pod caches one token per callee and refreshes it 5 minutes before `exp`. Estimate the issuer requests per second.',
      unit: 'requests/s',
      answer: 0.9,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Tokens in use: 500 pods × 6 callees = 3,000.',
        'Each token refreshes every 55 minutes: 3,300 s.',
        'Rate: 3,000 ÷ 3,300 s ≈ 0.9 requests per second.',
        'Pod restarts add some requests, because the cache is in memory. Deploys of all pods at once add a burst of 3,000.',
      ],
      explanation:
        'With a cache, the issuer load depends on pods × callees ÷ lifetime, not on the call rate. Plan the issuer for the burst at a full fleet restart, not for the average.',
    },
    {
      id: '14.6.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd14-6-mtls',
      prompt: 'Match each item to what it is.',
      pairs: [
        { id: 'a', left: '`spiffe://prod.example/ns/billing/sa/api`', right: 'Workload name in the URI SAN' },
        { id: 'b', left: 'AWS Private CA', right: 'Issuer of short-lived workload certificates' },
        { id: 'c', left: '`X-Amzn-Mtls-Clientcert-Subject`', right: 'ALB header that the target trusts only from the ALB' },
        { id: 'd', left: '`aud: ledger`', right: 'Claim that limits a token to one callee' },
      ],
      explanation: 'Each item is one link in the identity chain. A review checks that every link is verified, not only present.',
    },
    {
      id: '14.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'The export service calls the storage service with its own service token, which can read every tenant bucket. It builds the path from `tenant_id` in the user request body. What can a user do?',
      options: [
        {
          id: 'a',
          text: 'Export the files of any tenant, by changing `tenant_id` in the body.',
          correct: true,
          why: 'Storage sees only the wide service identity and allows every read. The export service acts with its own rights for the user: a confused deputy.',
        },
        {
          id: 'b',
          text: 'Nothing more, because the user token is verified at the gateway.',
          correct: false,
          why: 'The gateway checks who the user is. The storage call does not carry the user, so nobody checks the tenant.',
        },
        {
          id: 'c',
          text: 'Nothing more, because storage checks the service token audience.',
          correct: false,
          why: 'The audience is correct: the token is for storage. The problem is what that identity may do, not where the token goes.',
        },
        {
          id: 'd',
          text: 'Only read files of tenants in the same region.',
          correct: false,
          why: 'Nothing in the design limits by region. The service token reads every bucket.',
        },
      ],
      explanation:
        'Take the tenant from the verified user token, and pass the user context downstream, or exchange the user token for a narrower one. Then storage can check it.',
    },
    {
      id: '14.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Workload certificates live 24 hours. A renewal job runs every 16 hours. The CA is down from 08:00 to 20:00. A certificate was renewed at 06:00. What happens?',
      options: [
        {
          id: 'a',
          text: 'Nothing breaks: the next renewal is at 22:00, after the CA recovers, and the certificate is valid until 06:00 the next day.',
          correct: true,
          why: 'Renewal at two-thirds of the lifetime leaves 8 hours of margin. The CA outage ends before the renewal is due.',
        },
        {
          id: 'b',
          text: 'All calls fail at 08:00, when the CA goes down.',
          correct: false,
          why: 'Existing certificates do not need the CA for each handshake. Peers verify them with the CA certificate they already hold.',
        },
        {
          id: 'c',
          text: 'All calls fail at 20:00, when the CA comes back.',
          correct: false,
          why: 'The CA return changes nothing for current certificates.',
        },
        {
          id: 'd',
          text: 'Calls fail at 22:00, because the renewal finds a stale CA.',
          correct: false,
          why: 'The CA is back at 20:00, so the 22:00 renewal succeeds.',
        },
      ],
      explanation:
        'The renewal margin sets how long a CA outage you survive. A CA outage longer than the margin causes an expiry outage, so alert on days or hours to expiry.',
    },
  ],
  checklist: [
    'Every caller has its own identity, and no static key is shared between services.',
    'The callee checks the caller identity, the SAN or `sub`, against a per-route allow-list, and checks the token `aud`.',
    'Credentials expire and renew automatically, with a reload that needs no restart.',
    'No trust comes from network location or from a header that a caller can write.',
    'Downstream calls carry the user context, or a narrowed token, not only a wide service identity.',
  ],
  glossary: [
    'service-identity',
    'private-ca',
    'spiffe-id',
    'workload-identity',
    'audience-bound-token',
    'sigv4',
    'certificate-renewal',
  ],
};
