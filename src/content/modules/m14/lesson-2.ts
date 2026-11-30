import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'oauth2',
    term: 'OAuth 2.0',
    definition:
      'A framework for delegated access. An authorization server issues tokens to a client, and the client uses them to call a resource server. RFC 6749, with the security rules of RFC 9700.',
    aws: 'Amazon Cognito user pools',
    gcp: 'Identity Platform',
    azure: 'Microsoft Entra ID, Entra External ID',
  },
  {
    id: 'oidc',
    term: 'OpenID Connect (OIDC)',
    definition:
      'An identity layer on top of OAuth 2.0. It adds the ID token, which tells the client who logged in, the `nonce`, the userinfo endpoint, and the discovery document.',
  },
  {
    id: 'resource-owner',
    term: 'Resource owner',
    definition: 'The OAuth role of the user who owns the data and approves the access of a client.',
  },
  {
    id: 'oauth-client',
    term: 'Client (OAuth)',
    definition:
      'The OAuth role of the application that gets tokens and calls the API, such as a web app, a mobile app, or a batch job. It is not the user.',
  },
  {
    id: 'authorization-server',
    term: 'Authorization server',
    definition:
      'The OAuth role that authenticates the user, gets consent, and issues access, refresh, and ID tokens. Examples: Cognito, Keycloak, Okta, Entra ID.',
    aws: 'Amazon Cognito user pool',
    gcp: 'Identity Platform',
    azure: 'Microsoft Entra ID',
  },
  {
    id: 'resource-server',
    term: 'Resource server',
    definition:
      'The OAuth role of your API. It accepts access tokens, verifies them, and then checks each object that the request touches.',
  },
  {
    id: 'confidential-client',
    term: 'Confidential client',
    definition:
      'A client that runs on a server you control. It can keep a credential secret, such as a client secret or a private key for `private_key_jwt`.',
  },
  {
    id: 'public-client',
    term: 'Public client',
    definition:
      'A client that runs on a device you do not control, such as a mobile, desktop, or CLI app. It cannot keep a secret, because anybody can extract it from the package.',
  },
  {
    id: 'authorization-code-grant',
    term: 'Authorization code grant',
    definition:
      'The OAuth flow for a user login. The client sends the user to the authorization server, gets a one-time code on the redirect URI, and exchanges the code for tokens.',
  },
  {
    id: 'pkce',
    term: 'PKCE (Proof Key for Code Exchange)',
    definition:
      'An extension of the authorization code grant (RFC 7636). The client sends the SHA-256 hash of a random `code_verifier` first, then the verifier at the code exchange. A stolen code is useless without the verifier.',
  },
  {
    id: 'client-credentials-grant',
    term: 'Client credentials grant',
    definition:
      'The OAuth flow for a client that acts as itself, with no user. The client authenticates at the token endpoint and gets an access token for its own permissions. No refresh token.',
    aws: 'Cognito machine-to-machine app client',
  },
  {
    id: 'device-authorization-grant',
    term: 'Device authorization grant',
    definition:
      'The OAuth flow for a device or CLI with no good input (RFC 8628). The device shows a short code. The user approves on a second device, while the device polls the token endpoint.',
  },
  {
    id: 'token-exchange',
    term: 'Token exchange',
    definition:
      'An OAuth flow (RFC 8693) where a service sends a token it holds and gets a new token, usually narrower, for a downstream call.',
  },
  {
    id: 'implicit-grant',
    term: 'Implicit grant',
    definition:
      'An old OAuth flow that returns the access token in the redirect URL. Tokens leak through history, logs, and referrers. RFC 9700 says not to use it.',
  },
  {
    id: 'password-grant',
    term: 'Password grant (ROPC)',
    definition:
      'An old OAuth flow where the client collects the user password and sends it to the token endpoint. It breaks MFA and phishing protection. RFC 9700 says it must not be used.',
  },
  {
    id: 'redirect-uri',
    term: 'Redirect URI',
    definition:
      'The client URL where the authorization server sends the code. The server must compare it with the registered value as an exact string, or codes go to the wrong host.',
  },
  {
    id: 'oauth-scope',
    term: 'Scope (OAuth)',
    definition:
      'A string in a token, such as `invoices:read`, that limits what the client can do for the user. It names a kind of action. It does not name which objects.',
  },
  {
    id: 'id-token',
    term: 'ID token',
    definition:
      'An OIDC token that tells the client who logged in. Its `aud` is the client ID. Only the client reads it; an API must not accept it as an access token.',
  },
  {
    id: 'access-token',
    term: 'Access token',
    definition:
      'The token that a client sends to a resource server in the `Authorization: Bearer` header. It carries the user, the client, the audience, the scopes, and the expiry time.',
  },
  {
    id: 'refresh-token',
    term: 'Refresh token',
    definition:
      'A long-lived token that the client sends only to the authorization server to get a new access token. The server stores it, so the server can revoke it.',
  },
  {
    id: 'refresh-token-rotation',
    term: 'Refresh token rotation',
    definition:
      'Each refresh returns a new refresh token and ends the old one. If the old one comes back, the server detects reuse and revokes the whole token family.',
  },
  {
    id: 'discovery-document',
    term: 'Discovery document',
    definition:
      'The JSON at `/.well-known/openid-configuration` of an issuer. It lists the `issuer`, the endpoints, the `jwks_uri`, and the supported methods, such as `code_challenge_methods_supported`.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-2-oauth-roles',
    title: 'The four OAuth roles and their tokens',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'usr', kind: 'client', label: 'User', sub: 'resource owner', col: 0, row: 0 },
      { id: 'app', kind: 'service', label: 'Client app', sub: 'web or mobile', col: 1, row: 0 },
      { id: 'as', kind: 'external', label: 'Auth server', sub: 'issues tokens', col: 1, row: 1 },
      { id: 'rs', kind: 'service', label: 'Resource server', sub: 'your API', col: 3, row: 0 },
    ],
    edges: [
      { id: 'r1', from: 'usr', to: 'as', kind: 'sync', label: 'login, consent' },
      { id: 'r2', from: 'as', to: 'app', kind: 'reply', label: 'code', labelSide: 'b' },
      { id: 'r3', from: 'app', to: 'as', kind: 'sync', label: 'refresh token' },
      { id: 'r4', from: 'app', to: 'rs', kind: 'sync', label: 'access token' },
    ],
    steps: [
      {
        caption: 'The user is the resource owner. The user logs in and approves at the authorization server, not in the client app.',
        active: ['usr', 'as', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The authorization server returns a code. The client exchanges it and gets an access token, a refresh token, and, with OIDC, an ID token.',
        active: ['as', 'app', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'The access token goes only to the resource server. The ID token stays in the client: it tells the client who logged in.',
        active: ['app', 'rs', 'r4'],
        packet: 'r4',
      },
      {
        caption: 'The refresh token goes only back to the authorization server, which can revoke it.',
        active: ['app', 'as', 'r3'],
        packet: 'r3',
      },
    ],
  },
  {
    id: 'd14-2-auth-code-pkce',
    title: 'Authorization code with PKCE',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'Client app', sub: 'holds verifier', col: 0, row: 0 },
      { id: 'as', kind: 'external', label: 'Auth server', sub: 'stores challenge', col: 2, row: 0 },
      { id: 'rs', kind: 'service', label: 'Resource server', sub: 'orders API', col: 2, row: 1 },
      { id: 'atk', kind: 'external', label: 'Attacker', sub: 'stole the code', col: 0, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'app', to: 'as', kind: 'sync', label: 'code_challenge' },
      { id: 'p2', from: 'as', to: 'app', kind: 'reply', label: 'code', labelSide: 'b' },
      { id: 'p3', from: 'atk', to: 'as', kind: 'sync', label: 'code, no verif.' },
      { id: 'p4', from: 'app', to: 'rs', kind: 'sync', label: 'access token' },
    ],
    steps: [
      {
        caption: 'The client makes a random `code_verifier` and sends `code_challenge = BASE64URL(SHA-256(verifier))` with method `S256` in the authorization request.',
        active: ['app', 'as', 'p1'],
        packet: 'p1',
      },
      {
        caption: 'The user logs in. The authorization server sends a one-time code to the exact registered redirect URI.',
        active: ['as', 'app', 'p2'],
        packet: 'p2',
      },
      {
        caption: 'The client sends the code and the `code_verifier` to the token endpoint. The server hashes the verifier, compares it with the stored challenge, and returns tokens.',
        active: ['app', 'as', 'p1'],
      },
      {
        caption: 'An attacker who stole the code cannot exchange it: the attacker does not have the verifier. The exchange fails.',
        active: ['atk', 'as', 'p3'],
        failed: ['p3'],
        packet: 'p3',
      },
      {
        caption: 'The client calls the API with the access token. The API verifies the token and then checks the objects.',
        active: ['app', 'rs', 'p4'],
        packet: 'p4',
      },
    ],
  },
  {
    id: 'd14-2-scope-vs-object',
    title: 'Scope check and object check',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'service', label: 'Client app', sub: 'user of tenant 3', col: 0, row: 0 },
      { id: 'rs', kind: 'service', label: 'Resource server', sub: 'invoices API', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'invoices', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'invoices:read', sub: 'scope: kind of act', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: 'invoice 812', sub: 'tenant 7, not 3', col: 3, row: 1 },
    ],
    edges: [
      { id: 's1', from: 'app', to: 'rs', kind: 'sync', label: 'GET /inv/812' },
      { id: 's2', from: 'rs', to: 'db', kind: 'sync', label: 'tenant = 3?' },
      { id: 's3', from: 'rs', to: 'n1', kind: 'link' },
      { id: 's4', from: 'db', to: 'n2', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The token has scope `invoices:read`. The scope check passes: the client may read invoices for this user.',
        active: ['app', 'rs', 's1', 'n1', 's3'],
        packet: 's1',
      },
      {
        caption: 'The scope does not say which invoices. Invoice 812 belongs to tenant 7, and the user belongs to tenant 3.',
        active: ['rs', 'db', 's2', 'n2', 's4'],
        packet: 's2',
      },
      {
        caption: 'The object check fails, so the API returns 404. Without this check, the scope lets the user read every tenant.',
        active: ['rs', 'db', 's2'],
        failed: ['s2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.2',
  title: 'OAuth 2.0 and OIDC: the server view',
  minutes: 25,
  objectives: [
    'Select authorization code with PKCE or client credentials for four clients, and find a flow misuse.',
    'Label the four OAuth roles and the tokens that each role receives.',
    'State what a scope permits and what it does not permit.',
  ],
  pretest: [
    {
      id: '14.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A mobile app has a `client_secret` in its build. What happens to the secret after the app is published in the app stores?',
      options: [
        {
          id: 'a',
          text: 'Anybody can extract it from the app package, so it identifies nothing.',
          correct: true,
          why: 'App packages are files on devices that users control. Tools extract strings in minutes. A mobile app is a public client.',
        },
        {
          id: 'b',
          text: 'It is safe if the build obfuscates the code.',
          correct: false,
          why: 'Obfuscation slows a reader for minutes. The secret must be in memory to be sent, so it can be read.',
        },
        {
          id: 'c',
          text: 'It is safe because HTTPS encrypts it on the network.',
          correct: false,
          why: 'TLS protects the secret in transit. The attacker reads it from the package, not from the network.',
        },
        {
          id: 'd',
          text: 'It is safe if the secret rotates every 90 days.',
          correct: false,
          why: 'Each new build ships the new secret to every device. The attacker extracts it again from the new build.',
        },
      ],
      explanation:
        'A {{term:public-client|public client}} cannot keep a secret. Its security comes from PKCE, exact redirect URIs, and refresh-token rotation, not from a client secret.',
    },
    {
      id: '14.2.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'After an OIDC login, which party must read the ID token?',
      options: [
        {
          id: 'a',
          text: 'Only the client app, to learn who logged in.',
          correct: true,
          why: 'The ID token has `aud` equal to the client ID. It is a statement for the client, not a key for an API.',
        },
        {
          id: 'b',
          text: 'The resource server, on each API request.',
          correct: false,
          why: 'An API that accepts ID tokens accepts tokens meant for another audience. Lesson 14.3 shows the attack.',
        },
        {
          id: 'c',
          text: 'The authorization server, to refresh the session.',
          correct: false,
          why: 'Refresh uses the refresh token. Some servers accept an ID token as a logout hint, but not for refresh.',
        },
        {
          id: 'd',
          text: 'Any service that needs the user email.',
          correct: false,
          why: 'Passing the ID token to other services spreads a credential with the wrong audience. Services take identity from their own access token.',
        },
      ],
      explanation: 'Each token has one recipient: the access token goes to the API, the refresh token to the authorization server, the ID token to the client.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent registers a new mobile banking app as an OAuth client. It uses the password grant, so the login screen stays inside the app. The app build contains a client secret.',
    },
    {
      kind: 'p',
      text: 'A researcher extracts the secret from the app package in 10 minutes. With it, a script calls the token endpoint for 40,000 stolen username and password pairs. This flow has no MFA step, so every valid pair returns tokens.',
    },
  ],
  segments: [
    {
      id: '14.2.s1',
      heading: 'Four roles and three tokens',
      blocks: [
        {
          kind: 'p',
          text: '{{term:oauth2|OAuth 2.0}} has four roles. The {{term:resource-owner|resource owner}} is the user. The {{term:oauth-client|client}} is the app. The {{term:authorization-server|authorization server}} issues tokens. The {{term:resource-server|resource server}} is your API.',
        },
        { kind: 'diagram', diagramId: 'd14-2-oauth-roles', caption: 'Step through: each token has one recipient.' },
        {
          kind: 'list',
          items: [
            'The {{term:access-token|access token}} goes to the resource server only.',
            'The {{term:id-token|ID token}} ({{term:oidc|OIDC}}) goes to the client only. It says who logged in.',
            'The {{term:refresh-token|refresh token}} goes back to the authorization server only.',
          ],
        },
        {
          kind: 'p',
          text: 'In AWS, a Cognito user pool is the authorization server. Your API, behind API Gateway or a load balancer, is the resource server.',
        },
      ],
    },
    {
      id: '14.2.s2',
      heading: 'Authorization code with PKCE',
      blocks: [
        {
          kind: 'p',
          text: 'In the {{term:authorization-code-grant|authorization code grant}}, the client sends the user to the authorization server. The client then gets a one-time code and exchanges it for tokens. {{term:pkce|PKCE}} binds the code to the client that started the login.',
        },
        { kind: 'diagram', diagramId: 'd14-2-auth-code-pkce', caption: 'Step through: a stolen code is useless without the verifier.' },
        {
          kind: 'p',
          text: 'RFC 9700, the OAuth 2.0 Security Best Current Practice from 2025, requires PKCE for public clients. It recommends PKCE for confidential clients too. Use the method `S256`: the method `plain` sends the verifier itself in the first request. The server must match the {{term:redirect-uri|redirect URI}} as an exact string.',
        },
        {
          kind: 'ask',
          question: 'A {{term:confidential-client|confidential client}} has a secret. Why does it still need PKCE?',
          answer:
            'The secret proves which client exchanges the code. It does not prove that this login session started the flow. PKCE stops an attacker who injects a stolen code into the client session.',
        },
      ],
    },
    {
      id: '14.2.s3',
      heading: 'Clients with no user, and the grant picker',
      blocks: [
        {
          kind: 'p',
          text: 'In the {{term:client-credentials-grant|client credentials grant}}, a service authenticates as itself. It gets a token for its own permissions, with no user and no refresh token. A device with no keyboard uses the {{term:device-authorization-grant|device authorization grant}}: the user approves on a phone.',
        },
        {
          kind: 'p',
          text: 'With {{term:token-exchange|token exchange}}, a service sends the token it received and gets a narrower token for a downstream call. The downstream call then carries the user, not only the service.',
        },
        {
          kind: 'table',
          head: ['Client', 'Type', 'Grant', 'Refresh token'],
          rows: [
            ['Web app with a server', 'Confidential', 'Authorization code + PKCE', 'Yes, stored on the server'],
            ['Mobile or desktop app', 'Public', 'Authorization code + PKCE (system browser, app link)', 'Yes, with rotation or sender-constrained'],
            ['Batch job, service', 'Confidential', 'Client credentials', 'No'],
            ['TV or CLI', 'Public', 'Device grant, or code + PKCE with a loopback redirect', 'Yes, with rotation'],
          ],
        },
      ],
    },
    {
      id: '14.2.s4',
      heading: 'Flows to reject',
      blocks: [
        {
          kind: 'table',
          head: ['Misuse', 'What the attacker gets', 'Fix'],
          rows: [
            ['{{term:implicit-grant|Implicit grant}}', 'Tokens from the redirect URL, in history and logs', 'Authorization code + PKCE'],
            ['{{term:password-grant|Password grant (ROPC)}}', 'A login API with no MFA, open to credential stuffing', 'Authorization code + PKCE'],
            ['Secret in a public client', 'The secret, from the package', '`token_endpoint_auth_method: none` + PKCE'],
            ['Wildcard redirect URI', 'Codes sent to any matching host', 'Exact redirect strings'],
            ['PKCE method `plain`', 'The verifier, from the first request', 'Allow `S256` only'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The password grant gives the client the raw password. It skips the MFA and the bot checks of the login page. RFC 9700 says it must not be used.',
        },
        {
          kind: 'p',
          text: 'Refresh tokens of public clients need {{term:refresh-token-rotation|refresh token rotation}} or sender-constrained tokens, such as DPoP (RFC 9449). With rotation, a reused refresh token shows theft, and the server revokes the whole token family.',
        },
      ],
    },
    {
      id: '14.2.s5',
      heading: 'OIDC and scopes',
      blocks: [
        {
          kind: 'p',
          text: 'OIDC adds the ID token and the `nonce`, which stops the replay of an old ID token. It also adds the {{term:discovery-document|discovery document}} at `/.well-known/openid-configuration`, with the `jwks_uri` for the signing keys.',
        },
        {
          kind: 'p',
          text: 'A {{term:oauth-scope|scope}} limits what the client can do for the user, such as `invoices:read`. A scope does not say which invoices. The object check stays in the resource server (14.5).',
        },
        { kind: 'diagram', diagramId: 'd14-2-scope-vs-object', caption: 'Step through: the scope passes, and the object check still decides.' },
      ],
    },
  ],
  worked: {
    title: 'Select the grant for four clients',
    problem: [
      {
        kind: 'p',
        text: 'A billing product has four clients: a server-rendered web app, a mobile app, a nightly reconciliation job, and a CLI for support staff. Select the grant and the refresh-token rule for each.',
      },
    ],
    steps: [
      { text: 'Classify: the web app and the job run on your servers, so they are confidential. The mobile app and the CLI run on user devices, so they are public.', fade: 0 },
      { text: 'Mark who acts for a user: the web app, the mobile app, and the CLI act for a person. The job acts for itself.', fade: 0 },
      { text: 'Web app and mobile app: authorization code with PKCE `S256`. The web app also authenticates with its secret or `private_key_jwt`.', fade: 0 },
      { text: 'Nightly job: client credentials, with a scope such as `ledger:reconcile`. No user, so no refresh token.', fade: 1 },
      { text: 'CLI: the device grant, or authorization code with PKCE and a loopback redirect such as `http://127.0.0.1:{port}/callback`.', fade: 1 },
      { text: 'Refresh tokens: the web app stores them on its server. The mobile app and the CLI need rotation with reuse detection, or sender-constrained tokens.', fade: 2 },
    ],
    result:
      'Three clients use authorization code with PKCE, one uses client credentials. No client uses the implicit or the password grant, and no public client holds a secret.',
  },
  failureModes: [
    {
      title: 'Authorization code theft',
      symptom: 'An attacker gets tokens for a user who logged in normally.',
      signals:
        'The authorization server log shows a code exchange from an unknown IP within seconds of the redirect, for example `event=code_exchange client_id=billing-ios ip=203.0.113.50 pkce=absent`. PKCE is off for the client.',
      fix: 'Require PKCE `S256` for every client. Match redirect URIs exactly. Make codes single-use with a lifetime of 60 s or less.',
    },
    {
      title: 'Refresh token reuse',
      symptom: 'A user session continues on an unknown device after the user changes the password.',
      signals:
        'One refresh token ID appears twice in the token log, from two networks: `refresh token_id=rt_8f1 ip=198.51.100.7` and later `token_id=rt_8f1 ip=203.0.113.9`.',
      fix: 'Turn on refresh token rotation with reuse detection. On reuse, revoke the whole token family and force a new login.',
    },
    {
      title: 'Client credentials used to act as a user',
      symptom: 'A batch job can change data of any user, and the audit log names the wrong person.',
      signals:
        'The job token has `sub` equal to the client ID and no user claim. Requests carry `"user_id": "u-9912"` in the body, and the API trusts it.',
      fix: 'Take identity only from the verified token. For work on behalf of a user, use token exchange or a user-bound token.',
    },
  ],
  drill: {
    id: '14.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the OAuth client registrations for the billing product, with a short design note. Mark the defects.',
    artifact: {
      title: 'docs/oauth-clients.md (agent output)',
      language: 'markdown',
      lines: [
        '# OAuth clients for billing',
        '',
        'Issuer: https://auth.example.com (Keycloak 26).',
        'Mobile login stays native: the app collects the password and calls the token endpoint.',
        '',
        '```json',
        '{',
        '  "server_policy": {',
        '    "code_challenge_methods_supported": ["S256", "plain"],',
        '    "authorization_code_lifetime_s": 60,',
        '    "refresh_token_rotation": true',
        '  },',
        '  "clients": [',
        '    {',
        '      "client_id": "billing-web",',
        '      "token_endpoint_auth_method": "client_secret_basic",',
        '      "require_pkce": true,',
        '      "grant_types": ["authorization_code", "refresh_token"],',
        '      "redirect_uris": ["https://*.example.com/callback"]',
        '    },',
        '    {',
        '      "client_id": "billing-ios",',
        '      "token_endpoint_auth_method": "client_secret_post",',
        '      "client_secret": "injected at build time from CI",',
        '      "grant_types": ["password", "refresh_token"]',
        '    },',
        '    {',
        '      "client_id": "recon-job",',
        '      "token_endpoint_auth_method": "private_key_jwt",',
        '      "grant_types": ["client_credentials"],',
        '      "scope": "ledger:reconcile"',
        '    }',
        '  ]',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [4, 23, 24, 25],
        title: 'The mobile app uses the password grant with a client secret',
        why: 'The app is a public client, so the secret ships to every device and identifies nothing. The password grant skips MFA and bot checks, so the token endpoint becomes an open credential-stuffing target.',
        fix: 'Use authorization code with PKCE `S256` through the system browser, with `token_endpoint_auth_method: none` and no secret. Keep refresh token rotation.',
      },
      {
        lines: [19],
        title: 'Wildcard redirect URI',
        why: 'Any host under `example.com` can receive codes, including an old or compromised subdomain. A code sent there gives the attacker a login.',
        fix: 'Register exact strings, such as `https://billing.example.com/callback`. Add more hosts one by one.',
      },
      {
        lines: [9],
        title: 'PKCE method plain is allowed',
        why: 'With `plain`, the challenge equals the verifier. Anybody who sees the authorization request sees the verifier, so PKCE protects nothing.',
        fix: 'Allow `S256` only.',
      },
    ],
    decoys: [
      {
        lines: [16, 17],
        why: 'A confidential web client with a client secret and PKCE together is correct. The secret proves the client, and PKCE binds the code to the login session.',
      },
      {
        lines: [29, 30],
        why: 'A batch job with client credentials and `private_key_jwt` is correct. It acts as itself, and a private key is stronger than a shared secret.',
      },
    ],
    explanation:
      'Each defect is a normal-looking registration field. Read each client with three questions: is it public or confidential, does it act for a user, and where can its codes and tokens go?',
  },
  retrieval: [
    {
      id: '14.2.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Support staff need a CLI that calls the billing API as themselves, with MFA. The CLI runs on staff laptops and sometimes over SSH on a jump host with no display. Which flow do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'The device authorization grant: the CLI shows a code, and the person approves on another device with MFA.',
          correct: true,
          why: 'It works with no display on the host, it keeps the MFA step, and the CLI never sees the password. The tokens belong to the person.',
        },
        {
          id: 'b',
          text: 'Authorization code with PKCE and a loopback redirect.',
          correct: false,
          why: 'This is correct on a laptop with a local system browser. Over SSH on a jump host, the loopback redirect cannot reach the CLI, so it fails the stated need.',
        },
        {
          id: 'c',
          text: 'Client credentials with one secret shared by the support team.',
          correct: false,
          why: 'The token names the CLI, not the person. The audit log cannot say who acted, and a leaked secret works for anybody.',
        },
        {
          id: 'd',
          text: 'The password grant: the CLI asks for the username and password.',
          correct: false,
          why: 'The CLI sees the password, and the flow skips MFA. RFC 9700 says this grant must not be used.',
        },
      ],
      explanation:
        'Select the grant from the client facts: who it acts for, where it runs, and what input it has. The device grant exists for hosts with no usable browser.',
    },
    {
      id: '14.2.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd14-2-oauth-roles',
      prompt: 'Match each token or credential to the only party that must receive it.',
      pairs: [
        { id: 'a', left: 'Access token', right: 'Resource server (your API)' },
        { id: 'b', left: 'ID token', right: 'Client app' },
        { id: 'c', left: 'Refresh token', right: 'Authorization server' },
        { id: 'd', left: 'User password', right: 'Authorization server login page' },
      ],
      explanation:
        'Each credential has one recipient. A token or a password that reaches another party is a defect: an API that accepts ID tokens, or a client that sees passwords.',
    },
    {
      id: '14.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of an authorization code login with PKCE in order.',
      items: [
        { id: 'a', text: 'The client makes a random `code_verifier` and computes its SHA-256 challenge.' },
        { id: 'b', text: 'The client sends the user to the authorization server with the challenge and method `S256`.' },
        { id: 'c', text: 'The user logs in, and the server sends a one-time code to the exact redirect URI.' },
        { id: 'd', text: 'The client sends the code and the `code_verifier` to the token endpoint.' },
        { id: 'e', text: 'The server checks the verifier against the stored challenge and returns the tokens.' },
        { id: 'f', text: 'The client calls the API with the access token.' },
      ],
      explanation: 'The challenge goes out first and the verifier comes last. So a party that sees only the code, or only the first request, cannot get tokens.',
    },
    {
      id: '14.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'a'],
      prompt:
        'An access token for user `u-41` of tenant 3 has the scope `invoices:read`. The user calls `GET /invoices/812`, and invoice 812 belongs to tenant 7. The API checks only the scope. What happens?',
      options: [
        {
          id: 'a',
          text: 'The API returns invoice 812. The scope permits reading invoices, but it does not limit which invoices.',
          correct: true,
          why: 'A scope names a kind of action for the client. The tenant and owner check is a separate object check in the API.',
        },
        {
          id: 'b',
          text: 'The authorization server blocks the request, because the token is for tenant 3.',
          correct: false,
          why: 'The authorization server is not on the request path. It issued the token and is not asked again.',
        },
        {
          id: 'c',
          text: 'The gateway returns 403, because it validates scopes.',
          correct: false,
          why: 'The gateway sees `invoices:read` and the scope matches. It does not know who owns invoice 812.',
        },
        {
          id: 'd',
          text: 'The API returns 401, because the scope is too narrow.',
          correct: false,
          why: 'The token is valid and the scope matches, so there is no authentication failure.',
        },
      ],
      explanation: 'Scopes limit the client. Object checks limit the user. An API needs both.',
    },
    {
      id: '14.2.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A mobile client uses refresh token rotation with reuse detection. Malware copies refresh token RT1. The real app refreshes first and gets RT2. One hour later, the malware sends RT1. What happens?',
      options: [
        {
          id: 'a',
          text: 'The server detects the reuse of RT1 and revokes the whole family, including RT2. Both parties must log in again.',
          correct: true,
          why: 'RT1 was already used. A second use proves that two parties hold the family, and the server cannot tell which is real, so it ends all of them.',
        },
        {
          id: 'b',
          text: 'The server returns new tokens to the malware, because RT1 has not expired.',
          correct: false,
          why: 'This is the behavior with no rotation. With rotation, each refresh token works only once.',
        },
        {
          id: 'c',
          text: 'The server rejects RT1, and RT2 keeps working.',
          correct: false,
          why: 'Reuse detection revokes the family. If it kept RT2, an attacker who refreshed first would keep a valid token.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because refresh tokens are not checked on the server.',
          correct: false,
          why: 'Refresh tokens are stored on the authorization server. That storage makes rotation and revocation possible.',
        },
      ],
      explanation:
        'Rotation turns a stolen refresh token into a detectable event. The cost is a forced login for the real user after a theft.',
    },
  ],
  checklist: [
    'Each client uses authorization code with PKCE `S256` or client credentials; no implicit or password grant.',
    'Redirect URIs are exact strings, with no wildcard.',
    'No public client holds a client secret.',
    'Public clients use refresh token rotation with reuse detection, or sender-constrained tokens.',
    'The API checks the object after the scope check, and takes the user only from the verified token.',
  ],
  glossary: [
    'oauth2',
    'oidc',
    'resource-owner',
    'oauth-client',
    'authorization-server',
    'resource-server',
    'confidential-client',
    'public-client',
    'authorization-code-grant',
    'pkce',
    'client-credentials-grant',
    'device-authorization-grant',
    'token-exchange',
    'implicit-grant',
    'password-grant',
    'redirect-uri',
    'oauth-scope',
    'id-token',
    'access-token',
    'refresh-token',
    'refresh-token-rotation',
    'discovery-document',
  ],
};
