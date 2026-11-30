import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'jwt',
    term: 'JSON Web Token (JWT)',
    definition:
      'A compact token in three base64url parts: header, payload, and signature (RFC 7519). The payload holds claims. It is signed, not encrypted, so anyone who holds it can read it.',
  },
  {
    id: 'jws',
    term: 'JWS (JSON Web Signature)',
    definition:
      'The signature format of a signed JWT (RFC 7515). The header names the algorithm and the key ID; the signature covers the header and the payload.',
  },
  {
    id: 'jwt-claim',
    term: 'Claim (JWT)',
    definition:
      'One field in the JWT payload, such as `sub`, `iss`, `aud`, `exp`, or `scope`. A claim proves nothing until the signature check passes.',
  },
  {
    id: 'iss-claim',
    term: 'iss (issuer) claim',
    definition:
      'The claim that names the party that issued the token, such as `https://auth.example.com/realms/shop`. The verifier compares it with one configured issuer.',
  },
  {
    id: 'aud-claim',
    term: 'aud (audience) claim',
    definition:
      'The claim that names the intended recipient. An access token names the API; an ID token names the client ID. The API must reject a token that does not name it.',
  },
  {
    id: 'exp-claim',
    term: 'exp (expiration) claim',
    definition: 'The time, in seconds since 1970 UTC, after which the token is not valid. The verifier must check it, with a small clock leeway.',
  },
  {
    id: 'nbf-claim',
    term: 'nbf (not before) claim',
    definition: 'The time before which the token is not valid yet. The verifier checks it with the same clock leeway as `exp`.',
  },
  {
    id: 'kid-header',
    term: 'kid (key ID) header',
    definition:
      'The JWT header field that names the signing key. The verifier uses it to select a key from the trusted JWKS. It is a lookup hint, not proof of anything.',
  },
  {
    id: 'typ-header',
    term: 'typ (token type) header',
    definition:
      'The JWT header field that names the kind of token. RFC 9068 access tokens use `at+jwt`. Some issuers use a claim such as `token_use` instead.',
  },
  {
    id: 'jwks',
    term: 'JWKS (JSON Web Key Set)',
    definition:
      'A JSON document with the public keys of an issuer, each with a `kid`. Verifiers fetch it, cache it, and select a key by `kid`.',
    aws: 'Cognito: https://cognito-idp.{region}.amazonaws.com/{poolId}/.well-known/jwks.json',
  },
  {
    id: 'jwks-uri',
    term: 'jwks_uri',
    definition:
      'The URL of the JWKS of an issuer, read from its discovery document. It is the only place from which a verifier may fetch keys.',
  },
  {
    id: 'algorithm-allow-list',
    term: 'Algorithm allow-list',
    definition:
      'The fixed list of signature algorithms that the verifier accepts for a key, such as `RS256` only. The verifier never takes the algorithm from the token header alone.',
  },
  {
    id: 'alg-none',
    term: 'alg: none',
    definition:
      'A JWT header value that means "no signature". A verifier that accepts it accepts any token that anybody writes.',
  },
  {
    id: 'algorithm-confusion',
    term: 'Algorithm confusion',
    definition:
      'An attack where the token says `HS256`, and the verifier uses the RSA or EC public key as the HMAC secret. The attacker knows the public key, so the attacker can sign valid tokens.',
  },
  {
    id: 'clock-leeway',
    term: 'Clock leeway',
    definition:
      'A small allowance, usually 30–60 s, for clock difference between the issuer and the verifier when it checks `exp` and `nbf`.',
  },
  {
    id: 'key-rotation',
    term: 'Key rotation',
    definition:
      'Replacing a signing key with a new one. The issuer publishes the new key first, signs with it next, and removes the old key after the longest token lifetime.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-3-jwt-verify',
    title: 'Verify an access token in order',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'tok', kind: 'note', label: 'JWT', sub: 'header.payload.sig', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders API', sub: 'verifier', col: 1, row: 0 },
      { id: 'kc', kind: 'cache', label: 'JWKS cache', sub: 'k1, k2', col: 2, row: 0 },
      { id: 'iss', kind: 'external', label: 'Issuer', sub: 'jwks_uri', col: 3, row: 0 },
      { id: 'cl', kind: 'note', label: 'Claim checks', sub: 'iss aud exp typ', col: 1, row: 1 },
    ],
    edges: [
      { id: 'v1', from: 'tok', to: 'svc', kind: 'sync', label: 'Bearer' },
      { id: 'v2', from: 'svc', to: 'kc', kind: 'sync', label: 'kid=k2' },
      { id: 'v3', from: 'kc', to: 'iss', kind: 'sync', label: 'GET jwks' },
      { id: 'v4', from: 'svc', to: 'cl', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Parse the header. Read `kid` and `alg`, but trust nothing in the token yet.',
        active: ['tok', 'svc', 'v1'],
        packet: 'v1',
      },
      {
        caption: 'Select the key by `kid` from the cached JWKS of the configured issuer. On an unknown `kid`, refetch the JWKS, at most once per cool-down.',
        active: ['svc', 'kc', 'iss', 'v2', 'v3'],
        packet: 'v2',
      },
      {
        caption: 'Check `alg` against the allow-list for that key, such as `RS256` only. Reject `none` and `HS256`.',
        active: ['svc', 'kc'],
      },
      {
        caption: 'Verify the signature. A bad signature stops here with 401, and no claim is read.',
        active: ['svc', 'tok', 'v1'],
        failed: ['v1'],
      },
      {
        caption: 'Only now check the claims: `iss`, `aud`, `exp` and `nbf` with leeway, and `typ` or `token_use`.',
        active: ['svc', 'cl', 'v4'],
      },
    ],
  },
  {
    id: 'd14-3-alg-confusion',
    title: 'Algorithm confusion',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'atk', kind: 'external', label: 'Attacker', sub: 'has public key', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'orders API', sub: 'alg from header', col: 2, row: 0 },
      { id: 'nt', kind: 'note', label: 'Public key', sub: 'used as HMAC key', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'atk', to: 'svc', kind: 'sync', label: 'alg: HS256' },
      { id: 'c2', from: 'svc', to: 'nt', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The attacker downloads the RSA public key from the JWKS. It is public by design.',
        active: ['atk'],
      },
      {
        caption: 'The attacker writes a token with `"alg": "HS256"` and any claims, and signs it with HMAC, using the public key bytes as the secret.',
        active: ['atk', 'svc', 'c1'],
        packet: 'c1',
      },
      {
        caption: 'The verifier takes the algorithm from the header and runs HMAC with the same public key bytes. The signature matches, and the forged token passes.',
        active: ['svc', 'nt', 'c2', 'c1'],
        failed: ['c1'],
      },
    ],
  },
  {
    id: 'd14-3-jwks-rotation',
    title: 'Key rotation and the JWKS cache',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'iss', kind: 'external', label: 'Issuer', sub: 'signs tokens', col: 0, row: 0 },
      { id: 'jw', kind: 'external', label: 'JWKS endpoint', sub: 'k1, k2', col: 1, row: 0 },
      { id: 'kc', kind: 'cache', label: 'Key cache', sub: 'k1 → k1, k2', col: 2, row: 0 },
      { id: 'cl', kind: 'client', label: 'Client', sub: 'token kid=k2', col: 0, row: 1 },
      { id: 'svc', kind: 'service', label: 'orders API', col: 2, row: 1 },
    ],
    edges: [
      { id: 'j1', from: 'iss', to: 'jw', kind: 'async', label: 'publish k2' },
      { id: 'j2', from: 'cl', to: 'svc', kind: 'sync', label: 'Bearer' },
      { id: 'j3', from: 'svc', to: 'kc', kind: 'sync', label: 'kid=k2?' },
      { id: 'j4', from: 'kc', to: 'jw', kind: 'sync', label: 'refetch' },
    ],
    steps: [
      {
        caption: 'The issuer publishes the new key k2 next to k1. It still signs with k1, so caches have time to pick up k2.',
        active: ['iss', 'jw', 'j1'],
        packet: 'j1',
      },
      {
        caption: 'Later, the issuer signs new tokens with k2. A client sends one to the API.',
        active: ['cl', 'svc', 'j2'],
        packet: 'j2',
      },
      {
        caption: 'The cache does not know `kid=k2`, so it refetches the JWKS once and finds k2. Other unknown `kid` values wait for the cool-down.',
        active: ['svc', 'kc', 'jw', 'j3', 'j4'],
        packet: 'j4',
      },
      {
        caption: 'A service that loaded the keys once at startup never refetches. Every token signed with k2 fails until a restart.',
        active: ['svc', 'kc', 'j3'],
        failed: ['j3'],
      },
    ],
  },
  {
    id: 'd14-3-token-leak-paths',
    title: 'A token in the URL reaches every log',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', sub: 'GET /x?token=eyJ', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'ALB', col: 1, row: 1 },
      { id: 'svc', kind: 'service', label: 'orders API', col: 2, row: 1 },
      { id: 'l1', kind: 'note', label: 'ALB access log', sub: 'full request URL', col: 1, row: 0 },
      { id: 'l2', kind: 'note', label: 'App request log', sub: 'path + query', col: 2, row: 0 },
    ],
    edges: [
      { id: 'q1', from: 'cl', to: 'lb', kind: 'sync', label: '?token=' },
      { id: 'q2', from: 'lb', to: 'svc', kind: 'sync', label: '?token=' },
      { id: 'q3', from: 'lb', to: 'l1', kind: 'link' },
      { id: 'q4', from: 'svc', to: 'l2', kind: 'link' },
    ],
    failures: ['l1', 'l2'],
  },
];

export const lesson: Lesson = {
  id: '14.3',
  title: 'JWT pitfalls',
  minutes: 25,
  objectives: [
    'Find five JWT validation defects in agent code, including an ID token used as an API access token.',
    'Order the verification steps for an incoming access token.',
    'Predict the error pattern after the issuer rotates its signing key, for three JWKS cache designs.',
  ],
  pretest: [
    {
      id: '14.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An admin API verifies the JWT signature and the `iss` claim only. The mobile app gets an ID token and an access token from the same issuer, signed with the same keys. A tester sends the ID token to the admin API. What happens?',
      options: [
        {
          id: 'a',
          text: 'The API accepts it, because the signature and the issuer are valid.',
          correct: true,
          why: 'The ID token is a valid token from the trusted issuer. Only the `aud` claim, which names the client ID, or the token type shows that it is not for this API.',
        },
        {
          id: 'b',
          text: 'The API rejects it, because ID tokens use a different signature algorithm.',
          correct: false,
          why: 'Issuers usually sign ID tokens and access tokens with the same algorithm and the same key set.',
        },
        {
          id: 'c',
          text: 'The API rejects it, because the ID token has no scopes.',
          correct: false,
          why: 'The API never checks scopes in this design. Also, if it reads a missing scope as "no limit", the token gets full access.',
        },
        {
          id: 'd',
          text: 'The issuer refuses to sign an ID token for an API.',
          correct: false,
          why: 'The issuer already signed it for the client. The issuer is not on the request path and cannot stop the misuse.',
        },
      ],
      explanation:
        'A signature proves who issued the token, not who it is for. The `aud` check makes a token valid only at the API it names.',
    },
    {
      id: '14.3.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'An agent puts the user email and date of birth in the JWT payload "because the token is signed". Who can read them?',
      options: [
        {
          id: 'a',
          text: 'Anybody who holds the token: the payload is only base64url-encoded.',
          correct: true,
          why: 'A signed JWT protects integrity, not secrecy. Any proxy log, client, or person with the token can decode the payload.',
        },
        {
          id: 'b',
          text: 'Only the issuer and the API, because the signature encrypts the payload.',
          correct: false,
          why: 'A signature is not encryption. JWE exists for encrypted tokens, but a normal access token is a JWS.',
        },
        {
          id: 'c',
          text: 'Only parties that have the public key.',
          correct: false,
          why: 'The public key verifies the signature. Reading the payload needs no key.',
        },
        {
          id: 'd',
          text: 'Nobody, because TLS protects the token.',
          correct: false,
          why: 'TLS protects the network hop. The token is plain text again in clients, proxies, and logs.',
        },
      ],
      explanation: 'Put only identifiers and authorization data in a JWT. Personal data in a token spreads to every place the token goes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent writes the auth middleware of an admin API. The code verifies the JWT signature and the `iss` claim, and nothing more. All unit tests pass.',
    },
    {
      kind: 'p',
      text: 'A pentester logs in to the public mobile app, copies the ID token from the app storage, and calls `GET /admin/users` with it. The API returns 200 with 1,200 user records. The ID token and the access token come from the same issuer and the same keys.',
    },
  ],
  segments: [
    {
      id: '14.3.s1',
      heading: 'Anatomy and the verify order',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:jwt|JWT}} has a header, a payload, and a signature, each base64url-encoded. The signature format is {{term:jws|JWS}}. Anyone can read the payload. Each {{term:jwt-claim|claim}} proves nothing until the signature check passes.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Decoded access token (header and payload)',
            language: 'json',
            lines: [
              '{ "alg": "RS256", "typ": "at+jwt", "kid": "k2" }',
              '{',
              '  "iss": "https://auth.example.com/realms/shop",',
              '  "aud": "https://api.example.com/orders",',
              '  "sub": "u-41", "client_id": "billing-web", "tenant_id": "t-3",',
              '  "scope": "orders:read orders:write",',
              '  "iat": 1796110200, "nbf": 1796110200, "exp": 1796111100,',
              '  "jti": "8c1f0e7a-3d2b-4b9e-a1f6-5e2d7c9b0a43"',
              '}',
            ],
          },
        },
        { kind: 'diagram', diagramId: 'd14-3-jwt-verify', caption: 'Step through the checks in their order.' },
        {
          kind: 'ask',
          question: 'Why must the claim checks come after the signature check?',
          answer:
            'Before the signature check, every claim is attacker input. Code that reads `tenant_id` or `sub` first can act on a forged value, even if the token is rejected later.',
        },
      ],
    },
    {
      id: '14.3.s2',
      heading: 'Algorithm defects',
      blocks: [
        {
          kind: 'p',
          text: 'The header value {{term:alg-none|alg: none}} means "no signature". A verifier that accepts it accepts any token. A verifier that takes the algorithm from the header is open to {{term:algorithm-confusion|algorithm confusion}}.',
        },
        { kind: 'diagram', diagramId: 'd14-3-alg-confusion', caption: 'Step through: the public key becomes an HMAC secret.' },
        {
          kind: 'p',
          text: 'The fix is an {{term:algorithm-allow-list|algorithm allow-list}} per key, such as `RS256` or `ES256` only. Library defaults change between versions. For example, `jsonwebtoken` 9 fixed an algorithm-confusion bug of version 8 (CVE-2022-23541). So always pass the list.',
        },
      ],
    },
    {
      id: '14.3.s3',
      heading: 'Claim defects',
      blocks: [
        {
          kind: 'table',
          head: ['Claim', 'What it proves', 'Defect when not checked'],
          rows: [
            ['{{term:iss-claim|iss}}', 'Which issuer signed it', 'Tokens of another realm or tenant of a shared issuer pass'],
            ['{{term:aud-claim|aud}}', 'Which API it is for', 'ID tokens, and tokens for other APIs, pass'],
            ['{{term:exp-claim|exp}}, {{term:nbf-claim|nbf}}', 'When it is valid', 'Old or stolen tokens work forever'],
            ['{{term:typ-header|typ}} or `token_use`', 'Which kind of token', 'ID tokens pass at issuers that share `aud` values'],
            ['Tenant claim', 'Which customer', 'A user of tenant A acts in tenant B on a multi-tenant issuer'],
          ],
        },
        {
          kind: 'p',
          text: 'An ID token has `aud` equal to the client ID, so an audience check rejects it. Check `exp` with a {{term:clock-leeway|clock leeway}} of 30–60 s. `jwt.decode()` reads claims with no signature check, so it is never a verify step.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A Cognito access token has no `aud` claim. It has `client_id` and `token_use: access`. Check those two, or an ID token of the same user pool passes.',
        },
      ],
    },
    {
      id: '14.3.s4',
      heading: 'Keys, rotation, and the JWKS cache',
      blocks: [
        {
          kind: 'p',
          text: 'The service fetches public keys as a {{term:jwks|JWKS}} from the {{term:jwks-uri|jwks_uri}} in the discovery document. It caches them and selects one by the {{term:kid-header|kid}} header. On an unknown `kid`, it refetches, with a cool-down so that forged tokens cannot force a fetch per request.',
        },
        { kind: 'diagram', diagramId: 'd14-3-jwks-rotation', caption: 'Step through a key rotation with a refetching cache and with static keys.' },
        {
          kind: 'p',
          text: 'Keys loaded once at startup fail after {{term:key-rotation|key rotation}}. A key URL in the token header, `jku` or `x5u`, is attacker input: never fetch it. Lesson 08.4 explains why a fetch of an untrusted URL is dangerous.',
        },
      ],
    },
    {
      id: '14.3.s5',
      heading: 'What a JWT does not give',
      blocks: [
        {
          kind: 'list',
          items: [
            'No revocation before `exp` (14.1).',
            'No secrecy of claims: keep personal data out of the payload.',
            'No protection when it leaks. A token in a URL query string ends up in access logs.',
          ],
        },
        { kind: 'diagram', diagramId: 'd14-3-token-leak-paths', caption: 'Each hop logs the full URL, so each log holds a valid token.' },
      ],
    },
  ],
  worked: {
    title: 'Write the verification rules for an orders API',
    problem: [
      {
        kind: 'p',
        text: 'The orders API accepts access tokens from one OIDC issuer, `https://auth.example.com/realms/shop`. The issuer signs with RS256 and sets `typ: at+jwt`. Write the verification rules for the agent.',
      },
    ],
    steps: [
      { text: 'Read `issuer` and `jwks_uri` from the discovery document at startup. Fail the startup if they do not load.', fade: 0 },
      { text: 'Set the algorithm allow-list to `RS256`, the key type of the issuer.', fade: 1 },
      { text: 'Set the required audience to the API identifier, `https://api.example.com/orders`.', fade: 1 },
      { text: 'Require `exp`, set the leeway to 60 s, and require `typ: at+jwt`.', fade: 0 },
      { text: 'JWKS cache: refetch on an unknown `kid`, at most one fetch per 30 s, with a 5 s fetch timeout. Never use `jku` or `x5u`.', fade: 2 },
      { text: 'Map every verify error to 401 with a generic body. Log the error class, such as `JWTExpired` or `JWKSNoMatchingKey`, with no token.', fade: 0 },
    ],
    result:
      'The rules pin the issuer, the audience, the algorithm, and the token type. They make key rotation safe and give operators error classes to alert on.',
  },
  failureModes: [
    {
      title: 'Static keys after rotation',
      symptom: 'Logins work, but most API calls fail with 401 a few minutes after the issuer rotates its key.',
      signals:
        'The 401 rate rises from 0.1% to 60% within minutes and keeps rising as clients refresh. Logs show `SigningKeyNotFoundError: Unable to find a signing key that matches \'k2\'` (jwks-rsa) or the agent\'s own `unknown kid` error.',
      fix: 'Use a JWKS cache that refetches on an unknown `kid`. Alert on verify errors by class, not only on the total 401 rate.',
    },
    {
      title: 'JWKS fetch per request',
      symptom: 'API latency rises with traffic, and then auth fails for everybody.',
      signals:
        'p99 rises by the round trip to the issuer. Traces show a `GET /protocol/openid-connect/certs` span in every request. The issuer returns 429 to the JWKS fetch, and 401s follow.',
      fix: 'Create the key client once, cache keys with a TTL and a refetch cool-down, and set a fetch timeout.',
    },
    {
      title: 'Wrong token type accepted',
      symptom: 'A client calls the API with an ID token or with a token for another API, and the call succeeds.',
      signals:
        'Access logs show successful requests where the decoded `aud` is a client ID, or where `token_use` is `id`.',
      fix: 'Require the audience and the token type. Add a test that sends an ID token and expects 401.',
    },
  ],
  drill: {
    id: '14.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt: 'An agent wrote the auth middleware of the shop API. The issuer is Keycloak, and it signs with RS256. Mark the defects.',
    artifact: {
      title: 'auth/middleware.ts',
      language: 'ts',
      lines: [
        "import jwt, { type JwtHeader, type JwtPayload } from 'jsonwebtoken';",
        "import jwksClient from 'jwks-rsa';",
        "import type { NextFunction, Request, Response } from 'express';",
        "import { logger } from '../logger';",
        '',
        "const ISSUER = 'https://auth.example.com/realms/shop';",
        'const client = jwksClient({',
        '  jwksUri: `${ISSUER}/protocol/openid-connect/certs`,',
        '  cache: true,',
        '  rateLimit: true,',
        '  jwksRequestsPerMinute: 10,',
        '});',
        '',
        'async function getKey(header: JwtHeader): Promise<string> {',
        '  try {',
        '    return (await client.getSigningKey(header.kid)).getPublicKey();',
        '  } catch (err) {',
        '    // kid not found: the issuer may have moved its keys, so use the URL it gives',
        '    if (header.jku) {',
        '      const other = jwksClient({ jwksUri: header.jku });',
        '      return (await other.getSigningKey(header.kid)).getPublicKey();',
        '    }',
        '    throw err;',
        '  }',
        '}',
        '',
        'async function verify(token: string): Promise<JwtPayload> {',
        '  const decoded = jwt.decode(token, { complete: true });',
        "  if (!decoded) throw new jwt.JsonWebTokenError('malformed');",
        '  const key = await getKey(decoded.header);',
        '  return jwt.verify(token, key, {',
        '    issuer: ISSUER,',
        '    ignoreExpiration: true, // clock drift fix, see INC-2291',
        '  }) as JwtPayload;',
        '}',
        '',
        'export async function requireAuth(req: Request, res: Response, next: NextFunction) {',
        "  const auth = req.headers.authorization ?? '';",
        "  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';",
        '  try {',
        '    const c = await verify(token);',
        "    req.user = { id: c.sub!, tenantId: c.tenant_id, scopes: String(c.scope ?? '').split(' ') };",
        '    next();',
        '  } catch (err) {',
        "    logger.warn({ err_name: (err as Error).name, path: req.path }, 'token rejected');",
        "    res.status(401).json({ type: 'about:blank', title: 'Unauthorized', status: 401 });",
        '  }',
        '}',
        '',
        '// catalog routes: the token is optional; it only selects the tenant price list',
        'export function optionalAuth(req: Request, _res: Response, next: NextFunction) {',
        "  const token = (req.headers.authorization ?? '').replace('Bearer ', '');",
        '  const claims = token ? (jwt.decode(token) as JwtPayload | null) : null;',
        "  req.tenantId = claims?.tenant_id ?? 'public';",
        '  next();',
        '}',
      ],
    },
    defects: [
      {
        lines: [31],
        title: 'No algorithm allow-list',
        why: 'The verify call does not pass `algorithms`. The accepted algorithms now depend on library defaults. Versions before `jsonwebtoken` 9 had an RSA-to-HMAC confusion bug (CVE-2022-23541), and a library swap can open it again.',
        fix: "Pass `algorithms: ['RS256']`.",
      },
      {
        lines: [32],
        title: 'The issuer is checked, but the audience is not',
        why: 'With no `audience` option, every token from this issuer passes, including ID tokens of the mobile app and access tokens for other APIs. This is the pentest finding.',
        fix: "Add `audience: 'https://api.example.com/shop'` with an audience mapper in Keycloak. Also require the payload claim `typ: 'Bearer'`, because Keycloak ID tokens carry `typ: 'ID'`.",
      },
      {
        lines: [33],
        title: 'Expiry is turned off',
        why: '`ignoreExpiration: true` makes every token valid forever. A token from a log or a stolen laptop works for years. Clock drift needs seconds of leeway, not an unlimited one.',
        fix: 'Remove the option and set `clockTolerance: 60`. Fix the clock with NTP on the hosts.',
      },
      {
        lines: [19, 20, 21],
        title: 'Keys are fetched from a URL in the token',
        why: 'The `jku` header is attacker input. An attacker hosts a JWKS with an own key, signs a token with it, and sets `jku` to that URL. The middleware fetches the attacker key and accepts the token.',
        fix: 'Use only the configured `jwksUri`. On an unknown `kid`, let the cached client refetch it, and reject the token if the key is still missing.',
      },
      {
        lines: [53, 54],
        title: 'The optional path trusts unverified claims',
        why: '`jwt.decode()` does no signature check. Anybody can write a token with `tenant_id` of another customer and read that customer\'s contract price list.',
        fix: 'Verify the token with the same function as `requireAuth`. If the token is invalid, use the public price list or return 401.',
      },
    ],
    decoys: [
      {
        lines: [28, 30],
        why: 'Decoding the header to read `kid` is the normal way to select a key. No claim is used before `jwt.verify` runs.',
      },
      {
        lines: [45, 46],
        why: 'A generic 401 body and a log with only the error name is correct. It gives the attacker no hint, and it gives operators the error class with no token in the log.',
      },
      {
        lines: [9, 10, 11],
        why: 'The `jwks-rsa` cache with a rate limit refetches on an unknown `kid` and blocks a fetch per forged token. This is correct.',
      },
    ],
    explanation:
      'Each defect turns a check off or moves trust to the token itself. The unit tests passed because they sent only valid access tokens. Ask for tests that send an ID token, an expired token, an `alg: none` token, and a foreign `jku`. Each test expects 401.',
  },
  retrieval: [
    {
      id: '14.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the verification steps for an incoming access token in order.',
      items: [
        { id: 'a', text: 'Parse the token and read `kid` and `alg` from the header.' },
        { id: 'b', text: 'Select the key by `kid` from the cached JWKS of the configured issuer.' },
        { id: 'c', text: 'Check `alg` against the allow-list for that key.' },
        { id: 'd', text: 'Verify the signature.' },
        { id: 'e', text: 'Check `iss`, `aud`, `exp`, `nbf`, and the token type.' },
        { id: 'f', text: 'Use the claims, such as `sub` and the tenant, for authorization.' },
      ],
      explanation: 'Nothing in the token is trusted before the signature check. Claims become facts only after the signature and the claim checks pass.',
    },
    {
      id: '14.3.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The issuer publishes key k2 at 09:00 and starts to sign with it at 10:00. Access tokens live 15 minutes. The API loads the JWKS once at startup, at 08:00. What does the 401 rate do after 10:00?',
      options: [
        {
          id: 'a',
          text: 'It climbs over about 15 minutes toward nearly 100%, as clients replace their k1 tokens with k2 tokens. A restart fixes it.',
          correct: true,
          why: 'Old k1 tokens still pass until they expire. Each new k2 token fails at once. The mix moves to k2 within one token lifetime.',
        },
        {
          id: 'b',
          text: 'It jumps to 100% at 10:00 exactly.',
          correct: false,
          why: 'Tokens signed with k1 before 10:00 are still valid and verify with the cached k1, so the rise follows token turnover.',
        },
        {
          id: 'c',
          text: 'It stays normal, because k2 was published one hour before use.',
          correct: false,
          why: 'Publishing early helps only a cache that refetches. This service never fetches again after startup.',
        },
        {
          id: 'd',
          text: 'It stays normal until 09:00 the next day, when the cache expires.',
          correct: false,
          why: 'A key set loaded once has no TTL. It changes only when the process restarts.',
        },
      ],
      explanation:
        'With a refetching cache, the rotation causes zero errors. With a cache that fetches every request, the issuer throttles the fetches. With static keys, the error rate follows token turnover.',
    },
    {
      id: '14.3.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the new verifier of the orders API. The issuer follows RFC 9068 and signs with RS256. Approve it, or mark the defects.',
      artifact: {
        title: 'orders/auth/verify.ts',
        language: 'ts',
        lines: [
          "import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';",
          "import { config } from '../config'; // loaded from the discovery document at startup",
          '',
          'const JWKS = createRemoteJWKSet(new URL(config.jwksUri), {',
          '  timeoutDuration: 5_000, // fail the fetch after 5 s',
          '  cooldownDuration: 30_000, // at most one refetch per 30 s on an unknown kid',
          '  cacheMaxAge: 600_000,',
          '});',
          '',
          'export async function verifyAccessToken(token: string): Promise<JWTPayload> {',
          '  const { payload } = await jwtVerify(token, JWKS, {',
          '    issuer: config.issuer,',
          "    audience: 'https://api.example.com/orders',",
          "    algorithms: ['RS256'],",
          "    typ: 'at+jwt',",
          '    clockTolerance: 60,',
          "    requiredClaims: ['sub', 'exp'],",
          '  });',
          '  return payload;',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The verifier pins the issuer, the audience, the algorithm, and the token type, and it requires `exp`. Line 16 looks wide, but 60 s of leeway is the normal limit. Lines 5–7 look like tuning noise, but they give a fetch timeout, a refetch cool-down, and a cache TTL, which make key rotation safe.',
    },
    {
      id: '14.3.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'An API accepts Cognito user pool tokens. It checks the signature and `iss`. Which extra check stops a user from calling it with an ID token from the same pool?',
      options: [
        {
          id: 'a',
          text: 'Require `token_use` equal to `access`, and `client_id` in the list of allowed app clients.',
          correct: true,
          why: 'Cognito access tokens carry `token_use: access` and `client_id`, and they have no `aud`. ID tokens carry `token_use: id`.',
        },
        {
          id: 'b',
          text: 'Require `aud` equal to the API URL.',
          correct: false,
          why: 'Cognito access tokens have no `aud` claim, so this check rejects every valid access token.',
        },
        {
          id: 'c',
          text: 'Require `exp` to be less than 1 hour in the future.',
          correct: false,
          why: 'ID tokens and access tokens have similar lifetimes, so the time check does not tell them apart.',
        },
        {
          id: 'd',
          text: 'Require a `kid` header.',
          correct: false,
          why: 'Both token kinds carry a `kid` from the same key set.',
        },
      ],
      explanation:
        'Know how your issuer marks the token type. RFC 9068 issuers use `typ: at+jwt` and an API `aud`; Cognito uses `token_use` and `client_id`.',
    },
    {
      id: '14.3.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b', 'a'],
      prompt: 'Which statements about a signed JWT access token are true? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Anybody who holds it can read its claims.',
          correct: true,
          why: 'The payload is base64url text. The signature protects integrity, not secrecy.',
        },
        {
          id: 'b',
          text: 'It stays valid until `exp`, unless the API checks some server-side state.',
          correct: true,
          why: 'A self-contained token has no revocation of its own. A deny list or a short lifetime limits the gap.',
        },
        {
          id: 'c',
          text: 'Sent as `?access_token=` in a URL, it lands in proxy and load balancer access logs.',
          correct: true,
          why: 'Access logs record the full request line. Send tokens only in the `Authorization` header.',
        },
        {
          id: 'd',
          text: 'The `kid` header proves which key signed it.',
          correct: false,
          why: '`kid` is a hint to select a key. Only the signature check with that key proves anything.',
        },
        {
          id: 'e',
          text: '`jwt.decode()` is safe to use for authorization if the token came over TLS.',
          correct: false,
          why: 'TLS proves nothing about who wrote the token. `decode` does no signature check.',
        },
      ],
      explanation: 'A JWT is a signed, readable, bearer credential. Treat it as a password that expires, and never trust a claim before verify.',
    },
  ],
  checklist: [
    'The code pins the algorithms, the issuer, and the audience, and checks the token type where the issuer sets one.',
    'The code checks `exp` with a leeway of 60 s or less, and never sets `ignoreExpiration`.',
    'Tests send an ID token, an expired token, and an `alg: none` token, and expect 401 for each.',
    'Key lookup uses only the configured `jwks_uri`, with a cache, a refetch cool-down, and a fetch timeout.',
    'No claim is read with `decode` or before the signature check, and tokens never travel in URLs.',
  ],
  glossary: [
    'jwt',
    'jws',
    'jwt-claim',
    'iss-claim',
    'aud-claim',
    'exp-claim',
    'nbf-claim',
    'kid-header',
    'typ-header',
    'jwks',
    'jwks-uri',
    'algorithm-allow-list',
    'alg-none',
    'algorithm-confusion',
    'clock-leeway',
    'key-rotation',
  ],
};
