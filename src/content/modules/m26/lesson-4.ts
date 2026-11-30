import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'token-bucket',
    term: 'Token bucket',
    definition:
      'A rate-limit algorithm with a capacity B and a refill rate r. Each request takes one token. It allows a burst of B and a long-run rate of r.',
    aws: 'API Gateway throttling (rate and burst)',
    gcp: 'Apigee SpikeArrest',
    azure: 'API Management `rate-limit-by-key`',
  },
  {
    id: 'leaky-bucket',
    term: 'Leaky bucket',
    definition:
      'A rate-limit algorithm that queues requests and sends them on at a fixed rate. It smooths bursts but adds delay, and it needs a bound on the queue.',
  },
  {
    id: 'fixed-window-counter',
    term: 'Fixed-window counter',
    definition:
      'A rate-limit algorithm that counts requests per key in fixed windows, such as each clock minute. It is cheap, but it allows up to 2× the limit around a window boundary.',
  },
  {
    id: 'sliding-window-log',
    term: 'Sliding-window log',
    definition: 'A rate-limit algorithm that stores the timestamp of each request per key. It is exact, but its memory grows with the request count.',
  },
  {
    id: 'sliding-window-counter',
    term: 'Sliding-window counter',
    definition:
      'A rate-limit algorithm that adds the current window count to a weighted share of the previous window count. It is close to exact and cheap.',
  },
  {
    id: 'boundary-burst',
    term: 'Boundary burst',
    definition:
      'The burst that a fixed-window counter allows at a window boundary. The full limit passes at the end of one window, and again at the start of the next.',
  },
  {
    id: 'limit-key',
    term: 'Limit key',
    definition:
      'The value that a rate limit counts per: API key, account, tenant, phone number, code, or IP. Select it from what you protect and whom you charge.',
  },
  {
    id: 'atomic-counter',
    term: 'Atomic counter (rate limit)',
    definition:
      'A shared counter that increments and sets its expiry in one atomic step, for example in a Redis `MULTI` transaction. A crash between two separate steps leaves a key with no expiry.',
  },
  {
    id: 'abuse-limit',
    term: 'Abuse limit',
    definition:
      'A limit that protects a target from an attacker, not the service from load. Examples: guesses per code, sends per phone number, and a daily send budget.',
  },
  {
    id: 'otp-attempt-limit',
    term: 'OTP attempt limit',
    definition:
      'A limit on verify attempts per one-time code and per account, for example 5 attempts per code, after which the code is deleted.',
  },
  {
    id: 'sms-pumping',
    term: 'SMS pumping',
    definition:
      'Fraud in which bots trigger text messages to premium-rate or attacker-controlled numbers. The attacker gets a share of the fees, and your bill grows.',
  },
  {
    id: 'send-budget',
    term: 'Send budget',
    definition:
      'A global daily limit on paid sends, such as text messages, with an alert near the limit. It caps the cost of an abuse flow that the other limits miss.',
  },
  {
    id: 'load-shedding',
    term: 'Load shedding',
    definition:
      'Rejecting some requests early and cheaply when demand is higher than capacity, so that the other requests stay inside the SLO.',
  },
  {
    id: 'admission-control',
    term: 'Admission control',
    definition:
      'The check at the entry of a service that accepts or rejects a request before any work. It usually reads the number of in-flight requests.',
  },
  {
    id: 'priority-class',
    term: 'Priority class',
    definition:
      'A label on each request type that sets its shedding order: critical (checkout, login), degradable (search), or sheddable (recommendations, analytics).',
  },
  {
    id: 'waf-rate-based-rule',
    term: 'WAF rate-based rule',
    definition:
      'A web firewall rule that counts requests per key over a window and blocks the key above a limit. AWS WAF uses windows of 1, 2, 5, or 10 minutes.',
    aws: 'AWS WAF rate-based rule',
    gcp: 'Google Cloud Armor `throttle` and `rate_based_ban`',
    azure: 'Azure Front Door or Application Gateway WAF rate-limit rule',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd26-4-limit-placement',
    title: 'Rate limits at each layer',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'waf', kind: 'balancer', label: 'WAF', sub: 'per IP, outer', col: 1, row: 0 },
      { id: 'gw', kind: 'balancer', label: 'API gateway', sub: 'per API key', col: 2, row: 0 },
      { id: 'svc', kind: 'service', label: 'auth-api', sub: 'per account, code', col: 3, row: 0 },
      { id: 'redis', kind: 'cache', label: 'Redis', sub: 'atomic counters', col: 3, row: 1 },
    ],
    edges: [
      { id: 'l1', from: 'c', to: 'waf', kind: 'sync' },
      { id: 'l2', from: 'waf', to: 'gw', kind: 'sync' },
      { id: 'l3', from: 'gw', to: 'svc', kind: 'sync' },
      { id: 'l4', from: 'svc', to: 'redis', kind: 'sync', label: 'INCR + EXPIRE' },
    ],
    steps: [
      {
        caption: 'The WAF blocks an IP that sends far too much. It is cheap and coarse, so it is the outer layer only.',
        active: ['c', 'waf', 'l1'],
        packet: 'l1',
      },
      {
        caption: 'The gateway limits per API key or tenant. This gives each customer a fair share.',
        active: ['gw', 'l2'],
        packet: 'l2',
      },
      {
        caption: 'The service limits per account, phone number, and code. Only the service knows these keys.',
        active: ['svc', 'l3'],
        packet: 'l3',
      },
      {
        caption: 'The counters live in a shared store, so 12 instances enforce one fleet limit. Each counter increments and sets its expiry in one atomic step.',
        active: ['svc', 'redis', 'l4'],
        packet: 'l4',
      },
    ],
  },
  {
    id: 'd26-4-otp-limits',
    title: 'Limit the guesses per target',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'client', label: 'Bot IP 1', col: 0, row: 0 },
      { id: 'a2', kind: 'client', label: 'Bot IP 2', col: 0, row: 1 },
      { id: 'a3', kind: 'client', label: 'Bot IP 5,000', col: 0, row: 2 },
      { id: 'v', kind: 'service', label: 'POST /otp/verify', sub: 'one account', col: 1, row: 1 },
      { id: 'ip', kind: 'note', label: 'per IP: 10/min', col: 2, row: 0 },
      { id: 'acct', kind: 'note', label: 'per account', col: 2, row: 1 },
      { id: 'code', kind: 'note', label: 'per code: 5', col: 2, row: 2 },
    ],
    edges: [
      { id: 'o1', from: 'a1', to: 'v', kind: 'sync' },
      { id: 'o2', from: 'a2', to: 'v', kind: 'sync' },
      { id: 'o3', from: 'a3', to: 'v', kind: 'sync' },
      { id: 'o4', from: 'v', to: 'ip', kind: 'link' },
      { id: 'o5', from: 'v', to: 'acct', kind: 'link' },
      { id: 'o6', from: 'v', to: 'code', kind: 'link' },
    ],
    steps: [
      {
        caption: '5,000 IPs each send 10 guesses per minute at one account. Each IP stays under its limit.',
        active: ['a1', 'a2', 'a3', 'v', 'o1', 'o2', 'o3', 'ip', 'o4'],
        failed: ['ip'],
        packet: 'o3',
      },
      {
        caption: 'In 10 minutes, the attacker makes 500,000 guesses on a code space of 1,000,000. The chance to find the code is 50%.',
        active: ['v', 'ip'],
        failed: ['o4'],
      },
      {
        caption: 'A limit per code stops the attack: after 5 failed attempts, the service deletes the code. The number of IPs does not matter.',
        active: ['v', 'code', 'acct', 'o5', 'o6'],
      },
    ],
  },
  {
    id: 'd26-4-shedding',
    title: 'Load shedding by priority class',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'r', kind: 'client', label: 'Requests', col: 0, row: 1 },
      { id: 'adm', kind: 'process', label: 'Admission', sub: 'in-flight > 800?', col: 1, row: 1 },
      { id: 'crit', kind: 'queue', label: 'critical', sub: 'checkout, login', col: 2, row: 0 },
      { id: 'deg', kind: 'queue', label: 'degradable', sub: 'search', col: 2, row: 1 },
      { id: 'shed', kind: 'queue', label: 'sheddable', sub: 'recommendations', col: 2, row: 2 },
      { id: 'h', kind: 'service', label: 'Handlers', col: 3, row: 0 },
      { id: 'rej', kind: 'note', label: '503, Retry-After', col: 3, row: 2 },
    ],
    edges: [
      { id: 'x1', from: 'r', to: 'adm', kind: 'sync' },
      { id: 'x2', from: 'adm', to: 'crit', kind: 'sync' },
      { id: 'x3', from: 'adm', to: 'deg', kind: 'sync' },
      { id: 'x4', from: 'adm', to: 'shed', kind: 'sync' },
      { id: 'x5', from: 'crit', to: 'h', kind: 'sync' },
      { id: 'x6', from: 'shed', to: 'rej', kind: 'reply', label: 'rejected' },
    ],
    steps: [
      {
        caption: 'Admission checks the in-flight count before any work. Below 800, every class goes through.',
        active: ['r', 'adm', 'x1'],
        packet: 'x1',
      },
      {
        caption: 'Above 800, admission rejects the sheddable class first, with 503 and `Retry-After`. The rejection costs microseconds.',
        active: ['adm', 'shed', 'rej', 'x4', 'x6'],
        packet: 'x6',
      },
      {
        caption: 'If the load still grows, the degradable class goes next. Critical requests keep their capacity and their SLO.',
        active: ['crit', 'h', 'x2', 'x5', 'deg'],
        failed: ['x3'],
        packet: 'x5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '26.4',
  title: 'Rate limiting, abuse limits, and load shedding',
  minutes: 25,
  objectives: [
    'Select a rate-limit algorithm, a limit key, and a shedding priority, and find an OTP flow that limits only by IP.',
    'Predict the burst that a fixed-window counter allows at a window boundary.',
    'Select fail-open or fail-closed behavior for a limiter when its counter store fails.',
  ],
  pretest: [
    {
      id: '26.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A limiter counts requests per API key in fixed clock minutes, with a limit of 100 per minute. A client sends 100 requests at 10:00:59 and 100 at 10:01:00. What happens?',
      options: [
        {
          id: 'a',
          text: 'All 200 pass, in about one second.',
          correct: true,
          why: 'The first 100 count in the 10:00 window, and the next 100 count in a new, empty window. The limit allows 2× at the boundary.',
        },
        {
          id: 'b',
          text: '100 pass and 100 get 429.',
          correct: false,
          why: 'This is the behavior of a sliding window. A fixed window resets its count at the minute boundary.',
        },
        {
          id: 'c',
          text: 'The limiter spreads the 200 requests over two minutes.',
          correct: false,
          why: 'A counter does not delay requests. Only a leaky bucket queues and smooths.',
        },
        {
          id: 'd',
          text: 'All 200 get 429, because the burst is too fast.',
          correct: false,
          why: 'A counter only compares a count with the limit. It does not measure how fast the requests come inside the window.',
        },
      ],
      explanation: 'This is the boundary burst. Use a sliding-window counter or a token bucket when a 2× burst matters.',
    },
    {
      id: '26.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A 6-digit one-time code is valid for 10 minutes. `POST /otp/verify` allows 10 requests per minute per IP. An attacker has 5,000 IPs and targets one account. What is the chance to find the code before it expires?',
      options: [
        {
          id: 'a',
          text: 'About 50%.',
          correct: true,
          why: '5,000 × 10 × 10 = 500,000 guesses on 1,000,000 possible codes.',
        },
        {
          id: 'b',
          text: 'About 0.01%, because each IP gets only 100 guesses.',
          correct: false,
          why: 'This counts one IP. The IPs act together against one target, so their guesses add up.',
        },
        {
          id: 'c',
          text: 'Zero, because the limit blocks the attacker.',
          correct: false,
          why: 'Each IP stays under the limit. A per-IP limit does not see an attack that is spread over many IPs.',
        },
        {
          id: 'd',
          text: '100%, because 10 minutes is long enough to try all codes.',
          correct: false,
          why: 'The attacker can make 500,000 guesses, half the code space, not all of it.',
        },
      ],
      explanation: 'Limit the guesses per target (code and account), not only per source. Residential IPs are cheap for an attacker.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`auth-api` sends a 6-digit one-time code (OTP) that is valid for 10 minutes. `POST /otp/verify` allows 10 requests per minute per IP. An attacker uses 5,000 residential IPs against one account: 500,000 guesses in 10 minutes, a 50% chance to find the code.',
    },
    {
      kind: 'p',
      text: 'In the same weekend, bots call `POST /otp/send` with premium-rate numbers. The SMS bill is $38,000. You must select the limits, the keys, and the fail mode, and review the agent middleware that the team wants to ship.',
    },
  ],
  segments: [
    {
      id: '26.4.s1',
      heading: 'Algorithms',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:rate-limit}} counts requests per key and rejects the excess. The algorithm decides how much burst passes and how much memory each key costs.',
        },
        {
          kind: 'table',
          head: ['Algorithm', 'Behavior', 'Cost', 'Use it for'],
          rows: [
            ['{{term:token-bucket|Token bucket}}', 'Burst up to B, long-run rate r', 'Two numbers per key', 'API keys, tenants, send limits'],
            ['{{term:leaky-bucket|Leaky bucket}}', 'Fixed output rate, adds delay', 'A queue per key', 'Smoothing calls to a fragile dependency'],
            ['{{term:fixed-window-counter|Fixed-window counter}}', 'Up to 2× the limit at a boundary', 'One counter per key', 'Coarse outer limits'],
            ['{{term:sliding-window-log|Sliding-window log}}', 'Exact', 'One timestamp per request', 'Low-volume, high-value limits'],
            ['{{term:sliding-window-counter|Sliding-window counter}}', 'Close to exact', 'Two counters per key', 'General use'],
          ],
        },
        {
          kind: 'ask',
          question: 'A fixed-window limit is 100 per minute. What is the largest number of requests that can pass in any 2-second period?',
          answer:
            '200. The client sends 100 in the last second of one window and 100 in the first second of the next. This {{term:boundary-burst}} is the cost of the cheap algorithm.',
        },
      ],
    },
    {
      id: '26.4.s2',
      heading: 'Limit key and placement',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:limit-key}} is what you protect and whom you charge: API key, account, or tenant. IP is weak: many users share one IP behind NAT, and one attacker has many IPs. For IPv6, key on the /64 prefix, because one host can use many addresses in it.',
        },
        { kind: 'diagram', diagramId: 'd26-4-limit-placement', caption: 'Step through the limit at each layer.' },
        {
          kind: 'list',
          items: [
            'Read the client IP from the right of {{term:x-forwarded-for}}, after your trusted hops. The left part is client input (05.4).',
            'A {{term:waf-rate-based-rule}} at the edge blocks one IP that sends far too much. It is a coarse outer layer, not the main limit.',
            'A {{term:local-rate-limit|per-instance counter}} behind 12 instances allows 12× the limit. Use a {{term:global-rate-limit|shared counter}} for a fleet limit.',
            'The shared counter is an {{term:atomic-counter}}: increment and expiry in one step, for example `MULTI` with `INCR` and `EXPIRE key 60 NX`.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A limiter that takes the first `X-Forwarded-For` entry trusts the client. An attacker sends a new random value with each request and gets a new bucket each time. The limit then does nothing.',
        },
      ],
    },
    {
      id: '26.4.s3',
      heading: 'Abuse limits on authentication flows',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:abuse-limit}} protects a target, not the service. Limit the guesses per target, not only per source. The IP limit is an extra layer.',
        },
        { kind: 'diagram', diagramId: 'd26-4-otp-limits', caption: 'Step through a distributed guessing attack.' },
        {
          kind: 'list',
          items: [
            'An {{term:otp-attempt-limit}}: 5 verify attempts per code, then delete the code. Also limit codes per account, for example 3 per hour.',
            'Limit sends per phone number and per account, for example 3 per 10 minutes.',
            'Allow only the destination countries that you serve. This stops most {{term:sms-pumping}}.',
            'Set a global daily {{term:send-budget}} with an alert at 80%.',
            'Estimate the abuse cost: 100,000 bot sends at about $0.38 each to high-cost countries is $38,000. SMS prices differ by country, so check the current price list.',
          ],
        },
        {
          kind: 'p',
          text: 'When the counter store fails, a security limiter must {{term:fail-open|fail closed}} with 503. A limiter on a catalog read can fail open, because an extra read harms nobody. State the fail mode for each limiter in the spec.',
        },
      ],
    },
    {
      id: '26.4.s4',
      heading: 'Load shedding',
      blocks: [
        {
          kind: 'p',
          text: '{{term:load-shedding|Load shedding}} rejects some requests early and cheaply when demand is higher than capacity. Then the rest stay inside the SLO. Trigger {{term:admission-control}} on in-flight requests or queue wait time, not on CPU alone. CPU rises late, and it stays high under retries.',
        },
        { kind: 'diagram', diagramId: 'd26-4-shedding', caption: 'Step through admission under overload.' },
        {
          kind: 'p',
          text: 'Give each request a {{term:priority-class}}. Shed the lowest class first, before any work, with 503 and {{term:retry-after}} (06.3). Never shed health checks, or the load balancer removes the instance and the others get more load.',
        },
        {
          kind: 'ask',
          question: 'Why reject at admission, and not let the request run and time out?',
          answer:
            'A request that times out has used CPU, memory, and pool slots for nothing. A rejection at admission costs microseconds, so the saved capacity goes to the requests that can still finish in time.',
        },
      ],
    },
  ],
  worked: {
    title: 'Limits for the OTP flow and a sale-day shedding order',
    problem: [
      {
        kind: 'p',
        text: 'Select the limits for the OTP flow of `auth-api`, the fail mode of each limiter, and the shedding order for a sale day. The code has 6 digits and is valid for 10 minutes.',
      },
    ],
    steps: [
      { text: 'State the space: 6 digits give 10^6 possible codes.', fade: 0 },
      { text: 'IP-only limit: 5,000 IPs × 10 per minute × 10 minutes = 500,000 guesses, about a 50% success chance.', fade: 1 },
      {
        text: 'Add 5 attempts per code and 3 codes per account per hour: at most 15 guesses per hour. 15 ÷ 10^6 = 0.0015% per hour.',
        fade: 1,
      },
      {
        text: 'Send limit: a token bucket per phone number (burst 1, refill 1 per 60 s, cap 3 per 10 minutes). Add a country allow-list and a daily send budget.',
        fade: 0,
      },
      { text: 'Store failure: the verify and send limiters fail closed with 503. The catalog limiter fails open.', fade: 2 },
      { text: 'Sale-day shedding order: recommendations first, then search. Keep checkout and login.', fade: 0 },
    ],
    result:
      'Per-target limits cut the guessing chance from 50% in 10 minutes to 0.0015% per hour. Per-phone limits, the country allow-list, and the budget cap the SMS cost. The IP limit stays as an outer layer.',
  },
  failureModes: [
    {
      title: 'Limit by IP only',
      symptom: 'One account is taken over after a weekend of failed verify attempts.',
      signals:
        'Each IP stays under 10 requests per minute. Verify failures for one account reach 40,000 per hour from 5,000 IPs. Then one verify succeeds after many failures.',
      fix: 'Add per-code and per-account attempt limits, and delete the code after 5 failures. Alert on verify failures per account.',
    },
    {
      title: 'Non-atomic or local counter',
      symptom: 'Some users get 429 for hours. Other keys get far more than their limit.',
      signals:
        'Redis shows limit keys with `TTL` -1: the process crashed between `INCR` and `EXPIRE`. Or the rate per key is 12× the configured limit with 12 instances.',
      fix: 'Increment and set the expiry in one atomic step, in a shared store.',
    },
    {
      title: 'Shedding too late, or the wrong class',
      symptom: 'During a spike, checkout fails as often as recommendations.',
      signals:
        'Checkout and recommendations get 503 at the same rate. Shedding starts only at 95% CPU, when p99 is already above the client timeout.',
      fix: 'Add priority classes, and trigger admission on in-flight requests or queue wait time.',
    },
  ],
  drill: {
    id: '26.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the rate-limit middleware for `auth-api` (12 instances behind an ALB) and an AWS WAF rule. Review both. Mark each line that lets an attacker guess codes, send paid messages, or pass the limit.',
    artifact: {
      title: 'auth-api/rate-limit.ts, auth-api/routes.ts, infra/waf.tf',
      language: 'ts',
      lines: [
        '// auth-api/rate-limit.ts (agent output)',
        "import type { Request, Response, NextFunction } from 'express';",
        "import { redis } from './redis'; // ioredis client, shared Redis 7",
        '',
        'export function clientIp(req: Request): string {',
        "  const xff = req.headers['x-forwarded-for'];",
        "  if (typeof xff === 'string') return xff.split(',')[0].trim();",
        "  return req.socket.remoteAddress ?? 'unknown';",
        '}',
        '',
        'export function limitPerIp(name: string, limit: number, windowSec: number) {',
        '  return async (req: Request, res: Response, next: NextFunction) => {',
        '    const key = `rl:${name}:${clientIp(req)}:${Math.floor(Date.now() / 1000 / windowSec)}`;',
        '    try {',
        '      const [[, count]] = await redis.multi().incr(key).expire(key, windowSec).exec();',
        '      if ((count as number) > limit) {',
        "        res.set('Retry-After', String(windowSec));",
        "        return res.status(429).json({ error: 'rate_limited' });",
        '      }',
        '      return next();',
        '    } catch (err) {',
        "      req.log.warn({ err }, 'rate limiter unavailable, allowing request');",
        '      return next();',
        '    }',
        '  };',
        '}',
        '',
        '// auth-api/routes.ts',
        "router.post('/otp/send', limitPerIp('otp-send', 5, 600), sendOtp);",
        "router.post('/otp/verify', limitPerIp('otp-verify', 10, 60), verifyOtp);",
        "router.get('/catalog/countries', limitPerIp('catalog', 300, 60), listCountries);",
        '',
        '// infra/waf.tf (Terraform, AWS provider 6.x); visibility_config blocks omitted',
        'resource "aws_wafv2_web_acl" "auth" {',
        '  name  = "auth-api"',
        '  scope = "REGIONAL"',
        '  default_action {',
        '    allow {}',
        '  }',
        '  rule {',
        '    name     = "otp-rate-per-ip"',
        '    priority = 10',
        '    action {',
        '      block {}',
        '    }',
        '    statement {',
        '      rate_based_statement {',
        '        limit                 = 300',
        '        evaluation_window_sec = 300',
        '        aggregate_key_type    = "IP"',
        '        scope_down_statement {',
        '          byte_match_statement {',
        '            search_string         = "/otp/"',
        '            positional_constraint = "STARTS_WITH"',
        '            field_to_match {',
        '              uri_path {}',
        '            }',
        '            text_transformation {',
        '              priority = 0',
        '              type     = "NONE"',
        '            }',
        '          }',
        '        }',
        '      }',
        '    }',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [29, 30],
        title: 'The OTP flows limit only by source IP',
        why: 'Verify has no limit per code or per account, so 5,000 IPs make 500,000 guesses in 10 minutes. Send has no limit per phone number and no country allow-list, so bots pump premium-rate messages from many IPs.',
        fix: 'Add 5 attempts per code (then delete it), codes per account, sends per phone number and account, a country allow-list, and a daily send budget. Keep the IP limit as an extra layer.',
      },
      {
        lines: [7],
        title: 'The client IP is the first X-Forwarded-For entry',
        why: 'The ALB appends the real client IP on the right. The first entry is whatever the client sent. An attacker sends a random value with each request and gets a new bucket each time.',
        fix: "Take the entry at the trusted position from the right, or set Express `trust proxy` to 1 and use `req.ip`.",
      },
      {
        lines: [21, 22, 23],
        title: 'The security limiters fail open',
        why: 'When Redis is down or slow, every limiter calls `next()`. An attacker who can load Redis, or who waits for a Redis failover, gets unlimited guesses and sends.',
        fix: 'Pass a fail mode per limiter. Verify and send fail closed with 503 and `Retry-After`. The catalog limiter can fail open.',
      },
    ],
    decoys: [
      {
        lines: [15],
        why: '`INCR` and `EXPIRE` run in one `MULTI` transaction, so they are atomic. The key includes the window number, so a reset of the TTL on each request is harmless.',
      },
      {
        lines: [48, 49, 50],
        why: 'A WAF rule that blocks an IP above 300 requests in 5 minutes on `/otp/` is a correct outer layer. The WAF reads the source IP of the connection, which the client cannot fake.',
      },
    ],
    explanation:
      'The three defects interact. The forged IP header removes the only limit that exists, and the fail-open path removes it again during a Redis failure. The real fix is per-target limits, which the IP header cannot avoid. The WAF rule is a coarse layer that does not stop a slow, spread attack.',
  },
  retrieval: [
    {
      id: '26.4.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A public partner API runs on 8 instances. Each partner has an API key and a contract of 20 requests/s, with short bursts. Partners often send 50 requests at once after a batch job. Which limit do you specify?',
      options: [
        {
          id: 'a',
          text: 'A token bucket per API key in a shared store: capacity 50, refill 20 per second.',
          correct: true,
          why: 'The bucket allows the batch burst of 50 and enforces the contract rate over time. The shared store makes it one limit for the fleet.',
        },
        {
          id: 'b',
          text: 'A fixed-window counter per IP: 1,200 per minute, in each instance.',
          correct: false,
          why: 'IP is the wrong key: a partner can use many IPs, and partners can share one. Per-instance counters allow 8× the limit.',
        },
        {
          id: 'c',
          text: 'A leaky bucket per API key at 20 per second.',
          correct: false,
          why: 'A leaky bucket queues the burst and adds up to 2.5 s of delay for the last request. It also needs a queue per key in each instance.',
        },
        {
          id: 'd',
          text: 'A token bucket per API key with capacity 1, refill 20 per second.',
          correct: false,
          why: 'Capacity 1 rejects almost every request of a normal batch burst, so partners see 429 on normal use.',
        },
      ],
      explanation:
        'The key comes from whom you charge (the API key). The algorithm comes from the traffic shape: a token bucket fits a rate with bursts. The store comes from the fleet size.',
    },
    {
      id: '26.4.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'b'],
      prompt:
        'A 6-digit code is valid for 10 minutes. Verify allows 10 attempts per minute per IP and has no other limit. An attacker has 2,000 IPs. What is the chance, in percent, to find the code before it expires?',
      unit: '%',
      answer: 20,
      tolerance: { kind: 'abs', value: 2 },
      steps: [
        'Guesses: 2,000 IPs × 10 per minute × 10 minutes = 200,000.',
        'Code space: 10^6 = 1,000,000.',
        'Chance: 200,000 ÷ 1,000,000 = 20%.',
      ],
      explanation: 'A per-IP limit scales with the attacker resources. A per-code limit of 5 attempts gives 5 ÷ 10^6 = 0.0005% per code, whatever the IP count.',
    },
    {
      id: '26.4.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt: 'The Redis that holds the rate-limit counters is down for 2 minutes. Which fail modes do you specify for the verify limiter and the country-list limiter?',
      options: [
        {
          id: 'a',
          text: 'Verify fails closed with 503. The country-list limiter fails open.',
          correct: true,
          why: 'An unlimited verify allows guessing, so it must reject. An extra read of a public list harms nobody, so it can pass.',
        },
        {
          id: 'b',
          text: 'Both fail open, so that users can still log in.',
          correct: false,
          why: 'Users keep login, but attackers get unlimited guesses for the outage window. A Redis failure becomes a security hole.',
        },
        {
          id: 'c',
          text: 'Both fail closed, for safety.',
          correct: false,
          why: 'The country list then fails for no security reason. Fail closed has a cost, so use it only where the harm needs it.',
        },
        {
          id: 'd',
          text: 'Both switch to a per-instance counter with the same limit.',
          correct: false,
          why: 'With 12 instances, this allows 12× the limit. A local fallback must divide the limit by the instance count, and it is still weaker.',
        },
      ],
      explanation: 'Select the fail mode from the harm of a wrong "allow". Write it in the spec for each limiter, so that the code does not choose by accident.',
    },
    {
      id: '26.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service sheds load only when CPU is above 95%. Clients retry on timeout. A spike doubles the traffic. What do you expect to see?',
      options: [
        {
          id: 'a',
          text: 'Shedding starts after p99 is already above the client timeout, and retries keep CPU high after the spike.',
          correct: true,
          why: 'CPU reaches 95% only when queues are already long. By then, requests time out, clients retry, and the retries keep the load up.',
        },
        {
          id: 'b',
          text: 'Shedding starts early and keeps p99 inside the SLO.',
          correct: false,
          why: 'CPU is a late signal. The queue and the wait time grow before CPU reaches 95%.',
        },
        {
          id: 'c',
          text: 'The service sheds only sheddable requests.',
          correct: false,
          why: 'The trigger does not know the class of a request. With no priority classes, it rejects checkout as often as recommendations.',
        },
        {
          id: 'd',
          text: 'No effect, because the load balancer spreads the spike.',
          correct: false,
          why: 'The load balancer spreads the load over the same instances. It does not add capacity.',
        },
      ],
      explanation: 'Trigger on in-flight requests or queue wait time, which rise first. Shed by priority class, before any work.',
    },
    {
      id: '26.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A request passes one ALB, which is the only proxy you control. The service receives `X-Forwarded-For: 203.0.113.9, 198.51.100.20, 192.0.2.44`. Which value is the client IP that the limiter can trust?',
      options: [
        {
          id: 'a',
          text: '192.0.2.44, the last entry, which the ALB appended.',
          correct: true,
          why: 'Your ALB appends the address it received the connection from. Every entry to its left came from the client or from proxies you do not control.',
        },
        {
          id: 'b',
          text: '203.0.113.9, the first entry.',
          correct: false,
          why: 'The client can send any value in this header. The first entry is the easiest one to forge.',
        },
        {
          id: 'c',
          text: '198.51.100.20, the middle entry.',
          correct: false,
          why: 'This entry was in the header before it reached your ALB, so the client controls it.',
        },
        {
          id: 'd',
          text: 'None. The limiter must use the TCP source address only.',
          correct: false,
          why: 'Behind an ALB, the TCP source is the ALB itself. All clients would then share one bucket.',
        },
      ],
      explanation: 'Count your trusted hops from the right. With one trusted proxy, the last entry is the client IP.',
    },
  ],
  checklist: [
    'Each authentication flow limits guesses per target (code, account, phone number), not only per IP.',
    'The limiter reads the client IP from the trusted end of `X-Forwarded-For`.',
    'The shared counter is atomic, and the limit applies to the fleet, not per instance.',
    'Each limiter has a stated fail mode, and security limiters fail closed.',
    'Paid sends have per-phone limits, a country allow-list, and a daily budget with an alert.',
    'Each endpoint has a shedding priority, with admission on in-flight requests and 503 with `Retry-After`.',
  ],
  glossary: [
    'token-bucket',
    'leaky-bucket',
    'fixed-window-counter',
    'sliding-window-log',
    'sliding-window-counter',
    'boundary-burst',
    'limit-key',
    'atomic-counter',
    'abuse-limit',
    'otp-attempt-limit',
    'sms-pumping',
    'send-budget',
    'load-shedding',
    'admission-control',
    'priority-class',
    'waf-rate-based-rule',
  ],
};
