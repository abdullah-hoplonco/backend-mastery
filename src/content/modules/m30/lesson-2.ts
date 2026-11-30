import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'owasp-api-top-10',
    term: 'OWASP API Security Top 10',
    definition:
      'A list of the ten most common API security risks, published by the OWASP Foundation. The current edition is from 2023. Items are API1 to API10.',
  },
  {
    id: 'excess-data-exposure',
    term: 'Excess data exposure',
    definition:
      'A handler returns the whole database row and expects the client to hide the private fields. Any caller can read the raw response. Part of API3 (2023).',
  },
  {
    id: 'unrestricted-business-flow',
    term: 'Unrestricted access to sensitive business flows',
    definition:
      'API6 (2023). A business flow, such as a promo or a ticket purchase, has no limit on the scarce resource. A script then uses it at scale with valid requests.',
  },
  {
    id: 'business-logic-abuse',
    term: 'Business-logic abuse',
    definition:
      'An attack that uses valid requests in a valid order to gain money or goods, such as promo farming or buying all stock. No request is malformed.',
  },
  {
    id: 'improper-inventory-management',
    term: 'Improper inventory management',
    definition:
      'API9 (2023). The team does not know all API hosts, versions, and routes that run. Old versions and staging hosts often miss new security controls.',
  },
  {
    id: 'zombie-api',
    term: 'Zombie API',
    definition:
      'An old API version or host that still serves traffic after the team stopped maintaining it. It is often missing from the spec and from security reviews.',
  },
  {
    id: 'unsafe-api-consumption',
    term: 'Unsafe consumption of APIs',
    definition:
      'API10 (2023). Code trusts the response of a third-party API. It skips schema and size checks, waits with no timeout, or follows URLs from the response.',
  },
  {
    id: 'risk-ranking',
    term: 'Risk ranking',
    definition:
      'Ordering security findings by likelihood and impact, so the team fixes the highest risk first. Likelihood asks how little effort the attack needs. Impact asks how much data, money, or safety it reaches.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-api-top10',
    title: 'OWASP API Top 10 (2023) and where you learned each item',
    cols: 2,
    rows: 5,
    nodes: [
      { id: 'a1', kind: 'note', label: 'API1 BOLA', sub: '14.5', col: 0, row: 0 },
      { id: 'a2', kind: 'note', label: 'API2 AuthN', sub: '14.1-14.3, 14.8', col: 1, row: 0 },
      { id: 'a3', kind: 'note', label: 'API3 Properties', sub: 'NEW', col: 0, row: 1 },
      { id: 'a4', kind: 'note', label: 'API4 Resources', sub: '08.2, 26.4', col: 1, row: 1 },
      { id: 'a5', kind: 'note', label: 'API5 Functions', sub: '14.5', col: 0, row: 2 },
      { id: 'a6', kind: 'note', label: 'API6 Biz flows', sub: 'NEW', col: 1, row: 2 },
      { id: 'a7', kind: 'note', label: 'API7 SSRF', sub: '08.4', col: 0, row: 3 },
      { id: 'a8', kind: 'note', label: 'API8 Misconfig', sub: '05.2, 14.1, 17.2', col: 1, row: 3 },
      { id: 'a9', kind: 'note', label: 'API9 Inventory', sub: 'NEW', col: 0, row: 4 },
      { id: 'a10', kind: 'note', label: 'API10 Unsafe use', sub: 'NEW', col: 1, row: 4 },
    ],
    edges: [],
  },
  {
    id: 'd30-property-authz',
    title: 'API3: check each property, not only the object',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'body', kind: 'note', label: 'PATCH body', sub: 'name, email, role', col: 0, row: 0 },
      { id: 'h', kind: 'process', label: 'patchMe', sub: 'input schema', col: 1, row: 0 },
      { id: 'row', kind: 'datastore', label: 'users row', sub: 'name email role', col: 2, row: 0 },
      { id: 'ok', kind: 'note', label: 'name, email', sub: 'allowed', col: 1, row: 1 },
      { id: 'bad', kind: 'note', label: 'role: admin', sub: 'rejected: 400', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'body', to: 'h', kind: 'sync' },
      { id: 'p2', from: 'h', to: 'row', kind: 'sync', label: 'name, email' },
      { id: 'p3', from: 'h', to: 'bad', kind: 'link', label: 'unknown key' },
      { id: 'p4', from: 'h', to: 'ok', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The caller sends `{"name":"Ana","role":"admin"}`. The object check passes: the caller owns the row.',
        active: ['body', 'h', 'p1'],
        packet: 'p1',
      },
      {
        caption: 'Without a property check, `{ ...req.body }` copies `role` into the update. The caller is now an admin.',
        active: ['h', 'row', 'p2'],
        failed: ['p2'],
        packet: 'p2',
      },
      {
        caption: 'With `additionalProperties: false` and an allow-list per role, the handler rejects `role` with 400 and writes only `name` and `email`.',
        active: ['h', 'ok', 'bad', 'p3', 'p4'],
      },
    ],
  },
  {
    id: 'd30-business-flow',
    title: 'API6: a promo flow and a control at each step',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'atk', kind: 'external', label: 'Farm script', sub: 'proxy pool', col: 0, row: 0 },
      { id: 's1', kind: 'service', label: 'Sign up', col: 0, row: 1 },
      { id: 's2', kind: 'service', label: 'Verify phone', col: 1, row: 1 },
      { id: 's3', kind: 'service', label: 'Redeem promo', col: 2, row: 1 },
      { id: 's4', kind: 'service', label: 'Book ride', col: 3, row: 1 },
      { id: 'c1', kind: 'note', label: 'Device ID', sub: 'accounts/device', col: 0, row: 2 },
      { id: 'c2', kind: 'note', label: 'Phone type', sub: 'no VoIP numbers', col: 1, row: 2 },
      { id: 'c3', kind: 'note', label: '1 per phone', sub: '+ 1 per card', col: 2, row: 2 },
      { id: 'c4', kind: 'note', label: 'Velocity rule', sub: 'review queue', col: 3, row: 2 },
    ],
    edges: [
      { id: 'f0', from: 'atk', to: 's1', kind: 'sync', label: 'valid request' },
      { id: 'f1', from: 's1', to: 's2', kind: 'sync' },
      { id: 'f2', from: 's2', to: 's3', kind: 'sync' },
      { id: 'f3', from: 's3', to: 's4', kind: 'sync' },
      { id: 'f4', from: 's3', to: 'atk', kind: 'async', label: 'next account' },
    ],
    failures: ['f4'],
    steps: [
      {
        caption: 'The script signs up from a residential proxy pool. Each IP sends a few requests, so a per-IP limit never fires.',
        active: ['atk', 's1', 'f0'],
        packet: 'f0',
      },
      {
        caption: 'Each account passes phone checks with cheap virtual numbers and redeems the $5 promo once. Every request is valid.',
        active: ['s2', 's3', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'The script loops to the next account. 38,000 loops cost $190,000.',
        active: ['s3', 'atk', 'f4'],
        failed: ['f4'],
        packet: 'f4',
      },
      {
        caption: 'Controls key on the scarce resource at each step: device, phone type, phone and card per promo, and a velocity rule with a review queue.',
        active: ['c1', 'c2', 'c3', 'c4'],
      },
    ],
  },
  {
    id: 'd30-inventory',
    title: 'API9: build the inventory from what runs',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'dns', kind: 'note', label: 'DNS zone', sub: 'rides.example.com', col: 0, row: 1 },
      { id: 'h1', kind: 'service', label: 'api', sub: '/v2/*', col: 1, row: 0 },
      { id: 'h2', kind: 'service', label: 'legacy-api', sub: '/v1/*', col: 1, row: 1 },
      { id: 'h3', kind: 'service', label: 'staging-api', sub: '/v2/*', col: 1, row: 2 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'route table', col: 2, row: 1 },
      { id: 'spec', kind: 'note', label: 'openapi.yaml', sub: 'api host only', col: 3, row: 1 },
    ],
    edges: [
      { id: 'i1', from: 'dns', to: 'h1', kind: 'link' },
      { id: 'i2', from: 'dns', to: 'h2', kind: 'link' },
      { id: 'i3', from: 'dns', to: 'h3', kind: 'link' },
      { id: 'i4', from: 'h1', to: 'gw', kind: 'sync' },
      { id: 'i5', from: 'h2', to: 'gw', kind: 'sync', label: 'no JWT filter' },
      { id: 'i6', from: 'h3', to: 'gw', kind: 'sync' },
      { id: 'i7', from: 'gw', to: 'spec', kind: 'link', label: 'compare' },
    ],
    failures: ['h2'],
  },
  {
    id: 'd30-risk-rank',
    title: 'rides-api findings on a likelihood and impact grid',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'ih', kind: 'note', label: 'Impact: high', col: 0, row: 0 },
      { id: 'im', kind: 'note', label: 'Impact: medium', col: 0, row: 1 },
      { id: 'il', kind: 'note', label: 'Impact: low', col: 0, row: 2 },
      { id: 'll', kind: 'note', label: 'Likely: low', col: 1, row: 3 },
      { id: 'lm', kind: 'note', label: 'Likely: medium', col: 2, row: 3 },
      { id: 'lh', kind: 'note', label: 'Likely: high', col: 3, row: 3 },
      { id: 'f1', kind: 'note', label: '1 Driver leak', sub: 'no login, seq IDs', col: 3, row: 0 },
      { id: 'f2', kind: 'note', label: '2 Role to admin', sub: 'needs account', col: 2, row: 0 },
      { id: 'f3', kind: 'note', label: '3 Promo farming', sub: '$190k', col: 3, row: 1 },
      { id: 'f4', kind: 'note', label: '4 Partner next', sub: 'needs partner bug', col: 1, row: 0 },
      { id: 'f5', kind: 'note', label: '5 Staging host', sub: 'synthetic data', col: 2, row: 2 },
    ],
    edges: [],
  },
];

export const lesson: Lesson = {
  id: '30.2',
  title: 'OWASP API Security Top 10',
  minutes: 25,
  objectives: [
    'Apply the OWASP API Top 10 as a checklist to a full API, and rank the defects by risk.',
    'Find a mass-assignment or excess-property defect (API3) and an unprotected business flow (API6) in an agent-written API.',
    'Find a forgotten API version or host (API9) and an unsafe use of a third-party API response (API10).',
  ],
  pretest: [
    {
      id: '30.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler checks that the caller owns the user row, then runs `db.users.update({ where: { id: me }, data: { ...req.body } })`. The `users` table has a `role` column. What can a normal user do?',
      options: [
        {
          id: 'a',
          text: 'Send `{"role":"admin"}` and become an admin.',
          correct: true,
          why: 'The object check passes, because the user owns the row. The spread copies every property of the body, also the ones the endpoint never meant to accept.',
        },
        {
          id: 'b',
          text: 'Nothing, because the object check stops the attack.',
          correct: false,
          why: 'The object check answers "may this caller change this row?". It does not answer "may this caller change this field?".',
        },
        {
          id: 'c',
          text: 'Nothing, because the ORM ignores unknown fields.',
          correct: false,
          why: '`role` is not unknown: it is a real column. The ORM writes every field that matches a column.',
        },
        {
          id: 'd',
          text: 'Change the rows of other users.',
          correct: false,
          why: 'The `where` clause uses the ID from the token, so the caller changes only its own row. The risk is the fields, not the row.',
        },
      ],
      explanation: 'Authorization has two levels in an API: the object and each property of the object. API3 is the property level.',
    },
    {
      id: '30.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A promo gives $5 to each new account. The sign-up endpoint has a limit of 20 requests per minute per IP. An attacker uses a pool of 50,000 residential proxy IPs. What does the limit stop?',
      options: [
        {
          id: 'a',
          text: 'Almost nothing: each IP sends one or two sign-ups, far below the limit.',
          correct: true,
          why: 'The attacker spreads the work over many IPs. A per-IP limit only stops a script that uses few IPs.',
        },
        {
          id: 'b',
          text: 'Most of the attack, because 20 per minute is a strict limit.',
          correct: false,
          why: 'The limit applies per IP. With 50,000 IPs the total allowed rate is 1,000,000 sign-ups per minute.',
        },
        {
          id: 'c',
          text: 'All of it, because a WAF blocks residential proxies.',
          correct: false,
          why: 'Residential proxies use real home connections. IP reputation lists catch only a part of them, and they also block real users.',
        },
        {
          id: 'd',
          text: 'Nothing, because rate limits never help against abuse.',
          correct: false,
          why: 'Limits help when they key on the scarce resource: a verified phone, a payment card, or a device. The key is wrong, not the idea.',
        },
      ],
      explanation:
        'Business-flow abuse uses valid requests at a normal rate per source. Limit by the resource that the attacker cannot multiply at low cost.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`rides-api` v2 has 14 endpoints that agents wrote over two quarters. A bug-bounty report arrives with three findings.',
    },
    {
      kind: 'list',
      items: [
        '`PATCH /v2/users/me` accepts `{"role":"admin"}`, and the caller becomes an admin.',
        '`GET /v1/drivers/{id}` is still live on `legacy-api.rides.example.com`. It needs no login, uses sequential IDs, and returns phone numbers and home addresses of 40,000 drivers.',
        'In one weekend, 38,000 new accounts redeem a $5 promo code. The loss is $190,000. The per-IP rate limit never fires.',
      ],
    },
    {
      kind: 'p',
      text: 'Each endpoint passed code review. Each reviewer checked authentication and the object check, and nothing more. You need a checklist that covers the whole API and a ranked list for the fix plan.',
    },
  ],
  segments: [
    {
      id: '30.2.s1',
      heading: 'The list and what you already know',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:owasp-api-top-10}} (2023 edition) is a checklist, not a standard. Earlier lessons teach six of the ten items. This lesson teaches the four new ones: API3, API6, API9, and API10.',
        },
        { kind: 'diagram', diagramId: 'd30-api-top10', caption: 'Each item with the lesson that teaches it. NEW items are in this lesson.' },
        {
          kind: 'table',
          head: ['Item', 'Question for each endpoint'],
          rows: [
            ['API1 Object level authorization', 'Does the handler check that the caller may use this object ID?'],
            ['API2 Authentication', 'Is every route behind token validation, with no weak login or reset flow?'],
            ['API3 Property level authorization', 'May the caller write and read each field of this object?'],
            ['API4 Resource consumption', 'Are page size, body size, and costly calls limited?'],
            ['API5 Function level authorization', 'May this role call this function at all?'],
            ['API6 Business flows', 'Can a script use this flow at scale for profit?'],
            ['API7 SSRF', 'Does the server fetch a URL that the caller controls?'],
            ['API8 Misconfiguration', 'Are CORS, cache headers, TLS, and error output correct?'],
            ['API9 Inventory', 'Is every live host and version known and protected the same way?'],
            ['API10 Unsafe consumption', 'Does the code trust a response from a third-party API?'],
          ],
        },
      ],
    },
    {
      id: '30.2.s2',
      heading: 'API3: properties, not only objects',
      blocks: [
        {
          kind: 'p',
          text: '{{term:bopla|API3}} has two forms. {{term:mass-assignment|Mass assignment}}: the handler binds the whole body to the model, so a caller sets `role` or `balance`. {{term:excess-data-exposure|Excess data exposure}}: the handler returns the whole row and expects the client to hide fields.',
        },
        { kind: 'diagram', diagramId: 'd30-property-authz', caption: 'Step through the update with and without a property check.' },
        {
          kind: 'p',
          text: 'The fix has two parts. Each endpoint has an explicit input schema per role, with `additionalProperties: false`. Each endpoint also has an explicit response shape per role, so a new column never leaks by default.',
        },
        {
          kind: 'ask',
          question: 'The team adds a `home_address` column to `drivers`. Which handler style leaks it with no code change?',
          answer:
            'A handler that returns the row, such as `res.json(driver)`. A handler that maps the row to a fixed response shape ignores new columns until someone adds them on purpose.',
        },
      ],
    },
    {
      id: '30.2.s3',
      heading: 'API6 and API4: abuse at a normal request rate',
      blocks: [
        {
          kind: 'p',
          text: '{{term:unrestricted-business-flow|API6}} is a flow that a script can use at scale for profit. Examples: promo farming, buying all stock of a limited item, and referral loops. This is {{term:business-logic-abuse}}: every request is valid, and the rate per source is normal.',
        },
        { kind: 'diagram', diagramId: 'd30-business-flow', caption: 'Step through the farm loop and the control at each step.' },
        {
          kind: 'list',
          items: [
            'Limit by the scarce resource: one promo per verified phone and per payment card, accounts per device, and account age.',
            'Count the cost per call. An endpoint that sends an SMS, renders a PDF, or calls an LLM costs money on each request (API4).',
            'Add a velocity rule and a manual review queue above a threshold, for example 20 times the baseline redemptions per hour.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a CAPTCHA alone not fix promo farming?',
          answer:
            'Paid solving services pass a CAPTCHA for a few cents. The promo pays $5, so the attack stays profitable. The control must cost the attacker more than the gain, such as one promo per real card.',
        },
      ],
    },
    {
      id: '30.2.s4',
      heading: 'API9 and API10: what runs, and what you trust',
      blocks: [
        {
          kind: 'p',
          text: 'For {{term:improper-inventory-management|API9}}, build the inventory from what runs: gateway routes, load balancer listeners, and DNS records. The OpenAPI file shows only what the team remembers. A {{term:zombie-api}} often skips new auth middleware, because the middleware went only into the new service.',
        },
        { kind: 'diagram', diagramId: 'd30-inventory', caption: 'The spec lists one host. DNS and the gateway show three.' },
        {
          kind: 'p',
          text: 'Retire an old version with a date. Send the {{term:deprecation-header|Deprecation}} header (RFC 9745) and the {{term:sunset-header|Sunset}} header (RFC 8594). Until it is gone, put the same auth on it.',
        },
        {
          kind: 'p',
          text: 'For {{term:unsafe-api-consumption|API10}}, treat a partner response as untrusted input. Check its schema and its size, and set a timeout. Do not follow a URL or a redirect from the response to any host.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Code that follows a `next` URL from a partner response and sends your partner token with it gives the token to whoever controls that URL. Allow only the partner host, and stop after a fixed page count.',
        },
      ],
    },
    {
      id: '30.2.s5',
      heading: 'Rank by risk',
      blocks: [
        {
          kind: 'p',
          text: '{{term:risk-ranking|Rank}} each finding by likelihood and impact. Then map it to the severity scale of lesson 00.2, and present the list from the highest risk to the lowest.',
        },
        {
          kind: 'table',
          head: ['Factor', 'Questions'],
          rows: [
            ['Likelihood', 'Does the attack need an account? Are IDs guessable? Is the endpoint public? Is the defect already known outside?'],
            ['Impact', 'How many records, tenants, or dollars? Is it safety data, such as a home address? Can the attacker act, or only read?'],
          ],
        },
        { kind: 'diagram', diagramId: 'd30-risk-rank', caption: 'Five rides-api findings. Fix the top-right cell first.' },
      ],
    },
  ],
  worked: {
    title: 'Apply the checklist to rides-api and rank the findings',
    problem: [
      {
        kind: 'p',
        text: 'Apply the Top 10 checklist to six endpoints of `rides-api`, using the spec, the gateway route table, and the DNS zone. Rank the findings.',
      },
    ],
    steps: [
      {
        text: 'List each endpoint, its host, and its auth rule from the spec and from the gateway config. The gateway shows `legacy-api` with `/v1/*` and no JWT filter.',
        fade: 0,
      },
      {
        text: 'For each endpoint, ask six questions: object, property, function, flow, resource, and outbound call.',
        fade: 0,
      },
      {
        text: 'Find the mass assignment on `PATCH /v2/users/me` (API3): the schema allows extra properties, and the handler spreads the body into the update.',
        fade: 1,
      },
      {
        text: 'Find the `/v1/` route on `legacy-api` that is not in the spec (API9). It has no auth and returns whole driver rows (API1 and API3 too).',
        fade: 0,
      },
      {
        text: 'Find the promo flow with a per-IP limit only (API6). It has no limit per phone, card, or device.',
        fade: 1,
      },
      {
        text: 'Rank. First, the legacy driver leak: no login, sequential IDs, 40,000 home addresses. Second, the role change: it needs an account but gives admin functions. Third, the promo loss: money, no personal data.',
        fade: 2,
      },
      {
        text: 'Write each finding with location, impact, and fix. For the leak: block `/v1/*` at the gateway today, then remove the host after a sunset date.',
        fade: 0,
      },
    ],
    result:
      'A ranked list of three findings with evidence from three sources: the spec, the gateway routes, and DNS. The top item has a same-day mitigation.',
  },
  failureModes: [
    {
      title: 'Mass assignment',
      symptom: 'Normal users become admins with no admin action.',
      signals:
        'The audit log shows `role` changes from `PATCH /v2/users/me` with the user as the actor: `{"action":"user.updated","actor":"u_8812","changed":{"role":["rider","admin"]}}`. The count of admin users goes from 6 to 31 in a day.',
      fix: 'Use an input allow-list per endpoint and role. Change roles only through an admin endpoint with a function-level check. Alert on each privilege change.',
    },
    {
      title: 'A zombie API',
      symptom: 'An old version leaks data that the new version protects.',
      signals:
        'ALB access logs show 4% of requests on `/v1/` paths, on `legacy-api.rides.example.com`. The host is not in the inventory. The request rate on `/v1/drivers/` rises from 2 per minute to 900 per minute with sequential IDs.',
      fix: 'Build the inventory from routes and DNS. Put the same auth middleware on every live version. Announce a sunset date with the `Sunset` header, then remove the route.',
    },
    {
      title: 'Business-flow abuse',
      symptom: 'A promo budget for a month is gone in one weekend.',
      signals:
        'Promo redemptions per hour are 20 times the baseline. Many accounts share a device ID or a card BIN. Each IP stays under its limit. The rate-limit metric shows zero blocks.',
      fix: 'Allow one promo per verified phone and payment card. Add velocity rules and a manual review queue above a threshold.',
    },
  ],
  drill: {
    id: '30.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent prepared `rides-api` v2.4 for the security review: the OpenAPI excerpt, the gateway route export, and three handlers. Review the files together. Mark the lines with defects.',
    artifact: {
      title: 'openapi/rides-api.yaml, gateway/routes.txt, src/handlers/*.ts',
      language: 'text',
      lines: [
        '# openapi/rides-api.yaml (excerpt, 7 operations)',
        'openapi: 3.1.0',
        'info: { title: rides-api, version: 2.4.0 }',
        'servers:',
        '  - url: https://api.rides.example.com',
        'security:',
        '  - bearerAuth: []',
        'paths:',
        '  /v2/users/me:',
        '    get: { operationId: getMe }',
        '    patch:',
        '      operationId: patchMe',
        '      requestBody:',
        "        content: { application/json: { schema: { $ref: '#/components/schemas/UserUpdate' } } }",
        '  /v2/rides:',
        '    post: { operationId: createRide }',
        '  /v2/rides/{rideId}:',
        '    get: { operationId: getRide, parameters: [{ name: rideId, in: path, schema: { type: string, format: uuid } }] }',
        '  /v2/rides/{rideId}/cancel:',
        '    post: { operationId: cancelRide }',
        '  /v2/quotes:',
        '    post: { operationId: getQuote, description: Asks partner fleets for prices }',
        '  /v2/drivers/{driverId}:',
        '    get: { operationId: getDriverCard, description: "First name, rating, car model" }',
        'components:',
        '  securitySchemes:',
        '    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }',
        '  schemas:',
        '    UserUpdate:',
        '      type: object',
        '      additionalProperties: true',
        '      properties:',
        '        name: { type: string, maxLength: 80 }',
        '        email: { type: string, format: email }',
        '',
        '// gateway/routes.txt (export 2026-11-28)',
        'HOST                          PATH        TARGET            FILTERS',
        'api.rides.example.com         /v2/*       tg-rides-v2       jwt-auth, rate-limit-user',
        'api.rides.example.com         /healthz    tg-rides-v2       none',
        'legacy-api.rides.example.com  /v1/*       tg-rides-legacy   rate-limit-ip',
        '',
        '// src/handlers/users.ts',
        'export async function patchMe(req: AuthedRequest, res: Response) {',
        '  const updated = await db.users.update({',
        '    where: { id: req.auth.sub },',
        '    data: { ...req.body, updatedAt: new Date() },',
        '  });',
        '  res.json(toUserSelf(updated));',
        '}',
        '',
        '// src/handlers/rides.ts',
        'export async function getRide(req: AuthedRequest, res: Response) {',
        '  const ride = await db.rides.findUnique({ where: { id: req.params.rideId } });',
        '  if (!ride || ride.riderId !== req.auth.sub) return res.status(404).end();',
        '  res.json(toRideView(ride));',
        '}',
        '',
        '// src/handlers/quotes.ts',
        'export async function getQuote(req: AuthedRequest, res: Response) {',
        '  const body = QuoteRequest.parse(req.body);',
        '  let url: string | null = `${PARTNER_BASE}/v3/quotes?${new URLSearchParams({ from: body.from, to: body.to })}`;',
        '  const quotes: PartnerQuote[] = [];',
        '  while (url) {',
        '    const r = await fetch(url, { headers: { authorization: `Bearer ${PARTNER_TOKEN}` } });',
        '    const page = (await r.json()) as PartnerPage;',
        '    quotes.push(...page.items);',
        '    url = page.next;',
        '  }',
        '  res.json({ quotes: quotes.map(toQuoteView) });',
        '}',
      ],
    },
    defects: [
      {
        lines: [31, 46],
        title: 'API3: mass assignment on PATCH /v2/users/me',
        why: 'The schema accepts any extra property, and the handler spreads the whole body into the update. A rider sends `{"role":"admin"}` and the row changes. The `where` clause on line 45 passes, because the rider owns the row.',
        fix: 'Set `additionalProperties: false` in `UserUpdate`. In the handler, copy only `name` and `email` from the parsed body. Change roles only through an admin endpoint with a function-level check.',
      },
      {
        lines: [40],
        title: 'API9: a live /v1 route that the spec does not list, with no JWT filter',
        why: 'The gateway serves `/v1/*` on `legacy-api` with only an IP rate limit. The spec lists only the `api` host, so reviews and tests never see this route. This is the route that leaks driver phone numbers and home addresses.',
        fix: 'Block `/v1/*` today or add `jwt-auth` and the object checks. Add every host and route to the inventory. Then send `Deprecation` and `Sunset` headers and remove the route on the date.',
      },
      {
        lines: [64, 67],
        title: 'API10: the handler follows a partner URL to any host, with the partner token and no limits',
        why: 'The loop fetches `page.next` from the partner response, so a compromised partner can send the server and the bearer token to any host. Internal hosts are included. There is no timeout, no page cap, and no schema or size check on the response.',
        fix: 'Allow only the partner host for `next`, and send the token only to it. Stop after a fixed page count. Set `signal: AbortSignal.timeout(2000)` on each fetch, and parse each page with a schema and a size limit.',
      },
    ],
    decoys: [
      {
        lines: [53, 54],
        why: 'The ride ID is in the path, but the IDs are random UUIDs, and the handler checks `ride.riderId === req.auth.sub` and returns 404 for other riders. An ID in a path is not a defect when the object check exists.',
      },
    ],
    explanation:
      'Each file passes a quick read alone. The spec looks complete, but the gateway shows a host that the spec does not list. The handler for quotes parses its input but trusts its output. Read the spec, the routes, and the handlers against each other.',
  },
  retrieval: [
    {
      id: '30.2.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd30-api-top10',
      prompt: 'Match each finding to its OWASP API Top 10 (2023) item.',
      pairs: [
        { id: 'a', left: '`PATCH /users/me` accepts `{"balance": 500}`.', right: 'API3 Broken object property level authorization' },
        { id: 'b', left: '38,000 accounts redeem one promo each from 38,000 IPs.', right: 'API6 Unrestricted access to sensitive business flows' },
        { id: 'c', left: '`/v1/` on an old host has no auth middleware.', right: 'API9 Improper inventory management' },
        { id: 'd', left: 'The server follows a `next` URL from a partner response to any host.', right: 'API10 Unsafe consumption of APIs' },
        { id: 'e', left: '`GET /rides/{id}` returns the ride of another rider.', right: 'API1 Broken object level authorization' },
      ],
      explanation:
        'API1 is about the object, API3 about its fields. API6 is valid requests used at scale. API9 is what runs but is not known. API10 is trust in a response you did not write.',
    },
    {
      id: '30.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'You have one engineer for today. There are three findings. (A) A legacy host returns home addresses of 40,000 drivers with no login and sequential IDs. (B) Any rider with an account can set `role: admin` on their own account. A role-change alert pages on-call, who reverts the role within 15 minutes. No abuse is seen yet. (C) Promo farming cost $190,000 last weekend, and the promo has ended. Which do you fix first?',
      options: [
        {
          id: 'a',
          text: 'A: block the legacy route at the gateway today.',
          correct: true,
          why: 'A needs no account, IDs are guessable, and the data is safety data. The bug-bounty report shows that people outside already know it. The gateway block takes minutes.',
        },
        {
          id: 'b',
          text: 'B: the role change, because admin access is the worst impact.',
          correct: false,
          why: 'B has a high impact, but it needs an account, and the paged alert limits each use to about 15 minutes. A has no control at all and is open to anyone with a script now. B is a close second, so fix it next.',
        },
        {
          id: 'c',
          text: 'C: the promo, because it has the largest dollar loss.',
          correct: false,
          why: 'The promo has ended, so the likelihood of new loss is near zero today. A past loss does not set the order of future risk.',
        },
        {
          id: 'd',
          text: 'Fix them in the order that the bug bounty reported them.',
          correct: false,
          why: 'Report order is not risk order. Ranking by likelihood and impact protects users first.',
        },
      ],
      explanation:
        'Rank by the risk that exists now: how little effort the attack needs today, and what it reaches. Then pick a fast mitigation for the top item before you start the full fix.',
    },
    {
      id: '30.2.r3',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review this agent-written handler for the driver profile on the rider app. Which statement is correct?',
      artifact: {
        title: 'src/handlers/drivers.ts',
        language: 'ts',
        lines: [
          'export async function getDriver(req: AuthedRequest, res: Response) {',
          '  const ride = await db.rides.findFirst({ where: { riderId: req.auth.sub, driverId: req.params.driverId, status: "active" } });',
          '  if (!ride) return res.status(404).end();',
          '  const driver = await db.drivers.findUnique({ where: { id: req.params.driverId } });',
          '  res.json(driver); // the app shows first name, photo, rating, and car',
          '}',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'Line 5 returns the whole driver row, so the rider gets every column, such as phone, home address, and bank fields. Return a fixed shape.',
          correct: true,
          why: 'This is excess data exposure (API3). The app hides the fields, but the raw response holds them. Each new column also leaks with no code change.',
        },
        {
          id: 'b',
          text: 'Line 4 is BOLA, because it loads the driver by an ID from the path.',
          correct: false,
          why: 'Line 2 checks that the rider has an active ride with this driver. That is the object check. The defect is the fields, not the object.',
        },
        {
          id: 'c',
          text: 'The handler is correct, because the app shows only four fields.',
          correct: false,
          why: 'The client is not a security boundary. Anyone can call the API directly and read the full response.',
        },
        {
          id: 'd',
          text: 'Line 2 is a performance defect that needs an index, and it is the main finding.',
          correct: false,
          why: 'An index may help, but it is not a security finding. The data leak on line 5 is the blocker.',
        },
      ],
      explanation: 'Check the response shape as strictly as the input schema. A handler that returns rows leaks every column that someone adds later.',
    },
    {
      id: '30.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Where do you get a complete API inventory for a review?',
      options: [
        {
          id: 'a',
          text: 'From what runs: gateway routes, load balancer listeners and rules, and DNS records, compared with the specs.',
          correct: true,
          why: 'These sources show what clients can reach. The comparison with the specs finds the routes that nobody documents or tests.',
        },
        {
          id: 'b',
          text: 'From the OpenAPI files in the repositories.',
          correct: false,
          why: 'Specs show what the team remembers. Old versions, staging hosts, and debug routes are often missing from them.',
        },
        {
          id: 'c',
          text: 'From the list of services in the service catalog.',
          correct: false,
          why: 'A catalog lists services, not routes and hosts. One service can serve several hosts and versions.',
        },
        {
          id: 'd',
          text: 'From the agent that wrote the code.',
          correct: false,
          why: 'The agent knows only its own changes in its context. It cannot see routes that other teams or older code added.',
        },
      ],
      explanation: 'Inventory is a fact about production. Get it from production config and compare it with the documents.',
    },
    {
      id: '30.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt: 'An agent writes a client for a partner pricing API. Which set of controls treats the partner response as untrusted input?',
      options: [
        {
          id: 'a',
          text: 'A timeout per call, a size limit, a schema check on the response, and no redirects or URLs from the response to other hosts.',
          correct: true,
          why: 'Each control limits a broken or compromised partner. It cannot hang your requests, fill your memory, inject bad data, or send you to another host.',
        },
        {
          id: 'b',
          text: 'TLS with certificate validation to the partner host.',
          correct: false,
          why: 'TLS proves that you talk to the partner. It says nothing about the content that the partner sends.',
        },
        {
          id: 'c',
          text: 'A retry with backoff on each error.',
          correct: false,
          why: 'Retries help with transient errors. They do not check the content, and without a timeout they can hold requests longer.',
        },
        {
          id: 'd',
          text: 'An API key in a secret store.',
          correct: false,
          why: 'The key protects your calls to the partner. It does not protect you from the response.',
        },
      ],
      explanation: 'API10 is input validation in the other direction. A response from a third party crosses a trust boundary, the same as a request from a user.',
    },
  ],
  checklist: [
    'Does each endpoint have an input schema that rejects unknown properties, and a response shape per role?',
    'Does each sensitive business flow have a limit on the scarce resource (phone, card, device), not only on IP?',
    'Does the inventory come from gateway routes, listeners, and DNS, and does each live version have the same auth?',
    'Is each third-party response checked for schema, size, and time, with no redirect to any host?',
    'Are the findings ranked by likelihood and impact, with the highest risk first and a fast mitigation for it?',
  ],
  glossary: [
    'owasp-api-top-10',
    'excess-data-exposure',
    'unrestricted-business-flow',
    'business-logic-abuse',
    'improper-inventory-management',
    'zombie-api',
    'unsafe-api-consumption',
    'risk-ranking',
  ],
};
