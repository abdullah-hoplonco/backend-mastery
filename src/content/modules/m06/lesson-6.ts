import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'backward-compatibility',
    term: 'Backward compatibility',
    definition:
      'The property of an API change that lets every existing client continue to work with no change. Old requests stay valid, and old clients can still read every response.',
  },
  {
    id: 'breaking-change',
    term: 'Breaking change',
    definition:
      'An API change that makes an existing client fail or behave wrongly. Examples are a removed field, a new required request field, a changed type, and a new response enum value for a strict client.',
  },
  {
    id: 'tolerant-reader',
    term: 'Tolerant reader',
    definition:
      'A client rule: ignore unknown response fields, and accept unknown enum values with a fallback. The contract states the rule, so the server can add fields and values with no new version.',
  },
  {
    id: 'api-versioning-strategy',
    term: 'Versioning strategy',
    definition:
      'The way an API names and routes its incompatible versions. Common options are a major version in the path, a version header, or a date-based version pinned per account.',
  },
  {
    id: 'deprecation-header',
    term: 'Deprecation header',
    definition:
      'A response header (RFC 9745) that tells clients that the resource or version is deprecated, or will be from a date, for example `Deprecation: @1798761599`. A `Link` with `rel="deprecation"` points to the notice.',
  },
  {
    id: 'sunset-header',
    term: 'Sunset header',
    definition:
      'A response header (RFC 8594) with the date after which the resource or version will stop working, for example `Sunset: Thu, 30 Sep 2027 23:59:59 GMT`.',
  },
  {
    id: 'brownout',
    term: 'Brownout (API)',
    definition:
      'A planned, short, announced outage of a deprecated version before its removal, for example 410 for 30 minutes. Clients that still use it fail early, while a rollback is still possible.',
  },
  {
    id: 'spec-diff',
    term: 'Spec diff',
    definition:
      'A CI check that compares the old and the new API spec and reports breaking changes, for example with oasdiff. It sees schema changes, not changes in meaning or behavior.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd06-6-version-routing',
    title: 'Two versions, one code base',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'c1', kind: 'client', label: 'Client v1', sub: 'old enum values', col: 0, row: 0 },
      { id: 'c2', kind: 'client', label: 'Client v2', sub: 'new fields', col: 0, row: 1 },
      { id: 'gw', kind: 'balancer', label: 'API Gateway', sub: 'routes by version', col: 1, row: 0 },
      { id: 'svc', kind: 'service', label: 'Orders svc', sub: 'v2 model', col: 2, row: 0 },
      { id: 'tr', kind: 'note', label: 'v1 transform', sub: 'v2 → v1 shape', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'c1', to: 'gw', kind: 'sync', label: '/v1/orders' },
      { id: 'e2', from: 'c2', to: 'gw', kind: 'sync', label: '/v2/orders' },
      { id: 'e3', from: 'gw', to: 'svc', kind: 'sync', label: 'version tag' },
      { id: 'e4', from: 'svc', to: 'tr', kind: 'link', label: 'v1 only' },
    ],
    steps: [
      {
        caption: 'A v1 client calls `/v1/orders`. The version shows in the path, in each route, and in each access log line.',
        active: ['c1', 'gw', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A v2 client calls `/v2/orders`. Both reach the same service with a version tag.',
        active: ['c2', 'gw', 'e2', 'e3'],
        packet: 'e2',
      },
      {
        caption: 'The service runs one v2 model. For v1 requests, a transform maps the response back to the v1 shape and value set.',
        active: ['svc', 'tr', 'e4'],
      },
      {
        caption: 'Each kept version adds a transform, tests, and dashboards. The team keeps as few versions as possible.',
        active: ['tr'],
      },
    ],
  },
  {
    id: 'd06-6-deprecation',
    title: 'The deprecation lifecycle of a version',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ann', kind: 'note', label: 'Announce', sub: 'date + guide', col: 0, row: 0 },
      { id: 'hdr', kind: 'note', label: 'Headers', sub: 'Deprecation+Sunset', col: 1, row: 0 },
      { id: 'use', kind: 'note', label: 'Usage review', sub: 'per API key', col: 2, row: 0 },
      { id: 'bro', kind: 'note', label: 'Brownouts', sub: '410 for 30 min', col: 2, row: 1 },
      { id: 'sun', kind: 'note', label: 'Sunset', sub: 'remove version', col: 1, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'ann', to: 'hdr', kind: 'link' },
      { id: 'l2', from: 'hdr', to: 'use', kind: 'link' },
      { id: 'l3', from: 'use', to: 'bro', kind: 'link' },
      { id: 'l4', from: 'bro', to: 'sun', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Measure the traffic per version and per API key. Announce the sunset date and the migration guide.',
        active: ['ann'],
      },
      {
        caption: 'Every v1 response sends `Deprecation`, `Sunset`, and a `Link` to the notice. Client logs and SDKs can now warn.',
        active: ['hdr', 'l1'],
      },
      {
        caption: 'Review the usage per API key each week. Contact each key that still sends traffic.',
        active: ['use', 'l2'],
      },
      {
        caption: 'Run short, announced brownouts: v1 returns 410 for 30 minutes. Remaining clients find their dependency while a rollback is still possible.',
        active: ['bro', 'l3'],
      },
      {
        caption: 'Remove the version when its traffic is zero, or when the agreed date has passed.',
        active: ['sun', 'l4'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '06.6',
  title: 'Versioning and backward compatibility',
  minutes: 25,
  objectives: [
    'Classify ten API changes as compatible or breaking.',
    'Select a versioning strategy for a public API and for an internal API, and give the trade-off.',
    'Order the deprecation steps for an old version, with the headers and the usage evidence.',
  ],
  pretest: [
    {
      id: '06.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The server adds the value `partially_refunded` to `order.status` in its responses. A partner client maps each status with a `switch` that throws on an unknown value. What happens?',
      options: [
        {
          id: 'a',
          text: 'The partner fails on each order with the new status, and only on those orders.',
          correct: true,
          why: 'The old value set was part of what the client read. A new value in a response is new output that the strict client cannot handle.',
        },
        {
          id: 'b',
          text: 'Nothing. Adding a value is always compatible.',
          correct: false,
          why: 'Adding is compatible for input that the server accepts. For output, a new value reaches clients that never saw it.',
        },
        {
          id: 'c',
          text: 'The partner ignores the field, because it is unknown.',
          correct: false,
          why: 'The field is known. Only its value is new. A client that ignores unknown fields can still reject an unknown value.',
        },
        {
          id: 'd',
          text: 'The gateway rejects the response.',
          correct: false,
          why: 'Gateways rarely validate response bodies. The response reaches the client.',
        },
      ],
      explanation:
        'A server can accept more, but it must not return something that an old client cannot read. A new response enum value needs a contract rule that clients accept unknown values.',
    },
    {
      id: '06.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The field `currency` in the create request changes from optional to required. Old clients never send it. What happens to them after the deploy?',
      options: [
        {
          id: 'a',
          text: 'Every create from an old client fails with a 400 or 422 validation error.',
          correct: true,
          why: 'The server now rejects requests that were valid before. That is a breaking change for each old client.',
        },
        {
          id: 'b',
          text: 'Nothing, because the server can use a default currency.',
          correct: false,
          why: 'With a default, the field is not required. The change marks it required, so the validator rejects the request.',
        },
        {
          id: 'c',
          text: 'Only new clients are affected.',
          correct: false,
          why: 'New clients send the field. The old clients are the ones that break.',
        },
        {
          id: 'd',
          text: 'The server ignores the rule for old clients.',
          correct: false,
          why: 'A server cannot know the age of a client unless the version is part of the request.',
        },
      ],
      explanation:
        'A request change is compatible only when every old request stays valid. A new required field, or tighter validation, breaks that.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds the value `partially_refunded` to `order.status`. Its pull request note says "non-breaking: additions only". The spec diff in CI passes.',
    },
    {
      kind: 'p',
      text: 'After the deploy, the sync job of a partner rejects 6% of orders. Its mapping code accepts only the old values. The partner finds the problem at the next day reconciliation, after 14 hours.',
    },
  ],
  segments: [
    {
      id: '06.6.s1',
      heading: 'The direction rule',
      blocks: [
        {
          kind: 'p',
          text: '{{term:backward-compatibility|Backward compatibility}} follows one rule: a server can accept more, and it must not return less. A change that breaks this rule is a {{term:breaking-change|breaking change}}.',
        },
        {
          kind: 'table',
          head: ['Change', 'Effect on an old client', 'Result'],
          rows: [
            ['New optional request field', 'Old requests stay valid', 'Compatible'],
            ['New endpoint', 'Old clients do not call it', 'Compatible'],
            ['New response field', 'Ignored by a tolerant reader', 'Compatible if clients ignore unknown fields'],
            ['New required request field', 'Old requests now fail validation', 'Breaking'],
            ['Removed or renamed response field', 'Old client reads a missing value', 'Breaking'],
            ['Changed field type', 'Old parser fails or reads a wrong value', 'Breaking'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:tolerant-reader|tolerant reader}} ignores unknown fields and accepts unknown enum values. The contract must state this rule. Without it, each added field and value is a risk.',
        },
      ],
    },
    {
      id: '06.6.s2',
      heading: 'Hidden breaks',
      blocks: [
        {
          kind: 'p',
          text: 'Some breaking changes look like additions or small fixes. They pass a quick review and often pass a diff tool too. Check each one by hand.',
        },
        {
          kind: 'table',
          head: ['Change', 'Why it passes a quick review'],
          rows: [
            ['New enum value in a response', 'It looks like an addition'],
            ['A response field becomes nullable', 'The type name stays the same'],
            ['Tighter validation, such as `maxLength` 255 → 100', 'It looks like a bug fix'],
            ['Changed default, such as page size 50 → 20', 'The schema does not change'],
            ['Changed status code or problem `type`', 'The body shape stays the same'],
            ['Changed sort order of a list', 'No schema describes order'],
            ['`additionalProperties: false` in a response schema', 'Generated clients now reject each new field'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'OpenAPI 3.1 uses JSON Schema 2020-12. `nullable` is not a keyword there, so validators ignore it. `type: string, nullable: true` rejects null. Write `type: [string, "null"]`.',
        },
        {
          kind: 'ask',
          question: 'A field changes from "string" to "string or null". The server never sent null before. Why is this a break?',
          answer:
            'Old clients read the field as a string with no null check. The first null makes them fail or store a wrong value. If the field can be absent, omitting it is safer, because absence was already part of the contract.',
        },
      ],
    },
    {
      id: '06.6.s3',
      heading: 'Versioning strategies',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:api-versioning-strategy|versioning strategy}} names the incompatible versions. Each version that you keep costs tests, transforms, and dashboards. A version is for breaking changes only: compatible changes ship in the current version.',
        },
        {
          kind: 'table',
          head: ['Strategy', 'Benefit', 'Cost'],
          rows: [
            ['Major version in the path: `/v2/orders`', 'Simple routing; shows in each log line and route', 'A new version moves every client at once'],
            ['Version header: `API-Version: 2`', 'Stable URIs', 'Caches need `Vary: API-Version`; logs must record the header'],
            ['Date-based version pinned per account, as Stripe does', 'Clients upgrade one account at a time; one code base', 'A transform chain per version date'],
          ],
        },
        { kind: 'diagram', diagramId: 'd06-6-version-routing', caption: 'Step through two versions served by one code base.' },
        {
          kind: 'p',
          text: 'A header version changes the response for one URI. A shared cache must then include the header in its key with {{term:vary|Vary}}, as lesson 04.3 shows. Otherwise it sends a v2 body to a v1 client.',
        },
      ],
    },
    {
      id: '06.6.s4',
      heading: 'Deprecation lifecycle',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Measure the traffic per version and per API key.',
            'Announce a sunset date and a migration guide.',
            'Send the {{term:deprecation-header|Deprecation header}} and the {{term:sunset-header|Sunset header}} on each response of the old version.',
            'Review the usage per key, and contact each key that still sends traffic.',
            'Run short, announced {{term:brownout|brownouts}} before the sunset date.',
            'Remove the version only when its traffic is zero, or when the agreed date has passed.',
          ],
        },
        { kind: 'diagram', diagramId: 'd06-6-deprecation', caption: 'Step through the lifecycle of v1.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'GET /v1/orders/ord_81 (deprecated version)',
            language: 'http',
            lines: [
              'HTTP/1.1 200 OK',
              'Content-Type: application/json',
              'Deprecation: @1767225600',
              'Sunset: Thu, 30 Sep 2027 23:59:59 GMT',
              'Link: <https://api.shop.example/docs/v1-sunset>; rel="deprecation"',
            ],
          },
        },
      ],
    },
    {
      id: '06.6.s5',
      heading: 'Compatibility check in CI',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:spec-diff|spec diff}} tool compares the old and the new OpenAPI files on each pull request and blocks breaking changes. Some tools report an added response enum value only as a warning. No tool sees a change in meaning with the same schema.',
        },
        {
          kind: 'p',
          text: 'The reviewer checks the hidden-break list by hand: defaults, sort order, status codes, problem types, and value sets. Lesson 28.3 adds contract tests that run real client expectations against the server.',
        },
      ],
    },
  ],
  worked: {
    title: 'Classify the ten changes of an agent pull request',
    problem: [
      {
        kind: 'p',
        text: 'An agent pull request for the v1 orders API contains these ten changes. The contract says that clients must ignore unknown response fields. It says nothing about enum values. Classify each change and write the release decision.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'PR #903 change list',
          language: 'text',
          lines: [
            ' 1. New endpoint GET /v1/orders/{id}/events',
            ' 2. New optional query parameter include=items',
            ' 3. New response field order.channel',
            ' 4. New response enum value order.status = partially_refunded',
            ' 5. Request field currency: optional → required',
            ' 6. Response field customer.phone: string → string or null',
            ' 7. Request field notes: maxLength 1000 → 500',
            ' 8. Default page size: 50 → 20',
            ' 9. Problem type out-of-stock renamed to insufficient-stock',
            '10. Response field total renamed to total_amount',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Split the changes. Request side: 2, 5, and 7. Response side: 3, 4, 6, 8, 9, and 10. Change 1 is a new endpoint.',
        fade: 0,
      },
      {
        text: 'Apply the direction rule. Compatible: 1, 2, and 3, because the contract has the unknown-field rule. Breaking: 5 (new required field), 7 (tighter validation), and 10 (renamed field).',
        fade: 1,
      },
      {
        text: 'Check the hidden-break list. Change 4 is a new value with no unknown-value rule. Change 6 adds null, change 8 changes a default, and change 9 changes a type that clients branch on. All four break old clients.',
        fade: 1,
      },
      {
        text: 'Decide. Ship 1, 2, and 3 in v1 now. Move 4 to 10 into v2. A v1 transform keeps the old fields, values, defaults, and types for v1 clients.',
        fade: 2,
      },
      {
        text: 'Plan the deprecation of v1. Measure usage per API key and announce a 9-month sunset. Send `Deprecation` and `Sunset`, and run brownouts 2 months and 1 month before.',
        fade: 0,
      },
    ],
    result:
      'Three compatible changes ship in v1. Seven changes are breaking, and four of them look like additions or fixes. The pull request note "non-breaking: additions only" was wrong for seven of ten changes.',
  },
  failureModes: [
    {
      title: 'New enum value breaks a strict client',
      symptom: 'A partner rejects a part of the orders right after a deploy.',
      signals:
        'Client errors start at the deploy time, only on orders with the new value. The client error rate equals the share of those orders, about 6%.',
      fix: 'Roll back, or map the new value to an old value in v1. Add the rule "clients must accept unknown enum values" to the contract.',
    },
    {
      title: 'Field removed while clients use it',
      symptom: 'Clients fail after a release that removed a field the team thought was unused.',
      signals:
        'Client errors start after the deploy. No usage data per API key existed before the removal, so nobody knew who read the field.',
      fix: 'Deprecate first. Measure the usage per key and send the headers. Remove the field only when the usage is zero or the date has passed.',
    },
    {
      title: 'Version header missing from the cache key',
      symptom: 'v1 clients sometimes get v2 bodies and fail to parse them.',
      signals:
        'The failures happen only on CDN cache hits (`X-Cache: Hit from cloudfront`). The responses carry v2 fields. The response has no `Vary: API-Version`.',
      fix: 'Send `Vary: API-Version` and add the header to the CDN cache key, or put the version in the path.',
    },
  ],
  drill: {
    id: '06.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt: 'An agent opened this pull request with the note "Non-breaking: additions only". Review the spec diff. Mark each line that has a defect.',
    artifact: {
      title: 'PR #903: api/orders.openapi.yaml (diff)',
      language: 'text',
      lines: [
        ' openapi: 3.1.0',
        ' info:',
        '   title: Orders API',
        '-  version: 1.6.0',
        '+  version: 1.7.0',
        '   description: Clients must ignore unknown response fields.',
        ' paths:',
        '   /v1/orders:',
        '     get:',
        '       parameters:',
        "         - { name: status, in: query, schema: { $ref: '#/components/schemas/OrderStatus' } }",
        '+        - { name: include, in: query, required: false, schema: { type: string, enum: [items] } }',
        ' components:',
        '   schemas:',
        '     OrderStatus:',
        '       type: string',
        '-      enum: [pending, paid, shipped, cancelled, refunded]',
        '+      enum: [pending, paid, shipped, cancelled, refunded, partially_refunded]',
        '     OrderCreate:',
        '       type: object',
        '-      required: [customer_id, items]',
        '+      required: [customer_id, items, currency]',
        '       properties:',
        '         customer_id: { type: string }',
        "         items: { type: array, items: { $ref: '#/components/schemas/LineItem' } }",
        "         currency: { type: string, pattern: '^[A-Z]{3}$' }",
        '     Order:',
        '       type: object',
        '       properties:',
        "         status: { $ref: '#/components/schemas/OrderStatus' }",
        '+        refunded_amount_cents: { type: integer, minimum: 0 }',
        '-        refund_reason: { type: string }',
        '+        refund_reason: { type: string, nullable: true }',
      ],
    },
    defects: [
      {
        lines: [6, 18],
        title: 'New response enum value with no unknown-value rule',
        why: '`OrderStatus` is also the type of `Order.status` in responses. The contract tells clients to ignore unknown fields, but not to accept unknown values. Strict clients fail on every partially refunded order.',
        fix: 'Keep the old value set in v1. Send the previous status, such as `shipped`, and show the partial refund in `refunded_amount_cents`. Add "clients must accept unknown enum values" to the contract before any new value ships.',
      },
      {
        lines: [22],
        title: 'Optional request field becomes required',
        why: 'Old clients do not send `currency`. After the deploy, all their create requests fail validation. A diff tool reports this, but the agent note calls it an addition.',
        fix: 'Keep `currency` optional in v1 with a documented default, such as the account currency. Make it required only in v2.',
      },
      {
        lines: [33],
        title: 'nullable is not a keyword in OpenAPI 3.1',
        why: 'In 3.1, JSON Schema ignores `nullable`, so this schema still rejects null. The server response validator and generated clients fail on the null that the agent wants to send. A field that becomes null is also a hidden break for old clients.',
        fix: 'Omit `refund_reason` when there is no reason: it is not required, so absence is already valid. If null is needed, use `type: [string, "null"]` in v2.',
      },
    ],
    decoys: [
      {
        lines: [12],
        why: 'A new optional query parameter keeps every old request valid. This is compatible.',
      },
      {
        lines: [31],
        why: 'A new response field is compatible, because line 6 tells clients to ignore unknown fields.',
      },
    ],
    explanation:
      'The note says "additions only", and most lines are additions. The defects are in the direction of each change. They are a new value in output, a new rule on input, and a keyword that OpenAPI 3.1 does not have. Version 1.7.0 also hides the breaks behind a minor version number.',
  },
  retrieval: [
    {
      id: '06.6.r1',
      type: 'choice',
      exercise: 'review',
      multiple: true,
      proofs: ['b'],
      prompt:
        'The contract says that clients must ignore unknown response fields. It says nothing about enum values. Select every change that is breaking for v1 clients.',
      options: [
        {
          id: 'a',
          text: 'A new response field `order.channel`.',
          correct: false,
          why: 'Compatible. The contract tells clients to ignore unknown fields.',
        },
        {
          id: 'b',
          text: 'Request field `notes`: `maxLength` 1000 → 500.',
          correct: true,
          why: 'Breaking. Requests with 501 to 1,000 characters were valid and now fail.',
        },
        {
          id: 'c',
          text: 'A new optional request field `gift_message`.',
          correct: false,
          why: 'Compatible. Old requests without the field stay valid.',
        },
        {
          id: 'd',
          text: 'The default sort of `GET /v1/orders` changes from newest first to oldest first.',
          correct: true,
          why: 'Breaking. The schema does not change, but a client that reads page 1 for the latest orders now gets the oldest ones.',
        },
        {
          id: 'e',
          text: 'A new response enum value `on_hold` in `order.status`.',
          correct: true,
          why: 'Breaking for strict clients. The contract has no rule that clients accept unknown values.',
        },
        {
          id: 'f',
          text: 'A new endpoint `GET /v1/orders/{id}/events`.',
          correct: false,
          why: 'Compatible. Old clients do not call it.',
        },
        {
          id: 'g',
          text: 'The problem type `out-of-stock` is renamed `insufficient-stock`.',
          correct: true,
          why: 'Breaking. Clients branch on the problem type, so their out-of-stock handling stops working.',
        },
      ],
      explanation:
        'Apply the direction rule first, then the hidden-break list. A change that keeps the schema can still break clients through defaults, order, or names that clients branch on.',
    },
    {
      id: '06.6.r2',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd06-6-version-routing',
      prompt: 'Match each versioning strategy to the review point that it creates.',
      pairs: [
        { id: 'a', left: 'Major version in the path (`/v2/orders`)', right: 'Each client moves when it changes its base URL' },
        { id: 'b', left: 'Version header (`API-Version: 2`)', right: 'Caches need the header in the key with `Vary`' },
        { id: 'c', left: 'Date-based version pinned per account', right: 'The service keeps a transform for each version date' },
        { id: 'd', left: 'No version, compatible changes only', right: 'A spec diff in CI must block every breaking change' },
      ],
      explanation:
        'Each strategy moves the cost to a different place: client migration, cache configuration, server transforms, or change discipline.',
    },
    {
      id: '06.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'You own two APIs. A public orders API has 3,000 partner integrations that upgrade slowly. An internal inventory API has 4 consumer services in the same company, with owners that you can reach. Which strategy pair do you approve?',
      options: [
        {
          id: 'a',
          text: 'Public: major version in the path, with long deprecation windows. Internal: no version, compatible changes only, a spec diff in CI, and coordinated changes for the rare break.',
          correct: true,
          why: 'Partners cannot move fast, so the public API needs explicit versions that live for months. Four reachable consumers can move together, so internal versions would only add cost.',
        },
        {
          id: 'b',
          text: 'Both: a new major path version for every release.',
          correct: false,
          why: 'Most releases are compatible. A version per release multiplies transforms and tests, and partners cannot follow.',
        },
        {
          id: 'c',
          text: 'Public: no version, compatible changes only. Internal: major path versions.',
          correct: false,
          why: 'A public API eventually needs a breaking change, and with 3,000 integrations it then has no safe path. The internal API pays version costs that coordination makes unnecessary.',
        },
        {
          id: 'd',
          text: 'Both: a version header, with no deprecation process.',
          correct: false,
          why: 'A header version can work, but without deprecation the old versions never leave. Each cache in the path also needs `Vary`.',
        },
      ],
      explanation:
        'Select the strategy by the speed of the slowest consumer and the cost of each kept version. Write the reason in the decision note.',
    },
    {
      id: '06.6.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps to retire API version v1 in order.',
      items: [
        { id: 'a', text: 'Measure the v1 traffic per API key.' },
        { id: 'b', text: 'Announce the sunset date and the migration guide.' },
        { id: 'c', text: 'Send `Deprecation`, `Sunset`, and a `Link` to the notice on each v1 response.' },
        { id: 'd', text: 'Contact each API key that still sends v1 traffic.' },
        { id: 'e', text: 'Run short, announced brownouts that return 410.' },
        { id: 'f', text: 'Remove v1 when its traffic is zero or the agreed date has passed.' },
      ],
      explanation:
        'Evidence first, then notice, then pressure, then removal. Usage per key tells you who will break, and brownouts find the clients that ignored the notice.',
    },
    {
      id: '06.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The API selects the version with an `API-Version` header. A CDN caches `GET /orders/ord_81` for 60 s. The cache key is the URL only. A v2 client requests the order first, then a v1 client. What does the v1 client get?',
      options: [
        {
          id: 'a',
          text: 'The cached v2 body, until the cache entry expires.',
          correct: true,
          why: 'The cache key does not include the version, so both clients share one entry. The first response, v2, is served to both.',
        },
        {
          id: 'b',
          text: 'A v1 body, because the CDN forwards the header.',
          correct: false,
          why: 'On a cache hit, the CDN does not contact the origin. Forwarding happens only on a miss.',
        },
        {
          id: 'c',
          text: 'A 406 Not Acceptable.',
          correct: false,
          why: 'The CDN does not compare the version header with the cached body. Nothing rejects the mismatch.',
        },
        {
          id: 'd',
          text: 'A random version each time.',
          correct: false,
          why: 'The result is deterministic: whichever version fills the cache entry first is served until expiry.',
        },
      ],
      explanation:
        'A header that changes the response must be part of the cache key. Send `Vary: API-Version`, and configure the CDN key to include it, or put the version in the path.',
    },
  ],
  checklist: [
    'Each request change keeps every old request valid.',
    'Each response change keeps every old field, type, value set, default, and sort order.',
    'The contract says that clients must ignore unknown fields and accept unknown enum values.',
    'A spec diff runs in CI, and a reviewer checks the semantic changes by hand.',
    'A removal has usage data per API key, `Deprecation` and `Sunset` headers, brownouts, and a date.',
  ],
  glossary: [
    'backward-compatibility',
    'breaking-change',
    'tolerant-reader',
    'api-versioning-strategy',
    'deprecation-header',
    'sunset-header',
    'brownout',
    'spec-diff',
  ],
};
