import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'progressive-rollout',
    term: 'Progressive rollout',
    definition:
      'A release that reaches the fleet in ordered waves, from a small failure domain to larger ones. Each wave has a bake and an abort check.',
    aws: 'Deployment waves (AWS Builders Library), CodeDeploy, AppConfig strategies',
    gcp: 'Cloud Deploy multi-target pipelines',
    azure: 'Safe deployment practices (ring deploys)',
  },
  {
    id: 'rollout-wave',
    term: 'Wave',
    definition:
      'One step of a progressive rollout. It changes exactly one failure domain, such as one instance, one zone, or one region, and then bakes.',
  },
  {
    id: 'one-box',
    term: 'One box',
    definition:
      'The first wave of a rollout: one instance or one Pod in one zone that takes real traffic. A bad release then hurts a very small share of users.',
  },
  {
    id: 'zonal-deploy',
    term: 'Zonal deploy',
    definition:
      'A deploy whose unit is one zone. In Kubernetes it needs one Deployment or node pool per zone, or a tool that targets one zone at a time.',
  },
  {
    id: 'bake-time',
    term: 'Bake time',
    definition:
      'The wait after a wave before the next wave starts. It must cover the slowest known failure and a traffic peak, and it needs a minimum request count.',
  },
  {
    id: 'deploy-window',
    term: 'Deploy window',
    definition:
      'The hours in which new waves may start, usually when the owning team is at work. A wave that would start outside the window waits for the next one.',
  },
  {
    id: 'per-domain-abort-check',
    term: 'Per-domain abort check',
    definition:
      'An abort check that compares the domain of the current wave with domains that do not have the release yet. A global average hides one bad zone.',
  },
  {
    id: 'release-freeze',
    term: 'Release freeze',
    definition:
      'A period in which no new wave starts, for example during an open incident, a peak sales event, or when the error-budget policy stops releases.',
  },
  {
    id: 'rollout-spec',
    term: 'Rollout spec',
    definition:
      'The document that defines a release process. It states the waves, user shares, bake times, abort checks, rollback scope, approvals, freeze rules, and the emergency path.',
  },
  {
    id: 'emergency-path',
    term: 'Emergency path',
    definition:
      'A faster release path for an urgent fix. It uses fewer or shorter waves but keeps the wave order, the abort checks, and a named approver.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-5-waves',
    title: 'Ten waves across three regions',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'a1', kind: 'service', label: 'A-z1', sub: 'waves 1 and 2', col: 0, row: 0 },
      { id: 'a2', kind: 'service', label: 'A-z2', sub: 'wave 3', col: 0, row: 1 },
      { id: 'a3', kind: 'service', label: 'A-z3', sub: 'wave 4', col: 0, row: 2 },
      { id: 'b1', kind: 'service', label: 'B-z1', sub: 'wave 5', col: 1, row: 0 },
      { id: 'b2', kind: 'service', label: 'B-z2', sub: 'wave 6', col: 1, row: 1 },
      { id: 'b3', kind: 'service', label: 'B-z3', sub: 'wave 7', col: 1, row: 2 },
      { id: 'c1', kind: 'service', label: 'C-z1', sub: 'wave 8', col: 2, row: 0 },
      { id: 'c2', kind: 'service', label: 'C-z2', sub: 'wave 9', col: 2, row: 1 },
      { id: 'c3', kind: 'service', label: 'C-z3', sub: 'wave 10', col: 2, row: 2 },
    ],
    edges: [],
    groups: [
      { id: 'ga', label: 'region A', col: 0, row: 0, w: 1, h: 3 },
      { id: 'gb', label: 'region B', col: 1, row: 0, w: 1, h: 3 },
      { id: 'gc', label: 'region C', col: 2, row: 0, w: 1, h: 3 },
    ],
    steps: [
      { caption: 'Wave 1 is one box: one Pod in zone A-z1 takes real traffic.', active: ['a1'] },
      { caption: 'Wave 2 is the rest of zone A-z1. The other zones carry the load if A-z1 fails.', active: ['a1', 'ga'] },
      { caption: 'Waves 3 and 4 take the other zones of region A, one at a time.', active: ['a2', 'a3', 'ga'] },
      { caption: 'Waves 5 to 7 take region B, zone by zone.', active: ['b1', 'b2', 'b3', 'gb'] },
      { caption: 'Waves 8 to 10 take region C, zone by zone. No wave ever changes two zones at once.', active: ['c1', 'c2', 'c3', 'gc'] },
    ],
  },
  {
    id: 'd27-5-wave-abort',
    title: 'Abort check after each wave',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'wn', kind: 'process', label: 'wave n', sub: 'A-z2', col: 0, row: 0 },
      { id: 'chk', kind: 'note', label: 'zone vs others', sub: 'errors, p99, mem', col: 1, row: 0 },
      { id: 'wn1', kind: 'process', label: 'wave n+1', sub: 'A-z3', col: 2, row: 0 },
      { id: 'rb', kind: 'service', label: 'roll back', sub: 'wave n domain', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'wn', to: 'chk', kind: 'sync', label: 'bake' },
      { id: 'e2', from: 'chk', to: 'wn1', kind: 'sync', label: 'pass' },
      { id: 'e3', from: 'chk', to: 'rb', kind: 'sync', label: 'abort' },
    ],
    steps: [
      {
        caption: 'Wave n deploys to zone A-z2, then bakes for the set time and request count.',
        active: ['wn', 'chk', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The check compares A-z2 with the zones that still run the old version: error ratio, p99, memory growth, and restarts.',
        active: ['chk'],
      },
      {
        caption: 'If A-z2 is within the margins, wave n+1 starts.',
        active: ['chk', 'wn1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'If not, no new wave starts, and the pipeline rolls back the A-z2 domain at once.',
        active: ['chk', 'rb', 'e3'],
        failed: ['wn1'],
        packet: 'e3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.5',
  title: 'Progressive rollout across zones and regions',
  minutes: 25,
  objectives: [
    'Write a rollout spec across zones and regions with bake times and abort checks, and find a plan that deploys to all zones at once.',
    'Estimate the total rollout duration of a wave plan, and check that each wave sees a traffic peak.',
    'Label the blast radius of each wave as a share of users.',
  ],
  pretest: [
    {
      id: '27.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'One Kubernetes Deployment runs 30 Pods spread over 3 zones. A rolling update starts with `maxSurge: 25%`. Which zones get new Pods in the first minutes?',
      options: [
        {
          id: 'a',
          text: 'All three zones. The rolling update picks Pods with no zone order.',
          correct: true,
          why: 'The Deployment controller replaces Pods by count, not by zone. The scheduler spreads the new Pods by the topology rules, so every zone gets them early.',
        },
        {
          id: 'b',
          text: 'Only the first zone, until it is complete.',
          correct: false,
          why: 'A Deployment has no zone order. A zonal wave needs one Deployment per zone or a tool that targets one zone.',
        },
        {
          id: 'c',
          text: 'Only the zone with the most free capacity.',
          correct: false,
          why: 'Free capacity affects where the scheduler places a Pod, but the spread rules still put new Pods in all zones.',
        },
      ],
      explanation:
        'The deploy unit must match the failure domain. One Deployment across three zones is one wave for all zones.',
    },
    {
      id: '27.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service runs in 9 zones with equal traffic. One zone has the new release and a 6% error ratio. The other 8 zones have 0.3%. The abort check reads the global error ratio with a 1% threshold. What happens?',
      options: [
        {
          id: 'a',
          text: 'The global ratio is about 0.9%, so the rollout continues.',
          correct: true,
          why: '(6% + 8 × 0.3%) / 9 ≈ 0.93%. One bad zone of nine stays under the global threshold.',
        },
        {
          id: 'b',
          text: 'The rollout aborts, because 6% is above 1%.',
          correct: false,
          why: 'The check reads only the global value. It never sees the 6% of the one zone.',
        },
        {
          id: 'c',
          text: 'The rollout pauses for a person to decide.',
          correct: false,
          why: 'Nothing in the check is near its limit, so nothing pauses. The rollout continues to the next wave.',
        },
      ],
      explanation:
        'Compare the wave domain with domains that do not have the release. A global average hides one bad zone.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`orders-api` runs in 3 regions with 3 zones each. The pipeline deploys all regions in parallel with a GitHub Actions `matrix` and `fail-fast: false`. Each region applies one Deployment that spans its 3 zones.',
    },
    {
      kind: 'p',
      text: 'A release has a memory leak that shows after about 90 minutes at peak load. The abort check reads the global error ratio, and it passes for 60 minutes.',
    },
    {
      kind: 'p',
      text: 'At 75 minutes, Pods in all 9 zones start `OOMKilled` restarts at the same time. The error budget for the month is gone in 40 minutes.',
    },
  ],
  segments: [
    {
      id: '27.5.s1',
      heading: 'Waves follow failure domains',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:progressive-rollout|progressive rollout}} deploys in {{term:rollout-wave|waves}} that match the isolation units of the system (26.8). Start with a {{term:one-box|one box}} wave, then one zone, then the other zones of that region one at a time, then the next region.',
        },
        { kind: 'diagram', diagramId: 'd27-5-waves', caption: 'Step through the ten waves of the orders-api plan.' },
        {
          kind: 'p',
          text: 'A bad release then hurts one {{term:failure-domain|failure domain}}. The other zones carry the load, if they have {{term:zone-headroom|zone headroom}}. The {{term:blast-radius|blast radius}} of a wave is the share of users that its domain serves.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'One Kubernetes Deployment that spans 3 zones replaces Pods in all zones at the same time. A {{term:zonal-deploy|zonal deploy}} needs one Deployment or node pool per zone, or a rollout tool that targets one zone.',
        },
      ],
    },
    {
      id: '27.5.s2',
      heading: 'Bake time',
      blocks: [
        {
          kind: 'p',
          text: 'After each wave, wait before the next one. The {{term:bake-time|bake time}} must cover the slowest known failure. Examples are a leak that needs 90 minutes of load, a daily job, and a 1-hour cache expiry. A bake also needs a minimum request count (27.4).',
        },
        {
          kind: 'metric',
          chart: {
            title: 'orders-api requests/s, region A, one day (UTC)',
            unit: 'requests/s',
            x: ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'],
            series: [
              { label: 'requests/s', points: [900, 600, 500, 700, 1600, 2400, 2600, 2500, 2200, 1900, 1500, 1100] },
              { label: 'bake 08:00–12:00', points: [null, null, null, null, 1600, 2400, 2600, null, null, null, null, null] },
              { label: 'bake 02:00–04:00', points: [null, 600, 500, null, null, null, null, null, null, null, null, null] },
            ],
          },
        },
        {
          kind: 'p',
          text: 'Start the first waves before the daily peak, so the peak happens inside a bake. A bake at night proves little: load-dependent defects stay hidden. Start waves only inside the {{term:deploy-window|deploy window}}, when the owning team is at work.',
        },
        {
          kind: 'ask',
          question: 'The leak shows after 90 minutes at peak load. Why is a 2-hour bake from 02:00 not enough?',
          answer:
            'At 02:00 the load is about a quarter of the peak. The leak grows with request count, so 2 hours at night is like 30 minutes at peak. The bake must include peak traffic for at least the time the failure needs.',
        },
      ],
    },
    {
      id: '27.5.s3',
      heading: 'Abort checks per wave',
      blocks: [
        {
          kind: 'p',
          text: 'Use a {{term:per-domain-abort-check|per-domain abort check}}. Compare the wave domain with the domains that do not have the release yet: zone error ratio, p99, memory growth, and restarts.',
        },
        { kind: 'diagram', diagramId: 'd27-5-wave-abort', caption: 'Step through a pass and an abort after one wave.' },
        {
          kind: 'p',
          text: 'One zone of 9 at 6% errors, with 0.3% in the other zones, gives a global ratio of about 0.9%. On abort, stop new waves at once and roll back the affected domains.',
        },
        {
          kind: 'p',
          text: 'Do not start a wave during an open incident. Do not start one when the error-budget policy freezes releases (26.2). Both are {{term:release-freeze|release freeze}} rules.',
        },
      ],
    },
    {
      id: '27.5.s4',
      heading: 'The rollout spec',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:rollout-spec|rollout spec}} is the contract between the lead and the pipeline (06.1). The pipeline reads it, and a reviewer checks the pipeline against it.',
        },
        {
          kind: 'table',
          head: ['Wave', 'Unit', 'Users %', 'Bake', 'Min requests', 'Abort check', 'Approval'],
          rows: [
            ['1', 'one box in A-z1', '~1.7', '60 min', '20,000', 'Pod vs other A-z1 Pods', 'release owner'],
            ['2–4', 'A-z1, A-z2, A-z3', '16.7 each', '60 min, with peak', '200,000', 'zone vs unchanged zones', 'automatic'],
            ['5–7', 'B zones, one at a time', '10 each', '30 min, with B peak', '100,000', 'zone vs unchanged zones', 'automatic'],
            ['8–10', 'C zones, one at a time', '6.7 each', '30 min, with C peak', '60,000', 'zone vs unchanged zones', 'automatic'],
          ],
        },
        {
          kind: 'list',
          items: [
            'Rollback: the pipeline rolls back every domain that has the release, in reverse wave order.',
            'Freeze: no wave during an open incident, or when the error budget is spent.',
            'The {{term:emergency-path|emergency path}} has fewer waves and shorter bakes. It keeps the order, the abort checks, and a named approver.',
            'Acceptance check: a test release with a planted error must stop at wave 1.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why must the emergency path keep the abort checks?',
          answer:
            'Hotfixes are written fast under stress, so they fail more often than normal releases. A hotfix with no checks can turn one incident into a global one. Shorter bakes are acceptable. No checks are not.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the duration of a 10-wave rollout',
    problem: [
      {
        kind: 'p',
        text: 'Use the wave plan of the spec table. Each wave takes 10 minutes to deploy. Decide if one business day from 09:00 to 17:00 is enough, and check that each region bakes through its peak.',
      },
    ],
    steps: [
      {
        text: 'List the waves: one box in A-z1, then A-z1, A-z2, A-z3, then 3 zones in B, then 3 zones in C. That is 10 waves.',
        fade: 0,
      },
      {
        text: 'Deploy time: 10 waves × 10 min = 100 min.',
        fade: 1,
      },
      {
        text: 'Bake: 60 min for the one box and each zone in A (4 × 60 = 240 min). 30 min for each zone in B and C (6 × 30 = 180 min). Total bake: 420 min.',
        fade: 1,
      },
      {
        text: 'Total: 100 + 420 = 520 min ≈ 8.7 hours.',
        fade: 0,
      },
      {
        text: 'The window from 09:00 to 17:00 is 8 hours. The rollout continues the next day, or the B and C bakes get shorter with evidence.',
        fade: 0,
      },
      {
        text: 'Check the peaks. Region A peaks at about 12:00, inside the A bakes. Region C peaks at 20:00, after the window. So the first C zone starts late in a window and bakes through 20:00.',
        fade: 2,
      },
    ],
    result:
      'The rollout takes about 8.7 hours of work time, so it spans two working days. The first C zone starts near the end of a window and bakes through the 20:00 peak. The next C zone starts the next morning.',
  },
  failureModes: [
    {
      title: 'All zones at once',
      symptom: 'A bad release fails in every zone at the same time. No healthy zone is left to carry the load.',
      signals:
        'Deploy events show the new ReplicaSet in all zones within 2 minutes. Restarts start in all zones together, and `kube_pod_container_status_last_terminated_reason{reason="OOMKilled"}` rises everywhere.',
      fix: 'Use one wave per zone. The deploy unit must match the failure domain.',
    },
    {
      title: 'Global abort check',
      symptom: 'The rollout continues while one zone serves many errors.',
      signals:
        'Zone A-z2 has a 6% error ratio. The global ratio is 0.9%, under the 1% threshold. The pipeline log shows `abort check passed: 0.0093 < 0.01`.',
      fix: 'Use per-domain checks against unchanged domains.',
    },
    {
      title: 'Bake shorter than the failure',
      symptom: 'Each wave passes its bake, and the failure appears in that wave later.',
      signals:
        'Memory per Pod grows in a straight line in each wave. Restarts begin about 90 minutes after each wave, but the bake is 30 minutes.',
      fix: 'Set the bake from known failure times and the traffic peak, not from a fixed number. Add memory growth to the abort checks.',
    },
  ],
  drill: {
    id: '27.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the rollout spec and the workflow that runs it for `orders-api`. Mark each line that lets one release reach all zones at once, hides a bad zone, or lets someone skip the controls.',
    artifact: {
      title: 'docs/rollout-orders-api.md and .github/workflows/rollout.yml',
      language: 'markdown',
      lines: [
        '# Rollout spec: orders-api (agent draft)',
        '',
        '| Wave | Unit | Bake | Abort check |',
        '|---|---|---|---|',
        '| 1–4 | us-east-1: one box, then zones a, b, c | 60 min each, through 12:00 peak | see below |',
        '| 5–7 | eu-west-1: zones a, b, c | 30 min each, through B peak | see below |',
        '| 8–10 | ap-southeast-2: zones a, b, c | 30 min each, through C peak | see below |',
        '',
        'Abort check: sum(rate(http_requests_total{app="orders-api",code=~"5.."}[5m])) / sum(rate(http_requests_total{app="orders-api"}[5m])) < 0.01',
        'Emergency path: run the workflow with skip_checks: true for hotfixes.',
        '',
        '```yaml',
        'on:',
        '  workflow_dispatch:',
        '    inputs:',
        '      digest: { required: true, type: string }',
        '      skip_checks: { required: false, type: boolean, default: false }',
        'jobs:',
        '  deploy:',
        '    strategy:',
        '      fail-fast: false',
        '      matrix:',
        '        region: [us-east-1, eu-west-1, ap-southeast-2]',
        '    runs-on: ubuntu-24.04',
        "    environment: ${{ inputs.skip_checks && 'prod-fast' || 'production' }} # prod-fast: no reviewers",
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - run: ./ci/set-image.sh "${{ matrix.region }}" orders-api "${{ inputs.digest }}" # Deployment orders-api, zones a-c',
        '      - if: ${{ !inputs.skip_checks }}',
        '        run: ./ci/bake-and-check.sh "${{ matrix.region }}" --spec docs/rollout-orders-api.md',
        '```',
      ],
    },
    defects: [
      {
        lines: [21, 23, 28],
        title: 'All regions deploy in parallel, and each region updates one Deployment across all zones',
        why: 'The matrix starts the three regions at the same time, and `fail-fast: false` keeps them going when one fails. Each region then changes all its zones at once, so all 9 zones get the release together.',
        fix: 'Run the waves in sequence with `needs:` or `max-parallel: 1`, and set one Deployment per zone. Each job deploys one zone and bakes before the next.',
      },
      {
        lines: [9],
        title: 'The abort check is a global ratio over all regions and zones',
        why: 'The query sums every region. One bad zone of nine at 6% errors gives about 0.9% globally, under the 1% threshold.',
        fix: 'Filter by the wave zone and compare it with the zones that run the old version. Add p99, memory growth, and restarts.',
      },
      {
        lines: [10, 17, 25, 29],
        title: 'The emergency path skips all checks and all approvals',
        why: 'Anyone with write access can start `workflow_dispatch` with `skip_checks: true`. The `prod-fast` environment has no reviewers, and the bake step is skipped. One person can push any digest to every region with no checks.',
        fix: 'Keep the wave order and the abort checks on the emergency path, with shorter bakes. Require a named approver on the environment it uses.',
      },
    ],
    decoys: [
      {
        lines: [6, 7],
        why: 'Shorter bakes in regions B and C are correct here. Region A already proved the release at peak load, and B and C still bake through their own peaks.',
      },
    ],
    explanation:
      'The spec table looks sequential, but the workflow runs everything at once. The global query cannot see one bad zone, and the emergency input removes the last control. Review the workflow against the spec, not only the spec.',
  },
  retrieval: [
    {
      id: '27.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A rollout has 7 waves: one box in A-z1, then the 3 zones of region A, then the 3 zones of region B. Each wave deploys in 8 minutes. The one box and each A zone bake for 60 minutes. Each B zone bakes for 30 minutes. Estimate the total duration in minutes.',
      unit: 'min',
      answer: 386,
      tolerance: { kind: 'ratio', factor: 1.2 },
      steps: [
        'Deploy time: 7 waves × 8 min = 56 min.',
        'Bake: 4 × 60 min (one box and 3 A zones) = 240 min. 3 × 30 min (B zones) = 90 min.',
        'Total: 56 + 240 + 90 = 386 min ≈ 6.4 hours.',
      ],
      explanation:
        'The bakes dominate the duration. Shorten a bake only with evidence: an earlier wave that already covered the slowest known failure at peak load.',
    },
    {
      id: '27.5.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the rollout spec for `orders-api`: 3 regions with 3 zones each. A known memory leak class shows after about 90 minutes at peak. Region A has 50% of users, B 30%, and C 20%. State the waves, the bake and abort checks, the rollback and freeze rules, the emergency path, and two acceptance checks.',
      modelAnswer: [
        'Waves: one box in A-z1, then A-z1, A-z2, A-z3, then B zones one at a time, then C zones one at a time. One Deployment per zone.',
        'Bake: 2 hours with the region peak inside it for the one box and the A zones. 45 minutes with the region peak for B and C zones. Each bake also needs a minimum request count.',
        'Abort: the wave zone vs unchanged zones for the 5xx ratio (+0.5 points), p99 (1.3 ×), memory growth per hour, and restarts. Abort stops new waves and rolls back every changed domain.',
        'Freeze: no wave during an open incident or when the error budget is spent.',
        'Emergency path: same order, bakes of 15 minutes, all abort checks, and an approval by the incident commander.',
        'Acceptance: a test release with a planted 5% error stops at wave 1. A test release with a planted leak stops before wave 3.',
      ],
      rubric: [
        { id: 'r1', text: 'Each wave is one failure domain, starting with one box, and no wave changes two zones.' },
        { id: 'r2', text: 'The bake is longer than 90 minutes of peak load for the early waves, with a minimum request count.' },
        { id: 'r3', text: 'Abort checks compare the wave domain with unchanged domains, and include memory growth or restarts.' },
        { id: 'r4', text: 'Rollback scope and freeze rules are stated.' },
        { id: 'r5', text: 'The emergency path keeps the order, the checks, and an approval.' },
        { id: 'r6', text: 'At least one acceptance check proves that a bad release stops at an early wave.' },
      ],
      passCount: 4,
      explanation:
        'A rollout spec is testable. Each wave, bake, and check is a number or a rule that the pipeline enforces and that a test release can prove.',
    },
    {
      id: '27.5.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a', 'd'],
      prompt:
        'Region A has 50% of users, region B 30%, and region C 20%. Zones in a region serve equal shares, and A-z1 has 10 Pods. Match each point of the rollout to the share of users on the new version.',
      pairs: [
        { id: 'a', left: 'After the one-box wave (1 Pod in A-z1)', right: 'about 1.7%' },
        { id: 'b', left: 'After the A-z1 wave', right: 'about 17%' },
        { id: 'c', left: 'After the A-z3 wave', right: '50%' },
        { id: 'd', left: 'After the B-z1 wave', right: '60%' },
        { id: 'e', left: 'After the B-z3 wave', right: '80%' },
      ],
      explanation:
        'One zone of region A is 50% / 3 ≈ 16.7%, and one Pod of ten in it is about 1.7%. A zone of region B adds 10%. The share tells you how many users a defect in each wave can reach.',
    },
    {
      id: '27.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Each wave deploys in 10 minutes and bakes for 30 minutes. A release has a leak that causes restarts about 90 minutes after a Pod starts at peak. The first deploy ends at minute 10. How many waves have the release when the first restarts begin?',
      options: [
        {
          id: 'a',
          text: '3 waves. Waves start at minutes 0, 40, and 80. The first restarts come at about minute 100.',
          correct: true,
          why: 'Wave 3 deploys from minute 80 to 90 and is in its bake at minute 100. Wave 4 starts at minute 120.',
        },
        {
          id: 'b',
          text: '1 wave, because the bake catches the leak.',
          correct: false,
          why: 'The bake of wave 1 ends at minute 40, long before the restarts at minute 100.',
        },
        {
          id: 'c',
          text: 'All 10 waves.',
          correct: false,
          why: 'The release reaches only the waves that start before minute 100. Waves 4 to 10 have not started.',
        },
      ],
      explanation:
        'A bake shorter than the slowest failure lets the release spread to more waves. A memory-growth check finds the leak earlier than the restarts.',
    },
    {
      id: '27.5.r5',
      type: 'choice',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent proposes an emergency path for hotfixes. Which proposal do you approve?',
      options: [
        {
          id: 'a',
          text: 'Same wave order, 15-minute bakes, all abort checks on, and approval by the incident commander.',
          correct: true,
          why: 'It is faster but keeps the controls that stop a bad hotfix at an early wave. A named person owns the decision.',
        },
        {
          id: 'b',
          text: 'Deploy all regions at once with no bakes, because the incident is already in progress.',
          correct: false,
          why: 'A bad hotfix then reaches all users at once. One incident can become a global outage.',
        },
        {
          id: 'c',
          text: 'Normal waves, but abort checks off, because the error ratio is already high during the incident.',
          correct: false,
          why: 'The per-domain comparison still works during an incident. Without checks, the pipeline cannot stop a hotfix that makes things worse.',
        },
        {
          id: 'd',
          text: 'A `skip_checks` input that any engineer with write access can use.',
          correct: false,
          why: 'This removes both the checks and the approval. It is also a path for an unreviewed or malicious change to reach production.',
        },
      ],
      explanation:
        'Speed comes from shorter bakes and fewer waits, not from removing the abort checks or the approval.',
    },
  ],
  checklist: [
    'Each wave matches one failure domain, and no wave touches two zones at once.',
    'Each bake covers the slowest known failure and the traffic peak of that domain, with a minimum request count.',
    'The abort checks compare the wave domain with unchanged domains, not a global average.',
    'The spec lists freeze rules, the rollback scope, and a test release that must stop at wave 1.',
    'The emergency path keeps the order, the checks, and an approval, and the workflow matches the spec.',
  ],
  glossary: [
    'progressive-rollout',
    'rollout-wave',
    'one-box',
    'zonal-deploy',
    'bake-time',
    'deploy-window',
    'per-domain-abort-check',
    'release-freeze',
    'rollout-spec',
    'emergency-path',
  ],
};
