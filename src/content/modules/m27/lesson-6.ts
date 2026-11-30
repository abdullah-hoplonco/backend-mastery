import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'feature-flag',
    term: 'Feature flag',
    definition:
      'A runtime switch that changes the behavior of a service with no deploy. The service reads its rules from a flag service or a config store.',
    aws: 'AWS AppConfig feature flags',
    gcp: 'A flag vendor through OpenFeature',
    azure: 'Azure App Configuration feature management',
  },
  {
    id: 'release-flag',
    term: 'Release flag',
    definition:
      'A flag that hides unfinished or new code until launch. The team removes it and the old path after the launch is complete.',
  },
  {
    id: 'operational-flag',
    term: 'Operational flag (kill switch)',
    definition:
      'A long-lived flag that turns off an expensive or risky path during an incident, such as a call to a slow dependency. It stays in the code on purpose.',
  },
  {
    id: 'experiment-flag',
    term: 'Experiment flag',
    definition:
      'A flag that splits users into groups for a test, such as two pricing pages. It needs stable bucketing so each user stays in one group.',
  },
  {
    id: 'permission-flag',
    term: 'Permission flag',
    definition:
      'A flag that turns a feature on for some tenants or plans only. It acts like an entitlement and often lives for a long time.',
  },
  {
    id: 'flag-removal-date',
    term: 'Flag owner and removal date',
    definition:
      'Each flag names one owner and the date when the flag and its dead path leave the code. A flag with no owner becomes flag debt.',
  },
  {
    id: 'flag-debt',
    term: 'Flag debt',
    definition:
      'Old flags and their code paths that nobody tests or removes. They make combinations that no test covers, and an old flag name can wake old code.',
  },
  {
    id: 'local-evaluation',
    term: 'Local evaluation',
    definition:
      'The SDK keeps the flag rules in process memory and evaluates each request locally. Updates arrive by streaming or polling, so no remote call happens per request.',
  },
  {
    id: 'last-known-good-rules',
    term: 'Last-known-good rules',
    definition:
      'The most recent rules that the SDK received. When the flag service is unreachable, the SDK keeps using them instead of the code defaults.',
  },
  {
    id: 'flag-default',
    term: 'Flag default',
    definition:
      'The value in code that the SDK returns when it has no rules, for example at a cold start during a flag service outage. It must be the safe value.',
  },
  {
    id: 'bucketing-key',
    term: 'Bucketing key',
    definition:
      'A stable ID, such as a user or tenant ID, that the SDK hashes with the flag name into a number from 0 to 99. The same key always gets the same path.',
  },
  {
    id: 'flag-override',
    term: 'Flag override',
    definition:
      'A way to force a flag value for one request or one user, for example in tests. A request header that overrides flags is untrusted input in production.',
  },
  {
    id: 'config-deployment-strategy',
    term: 'Config deployment strategy',
    definition:
      'The rule that sets how fast a config change reaches the targets: growth type, growth step, duration, and final bake time.',
    aws: 'AppConfig deployment strategy, such as AppConfig.Linear20PercentEvery6Minutes',
  },
  {
    id: 'config-validator',
    term: 'Config validator',
    definition:
      'A check that rejects a bad config value before the deployment starts, such as a JSON Schema or a Lambda function.',
    aws: 'AppConfig validator (JSON_SCHEMA or LAMBDA)',
  },
  {
    id: 'alarm-rollback',
    term: 'Alarm rollback',
    definition:
      'A config deployment watches CloudWatch alarms during the rollout and the bake. When an alarm fires, it returns the targets to the previous version.',
    aws: 'AppConfig environment monitors',
  },
  {
    id: 'openfeature',
    term: 'OpenFeature',
    definition:
      'A vendor-neutral flag API from the CNCF. Code calls one SDK interface, and a provider connects it to a flag vendor or to a config store.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-6-flag-eval',
    title: 'Local evaluation and what happens on failure',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'req', kind: 'client', label: 'request', sub: 'tenant 812', col: 0, row: 0 },
      { id: 'svc', kind: 'process', label: 'checkout-api', sub: 'SDK, rules cache', col: 1, row: 0 },
      { id: 'fs', kind: 'external', label: 'flag service', sub: 'streaming', col: 2, row: 0 },
      { id: 'lkg', kind: 'note', label: 'unreachable', sub: 'last-known-good', col: 1, row: 1 },
      { id: 'def', kind: 'note', label: 'cold start', sub: 'code default', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'req', to: 'svc', kind: 'sync', label: 'evaluate' },
      { id: 'e2', from: 'fs', to: 'svc', kind: 'async', label: 'rule updates' },
      { id: 'e3', from: 'svc', to: 'lkg', kind: 'link' },
      { id: 'e4', from: 'svc', to: 'def', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The flag service streams rule updates. The SDK keeps the rules in memory.',
        active: ['fs', 'svc', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Each request is evaluated in process, in microseconds, with no remote call.',
        active: ['req', 'svc', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The flag service becomes unreachable. The SDK keeps the last-known-good rules, so behavior does not change.',
        active: ['svc', 'lkg', 'e3'],
        failed: ['e2'],
      },
      {
        caption: 'A new Pod starts during the outage and has no rules. The SDK returns the default value in code.',
        active: ['svc', 'def', 'e4'],
        failed: ['e2'],
      },
    ],
  },
  {
    id: 'd27-6-bucketing',
    title: 'Stable hash bucketing against random per request',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'u1', kind: 'client', label: 'user 42', col: 0, row: 0 },
      { id: 'h', kind: 'process', label: 'hash', sub: 'flag:42 → 17', col: 1, row: 0 },
      { id: 'r1', kind: 'note', label: '17 ≥ 10', sub: 'old path, always', col: 2, row: 0 },
      { id: 'u2', kind: 'client', label: 'user 42', col: 0, row: 1 },
      { id: 'rnd', kind: 'process', label: 'Math.random()', sub: 'per request', col: 1, row: 1 },
      { id: 'r2', kind: 'note', label: 'old, new, old', sub: 'both paths', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'u1', to: 'h', kind: 'sync' },
      { id: 'e2', from: 'h', to: 'r1', kind: 'sync', label: '10% rollout' },
      { id: 'e3', from: 'u2', to: 'rnd', kind: 'sync' },
      { id: 'e4', from: 'rnd', to: 'r2', kind: 'sync', label: '10% rollout' },
    ],
    failures: ['r2'],
    steps: [
      {
        caption: 'The SDK hashes the flag name and the user ID into a bucket from 0 to 99. User 42 gets bucket 17.',
        active: ['u1', 'h', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'At a 10% rollout, bucket 17 is outside, so user 42 gets the old path on every request and every instance.',
        active: ['h', 'r1', 'e2'],
      },
      {
        caption: 'A random number per request puts the same user on both paths. Both paths write data for one cart.',
        active: ['u2', 'rnd', 'r2', 'e3', 'e4'],
        failed: ['r2'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd27-6-config-rollout',
    title: 'Staged config rollout per region',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'val', kind: 'process', label: 'validator', sub: 'JSON Schema', col: 0, row: 0 },
      { id: 'a10', kind: 'service', label: 'us-east-1', sub: '20% of targets', col: 1, row: 0 },
      { id: 'bake', kind: 'note', label: 'bake + alarms', sub: '429, 5xx ratio', col: 2, row: 0 },
      { id: 'a100', kind: 'service', label: 'us-east-1', sub: '100%', col: 3, row: 0 },
      { id: 'b', kind: 'service', label: 'eu-west-1', sub: 'next deployment', col: 3, row: 1 },
      { id: 'all', kind: 'process', label: 'AllAtOnce', sub: 'for_each regions', col: 0, row: 1 },
      { id: 'every', kind: 'service', label: 'every region', sub: 'in 45 seconds', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'val', to: 'a10', kind: 'sync', label: 'valid' },
      { id: 'e2', from: 'a10', to: 'bake', kind: 'sync' },
      { id: 'e3', from: 'bake', to: 'a100', kind: 'sync', label: 'no alarm' },
      { id: 'e4', from: 'a100', to: 'b', kind: 'sync', label: 'after bake' },
      { id: 'e5', from: 'all', to: 'every', kind: 'sync', label: 'bad value' },
    ],
    failures: ['e5'],
    steps: [
      {
        caption: 'The validator checks the new value against a schema before any target gets it. `per_tenant_rps = 0` fails `minimum: 1`.',
        active: ['val', 'a10', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A linear strategy gives 20% of the targets in one region the new value, then more every few minutes.',
        active: ['a10', 'bake', 'e2'],
      },
      {
        caption: 'CloudWatch alarms watch the rollout and the bake. An alarm rolls the region back to the previous version.',
        active: ['bake', 'a100', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'AppConfig is regional. The next region starts its own deployment only after the first region bakes.',
        active: ['a100', 'b', 'e4'],
        packet: 'e4',
      },
      {
        caption: '`AppConfig.AllAtOnce` in a `for_each` over all regions sends a bad value everywhere in less than a minute.',
        active: ['all', 'every', 'e5'],
        failed: ['e5', 'every'],
        packet: 'e5',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.6',
  title: 'Feature flags and config changes',
  minutes: 24,
  objectives: [
    'Find flag defects and a configuration change that skips the staged rollout.',
    'Predict the behavior of a service when the flag service is unreachable at start and at run time.',
    'Specify a flag with its type, owner, default value, bucketing key, and removal date.',
  ],
  pretest: [
    {
      id: '27.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service evaluates flags locally with a streaming SDK. The flag service becomes unreachable for 20 minutes. The Pods keep running. Which flag values do they use?',
      options: [
        {
          id: 'a',
          text: 'The last rules they received before the outage.',
          correct: true,
          why: 'The SDK keeps the last-known-good rules in memory. Behavior stays the same until the stream comes back.',
        },
        {
          id: 'b',
          text: 'The default values in code.',
          correct: false,
          why: 'Defaults apply only when the SDK has no rules at all, such as at a cold start during the outage.',
        },
        {
          id: 'c',
          text: 'None: every flag evaluation fails, and requests return 500.',
          correct: false,
          why: 'Local evaluation needs no remote call per request. A flag outage must not become a service outage.',
        },
      ],
      explanation:
        'Local evaluation with last-known-good rules makes the flag service a soft dependency. Cold starts are the exception, so defaults must be safe.',
    },
    {
      id: '27.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent deploys a change to a rate-limit config in AWS AppConfig with the strategy `AppConfig.AllAtOnce`. The AppConfig agent on each host polls every 45 seconds. How long until every host uses the new value?',
      options: [
        {
          id: 'a',
          text: 'Within about 45 seconds, on every host.',
          correct: true,
          why: 'All targets get the new version at once. Each host picks it up at its next poll, so all hosts change within one poll interval.',
        },
        {
          id: 'b',
          text: 'Hours, because config follows the same waves as code.',
          correct: false,
          why: 'Config has its own deployment path. The code waves do not apply to it unless the strategy and the pipeline make them apply.',
        },
        {
          id: 'c',
          text: 'Only after the next code deploy restarts the Pods.',
          correct: false,
          why: 'Dynamic config exists to change behavior with no restart. The new value is live at the next poll.',
        },
      ],
      explanation:
        'A config change can reach every instance faster than any code release. Give it a staged rollout, a validator, and alarms.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent changes `rate-limits.json` in AWS AppConfig to add a new tenant tier. The deployment uses `AppConfig.AllAtOnce` in all 3 regions through a Terraform `for_each`.',
    },
    {
      kind: 'p',
      text: 'The new value sets `per_tenant_rps = 0` for the default tier by mistake. In 45 seconds, every instance in every region rejects 92% of requests with 429.',
    },
    {
      kind: 'p',
      text: 'The code release in the same week went through 10 waves and 8 hours of bake. The config change reached all users in under a minute.',
    },
  ],
  segments: [
    {
      id: '27.6.s1',
      heading: 'Flag types and their life',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:feature-flag|feature flag}} changes behavior with no deploy. The type of the flag sets its lifetime, its default, and who may change it.',
        },
        {
          kind: 'table',
          head: ['Type', 'Lifetime', 'Safe default', 'Who changes it', 'Removal rule'],
          rows: [
            ['{{term:release-flag|Release flag}}', 'Weeks', 'Off: old path', 'Release owner', 'Remove 30 days after 100%'],
            ['{{term:operational-flag|Operational flag (kill switch)}}', 'Permanent', 'The protected state', 'On-call engineer', 'Kept; tested each quarter'],
            ['{{term:experiment-flag|Experiment flag}}', 'Days to weeks', 'Control group', 'Experiment owner', 'Remove when the test ends'],
            ['{{term:permission-flag|Permission flag}}', 'Months or more', 'Off for the tenant', 'Product or billing', 'Moves to the entitlement model'],
          ],
        },
        {
          kind: 'p',
          text: 'Each flag has a {{term:flag-removal-date|named owner and a removal date}}. Old flags become {{term:flag-debt|flag debt}}. In 2012, Knight Capital reused an old flag name. One of eight servers still had the old code behind it, and the firm lost about $440 million in 45 minutes.',
        },
      ],
    },
    {
      id: '27.6.s2',
      heading: 'Evaluation and failure',
      blocks: [
        {
          kind: 'p',
          text: 'Use {{term:local-evaluation|local evaluation}}. A remote call per request adds latency and makes the flag service a hard dependency of every request.',
        },
        { kind: 'diagram', diagramId: 'd27-6-flag-eval', caption: 'Step through normal evaluation, an outage, and a cold start.' },
        {
          kind: 'p',
          text: 'When the flag service is unreachable, the SDK uses the {{term:last-known-good-rules|last-known-good rules}}. At a cold start with no rules, it returns the {{term:flag-default|flag default}} in code. So the default must be the safe value: off for a new path.',
        },
        {
          kind: 'ask',
          question: 'A new Pod starts during a flag service outage. Its code default for `new-pricing-engine` is `true`. What happens?',
          answer:
            'The new Pod sends all its tenants to the new engine, while old Pods still follow the rules at 10%. The rollout share jumps with no decision. If the new engine is broken, only new Pods fail, which is hard to diagnose.',
        },
      ],
    },
    {
      id: '27.6.s3',
      heading: 'Bucketing and overrides',
      blocks: [
        {
          kind: 'p',
          text: 'A percentage rollout hashes a {{term:bucketing-key|bucketing key}}, such as the user or tenant ID, with the flag name into 0 to 99. The same user then gets the same path on every request and every instance.',
        },
        { kind: 'diagram', diagramId: 'd27-6-bucketing', caption: 'Step through hash bucketing and random selection per request.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A request header that sets a {{term:flag-override|flag override}} is untrusted input (05.4). In production, it lets any client turn on internal paths, such as an admin refund flow. Accept overrides only in non-production environments.',
        },
      ],
    },
    {
      id: '27.6.s4',
      heading: 'Config is a change, so it gets a rollout',
      blocks: [
        {
          kind: 'p',
          text: 'A config or flag change can break production faster than code, because it reaches every instance in seconds. The CrowdStrike content update of 19 July 2024 went to all hosts at once and crashed about 8.5 million Windows machines.',
        },
        { kind: 'diagram', diagramId: 'd27-6-config-rollout', caption: 'Step through a staged config rollout and the all-at-once path.' },
        {
          kind: 'list',
          items: [
            'A staged {{term:config-deployment-strategy|config deployment strategy}}, such as `AppConfig.Linear20PercentEvery6Minutes` or `AppConfig.Canary10Percent20Minutes`.',
            'A {{term:config-validator|config validator}} that rejects bad values, such as a rate of 0.',
            '{{term:alarm-rollback|Alarm rollback}} on error and 429 ratios during the rollout and the bake.',
            'One region per wave. AppConfig is regional, so a global change needs one deployment per region.',
            'A change event for each flag and config change next to the deploy events (25.8).',
          ],
        },
        {
          kind: 'p',
          text: 'Teams that use a flag vendor can keep code vendor-neutral with {{term:openfeature|OpenFeature}}. The same rules apply: staged changes, an audit log, and change events.',
        },
        {
          kind: 'ask',
          question: 'Why is a validator not enough on its own?',
          answer:
            'A validator rejects only the bad values that someone predicted, such as 0. A value that is valid but wrong, such as a limit 10 times too low, passes it. Staged waves with alarms catch the effect of a wrong value on real traffic.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the definition and the rollout of a flag',
    problem: [
      {
        kind: 'p',
        text: 'The pricing team adds `new-pricing-engine`. A tenant must see one price for one cart. Write the flag definition and its rollout.',
      },
    ],
    steps: [
      {
        text: 'Type: release flag. Owner: pricing team lead. Removal date: 30 days after the flag reaches 100%.',
        fade: 0,
      },
      {
        text: 'Default in code: `false`. A cold start with no flag service then uses the old engine.',
        fade: 1,
      },
      {
        text: 'Bucketing key: `tenantId`, hashed with the flag name. One tenant sees one engine and one price.',
        fade: 1,
      },
      {
        text: 'Override: only in non-production environments. Production ignores any override header.',
        fade: 0,
      },
      {
        text: 'Rollout: 1%, 10%, 50%, 100% per region, with a bake and an abort on checkout errors at each step.',
        fade: 2,
      },
      {
        text: 'Kill-switch use: turning the flag off returns all tenants to the old engine in under 1 minute. The old engine stays deployed until the removal date.',
        fade: 0,
      },
    ],
    result:
      'The flag has a type, an owner, a safe default, a stable key, no production override, a staged rollout, and a removal date. Each item is a line a reviewer can check.',
  },
  failureModes: [
    {
      title: 'Unsafe default at cold start',
      symptom: 'During a flag service outage, only new Pods send traffic to the new path, and only they show errors.',
      signals:
        'New Pods log `flag client not ready, using default value for new-pricing-engine`. The error ratio is high on Pods younger than the outage and normal on old Pods.',
      fix: 'Set the safe default in code. Let new Pods wait a short time for the rules before they report Ready.',
    },
    {
      title: 'Global config push',
      symptom: '429 or 5xx responses rise in all regions within one minute.',
      signals:
        'The AppConfig deployment history shows `AppConfig.AllAtOnce` in each region within seconds of each other. The deploy events show no code deploy.',
      fix: 'Roll back the config deployment first. Then add a validator, a staged strategy per region, and alarm rollback.',
    },
    {
      title: 'Mixed paths for one user',
      symptom: 'Support tickets report two prices for one cart.',
      signals:
        'Logs show the same `user_id` with `pricing_engine=old` and `pricing_engine=new` in one minute, on the same instance.',
      fix: 'Hash a stable key with the flag name. Never select a path with a random number per request.',
    },
  ],
  drill: {
    id: '27.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the flag client for `checkout-api` and the AppConfig Terraform for the rate limits. Mark each line that gives users inconsistent behavior, lets a client control a flag, or sends a config change everywhere at once.',
    artifact: {
      title: 'src/flags/client.ts and infra/appconfig.tf',
      language: 'ts',
      lines: [
        '// src/flags/client.ts (agent): local evaluation with streamed rules',
        "import { FlagStream } from './stream';",
        "import type { Request } from 'express';",
        '',
        'type Rule = { enabled: boolean; percent: number; tenants?: string[] };',
        'const MAX_STALE_MS = 24 * 60 * 60 * 1000; // keep last-known-good rules up to 24 h',
        'let rules: Record<string, Rule> = {};',
        'let rulesAt = 0;',
        '',
        'FlagStream.subscribe((next) => { rules = next; rulesAt = Date.now(); });',
        '',
        'export function isEnabled(flag: string, req: Request, fallback: boolean): boolean {',
        "  const override = req.header('x-flag-override'); // e.g. admin-refund-v2=on, used by QA",
        '  if (override?.startsWith(`${flag}=`)) return override.endsWith(\'=on\');',
        '  const rule = rules[flag];',
        '  if (!rule || Date.now() - rulesAt > MAX_STALE_MS) return fallback;',
        '  if (!rule.enabled) return false;',
        '  if (rule.tenants?.includes(req.auth.tenantId)) return true;',
        '  return Math.random() < rule.percent / 100;',
        '}',
        '',
        '// --- infra/appconfig.tf ---',
        'locals { regions = toset(["us-east-1", "eu-west-1", "ap-southeast-2"]) }',
        '',
        'resource "aws_appconfig_deployment" "rate_limits" {',
        '  for_each                 = local.regions',
        '  region                   = each.key # AWS provider 6.x per-resource region',
        '  application_id           = aws_appconfig_application.checkout[each.key].id',
        '  environment_id           = aws_appconfig_environment.prod[each.key].environment_id',
        '  configuration_profile_id = aws_appconfig_configuration_profile.rate_limits[each.key].configuration_profile_id',
        '  configuration_version    = aws_appconfig_hosted_configuration_version.rate_limits[each.key].version_number',
        '  deployment_strategy_id   = "AppConfig.AllAtOnce"',
        '  description              = "rate-limits from PR #911"',
        '}',
        '',
        'resource "aws_appconfig_configuration_profile" "rate_limits" {',
        '  for_each       = local.regions',
        '  region         = each.key',
        '  application_id = aws_appconfig_application.checkout[each.key].id',
        '  name           = "rate-limits"',
        '  location_uri   = "hosted"',
        '  # validators: none yet',
        '}',
      ],
    },
    defects: [
      {
        lines: [19],
        title: 'The percentage rollout uses a random number per request',
        why: 'The same user lands on both paths across requests and instances. Both paths write data, so one cart can get two prices or two refund flows.',
        fix: 'Hash a stable key with the flag name, such as `hash(flag + tenantId) % 100 < percent`.',
      },
      {
        lines: [13, 14],
        title: 'Any client can override any flag with a request header, in every environment',
        why: 'The header is untrusted input. In production, anyone can send `x-flag-override: admin-refund-v2=on` and reach an internal refund flow.',
        fix: 'Read overrides only when the environment is not production, and only from an authenticated test identity. Log every override.',
      },
      {
        lines: [26, 32, 42],
        title: 'The config deploys all at once to all regions, with no validator',
        why: 'One `for_each` with `AllAtOnce` applies the change to every target in every region in the same apply. Nothing rejects a value such as `per_tenant_rps = 0`, and no alarm rolls it back.',
        fix: 'Add a JSON Schema validator and a linear strategy with alarm monitors. Deploy one region per pipeline stage, and start the next region after the bake.',
      },
    ],
    decoys: [
      {
        lines: [6, 16],
        why: 'Keeping last-known-good rules for up to 24 hours is correct. Stale rules are safer than defaults or failed requests, and the kill switch still works through the last rules.',
      },
    ],
    explanation:
      'The client makes flag decisions inconsistent and lets callers make them. The Terraform removes every staged control from a config change. The 24-hour stale limit is a deliberate resilience choice, not a defect.',
  },
  retrieval: [
    {
      id: '27.6.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. At 14:02 UTC, the 429 ratio of `checkout-api` rises in all three regions. Decide the cause and the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: '429 responses as % of requests, checkout-api',
                unit: '%',
                x: ['14:00', '14:01', '14:02', '14:03', '14:04', '14:05'],
                series: [
                  { label: 'us-east-1', points: [0.1, 0.1, 91, 92, 92, 92] },
                  { label: 'eu-west-1', points: [0.1, 0.2, 88, 92, 92, 91] },
                  { label: 'ap-southeast-2', points: [0.1, 0.1, 90, 92, 92, 92] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Change events, 13:30 to 14:05 UTC',
                language: 'log',
                lines: [
                  '13:41:07Z deploy  payments-worker v3.8.2 wave 4/10 eu-west-1-az2 started',
                  '14:01:12Z appconfig us-east-1 app=checkout env=prod profile=rate-limits version=17 strategy=AppConfig.AllAtOnce state=DEPLOYING',
                  '14:01:12Z appconfig eu-west-1 app=checkout env=prod profile=rate-limits version=17 strategy=AppConfig.AllAtOnce state=DEPLOYING',
                  '14:01:13Z appconfig ap-southeast-2 app=checkout env=prod profile=rate-limits version=17 strategy=AppConfig.AllAtOnce state=DEPLOYING',
                ],
              },
            },
          ],
          prompt: 'What is the most probable cause?',
          options: [
            {
              id: 'a',
              text: 'Rate-limit config version 17, deployed all at once to every region at 14:01.',
              correct: true,
              why: 'All regions changed within one poll interval of the three deployments. Only a global change explains a step in every region at once.',
            },
            {
              id: 'b',
              text: 'The `payments-worker` code wave that started at 13:41.',
              correct: false,
              why: 'That wave touched one zone of one region, 20 minutes earlier. It cannot explain a step in all three regions at 14:02.',
            },
            {
              id: 'c',
              text: 'A traffic spike that hits the normal rate limits.',
              correct: false,
              why: 'A spike would show in the request rate and grow over minutes. A jump from 0.1% to 91% in one minute in every region is a limit change.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'rate-limits.json, version 17 (excerpt)',
                language: 'json',
                lines: [
                  '"tiers": {',
                  '  "default":    { "per_tenant_rps": 0 },',
                  '  "enterprise": { "per_tenant_rps": 500 }',
                  '}',
                ],
              },
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Stop the AppConfig deployment in each region, so the hosts return to version 16 of the limits.',
              correct: true,
              why: '`AllAtOnce` bakes for 10 minutes, so the deployments are not complete. A stop now sets them to `ROLLED_BACK`, and hosts get version 16 at the next poll. After the bake, a revert (`AllowRevert`, within 72 hours) does the same.',
            },
            {
              id: 'b',
              text: 'Restart all `checkout-api` Pods so that they reload the rate limits.',
              correct: false,
              why: 'New Pods read the same version 17 from AppConfig. The restart drops in-flight requests and adds cold starts, and the 429s continue.',
            },
            {
              id: 'c',
              text: 'Scale out `checkout-api` to absorb the load.',
              correct: false,
              why: 'The service rejects requests by its own config, not from lack of capacity. More Pods reject the same requests.',
            },
            {
              id: 'd',
              text: 'Fix the JSON in a pull request and wait for the normal 8-hour release.',
              correct: false,
              why: 'The fix is correct later, but users fail for hours. Roll back first, then fix forward through a staged path.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The 429 ratio returns to 0.1% at 14:09. You write the action items.',
            },
          ],
          prompt: 'Which action item prevents a repeat with the strongest mechanism?',
          options: [
            {
              id: 'a',
              text: 'A JSON Schema validator with `minimum: 1`, a linear strategy with 429 alarm rollback, and one region per pipeline stage.',
              correct: true,
              why: 'The validator rejects this value. The staged strategy and alarms catch a valid but wrong value in one region before the others get it.',
            },
            {
              id: 'b',
              text: 'Ask reviewers to read config changes more carefully.',
              correct: false,
              why: 'A request for more care is not a mechanism. The next tired reviewer misses the next bad value.',
            },
            {
              id: 'c',
              text: 'Forbid config changes and ship all limits in code.',
              correct: false,
              why: 'This removes the fast path for an incident, such as raising a limit. Make config safe instead of removing it.',
            },
          ],
        },
      ],
      debrief: [
        'The change events found the cause: three config deployments seconds apart, and no global code deploy.',
        'The first action was the config rollback. A restart reloads the same bad value.',
        'The action item gives config the same controls as code: a validator, waves, and alarm rollback.',
      ],
      explanation:
        'When every region fails at once, look for a global change. Config and flag changes must appear in the same change-event stream as deploys.',
    },
    {
      id: '27.6.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the flag definition for `refund-v2`, a new refund flow in `orders-api`. Refunds must stay consistent per order. State the type, owner, default, bucketing key, override rule, rollout, and removal date.',
      modelAnswer: [
        'Type: release flag. Owner: payments team lead.',
        'Default in code: `false`, so a cold start with no rules uses the current refund flow.',
        'Bucketing key: `orderId` hashed with the flag name, so all refund steps of one order use one flow.',
        'Overrides: test environments only, from an authenticated test identity. Production ignores override headers.',
        'Rollout: 1%, 10%, 50%, 100% per region. Abort when refund errors on the new flow are above the old flow by 0.5 points.',
        'Removal: 30 days after 100%, the flag and the old flow leave the code in one pull request.',
      ],
      rubric: [
        { id: 'r1', text: 'Type and a named owner.' },
        { id: 'r2', text: 'A safe default in code, with the reason.' },
        { id: 'r3', text: 'A stable bucketing key that keeps one order on one flow.' },
        { id: 'r4', text: 'No override in production.' },
        { id: 'r5', text: 'A staged rollout with an abort signal.' },
        { id: 'r6', text: 'A removal date or rule.' },
      ],
      passCount: 4,
      explanation:
        'Each line of a flag definition answers a failure: a cold start, mixed paths, an abuse of overrides, a bad rollout, or flag debt.',
    },
    {
      id: '27.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The flag service is down. The autoscaler adds 6 new `checkout-api` Pods. The code default of `new-pricing-engine` is `true`, and the live rules say 10%. What do users see?',
      options: [
        {
          id: 'a',
          text: 'Requests on the 6 new Pods all use the new engine. Requests on old Pods use it for 10% of tenants.',
          correct: true,
          why: 'New Pods have no rules and fall back to the code default. Old Pods keep the last-known-good rules.',
        },
        {
          id: 'b',
          text: 'All Pods use 10%, because the rules are shared.',
          correct: false,
          why: 'Rules live in each process. A new process never received them.',
        },
        {
          id: 'c',
          text: 'The new Pods fail to start until the flag service returns.',
          correct: false,
          why: 'Most SDKs start with defaults after a short timeout. A Pod that waits for ever would turn a flag outage into a capacity outage.',
        },
      ],
      explanation:
        'Defaults decide behavior exactly when you have the least visibility. Make the default the old, safe path.',
    },
    {
      id: '27.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A flag client selects the new pricing path with `Math.random() < 0.1` on each request. A user loads a cart three times and then checks out. What can happen?',
      options: [
        {
          id: 'a',
          text: 'The user sees different prices across the requests, and the checkout can charge a price that the cart did not show.',
          correct: true,
          why: 'Each request draws a new number, so about 10% of the requests take the new path. One user moves between both paths in one session.',
        },
        {
          id: 'b',
          text: 'Nothing: over many users, 10% get the new path.',
          correct: false,
          why: 'The share is right on average, but per user it is wrong. Consistency per user or per tenant is the requirement.',
        },
        {
          id: 'c',
          text: 'The user always gets the old path, because 90% is more likely.',
          correct: false,
          why: 'Each request is an independent draw. Over four requests, about one third of users get the new path at least once.',
        },
      ],
      explanation:
        'Bucket by a stable key. The share then holds both overall and per user.',
    },
    {
      id: '27.6.r5',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent rewrote the AppConfig Terraform for the rate limits. The pipeline applies this stack once per region, in order, after the bake of the previous region. Mark the lines that need a change, or approve.',
      artifact: {
        title: 'infra/appconfig/main.tf (applied per region by the pipeline)',
        language: 'hcl',
        lines: [
          'resource "aws_appconfig_deployment_strategy" "linear" {',
          '  name                           = "linear-20pct-6min"',
          '  deployment_duration_in_minutes = 30',
          '  growth_type                    = "LINEAR"',
          '  growth_factor                  = 20',
          '  final_bake_time_in_minutes     = 30',
          '  replicate_to                   = "NONE"',
          '}',
          '',
          'resource "aws_appconfig_configuration_profile" "rate_limits" {',
          '  application_id = aws_appconfig_application.checkout.id',
          '  name           = "rate-limits"',
          '  location_uri   = "hosted"',
          '  validator {',
          '    type    = "JSON_SCHEMA"',
          '    content = file("${path.module}/schemas/rate-limits.schema.json") # per_tenant_rps: minimum 1',
          '  }',
          '}',
          '',
          'resource "aws_appconfig_environment" "prod" {',
          '  application_id = aws_appconfig_application.checkout.id',
          '  name           = "prod"',
          '  monitor {',
          '    alarm_arn      = aws_cloudwatch_metric_alarm.checkout_429_ratio.arn',
          '    alarm_role_arn = aws_iam_role.appconfig_monitor.arn',
          '  }',
          '}',
          '',
          'resource "aws_appconfig_deployment" "rate_limits" {',
          '  application_id           = aws_appconfig_application.checkout.id',
          '  environment_id           = aws_appconfig_environment.prod.environment_id',
          '  configuration_profile_id = aws_appconfig_configuration_profile.rate_limits.configuration_profile_id',
          '  configuration_version    = aws_appconfig_hosted_configuration_version.rate_limits.version_number',
          '  deployment_strategy_id   = aws_appconfig_deployment_strategy.linear.id',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. The strategy adds 20% of targets every 6 minutes and bakes 30 minutes. The validator rejects a rate of 0, and the 429 alarm rolls a region back. Line 7 `replicate_to = "NONE"` is correct: no SSM copy is needed. Line 25 gives AppConfig a role to read the alarm state. The pipeline, not a `for_each`, orders the regions.',
    },
  ],
  checklist: [
    'Each flag has a type, an owner, a safe default in code, and a removal date.',
    'The SDK evaluates locally and uses last-known-good rules when the flag service is down.',
    'Bucketing uses a stable key, and every flag override is off in production.',
    'A config change goes through staged waves, a validator, and alarm rollback, one region at a time.',
    'Flag and config changes appear as change events next to the deploy events.',
  ],
  glossary: [
    'feature-flag',
    'release-flag',
    'operational-flag',
    'experiment-flag',
    'permission-flag',
    'flag-removal-date',
    'flag-debt',
    'local-evaluation',
    'last-known-good-rules',
    'flag-default',
    'bucketing-key',
    'flag-override',
    'config-deployment-strategy',
    'config-validator',
    'alarm-rollback',
    'openfeature',
  ],
};
