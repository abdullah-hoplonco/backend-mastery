import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'software-supply-chain',
    term: 'Software supply chain',
    definition:
      'Everything that turns source code into a running workload: the repository, dependencies, CI runners, actions, the artifact, the registry, and the deploy system. A change at any stage changes production.',
  },
  {
    id: 'slsa-build-track',
    term: 'SLSA Build track',
    definition:
      'Levels of build integrity from the SLSA v1 framework. L1: provenance exists. L2: a hosted build platform signs the provenance. L3: a hardened build, where build steps cannot reach the signing key.',
  },
  {
    id: 'artifact-attestation',
    term: 'Artifact attestation',
    definition:
      'A signed statement about an artifact digest, such as build provenance (which repository, workflow, and commit built it). A verifier checks it before deploy.',
    aws: 'AWS Signer (signatures); in-toto attestations in Amazon ECR',
    gcp: 'Binary Authorization attestations',
    azure: 'Azure Container Registry with Notation and Ratify',
  },
  {
    id: 'third-party-action',
    term: 'Third-party action (GitHub Actions)',
    definition:
      'A reusable step from another repository, such as `tj-actions/changed-files`. It runs inside your job, with the job token and every secret that the job can read.',
  },
  {
    id: 'action-sha-pinning',
    term: 'SHA pinning (actions)',
    definition:
      'Referencing an action by its full 40-character commit SHA instead of a tag or a branch. The code cannot change under you. A bot such as Dependabot or Renovate updates the pins.',
  },
  {
    id: 'github-token',
    term: '`GITHUB_TOKEN`',
    definition:
      'A short-lived token that GitHub Actions makes for each job. Its permissions come from the `permissions:` block, or from the repository default when no block exists.',
  },
  {
    id: 'workflow-permissions',
    term: 'Workflow permissions',
    definition:
      'The `permissions:` block at the top of a workflow or in a job. Any scope that the block does not list gets no access. With no block, the job gets the repository default.',
  },
  {
    id: 'pull-request-target',
    term: '`pull_request_target`',
    definition:
      'A GitHub Actions trigger that runs for a pull request in the context of the base repository, with its secrets and a write token. It is safe only if it never runs code from the pull request.',
  },
  {
    id: 'pwn-request',
    term: 'Pwn request',
    definition:
      'An attack where a fork pull request gets its code run by a privileged trigger, such as `pull_request_target` with a checkout of the head. The fork author then reads the secrets.',
  },
  {
    id: 'ci-script-injection',
    term: 'Script injection (CI)',
    definition:
      'An expression such as `${{ github.event.pull_request.title }}` inside a `run:` step. GitHub pastes the value into the script before the shell starts, so a crafted title runs as code.',
  },
  {
    id: 'keyless-signing',
    term: 'Keyless signing',
    definition:
      'Signing with a short-lived certificate tied to an OIDC identity, such as a CI workflow, instead of a long-lived private key. The signature event goes to a public transparency log.',
  },
  {
    id: 'sigstore-cosign',
    term: 'Sigstore cosign',
    definition:
      'A tool that signs and verifies container images and attestations by digest. In keyless mode it gets a certificate from Fulcio for the workflow identity and records the signature in Rekor.',
  },
  {
    id: 'rekor-transparency-log',
    term: 'Rekor transparency log',
    definition:
      'The public, append-only log of Sigstore. It records each signature, so anyone can check when and by which identity an artifact was signed.',
  },
  {
    id: 'admission-policy',
    term: 'Admission policy (image verification)',
    definition:
      'A Kubernetes admission rule that rejects a Pod whose image has no valid signature from the expected identity. Kyverno and the Sigstore policy-controller provide it.',
  },
  {
    id: 'aws-signer',
    term: 'AWS Signer',
    definition:
      'An AWS service that signs container images with the Notation format and signs Lambda code. A verifier, such as Ratify or Kyverno, checks the signature at deploy.',
    aws: 'AWS Signer',
    gcp: 'Binary Authorization with Cloud KMS signers',
    azure: 'Notation with Azure Key Vault, verified by Ratify',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-supply-chain',
    title: 'The pipeline is a production system',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'repo', kind: 'datastore', label: 'Source repo', col: 0, row: 0 },
      { id: 'ci', kind: 'process', label: 'CI runner', sub: 'actions + secrets', col: 1, row: 0 },
      { id: 'art', kind: 'note', label: 'Image', sub: 'sha256 digest', col: 2, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'Registry', sub: 'ECR / GHCR', col: 2, row: 1 },
      { id: 'dep', kind: 'service', label: 'Deploy', sub: 'Argo CD', col: 1, row: 1 },
      { id: 'k8s', kind: 'service', label: 'Cluster', col: 0, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'repo', to: 'ci', kind: 'sync', label: 'checkout' },
      { id: 'c2', from: 'ci', to: 'art', kind: 'sync', label: 'build' },
      { id: 'c3', from: 'art', to: 'reg', kind: 'sync', label: 'push' },
      { id: 'c4', from: 'reg', to: 'dep', kind: 'sync', label: 'pull' },
      { id: 'c5', from: 'dep', to: 'k8s', kind: 'sync', label: 'apply' },
    ],
    steps: [
      {
        caption: 'Source: a fork pull request or a stolen maintainer token changes the code that CI checks out.',
        active: ['repo', 'ci', 'c1'],
        failed: ['c1'],
        packet: 'c1',
      },
      {
        caption: 'Build: a moved action tag runs attacker code in the job, with its secrets.',
        active: ['ci', 'art', 'c2'],
        failed: ['ci'],
        packet: 'c2',
      },
      {
        caption: 'Registry: a human or a leaked key pushes a new image under an existing tag.',
        active: ['art', 'reg', 'c3'],
        failed: ['c3'],
        packet: 'c3',
      },
      {
        caption: 'Deploy: the cluster runs whatever the tag points to now, with no check of who built it.',
        active: ['reg', 'dep', 'k8s', 'c4', 'c5'],
        failed: ['c5'],
        packet: 'c5',
      },
    ],
  },
  {
    id: 'd30-action-pin',
    title: 'A tag can move; a commit SHA cannot',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'wf', kind: 'note', label: 'ci.yml', sub: 'uses: ...@v45', col: 0, row: 0 },
      { id: 'tag', kind: 'note', label: 'tag v45', sub: 'mutable', col: 1, row: 0 },
      { id: 'cb', kind: 'note', label: 'commit B', sub: 'tag moved', col: 2, row: 0 },
      { id: 'wf2', kind: 'note', label: 'ci.yml', sub: 'uses: ...@a5b3...', col: 0, row: 1 },
      { id: 'ca', kind: 'note', label: 'commit A', sub: 'reviewed code', col: 2, row: 1 },
    ],
    edges: [
      { id: 'a1', from: 'wf', to: 'tag', kind: 'sync' },
      { id: 'a2', from: 'tag', to: 'cb', kind: 'sync', label: 'after attack' },
      { id: 'a3', from: 'tag', to: 'ca', kind: 'link', label: 'before' },
      { id: 'a4', from: 'wf2', to: 'ca', kind: 'sync', label: 'full SHA' },
    ],
    failures: ['cb'],
  },
  {
    id: 'd30-job-permissions',
    title: 'Token permissions per job',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'j1', kind: 'process', label: 'test', col: 0, row: 0 },
      { id: 'j2', kind: 'process', label: 'build', col: 1, row: 0 },
      { id: 'j3', kind: 'process', label: 'publish', col: 2, row: 0 },
      { id: 'j4', kind: 'process', label: 'deploy', sub: 'env: production', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'contents: read', col: 0, row: 1 },
      { id: 'n2', kind: 'note', label: 'contents: read', sub: 'no secrets', col: 1, row: 1 },
      { id: 'n3', kind: 'note', label: 'packages: write', sub: 'id-token, attest', col: 2, row: 1 },
      { id: 'n4', kind: 'note', label: 'id-token: write', sub: 'reviewers gate', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q1', from: 'j1', to: 'j2', kind: 'sync', label: 'needs' },
      { id: 'q2', from: 'j2', to: 'j3', kind: 'sync', label: 'needs' },
      { id: 'q3', from: 'j3', to: 'j4', kind: 'sync', label: 'needs' },
      { id: 'q4', from: 'j1', to: 'n1', kind: 'link' },
      { id: 'q5', from: 'j2', to: 'n2', kind: 'link' },
      { id: 'q6', from: 'j3', to: 'n3', kind: 'link' },
      { id: 'q7', from: 'j4', to: 'n4', kind: 'link' },
    ],
  },
  {
    id: 'd30-fork-trigger',
    title: 'Fork code under two triggers',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'fork', kind: 'external', label: 'Fork PR', sub: 'any GitHub user', col: 0, row: 0 },
      { id: 'pr', kind: 'process', label: 'pull_request', sub: 'no secrets, read', col: 1, row: 0 },
      { id: 'prt', kind: 'process', label: 'pull_request_tgt', sub: 'has secrets, write', col: 1, row: 1 },
      { id: 'ok', kind: 'process', label: 'npm test', sub: 'harmless', col: 2, row: 0 },
      { id: 'head', kind: 'process', label: 'checkout head', sub: 'npm ci', col: 2, row: 1 },
    ],
    edges: [
      { id: 'f1', from: 'fork', to: 'pr', kind: 'sync' },
      { id: 'f2', from: 'fork', to: 'prt', kind: 'sync' },
      { id: 'f3', from: 'pr', to: 'ok', kind: 'sync', label: 'fork code' },
      { id: 'f4', from: 'prt', to: 'head', kind: 'sync', label: 'fork code' },
    ],
    failures: ['head'],
    steps: [
      {
        caption: 'Under `pull_request`, fork code runs with a read-only token and no secrets. A malicious test can do little.',
        active: ['fork', 'pr', 'ok', 'f1', 'f3'],
        packet: 'f3',
      },
      {
        caption: 'Under `pull_request_target`, the job runs in the base repository context, with secrets and a write token.',
        active: ['fork', 'prt', 'f2'],
        packet: 'f2',
      },
      {
        caption: 'If the job checks out the head and runs `npm ci`, the install scripts of the fork run with those secrets. This is a pwn request.',
        active: ['prt', 'head', 'f4'],
        failed: ['head'],
        packet: 'f4',
      },
    ],
  },
  {
    id: 'd30-sign-verify',
    title: 'Sign, attest, and verify before the Pod runs',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'b', kind: 'process', label: 'Build', sub: 'sha256 digest', col: 0, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'Registry', sub: 'push by digest', col: 1, row: 0 },
      { id: 'sg', kind: 'process', label: 'cosign sign', sub: 'keyless, OIDC', col: 2, row: 0 },
      { id: 'at', kind: 'process', label: 'Attest', sub: 'SLSA provenance', col: 3, row: 0 },
      { id: 'adm', kind: 'balancer', label: 'Admission', sub: 'Kyverno', col: 2, row: 1 },
      { id: 'run', kind: 'service', label: 'Pod runs', col: 1, row: 1 },
      { id: 'rej', kind: 'note', label: 'Rejected', sub: 'wrong identity', col: 2, row: 2 },
    ],
    edges: [
      { id: 's1', from: 'b', to: 'reg', kind: 'sync', label: 'push' },
      { id: 's2', from: 'reg', to: 'sg', kind: 'sync', label: 'digest' },
      { id: 's3', from: 'sg', to: 'at', kind: 'sync' },
      { id: 's4', from: 'at', to: 'adm', kind: 'sync', label: 'Pod create' },
      { id: 's6', from: 'adm', to: 'run', kind: 'sync', label: 'verified' },
      { id: 's7', from: 'adm', to: 'rej', kind: 'sync', label: 'unsigned' },
    ],
    steps: [
      {
        caption: 'The publish job builds the image and pushes it. The digest names the exact bytes. Signing and attestation work on an image in the registry.',
        active: ['b', 'reg', 's1'],
        packet: 's1',
      },
      {
        caption: 'cosign signs the digest with a short-lived certificate for the workflow identity. Rekor records the event. The signature goes to the registry next to the image.',
        active: ['reg', 'sg', 's2'],
        packet: 's2',
      },
      {
        caption: 'The job adds a provenance attestation: repository, workflow, commit, and runner.',
        active: ['sg', 'at', 's3'],
        packet: 's3',
      },
      {
        caption: 'At Pod create, the admission policy checks the signature and the identity: this repository, `release.yml`, on `main`.',
        active: ['at', 'adm', 'run', 's4', 's6'],
        packet: 's6',
      },
      {
        caption: 'An unsigned image, or one signed by another identity, is rejected. A check that accepts any GitHub identity gives no protection.',
        active: ['adm', 'rej', 's7'],
        failed: ['s7'],
        packet: 's7',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '30.4',
  title: 'Build pipeline integrity',
  minutes: 24,
  objectives: [
    'Find four CI defects: tag-pinned actions, wide token permissions, fork code that runs with secrets, and unsigned artifacts.',
    'Order a build-to-deploy chain that signs the image, records provenance, and verifies both before deploy.',
    'Specify the `GITHUB_TOKEN` permissions of each job of a workflow at least privilege.',
  ],
  pretest: [
    {
      id: '30.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A workflow uses `tj-actions/changed-files@v45`. The maintainer account is compromised, and the attacker points the `v45` tag to a new commit. What happens on the next run?',
      options: [
        {
          id: 'a',
          text: 'The job runs the new commit, with the job token and every secret that the job can read.',
          correct: true,
          why: 'A tag is a movable pointer. GitHub resolves it at each run, so the job runs whatever commit the tag names now.',
        },
        {
          id: 'b',
          text: 'Nothing changes, because GitHub caches the action from the first run.',
          correct: false,
          why: 'GitHub downloads the action for each run from the reference in the workflow. It does not keep an old copy for a tag.',
        },
        {
          id: 'c',
          text: 'The run fails, because the tag signature changed.',
          correct: false,
          why: 'GitHub does not check tag signatures for actions. A moved tag looks the same as a normal release.',
        },
        {
          id: 'd',
          text: 'Only public repositories are affected.',
          correct: false,
          why: 'Private repositories that use the action run the same code. Their secrets leak to the logs or to an attacker host in the same way.',
        },
      ],
      explanation:
        'In March 2025 this happened to `tj-actions/changed-files` (CVE-2025-30066). Repositories that pinned the action by commit SHA were not affected.',
    },
    {
      id: '30.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A workflow file has no `permissions:` block. The organization was created in 2021. What can the `GITHUB_TOKEN` of its jobs do?',
      options: [
        {
          id: 'a',
          text: 'Write to the repository contents, packages, and other scopes, because the old default is read and write.',
          correct: true,
          why: 'Organizations and repositories created before February 2023 keep the permissive default, unless an admin changed it.',
        },
        {
          id: 'b',
          text: 'Only read the repository contents.',
          correct: false,
          why: 'Read-only is the default only for organizations created from February 2023, or where an admin set it.',
        },
        {
          id: 'c',
          text: 'Nothing, because the token needs a `permissions:` block to exist.',
          correct: false,
          why: 'GitHub makes the token for every job. The block only limits it.',
        },
        {
          id: 'd',
          text: 'Get an OIDC token for AWS.',
          correct: false,
          why: 'The `id-token` scope is not in the permissive default. A job needs `id-token: write` to request an OIDC token.',
        },
      ],
      explanation: 'Never rely on the default. Set `permissions:` at the top of each workflow, and grant write scopes per job.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'In March 2025, an attacker moved the version tags of the `tj-actions/changed-files` action to a malicious commit (CVE-2025-30066). Thousands of repositories used the action by tag.',
    },
    {
      kind: 'p',
      text: 'Your public repository `rides-sdk` uses it as `tj-actions/changed-files@v45`. Its workflow run log shows a blob that is base64-encoded twice. Decoded, the blob holds `NPM_TOKEN` and the other secrets of the job. Anybody can read the logs of a public repository.',
    },
    {
      kind: 'p',
      text: 'The same workflow has no `permissions:` block. The organization is older than February 2023, so the default token can write to the repository. Agents wrote most of these workflows, and nobody reviewed them as production code.',
    },
  ],
  segments: [
    {
      id: '30.4.s1',
      heading: 'The pipeline is a production system',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:software-supply-chain}} is source → build → artifact → registry → deploy. An attacker who changes any stage changes production. The pipeline often holds stronger credentials than any service.',
        },
        { kind: 'diagram', diagramId: 'd30-supply-chain', caption: 'Step through one attack at each stage.' },
        {
          kind: 'p',
          text: 'The {{term:slsa-build-track}} (SLSA v1.x) gives levels for build integrity. L1: provenance exists. L2: a hosted build platform signs the provenance. L3: a hardened build, where the build steps cannot reach the signing key.',
        },
      ],
    },
    {
      id: '30.4.s2',
      heading: 'Third-party actions',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:third-party-action}} runs with the token and the secrets of the job. A tag such as `@v4` is a {{term:mutable-tag}}. A full 40-character commit SHA cannot move.',
        },
        { kind: 'diagram', diagramId: 'd30-action-pin', caption: 'The tag moved to commit B. The SHA pin still runs commit A.' },
        {
          kind: 'list',
          items: [
            '{{term:action-sha-pinning|Pin each action by SHA}} with a version comment: `uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2`.',
            'Let Dependabot or Renovate update the pins, so you still get fixes.',
            'In the organization settings, allow only listed actions.',
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A SHA pin protects only the code of the action. If the pinned action downloads a `latest` image or a script from a URL, that part can still change.',
        },
      ],
    },
    {
      id: '30.4.s3',
      heading: 'Token permissions and secrets',
      blocks: [
        {
          kind: 'p',
          text: 'Set `permissions: contents: read` at the top of each workflow. Then grant write scopes in the job that needs them. {{term:workflow-permissions|Any scope that a block does not list}} gets no access.',
        },
        { kind: 'diagram', diagramId: 'd30-job-permissions', caption: 'Each job gets only the scopes it uses.' },
        {
          kind: 'list',
          items: [
            '`packages: write` only in the publish job.',
            '`id-token: write` only in the jobs that sign or use OIDC to the cloud (lesson 27.3).',
            'Production secrets in an environment with required reviewers, so that only the deploy job after approval can read them.',
            'OIDC instead of long-lived cloud keys.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why is `id-token: write` at the top level a risk, even when no secret exists?',
          answer:
            'Every job can then request an OIDC token. If the cloud role trusts the repository with a loose condition, a test job that runs third-party code can assume the deploy role.',
        },
      ],
    },
    {
      id: '30.4.s4',
      heading: 'Untrusted triggers',
      blocks: [
        {
          kind: 'p',
          text: '`pull_request` from a fork gets no secrets and a read-only {{term:github-token}}. {{term:pull-request-target}} and `workflow_run` run in the base repository context, with secrets. If they check out and run pull-request code, the fork author gets the secrets.',
        },
        { kind: 'diagram', diagramId: 'd30-fork-trigger', caption: 'Step through the same fork code under two triggers.' },
        {
          kind: 'p',
          text: 'This is a {{term:pwn-request}}. Running `npm ci` alone is enough, because it runs install scripts (lesson 15.6). Split the work: an unprivileged `pull_request` build, then a privileged step that treats the build output as untrusted data.',
        },
        {
          kind: 'p',
          text: '{{term:ci-script-injection|Script injection}} is the second trap. `${{ github.event.pull_request.title }}` inside `run:` becomes shell code. Pass the value through an environment variable, and use `"$TITLE"` in the script.',
        },
      ],
    },
    {
      id: '30.4.s5',
      heading: 'Sign, attest, and verify',
      blocks: [
        {
          kind: 'p',
          text: 'Sign the image digest, not the tag. {{term:sigstore-cosign|Sigstore cosign}} uses {{term:keyless-signing}} with the workflow OIDC identity. It records the event in the {{term:rekor-transparency-log}}. {{term:aws-signer|AWS Signer}} signs with Notation.',
        },
        {
          kind: 'p',
          text: 'Add an {{term:artifact-attestation}} for provenance with `actions/attest-build-provenance`. At deploy, an {{term:admission-policy}} in Kyverno or the Sigstore policy-controller checks the signer identity: this repository, this workflow file, the `main` branch.',
        },
        { kind: 'diagram', diagramId: 'd30-sign-verify', caption: 'Step through the chain from build to a running Pod.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A signature that nobody verifies gives no protection. A check that accepts any identity also gives none, because anyone can sign with their own GitHub identity.',
        },
      ],
    },
  ],
  worked: {
    title: 'Harden release.yml and its deploy check',
    problem: [
      {
        kind: 'p',
        text: '`release.yml` has four jobs: test, build, publish, and deploy. It has no `permissions:` block, uses actions by tag, and runs tests on `pull_request_target` with a head checkout. The cluster deploys any image by tag.',
      },
    ],
    steps: [
      { text: 'List the jobs and what each one needs: test reads code; publish pushes and signs; deploy assumes the AWS role.', fade: 0 },
      { text: 'Set top-level `permissions: contents: read`, so every job starts read-only.', fade: 1 },
      { text: 'Pin each third-party action to a full commit SHA with a version comment, and enable Dependabot for `github-actions`.', fade: 1 },
      { text: 'Move tests from `pull_request_target` with a head checkout to `pull_request`.', fade: 0 },
      {
        text: 'In the publish job only, add `packages: write`, `id-token: write`, and `attestations: write`. Add `cosign sign` on the digest and `actions/attest-build-provenance`.',
        fade: 0,
      },
      {
        text: 'Add a Kyverno `verifyImages` rule in `Enforce` mode. It requires the subject `https://github.com/acme/rides/.github/workflows/release.yml@refs/heads/main` and the issuer `https://token.actions.githubusercontent.com`.',
        fade: 2,
      },
      {
        text: 'Order the chain: commit → `pull_request` tests → build → push by digest → sign → attest → admission check → Pod runs.',
        fade: 0,
      },
    ],
    result:
      'Each job has the smallest token. No fork code runs with secrets. The cluster runs only images that `release.yml` on `main` signed.',
  },
  failureModes: [
    {
      title: 'A moved action tag',
      symptom: 'Secrets of the job appear in public workflow logs or reach an unknown host.',
      signals:
        'A workflow log has an unexpected encoded blob after the `changed-files` step. The runner opens a connection to a host that no earlier run used. A GitHub advisory names the action.',
      fix: 'Rotate every secret that the affected workflows could read. Pin actions by SHA. Search old run logs for the blob, and delete them. Allow only listed actions in the organization.',
    },
    {
      title: 'A pwn request',
      symptom: 'A package version appears that no release produced.',
      signals:
        'A pull request from a fork account created yesterday starts a `pull_request_target` run that runs `npm ci` on the head. CloudTrail shows the CI role used at 02:40. npm shows `rides-sdk@3.4.1` published with no matching tag.',
      fix: 'Do not check out the head in privileged triggers. Split into an unprivileged build and a privileged step that treats the build output as untrusted data. Deprecate the bad version and rotate `NPM_TOKEN`.',
    },
    {
      title: 'An unverified deploy',
      symptom: 'The cluster runs an image that CI did not build.',
      signals:
        'The running digest has no attestation: `gh attestation verify oci://... --owner acme` fails. CloudTrail shows `PutImage` on ECR from a human IAM user, `arn:aws:iam::123456789012:user/dev-ana`.',
      fix: 'Add an admission policy in enforce mode. Allow ECR push only for the CI role. Turn on immutable tags in ECR.',
    },
  ],
  drill: {
    id: '30.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent set up CI and release for `rides-api`. Review the two workflows and the Argo CD application together. The organization was created in 2020. Mark the lines with defects.',
    artifact: {
      title: '.github/workflows/ci.yml, .github/workflows/release.yml, deploy/argocd/rides-api.yaml',
      language: 'yaml',
      lines: [
        '# .github/workflows/ci.yml',
        'name: ci',
        'on:',
        '  pull_request_target:',
        '    branches: [main]',
        'jobs:',
        '  test:',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2',
        '        with:',
        '          ref: ${{ github.event.pull_request.head.sha }}',
        '      - run: npm ci && npm test',
        '        env:',
        '          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}',
        '',
        '# .github/workflows/release.yml',
        'name: release',
        'on:',
        '  push:',
        '    tags: ["v*"]',
        'permissions:',
        '  contents: write',
        '  packages: write',
        '  id-token: write',
        'jobs:',
        '  test:',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2',
        '      - uses: some-org/setup-tool@v3',
        '      - run: npm ci && npm test',
        '  publish:',
        '    needs: test',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2',
        '      - uses: docker/login-action@74a5d142397b4f367a81961eba4e8cd7edddf772 # v3.4.0',
        '        with:',
        '          registry: ghcr.io',
        '          username: ${{ github.actor }}',
        '          password: ${{ secrets.GITHUB_TOKEN }}',
        '      - uses: docker/build-push-action@v6',
        '        with:',
        '          push: true',
        '          tags: ghcr.io/acme/rides-api:${{ github.ref_name }}',
        '',
        '# deploy/argocd/rides-api.yaml',
        'apiVersion: argoproj.io/v1alpha1',
        'kind: Application',
        'metadata: { name: rides-api, namespace: argocd }',
        'spec:',
        '  project: rides',
        '  source:',
        '    repoURL: https://github.com/acme/rides-deploy',
        '    targetRevision: main',
        '    path: apps/rides-api',
        '    kustomize:',
        '      images: ["ghcr.io/acme/rides-api:v2.4.1"]',
        '  destination: { server: https://kubernetes.default.svc, namespace: rides }',
        '  syncPolicy: { automated: { prune: true, selfHeal: true } }',
      ],
    },
    defects: [
      {
        lines: [31, 43],
        title: 'Third-party actions pinned by mutable tags',
        why: '`some-org/setup-tool@v3` and `docker/build-push-action@v6` resolve at each run. If an attacker moves the tag, the code runs with the release token and pushes the image. This is how CVE-2025-30066 spread.',
        fix: 'Pin both to a full commit SHA with a version comment. Enable Dependabot for `github-actions` to keep the pins current.',
      },
      {
        lines: [22, 23, 24, 25],
        title: 'Release token permissions are wide for every job, and ci.yml has no block',
        why: 'The top-level block gives `contents: write`, `packages: write`, and `id-token: write` to all jobs. The test job runs `npm ci` and a third-party action with those scopes. `ci.yml` has no block, so in a 2020 organization it gets the old write default.',
        fix: 'Set `permissions: contents: read` at the top of both workflows. Grant `packages: write`, `id-token: write`, and `attestations: write` only in the publish job.',
      },
      {
        lines: [4, 12, 15],
        title: 'Pwn request: fork code runs with NPM_TOKEN',
        why: '`pull_request_target` runs with secrets. The job checks out the head of the fork and runs `npm ci`. Install scripts and tests from any GitHub user then run with `NPM_TOKEN` in the environment.',
        fix: 'Use `pull_request` for tests, with no secrets. If a privileged step is needed, run it in a separate workflow that never executes code from the pull request.',
      },
      {
        lines: [46, 59],
        title: 'No signature or attestation, and deploy by tag with no verification',
        why: 'The publish job pushes by tag with no signing or provenance. Argo CD deploys `v2.4.1` by tag, and no admission policy checks who built it. Anyone who can push to the registry, or move the tag, changes production.',
        fix: 'Sign the digest with cosign keyless and add `actions/attest-build-provenance`. Deploy by digest, and enforce a Kyverno `verifyImages` rule that requires the `release.yml` identity on `main`.',
      },
    ],
    decoys: [
      {
        lines: [10, 30, 37],
        why: '`actions/checkout` is pinned to a full 40-character SHA with the comment `# v4.2.2`. This is the correct pin format.',
      },
    ],
    explanation:
      'Each file looks like a normal agent workflow. The defects connect. A moved tag or a fork PR gets code into a job, and the wide token lets it publish. Then the deploy runs whatever the tag points to. Read the whole chain, from trigger to cluster.',
  },
  retrieval: [
    {
      id: '30.4.r1',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A fork pull request changes `package.json` to add a `postinstall` script. The repository has three workflows. Which one gives that script the repository secrets?',
      options: [
        {
          id: 'a',
          text: 'A `pull_request_target` workflow that checks out `github.event.pull_request.head.sha` and runs `npm ci`.',
          correct: true,
          why: 'The trigger runs in the base context with secrets. The checkout brings the fork code, and `npm ci` runs its install scripts.',
        },
        {
          id: 'b',
          text: 'A `pull_request` workflow that runs `npm ci` and `npm test`.',
          correct: false,
          why: 'Fork runs under `pull_request` get no secrets and a read-only token. The script runs, but it has nothing to steal.',
        },
        {
          id: 'c',
          text: 'A `pull_request_target` workflow that only adds a label, with the default checkout of the base.',
          correct: false,
          why: 'With no head checkout, the job runs only base repository code. The fork script never runs.',
        },
        {
          id: 'd',
          text: 'None of them, because GitHub blocks install scripts from forks.',
          correct: false,
          why: 'GitHub does not inspect `npm` scripts. The trigger and the checkout decide what runs with which rights.',
        },
      ],
      explanation:
        'Ask two questions for each trigger: does it have secrets, and does it run code from the pull request? Both "yes" is a pwn request.',
    },
    {
      id: '30.4.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the build-to-deploy chain in order, so that the cluster runs only images that the release workflow built.',
      items: [
        { id: 'a', text: 'Merge the reviewed commit to `main`.' },
        { id: 'b', text: 'The publish job builds the image.' },
        { id: 'c', text: 'Push the image to the registry, and record the digest that the push returns.' },
        { id: 'd', text: 'Sign the digest with cosign keyless and attach the build provenance attestation, both with the workflow OIDC identity.' },
        { id: 'e', text: 'The admission policy verifies the signature and the identity when the Pod is created.' },
        { id: 'f', text: 'The Pod runs the verified digest.' },
      ],
      explanation:
        'cosign and the attestation action work on a digest in a registry, so the push comes before signing. Verification must happen at the last gate before the Pod runs, or a later change can skip it.',
    },
    {
      id: '30.4.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write the `permissions:` spec for `release.yml`. The jobs are `test` (runs tests) and `build` (builds the image, no push). Then `publish` pushes to GHCR, signs with cosign keyless, and attests provenance. Last, `deploy` assumes an AWS role through OIDC in environment `production`. Give the top-level block and each job block.',
      modelAnswer: [
        'Top level: `permissions: contents: read`. Every job starts read-only.',
        '`test` and `build`: no block, so they inherit `contents: read`. They get no secrets.',
        '`publish`: `contents: read`, `packages: write`, `id-token: write` (keyless signing), and `attestations: write`.',
        '`deploy`: `contents: read` and `id-token: write`. It runs in environment `production` with required reviewers.',
        'The AWS role trust policy checks `sub` = `repo:acme/rides:environment:production` (lesson 27.3).',
      ],
      rubric: [
        { id: 'r1', text: 'The top level is read-only (`contents: read` or `{}`).' },
        { id: 'r2', text: 'Test and build jobs have no write scope.' },
        { id: 'r3', text: '`packages: write` is only in the publish job.' },
        { id: 'r4', text: '`id-token: write` is only in the publish and deploy jobs.' },
        { id: 'r5', text: '`attestations: write` is in the publish job.' },
        { id: 'r6', text: 'Deploy uses an environment with required reviewers, and the cloud trust is bound to it.' },
      ],
      passCount: 4,
      explanation:
        'A good permissions spec grants each scope to exactly one job that needs it. The environment gate and the OIDC `sub` condition make the deploy role usable only after approval.',
    },
    {
      id: '30.4.r4',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent wrote the lint workflow for the public `rides-sdk` repository. Review it. Mark the lines with defects, or approve it.',
      artifact: {
        title: '.github/workflows/lint.yml',
        language: 'yaml',
        lines: [
          'name: lint',
          'on:',
          '  pull_request:',
          '    branches: [main]',
          'permissions:',
          '  contents: read',
          'jobs:',
          '  lint:',
          '    runs-on: ubuntu-24.04',
          '    timeout-minutes: 10',
          '    steps:',
          '      - uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2',
          '      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0',
          '        with:',
          '          node-version: 22',
          '      - run: npm ci',
          '      - run: npm run lint',
        ],
      },
      defects: [],
      explanation:
        'Approve. The workflow runs fork code, but on `pull_request`, so it gets no secrets and a read-only token (lines 3 and 5–6). `npm ci` on line 16 runs install scripts from the fork, but they have nothing to steal. Both actions are pinned by full SHA. Lines 3 and 16 look suspicious, but they are correct here.',
    },
    {
      id: '30.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'A workflow step is `run: echo "Checking ${{ github.event.pull_request.title }}"`. What is the risk, and what is the fix?',
      options: [
        {
          id: 'a',
          text: 'Script injection. Set `env: TITLE: ${{ github.event.pull_request.title }}` and use `echo "Checking $TITLE"`.',
          correct: true,
          why: 'GitHub pastes the expression into the script before the shell starts. A title with `"; curl ... | sh; "` becomes code. An environment variable stays data.',
        },
        {
          id: 'b',
          text: 'No risk, because the value is inside double quotes.',
          correct: false,
          why: 'The attacker closes the quotes in the title. Quotes do not protect text that becomes part of the script itself.',
        },
        {
          id: 'c',
          text: 'Information disclosure of the title. Remove the echo.',
          correct: false,
          why: 'The title is public. The risk is code execution in the runner, not disclosure.',
        },
        {
          id: 'd',
          text: 'Script injection. Fix it by pinning the action by SHA.',
          correct: false,
          why: 'No action is involved. The expression in `run:` is the sink.',
        },
      ],
      explanation: 'Treat event fields as untrusted input. Pass them to scripts only through environment variables.',
    },
  ],
  checklist: [
    'Is every third-party action pinned to a full commit SHA, and does a bot keep the pins current?',
    'Does each workflow set read-only `permissions:` at the top and grant write scopes per job?',
    'Does any privileged trigger (`pull_request_target`, `workflow_run`) check out or run pull-request code?',
    'Do `run:` steps use event fields only through environment variables?',
    'Is each released artifact signed and attested, and does deploy reject an artifact without a valid signature from the expected workflow identity?',
  ],
  glossary: [
    'software-supply-chain',
    'slsa-build-track',
    'artifact-attestation',
    'third-party-action',
    'action-sha-pinning',
    'github-token',
    'workflow-permissions',
    'pull-request-target',
    'pwn-request',
    'ci-script-injection',
    'keyless-signing',
    'sigstore-cosign',
    'rekor-transparency-log',
    'admission-policy',
    'aws-signer',
  ],
};
