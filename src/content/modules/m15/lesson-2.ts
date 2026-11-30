import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'container-registry',
    term: 'Container registry',
    definition:
      'A server that stores images and serves them over the OCI distribution API. Clients push and pull manifests and layers by name, tag, or digest.',
    aws: 'Amazon ECR',
    gcp: 'Artifact Registry',
    azure: 'Azure Container Registry (ACR)',
  },
  {
    id: 'image-repository',
    term: 'Image repository',
    definition:
      'A named collection of images in a registry, such as `checkout`. Access rules, tag rules, and lifecycle rules usually apply per repository.',
  },
  {
    id: 'image-tag',
    term: 'Image tag',
    definition:
      'A human-readable name in a repository, such as `1.8.2` or `prod`, that points to one manifest digest. `latest` is only the default tag name.',
  },
  {
    id: 'mutable-tag',
    term: 'Mutable tag',
    definition:
      'A tag that a new push can move to a different digest. The same image reference can then mean different code at different times.',
  },
  {
    id: 'image-digest',
    term: 'Image digest',
    definition:
      'The SHA-256 hash of the manifest bytes, written as `sha256:…`. It identifies exactly one image, and nobody can change the image without changing the digest.',
  },
  {
    id: 'image-index',
    term: 'Image index',
    definition:
      'A manifest that lists one image manifest per platform, such as `linux/amd64` and `linux/arm64`. A client selects the entry for its own CPU architecture. Docker calls it a manifest list.',
  },
  {
    id: 'digest-pinning',
    term: 'Digest pinning',
    definition:
      'Referencing an image as `repo@sha256:…` instead of by tag, so every pull gets the same bytes. Updates become explicit changes that someone reviews.',
  },
  {
    id: 'tag-immutability',
    term: 'Tag immutability',
    definition:
      'A registry setting that rejects a push to a tag that already exists. A version tag then always means the same digest.',
    aws: 'ECR imageTagMutability IMMUTABLE',
    gcp: 'Artifact Registry immutable tags',
    azure: 'ACR locked tags (writeEnabled false)',
  },
  {
    id: 'image-promotion',
    term: 'Image promotion',
    definition:
      'Building an image once and deploying the same digest to each environment in turn, such as staging and then production. No environment gets a rebuild.',
  },
  {
    id: 'registry-lifecycle-policy',
    term: 'Registry lifecycle policy',
    definition:
      'Rules that delete old images from a repository, for example by age or by count. A wrong rule can delete the image that a rollback needs.',
    aws: 'ECR lifecycle policy',
    gcp: 'Artifact Registry cleanup policy',
    azure: 'ACR retention policy and purge tasks',
  },
  {
    id: 'pull-through-cache',
    term: 'Pull-through cache',
    definition:
      'A repository in your own registry that fetches an upstream public image on the first pull and serves later pulls from its copy. It removes the public registry from the deploy path.',
    aws: 'ECR pull through cache',
    gcp: 'Artifact Registry remote repository',
    azure: 'ACR artifact cache',
  },
  {
    id: 'pull-rate-limit',
    term: 'Pull rate limit',
    definition:
      'A cap that a public registry puts on pulls per client address or account in a time window. All hosts behind one NAT address share the cap.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-2-tag-digest',
    title: 'Tags point to digests',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 't-prod', kind: 'note', label: 'tag prod', sub: 'mutable', col: 0, row: 0 },
      { id: 't-183', kind: 'note', label: 'tag 1.8.3', sub: 'immutable', col: 0, row: 1 },
      { id: 't-182', kind: 'note', label: 'tag 1.8.2', sub: 'immutable', col: 0, row: 2 },
      { id: 'ix-b', kind: 'datastore', label: 'image index', sub: 'sha256:9f2c…', col: 1, row: 0 },
      { id: 'ix-a', kind: 'datastore', label: 'image index', sub: 'sha256:4b1d…', col: 1, row: 2 },
      { id: 'm-amd', kind: 'datastore', label: 'manifest', sub: 'linux/amd64', col: 2, row: 0 },
      { id: 'm-arm', kind: 'datastore', label: 'manifest', sub: 'linux/arm64', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 't-prod', to: 'ix-b', kind: 'link', label: 'points to' },
      { id: 'e2', from: 't-183', to: 'ix-b', kind: 'link' },
      { id: 'e3', from: 't-182', to: 'ix-a', kind: 'link' },
      { id: 'e4', from: 'ix-b', to: 'm-amd', kind: 'link' },
      { id: 'e5', from: 'ix-b', to: 'm-arm', kind: 'link' },
    ],
  },
  {
    id: 'd15-2-tag-drift',
    title: 'A moved tag splits the fleet',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'service', label: 'CI', sub: 'test push', col: 0, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'ECR', sub: 'checkout:prod', col: 1, row: 0 },
      { id: 'old', kind: 'service', label: '14 old hosts', sub: 'cached digest A', col: 2, row: 0 },
      { id: 'new', kind: 'service', label: '6 new hosts', sub: 'pull at start', col: 2, row: 1 },
      { id: 'fleet', kind: 'note', label: 'fleet runs', sub: 'A and B', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e-ci', from: 'ci', to: 'reg', kind: 'sync', label: 'push prod' },
      { id: 'e-old', from: 'reg', to: 'old', kind: 'sync', label: 'pulled 09:00' },
      { id: 'e-new', from: 'reg', to: 'new', kind: 'sync', label: 'pull 14:10' },
      { id: 'e-f', from: 'old', to: 'fleet', kind: 'link' },
    ],
    steps: [
      {
        caption: 'At 09:00, all hosts pull `checkout:prod`. The tag points to digest A, so the fleet runs one version.',
        active: ['reg', 'old', 'e-old'],
        packet: 'e-old',
      },
      {
        caption: 'At 14:00, CI pushes a test build to the same `prod` tag. The tag now points to digest B. No deploy event happens.',
        active: ['ci', 'reg', 'e-ci'],
        packet: 'e-ci',
      },
      {
        caption: 'At 14:10, autoscaling starts 6 new hosts. Each one resolves `prod` at its own pull time and gets digest B.',
        active: ['reg', 'new', 'e-new'],
        packet: 'e-new',
      },
      {
        caption: 'The service now runs two versions. Errors appear only on the new hosts, and the deploy log shows nothing.',
        active: ['old', 'new', 'fleet'],
        failed: ['fleet', 'new'],
      },
      {
        caption: 'A "rollback" that redeploys `checkout:prod` makes every host pull the tag again. All 20 hosts get digest B.',
        active: ['reg', 'old', 'new', 'e-old', 'e-new'],
        failed: ['old', 'new'],
        packet: 'e-old',
      },
    ],
  },
  {
    id: 'd15-2-promotion',
    title: 'Build once, promote the digest',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'service', label: 'CI build', sub: 'once per commit', col: 0, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'ECR', sub: 'immutable tags', col: 1, row: 0 },
      { id: 'stg', kind: 'service', label: 'staging', sub: 'runs sha256:9f2c', col: 2, row: 0 },
      { id: 'prd', kind: 'service', label: 'production', sub: 'runs sha256:9f2c', col: 3, row: 0 },
      { id: 'hist', kind: 'note', label: 'deploy history', sub: 'digest per release', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'ci', to: 'reg', kind: 'sync', label: 'push 1.8.3' },
      { id: 'e2', from: 'reg', to: 'stg', kind: 'sync', label: '@sha256:9f2c' },
      { id: 'e3', from: 'stg', to: 'prd', kind: 'async', label: 'promote same' },
      { id: 'e4', from: 'prd', to: 'hist', kind: 'link', label: 'record' },
    ],
  },
  {
    id: 'd15-2-pull-through',
    title: 'Take the public registry off the deploy path',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'hosts', kind: 'service', label: '40 hosts', sub: 'private subnets', col: 0, row: 0 },
      { id: 'nat', kind: 'balancer', label: 'NAT gateway', sub: 'one public IP', col: 1, row: 0 },
      { id: 'hub', kind: 'external', label: 'Docker Hub', sub: 'per-IP limit', col: 3, row: 0 },
      { id: 'ptc', kind: 'cache', label: 'ECR cache', sub: 'pull through', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e-nat', from: 'hosts', to: 'nat', kind: 'sync', label: 'pull' },
      { id: 'e-hub', from: 'nat', to: 'hub', kind: 'sync', label: 'rate limit' },
      { id: 'e-ptc', from: 'hosts', to: 'ptc', kind: 'sync', label: 'pull' },
      { id: 'e-up', from: 'ptc', to: 'hub', kind: 'async', label: 'first pull' },
    ],
    failures: ['e-hub'],
  },
];

export const lesson: Lesson = {
  id: '15.2',
  title: 'Registries, tags, and digests',
  minutes: 22,
  objectives: [
    'Identify why a mutable tag causes non-reproducible deploys. Select digest pinning.',
    'Predict which image each task runs after a tag moves, when the platform resolves the tag per host or once per deployment.',
    'Find a registry lifecycle rule that deletes the image that a rollback needs.',
  ],
  pretest: [
    {
      id: '15.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A fleet of 14 hosts runs `checkout:prod`. Each host runs `docker pull checkout:prod` when it starts a container. At 14:00, CI pushes a new build to `prod`. At 14:10, autoscaling adds 6 new hosts, so the fleet has 20. Which image runs on each host?',
      options: [
        {
          id: 'a',
          text: 'The 14 old hosts run the old image. The 6 new hosts run the new image.',
          correct: true,
          why: 'Each host resolves the tag at its own pull time. The old hosts pulled before the move. The new hosts pulled after it.',
        },
        {
          id: 'b',
          text: 'All 20 hosts run the new image, because the registry tells the old hosts about the push.',
          correct: false,
          why: 'A registry does not push to hosts. A running container keeps the image it started with until something restarts it.',
        },
        {
          id: 'c',
          text: 'All 20 hosts run the old image, because a push to a tag is not a deploy.',
          correct: false,
          why: 'For the old hosts this is true. But new hosts have no cached copy, so they pull whatever the tag points to now.',
        },
      ],
      explanation:
        'A mutable tag means different bytes at different times. When each host resolves it separately, one service can run two versions with no deploy event.',
    },
    {
      id: '15.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A deploy references `checkout:1.8.2@sha256:4b1d…`. Someone pushes a different image to the tag `1.8.2`. What does the next deploy run?',
      options: [
        {
          id: 'a',
          text: 'The image with digest `sha256:4b1d…`. The tag part is only a label.',
          correct: true,
          why: 'When a reference has both a tag and a digest, the runtime pulls by digest and ignores the tag.',
        },
        {
          id: 'b',
          text: 'The new image, because the tag is read first.',
          correct: false,
          why: 'Docker, containerd, and ECS resolve the digest when it is present. The tag does not take part in the pull.',
        },
        {
          id: 'c',
          text: 'The deploy fails, because the tag and the digest disagree.',
          correct: false,
          why: 'Runtimes do not check that the tag still points to the digest. The pull succeeds by digest.',
        },
      ],
      explanation: 'A digest decides the bytes. A tag next to it helps people read the reference.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The `checkout` service runs on 20 EC2 hosts in an Auto Scaling group. A systemd unit on each host runs `docker pull checkout:prod` and then starts the container. At 14:00, CI pushes a test build to the same `prod` tag.',
    },
    {
      kind: 'p',
      text: 'At 14:10, autoscaling starts 6 new hosts. Those 6 of 20 hosts run the new image and return 4% errors. The on-call engineer "rolls back" with a restart of the unit on all hosts. Every host pulls the moved tag again, and the errors spread to all 20 hosts.',
    },
  ],
  segments: [
    {
      id: '15.2.s1',
      heading: 'Tag, manifest, digest',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:container-registry|container registry}} holds {{term:image-repository|repositories}}, and each repository holds manifests. The {{term:image-digest|digest}} is the SHA-256 of the manifest bytes, so it names exactly one image. An {{term:image-tag|image tag}} is a name that points to one digest.',
        },
        {
          kind: 'p',
          text: 'A push can move a {{term:mutable-tag|mutable tag}} to a new digest. `latest` has no special meaning: it is only the default tag name. A multi-platform image has an {{term:image-index|image index}}, which points to one manifest per CPU architecture.',
        },
        { kind: 'diagram', diagramId: 'd15-2-tag-digest', caption: 'Two tags point to one index. The index points to one manifest per architecture.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A build on an `arm64` CI runner makes an `arm64` image by default. On `amd64` hosts it exits at once with `exec format error`. Build with `--platform linux/amd64`, or build an index for both architectures.',
        },
      ],
    },
    {
      id: '15.2.s2',
      heading: 'When a tag becomes a digest',
      blocks: [
        {
          kind: 'p',
          text: 'Every pull resolves a tag to a digest. The question is when and where. On plain Docker hosts, each host resolves the tag at its own pull time. A host with a cached copy can keep the old image, and a new host gets the new one.',
        },
        { kind: 'diagram', diagramId: 'd15-2-tag-drift', caption: 'Step through the incident from the scenario.' },
        {
          kind: 'p',
          text: 'Amazon ECS resolves the tag once at the start of each deployment, since 2024. All tasks of that deployment run one digest, also tasks that autoscaling adds later. A new deployment resolves the tag again, so a redeploy of a moved tag is not a rollback.',
        },
        {
          kind: 'ask',
          question: 'An ECS service references `checkout:prod`. CI moves the tag at 14:00. At 14:10 the service scales out. At 15:00 someone forces a new deployment. What runs at each time?',
          answer:
            'At 14:10 the new tasks run the old digest, because the current deployment resolved the tag before 14:00. At 15:00 the new deployment resolves the tag again, so every task gets the new digest.',
        },
      ],
    },
    {
      id: '15.2.s3',
      heading: 'Digest pinning and promotion',
      blocks: [
        {
          kind: 'p',
          text: 'Build once and record the digest that the push returns. Deploy `checkout@sha256:…` to staging, then the same digest to production. This is {{term:image-promotion|image promotion}}, and both environments run the same bytes. Lesson 27.3 builds the pipeline for it.',
        },
        { kind: 'diagram', diagramId: 'd15-2-promotion', caption: 'One build, one digest, every environment.' },
        {
          kind: 'p',
          text: 'Turn on {{term:tag-immutability|tag immutability}} in the repository, and use version tags such as `1.8.3`. Use {{term:digest-pinning|digest pinning}} for base images and sidecars too. A dependency bot then opens a pull request for each new digest.',
        },
        {
          kind: 'table',
          head: ['Choice', 'Gain', 'Cost'],
          rows: [
            ['Pin base images by digest', 'Every build is reproducible; each update is reviewed', 'Security patches arrive only when someone merges the bump'],
            ['Follow a floating tag such as `node:24-slim`', 'Patches arrive at the next build', 'Two builds of one commit can differ; a bad upstream push reaches you unreviewed'],
          ],
        },
      ],
    },
    {
      id: '15.2.s4',
      heading: 'Registry operations',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:registry-lifecycle-policy|lifecycle policy}} deletes old images. A rule such as "expire untagged images after 1 day" is dangerous with mutable tags. When `prod` moves, the old image loses its only tag. The rule counts days from the push, not from the tag move. The old image is already older than 1 day, so the next policy run deletes it, and the rollback target is gone.',
        },
        {
          kind: 'p',
          text: 'Public registries have a {{term:pull-rate-limit|pull rate limit}} per client address. All hosts behind one NAT gateway share one address, so a large scale-out can hit the limit. Docker Hub then answers `toomanyrequests: You have reached your unauthenticated pull rate limit`.',
        },
        {
          kind: 'p',
          text: 'A {{term:pull-through-cache|pull-through cache}} in your own registry fetches the upstream image once and serves later pulls. Only the first pull of a new image needs the upstream. An ECR login token from `aws ecr get-login-password` is valid for 12 hours, so long-lived hosts must renew it.',
        },
        { kind: 'diagram', diagramId: 'd15-2-pull-through', caption: 'Direct pulls share one limit. The cache path needs the upstream only once per image.' },
      ],
    },
  ],
  worked: {
    title: 'Make the checkout deploy reproducible',
    problem: [
      {
        kind: 'p',
        text: 'Make every `checkout` deploy run a known digest. Keep the last five releases available for rollback. Then write the rollback steps for the next incident.',
      },
    ],
    steps: [
      {
        text: 'Find each tag reference: the systemd unit (`checkout:prod`), the log sidecar (`fluent-bit:latest`), and the Dockerfile base (`node:24-slim`).',
        fade: 0,
      },
      {
        text: 'Change CI to output the digest of the push, for example from `docker buildx build --push --metadata-file meta.json`, and store it with the release.',
        fade: 0,
      },
      {
        text: 'Change the deploy to reference `checkout@sha256:9f2c…`. Pin the sidecar and the base image by digest too.',
        fade: 1,
      },
      {
        text: 'Turn on tag immutability in the repository. CI pushes only version tags such as `1.8.3`, never `prod`.',
        fade: 0,
      },
      {
        text: 'Change the lifecycle rule: keep the last 20 images with the release tag prefix. Expire untagged images only after 14 days, longer than the rollback window.',
        fade: 1,
      },
      {
        text: 'Rollback order: find the last good digest in the deploy history, deploy that digest, confirm the running digest on every host, then fix the cause.',
        fade: 2,
      },
    ],
    result:
      'Each deploy names a digest, so all hosts run the same bytes. A tag push without a deploy changes nothing. The rollback target stays in the registry for the whole rollback window.',
  },
  failureModes: [
    {
      title: 'Mixed versions in one service',
      symptom: 'The error rate rises only on tasks or hosts that started after a certain time.',
      signals:
        'The running digests differ across hosts: the `RepoDigests` field of `docker image inspect` on each host, or the ECS task field `imageDigest`. The deploy log has no event at the start time. The registry shows a push to the tag.',
      fix: 'Deploy the last good digest to every host. Then pin by digest and turn on tag immutability, so a push cannot change what runs.',
    },
    {
      title: 'The rollback target is deleted',
      symptom: 'A rollback deploy fails, and the bad version keeps serving.',
      signals:
        'ECS stops the task with `CannotPullContainerError: … checkout@sha256:4b1d…: not found`. Docker shows `manifest unknown: Requested image not found`. The lifecycle policy expires untagged images after 1 day.',
      fix: 'Deploy the most recent good digest that still exists, or rebuild from the release commit. Then change the rule to keep release images for the whole rollback window.',
    },
    {
      title: 'Wrong CPU architecture',
      symptom: 'The new container exits within a second of each start, and the orchestrator restarts it in a loop.',
      signals:
        'The container log has one line: `exec /usr/local/bin/docker-entrypoint.sh: exec format error`. `docker manifest inspect` shows only `linux/arm64`. An `arm64` CI runner built the image, and the hosts are `amd64`.',
      fix: 'Build with `--platform linux/amd64`, or build an image index for both architectures. Add a CI check that compares the image platforms with the host platforms.',
    },
  ],
  drill: {
    id: '15.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent moved `checkout` to Amazon ECS. Review the task definition excerpt, the CI release script, and the ECR lifecycle policy. Mark every line with a defect.',
    artifact: {
      title: 'checkout: taskdef.json, ci/release.sh, ecr-lifecycle.json',
      language: 'json',
      lines: [
        '// taskdef.json (excerpt)',
        '"containerDefinitions": [',
        '  { "name": "checkout",',
        '    "image": "123456789012.dkr.ecr.eu-west-1.amazonaws.com/checkout:prod",',
        '    "essential": true, "portMappings": [{ "containerPort": 8080 }] },',
        '  { "name": "migrate",',
        '    "image": "123456789012.dkr.ecr.eu-west-1.amazonaws.com/checkout-migrate:1.8.2@sha256:4b1d0c…",',
        '    "essential": false },',
        '  { "name": "log-shipper",',
        '    "image": "someuser/log-shipper:latest",',
        '    "essential": true }',
        ']',
        '',
        '// ci/release.sh, runs on every merge to main',
        'docker buildx build --platform linux/amd64 \\',
        '  -t "$ECR/checkout:prod" --push .',
        'aws ecs update-service --cluster prod --service checkout --force-new-deployment',
        '',
        '// ecr-lifecycle.json for the checkout repository',
        '{ "rules": [ {',
        '  "rulePriority": 1,',
        '  "description": "Expire untagged images",',
        '  "selection": { "tagStatus": "untagged", "countType": "sinceImagePushed",',
        '                 "countUnit": "days", "countNumber": 1 },',
        '  "action": { "type": "expire" } } ] }',
      ],
    },
    defects: [
      {
        lines: [4, 16, 17],
        title: 'The service deploys a mutable `prod` tag that CI moves on every merge.',
        why: 'No release has a fixed reference. A rollback by redeploy resolves `prod` again and gets the newest build. The deploy history cannot show which code ran at a given time.',
        fix: 'Push an immutable version tag, record the digest, and set `image` to `…/checkout@sha256:…` in each new task definition revision. Roll back by deploying an earlier revision.',
      },
      {
        lines: [23, 24],
        title: 'The lifecycle rule deletes the rollback target soon after the next merge.',
        why: 'When CI moves `prod`, the previous image becomes untagged. The rule counts days from the push, so an image that was pushed more than 1 day ago expires at the next policy run. A rollback after that fails with `CannotPullContainerError … not found`.',
        fix: 'Keep the last N release images by tag prefix with `imageCountMoreThan`. Expire untagged images only after a period longer than the rollback window.',
      },
      {
        lines: [10],
        title: 'An essential sidecar comes by a mutable tag from a public account that you do not control.',
        why: 'The owner of `someuser` can push new code to `latest` at any time. That code runs next to the service, in the same task, with the same network and task role. It is also exposed to the Docker Hub pull rate limit.',
        fix: 'Use a maintained official image through a pull-through cache, pinned by digest, or build the sidecar yourself. Review each digest bump.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'A reference with a tag and a digest pulls by digest. The tag `1.8.2` is only a label for people. This is correct pinning.',
      },
      {
        lines: [15],
        why: '`--platform linux/amd64` builds for the architecture of the hosts. This prevents `exec format error` when CI runs on `arm64` runners.',
      },
    ],
    explanation:
      'The three defects interact. CI moves the tag, the lifecycle rule then deletes the old image, and no reference names a fixed version. A third party also controls code inside the task. Digest references, immutable tags, and a rule based on the rollback window fix all three.',
  },
  retrieval: [
    {
      id: '15.2.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Incident drill. The `checkout` fleet runs on 20 EC2 hosts. Each host starts the container with `docker pull checkout:prod`. At 14:12 the error rate alert fires. Find the cause and run the rollback.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'HTTP 5xx rate by host group, checkout',
                unit: '%',
                x: ['14:00', '14:05', '14:10', '14:15', '14:20'],
                series: [
                  { label: 'hosts started before 14:00 (14)', points: [0.1, 0.1, 0.1, 0.1, 0.1] },
                  { label: 'hosts started after 14:10 (6)', points: [null, null, 4.2, 4.1, 4.3] },
                ],
                threshold: { value: 1, label: 'alert' },
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'running digest per host (docker inspect), and the ECR push log',
                language: 'log',
                lines: [
                  'ip-10-0-1-17   checkout:prod   sha256:4b1d0c7e…   started 2026-11-30T09:02:11Z',
                  'ip-10-0-2-41   checkout:prod   sha256:4b1d0c7e…   started 2026-11-30T09:02:15Z',
                  'ip-10-0-3-88   checkout:prod   sha256:9f2c51a3…   started 2026-11-30T14:10:44Z',
                  'ip-10-0-1-90   checkout:prod   sha256:9f2c51a3…   started 2026-11-30T14:10:47Z',
                  'ECR PutImage  repository=checkout  tag=prod  digest=sha256:9f2c51a3…  time=2026-11-30T14:00:06Z  actor=ci-test-pipeline',
                ],
              },
            },
          ],
          prompt: 'What explains the errors?',
          options: [
            {
              id: 'a',
              text: 'A test pipeline moved `prod` to a new digest. The new hosts pulled it, so the fleet runs two versions.',
              correct: true,
              why: 'The errors match the hosts with digest `9f2c…`, and the push time is before their start time. No deploy happened, but the tag moved.',
            },
            {
              id: 'b',
              text: 'The new hosts have a bad instance configuration from the Auto Scaling launch template.',
              correct: false,
              why: 'The launch template would not change the image digest. The digest difference and the push log explain the error split directly.',
            },
            {
              id: 'c',
              text: 'The new hosts receive more traffic because their caches are cold.',
              correct: false,
              why: 'Cold caches raise latency, not a constant 4% error rate. The digest difference is the evidence.',
            },
            {
              id: 'd',
              text: 'A database problem started at 14:10.',
              correct: false,
              why: 'A shared database problem would raise errors on all 20 hosts. The old hosts stay at 0.1%.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'p',
              text: 'The deploy history has the last good release: `checkout` 1.8.2, digest `sha256:4b1d0c7e…`, deployed at 09:00.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Restart the unit on the 6 new hosts so they pull `checkout:prod` again.',
              correct: false,
              why: 'The tag still points to `9f2c…`. A new pull gets the same bad image. A restart refills the hosts from the same moved tag.',
            },
            {
              id: 'b',
              text: 'Change the unit on all hosts to `checkout@sha256:4b1d0c7e…` and restart in batches.',
              correct: true,
              why: 'A digest reference ignores the moved tag. Every host runs the last good bytes, and batches keep enough capacity during the change.',
            },
            {
              id: 'c',
              text: 'Restart the unit on all 20 hosts.',
              correct: false,
              why: 'Every host resolves `prod` again and pulls `9f2c…`. The errors spread from 6 hosts to 20. This is what happened in the scenario.',
            },
            {
              id: 'd',
              text: 'Terminate the 6 new hosts and stop autoscaling.',
              correct: false,
              why: 'This removes the bad hosts for now, but the next scale-out or host replacement pulls the bad image again. It also cuts capacity during load.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'journalctl -u checkout on ip-10-0-3-88',
                language: 'log',
                lines: [
                  'Dec 01 15:41:02 ip-10-0-3-88 docker[2211]: Error response from daemon: manifest for 123456789012.dkr.ecr.eu-west-1.amazonaws.com/checkout@sha256:4b1d0c7e… not found: manifest unknown: Requested image not found',
                  'Dec 01 15:41:02 ip-10-0-3-88 systemd[1]: checkout.service: Control process exited, code=exited, status=1/FAILURE',
                ],
              },
            },
            {
              kind: 'p',
              text: 'The same incident repeats the next day. The repository has a lifecycle rule: expire untagged images after 1 day.',
            },
          ],
          prompt: 'The rollback pull fails. What do you do?',
          options: [
            {
              id: 'a',
              text: 'Deploy the most recent good digest that still exists, or rebuild 1.8.2 from its release commit. Then fix the lifecycle rule.',
              correct: true,
              why: 'The old image lost its tag when `prod` moved. It was pushed more than 1 day ago, so the rule deleted it at the next run. You need a different known-good image now, and a rule that keeps release images for the rollback window.',
            },
            {
              id: 'b',
              text: 'Retry the pull, because ECR returns `not found` during short outages.',
              correct: false,
              why: '`manifest unknown` means the registry has no such manifest. Retries cannot bring back a deleted image.',
            },
            {
              id: 'c',
              text: 'Pull `checkout:latest` instead.',
              correct: false,
              why: 'Nobody knows which digest `latest` points to. It can be the same bad build, or an older one with other defects.',
            },
          ],
        },
      ],
      debrief: [
        'The running digest per host found the split in one step. Always compare digests, not tags.',
        'A restart or a redeploy of a moved tag is not a rollback. A rollback names a digest.',
        'A lifecycle rule that expires untagged images turns every tag move into a delayed delete of the old release.',
        'Root-cause actions: deploy by digest, turn on tag immutability, and keep release images for the rollback window.',
      ],
      explanation:
        'Find which bytes run, then deploy known bytes. Every rollback plan needs a fixed reference to the last good image and a registry rule that keeps it.',
    },
    {
      id: '15.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'An ECS service runs the image `api:prod`. CI moves `prod` to a new digest at 10:00. At 10:20, the service scales out from 8 to 12 tasks in the same deployment. Which image do the 4 new tasks run?',
      options: [
        {
          id: 'a',
          text: 'The old digest, because ECS resolved the tag once when the deployment started.',
          correct: true,
          why: 'Since 2024, ECS resolves a tag to a digest at the start of a deployment. Tasks that the same deployment adds later use that digest.',
        },
        {
          id: 'b',
          text: 'The new digest, because each task pulls the tag at its own start time.',
          correct: false,
          why: 'This was true for older ECS behavior and is still true on plain Docker hosts. Current ECS records the digest per deployment.',
        },
        {
          id: 'c',
          text: 'A random mix, depending on the cache of each host.',
          correct: false,
          why: 'ECS pulls the recorded digest, so the host cache does not decide the version.',
        },
      ],
      explanation:
        'Know when your platform resolves a tag. ECS does it per deployment, plain Docker per pull, and Kubernetes per pull on each node. Only a digest reference makes all of them behave the same.',
    },
    {
      id: '15.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Your services use `FROM node:24-bookworm-slim`. The security team wants fast OS patches. The platform team wants reproducible builds. Which policy do you select?',
      options: [
        {
          id: 'a',
          text: 'Pin the base by digest. A dependency bot opens a pull request for each new digest, and CI rebuilds weekly.',
          correct: true,
          why: 'Builds are reproducible, and each base change is visible and reviewed. The bot and the weekly rebuild keep the patch delay to days.',
        },
        {
          id: 'b',
          text: 'Use the floating tag and rebuild on every commit.',
          correct: false,
          why: 'Patches arrive fast, but two builds of one commit can differ. A bad upstream image reaches production with no review.',
        },
        {
          id: 'c',
          text: 'Pin the base by digest and never update it.',
          correct: false,
          why: 'Builds are reproducible, but known vulnerabilities stay in production for months. The scanner findings grow every week.',
        },
        {
          id: 'd',
          text: 'Pin `node:24.11.1-bookworm-slim` as a version tag.',
          correct: false,
          why: 'A version tag on a public registry is still mutable. The publisher can rebuild it with new OS packages under the same tag.',
        },
      ],
      explanation:
        'Digest pinning plus an automated bump gives both goals. The cost is review work for each bump, and a patch delay equal to your review time.',
    },
    {
      id: '15.2.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'A bad release runs in production. Put the rollback steps in order.',
      items: [
        { id: 'a', text: 'Find the digest of the last good release in the deploy history.' },
        { id: 'b', text: 'Confirm that the registry still has that digest.' },
        { id: 'c', text: 'Deploy that digest, not a tag.' },
        { id: 'd', text: 'Confirm the running digest on every task or host.' },
        { id: 'e', text: 'Fix the cause, such as a tag push or a lifecycle rule, after the impact stops.' },
      ],
      explanation:
        'A rollback is complete only when every task runs the known digest. Check the registry before the deploy, so a deleted image does not surprise you mid-incident.',
    },
    {
      id: '15.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a', 'b'],
      prompt:
        'A deploy at 08:00 starts 60 new hosts in private subnets behind one NAT gateway. Each host pulls three public images from Docker Hub with no login. Many hosts fail to start. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The hosts share one public address, so they hit the anonymous pull rate limit together.',
          correct: true,
          why: 'Docker Hub limits anonymous pulls per source address. 180 pulls from one NAT address are far above the limit, and the pulls fail with `toomanyrequests`.',
        },
        {
          id: 'b',
          text: 'The NAT gateway cannot carry 60 parallel downloads.',
          correct: false,
          why: 'A NAT gateway scales to many gigabits per second. Throughput would slow the pulls, not fail them.',
        },
        {
          id: 'c',
          text: 'The ECR login token expired.',
          correct: false,
          why: 'The images come from Docker Hub with no login. The ECR token does not take part in these pulls.',
        },
      ],
      explanation:
        'Put a pull-through cache in your own registry. Only the first pull of each image goes to the public registry, and later pulls do not count against its limit.',
    },
  ],
  checklist: [
    'Every deploy references a digest, or a version tag in a repository with tag immutability.',
    'The image is built once and promoted by digest across environments.',
    'No lifecycle rule can delete an image inside the rollback window.',
    'No image or sidecar comes by tag from a registry or an account that you do not control.',
    'The image architecture matches the hosts.',
  ],
  glossary: [
    'container-registry',
    'image-repository',
    'image-tag',
    'mutable-tag',
    'image-digest',
    'image-index',
    'digest-pinning',
    'tag-immutability',
    'image-promotion',
    'registry-lifecycle-policy',
    'pull-through-cache',
    'pull-rate-limit',
  ],
};
