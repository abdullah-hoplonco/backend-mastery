import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'pipeline-stage',
    term: 'Pipeline stage',
    definition:
      'One step of a CI/CD pipeline, such as build, test, publish, deploy to staging, verify, approve, or deploy to production. A stage runs only when the stage before it passes.',
    aws: 'CodePipeline stage',
    gcp: 'Cloud Build step, Cloud Deploy target',
    azure: 'Azure Pipelines stage',
  },
  {
    id: 'deploy-gate',
    term: 'Deploy gate',
    definition:
      'A check that must pass before a change moves to the next stage. Examples are tests, a staging verification, and a person who approves the plan.',
  },
  {
    id: 'oidc-federation-ci',
    term: 'OIDC federation (CI)',
    definition:
      'A CI job gets a signed token from the CI provider and exchanges it for short-lived cloud credentials. No long-lived access key exists in the CI system.',
    aws: 'IAM OIDC identity provider and role',
    gcp: 'Workload Identity Federation',
    azure: 'Microsoft Entra workload identity federation',
  },
  {
    id: 'assume-role-with-web-identity',
    term: 'AssumeRoleWithWebIdentity',
    definition:
      'The STS call that takes an OIDC token and a role ARN. STS checks the token signature and the trust policy conditions, then returns temporary credentials.',
    aws: 'sts:AssumeRoleWithWebIdentity',
  },
  {
    id: 'sub-claim',
    term: 'sub (subject) claim',
    definition:
      'The token claim that names the caller. For GitHub Actions it names the repository and the context, such as `repo:acme/orders:environment:production`.',
  },
  {
    id: 'environment-protection-rule',
    term: 'Environment protection rule',
    definition:
      'A rule on a CI environment, such as `production`, that a job must pass before it starts. Examples are required reviewers, a wait timer, and a list of allowed branches.',
  },
  {
    id: 'concurrency-group',
    term: 'Concurrency group',
    definition:
      'A CI setting that lets only one run with the same group name be active. In GitHub Actions, a new pending run replaces an older pending run in the group.',
  },
  {
    id: 'plan-role',
    term: 'Plan role',
    definition:
      'The cloud role of the pull-request plan job. It can read resources and the state, and it has no rights to change production.',
  },
  {
    id: 'apply-role',
    term: 'Apply role',
    definition:
      'The cloud role of the job that applies a reviewed, saved plan to one environment. Only that environment job, on the main branch, can assume it.',
  },
  {
    id: 'deploy-role',
    term: 'Deploy role',
    definition:
      'The cloud role that a release job uses to deploy an image digest to one environment. It has no rights to change infrastructure.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-3-pipeline',
    title: 'Stages and gates from commit to production',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'build', kind: 'process', label: 'build', sub: 'one time', col: 0, row: 0 },
      { id: 'test', kind: 'process', label: 'test', col: 1, row: 0 },
      { id: 'reg', kind: 'datastore', label: 'ECR digest', sub: 'sha256:9f1c…', col: 2, row: 0 },
      { id: 'stg', kind: 'service', label: 'staging deploy', col: 3, row: 0 },
      { id: 'ver', kind: 'process', label: 'verify', sub: 'smoke, SLO', col: 3, row: 1 },
      { id: 'appr', kind: 'client', label: 'approver', sub: 'environment rule', col: 2, row: 1 },
      { id: 'prod', kind: 'service', label: 'prod deploy', sub: 'same digest', col: 1, row: 1 },
      { id: 'rb', kind: 'process', label: 'rebuild', sub: 'in prod job', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'build', to: 'test', kind: 'sync' },
      { id: 'e2', from: 'test', to: 'reg', kind: 'sync', label: 'push' },
      { id: 'e3', from: 'reg', to: 'stg', kind: 'sync', label: 'digest' },
      { id: 'e4', from: 'stg', to: 'ver', kind: 'sync' },
      { id: 'e5', from: 'ver', to: 'appr', kind: 'sync', label: 'pass' },
      { id: 'e6', from: 'appr', to: 'prod', kind: 'sync', label: 'approve' },
      { id: 'e7', from: 'rb', to: 'prod', kind: 'sync', label: 'new image' },
    ],
    failures: ['e7'],
    steps: [
      {
        caption: 'The pipeline builds the image one time, tests it, and pushes it. The registry returns a digest.',
        active: ['build', 'test', 'reg', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Staging deploys that digest. The verify stage runs smoke tests and checks the SLO signals.',
        active: ['reg', 'stg', 'ver', 'e3', 'e4'],
        packet: 'e3',
      },
      {
        caption: 'A person approves through the environment rule. Production deploys the same digest that staging verified.',
        active: ['ver', 'appr', 'prod', 'e5', 'e6'],
        packet: 'e6',
      },
      {
        caption: 'A rebuild in the production job makes a new image that no test ran against.',
        active: ['rb', 'prod', 'e7'],
        failed: ['e7'],
        packet: 'e7',
      },
    ],
  },
  {
    id: 'd27-3-oidc',
    title: 'OIDC federation from a CI job to an AWS role',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'gh', kind: 'external', label: 'GitHub OIDC', sub: 'signs tokens', col: 0, row: 0 },
      { id: 'job', kind: 'process', label: 'CI job', sub: 'id-token: write', col: 1, row: 0 },
      { id: 'sts', kind: 'service', label: 'AWS STS', sub: 'checks trust', col: 2, row: 0 },
      { id: 'role', kind: 'service', label: 'deploy-prod', sub: 'role', col: 3, row: 0 },
      { id: 'tok', kind: 'note', label: 'token claims', sub: 'aud, sub, repo', col: 0, row: 1 },
      { id: 'evil', kind: 'client', label: 'foreign repo', sub: 'own valid token', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'gh', to: 'job', kind: 'reply', label: 'token' },
      { id: 'e2', from: 'job', to: 'sts', kind: 'sync', label: 'assume role' },
      { id: 'e3', from: 'sts', to: 'role', kind: 'link', label: 'trust policy' },
      { id: 'e4', from: 'evil', to: 'sts', kind: 'sync', label: 'wildcard sub' },
      { id: 'e5', from: 'gh', to: 'tok', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The job asks the GitHub OIDC provider for a token. The token has `aud = sts.amazonaws.com` and a `sub` that names the repository and context.',
        active: ['gh', 'job', 'tok', 'e1', 'e5'],
        packet: 'e1',
      },
      {
        caption: 'The job calls `AssumeRoleWithWebIdentity`. STS checks the signature and every condition in the trust policy.',
        active: ['job', 'sts', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'If the conditions match, STS returns credentials for the role that expire in about 1 hour.',
        active: ['sts', 'role', 'e3'],
      },
      {
        caption: 'A foreign repository makes its own `production` environment. Its token matches `repo:*:environment:production`, so STS gives it the role.',
        active: ['evil', 'sts', 'role', 'e4'],
        failed: ['e4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd27-3-promotion',
    title: 'Promote one digest, not a tag',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'reg', kind: 'datastore', label: 'ECR', sub: 'sha256:9f1c…', col: 1, row: 0 },
      { id: 'stg', kind: 'service', label: 'staging', sub: 'sha256:9f1c…', col: 0, row: 1 },
      { id: 'prod', kind: 'service', label: 'production', sub: 'sha256:9f1c…', col: 1, row: 1 },
      { id: 'tag', kind: 'datastore', label: 'tag :prod', sub: 'rebuilt image', col: 2, row: 0 },
      { id: 'prod2', kind: 'service', label: 'production', sub: 'sha256:a07e…', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'reg', to: 'stg', kind: 'link', label: 'deploy' },
      { id: 'e2', from: 'reg', to: 'prod', kind: 'link', label: 'promote' },
      { id: 'e3', from: 'tag', to: 'prod2', kind: 'link', label: 'other image' },
    ],
    failures: ['e3'],
  },
];

export const lesson: Lesson = {
  id: '27.3',
  title: 'CI/CD pipelines and artifact promotion',
  minutes: 24,
  objectives: [
    'Find pipeline defects, including an OIDC trust condition that lets any repository assume the deploy role.',
    'Order the stages of a pipeline that builds once and promotes one artifact from staging to production.',
    'Label which identity each pipeline job uses, and give each identity the minimum rights.',
  ],
  pretest: [
    {
      id: '27.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The trust policy of the AWS role `deploy-prod` allows `sts:AssumeRoleWithWebIdentity` from the GitHub OIDC provider. It requires `aud = sts.amazonaws.com` and `sub` like `repo:*:environment:production`. The `production` environment of `acme/orders` has required reviewers. Who can assume the role?',
      options: [
        {
          id: 'a',
          text: 'A job in any repository on GitHub that sets `environment: production` and knows the role ARN.',
          correct: true,
          why: 'The `*` matches every owner and repository. Anyone can make a repository with an environment called `production`, and its token matches.',
        },
        {
          id: 'b',
          text: 'Only jobs in `acme/orders` that pass the required reviewers.',
          correct: false,
          why: 'Environment rules belong to one repository. The trust policy does not check which repository owns the environment.',
        },
        {
          id: 'c',
          text: 'Only jobs in repositories of the company organization.',
          correct: false,
          why: 'The organization is part of the `sub` value, but the `*` matches any owner. The OIDC provider is shared by all of GitHub.',
        },
      ],
      explanation:
        'The `aud` claim says which service the token is for. The `sub` claim says who is calling. Match `sub` exactly, with the repository name, and use `StringEquals`.',
    },
    {
      id: '27.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The staging job and the production job each run `docker build` on the same commit, one hour apart. Do the two jobs deploy the same image?',
      options: [
        {
          id: 'a',
          text: 'Not reliably. The base image tag, the resolved dependencies, and the build metadata can differ, so the digests differ.',
          correct: true,
          why: 'A build reads mutable inputs such as `node:22-slim` and the package registry. Production then runs bytes that no test ran against.',
        },
        {
          id: 'b',
          text: 'Yes, because the commit is the same.',
          correct: false,
          why: 'The commit fixes your code only. The base image and unlocked dependencies can change between builds.',
        },
        {
          id: 'c',
          text: 'Yes, if both jobs push the same tag.',
          correct: false,
          why: 'A mutable tag can point to a different image after each push. The same tag name says nothing about the content.',
        },
      ],
      explanation:
        'Build one time, record the digest, and deploy that digest to every environment.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent replaces the long-lived CI access key (14.7) with OIDC. The trust policy of `deploy-prod` checks `aud`, and it matches `sub` with `StringLike` against `repo:*:environment:production`. The agent comment says that the production environment has required reviewers. The pull request merges.',
    },
    {
      kind: 'p',
      text: 'Three weeks later, a security scan finds CloudTrail `AssumeRoleWithWebIdentity` events for `deploy-prod`. The subject is `repo:unknown-user/test:environment:production`. That repository is not in the company organization.',
    },
    {
      kind: 'p',
      text: 'In the same workflow, the production job runs `docker build` again and pushes `orders-api:prod`. Production runs an image that no test ran against.',
    },
  ],
  segments: [
    {
      id: '27.3.s1',
      heading: 'Stages and gates',
      blocks: [
        {
          kind: 'p',
          text: 'A pipeline turns a commit into a running release through a sequence of {{term:pipeline-stage|stages}}. Each {{term:deploy-gate|deploy gate}} stops a bad change before more users see it.',
        },
        { kind: 'diagram', diagramId: 'd27-3-pipeline', caption: 'Step through the stages and the gates.' },
        {
          kind: 'p',
          text: 'Infrastructure changes need their own gates. The plan on the pull request is for review only. The plan that gets applied must come from the merge commit.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Plan on the pull request, and review that plan.',
            'After the merge, plan again on the merge commit with `-out=tfplan`.',
            'A person approves that saved plan.',
            'Apply the saved file with `terraform apply tfplan` (17.5).',
          ],
        },
        {
          kind: 'p',
          text: 'The pull-request plan can differ from the merge plan, because `main` moved in between. Serialize applies per state with a {{term:concurrency-group|concurrency group}}. Terraform refuses a {{term:saved-plan|saved plan}} that is stale.',
        },
      ],
    },
    {
      id: '27.3.s2',
      heading: 'Build once, promote the digest',
      blocks: [
        {
          kind: 'p',
          text: 'Build the image one time and record its {{term:image-digest|digest}} (15.2). Deploy that digest to staging, then to production. This is {{term:image-promotion|image promotion}}. Put the differences between environments in deploy-time config, not in the image.',
        },
        { kind: 'diagram', diagramId: 'd27-3-promotion', caption: 'Staging and production run the same digest. A rebuilt tag runs other bytes.' },
        {
          kind: 'p',
          text: 'A rebuild per environment can pull new base layers or new dependencies. Set the registry to {{term:tag-immutability|immutable tags}} as a second guard, so nobody can push new bytes under a released tag.',
        },
        {
          kind: 'ask',
          question: 'How can a production job prove that its digest passed staging?',
          answer:
            'It reads the digest from the record of the staging deploy, such as a deploy event or a release record. The job fails when that digest has no staging pass. It never takes a tag name as input.',
        },
      ],
    },
    {
      id: '27.3.s3',
      heading: 'OIDC federation for the pipeline',
      blocks: [
        {
          kind: 'p',
          text: 'With {{term:oidc-federation-ci|OIDC federation}}, the CI job gets a signed token and calls {{term:assume-role-with-web-identity|AssumeRoleWithWebIdentity}}. STS returns {{term:temporary-credentials|temporary credentials}}, so no long-lived key exists.',
        },
        { kind: 'diagram', diagramId: 'd27-3-oidc', caption: 'Step through the token exchange and the foreign caller.' },
        {
          kind: 'p',
          text: 'The {{term:aud-claim|aud claim}} is the same for every GitHub user, so it proves nothing about the caller. The {{term:sub-claim|sub claim}} names the repository and the context. Match `sub` exactly with `StringEquals`.',
        },
        {
          kind: 'table',
          head: ['Trigger', '`sub` value'],
          rows: [
            ['Push to `main`, no environment', '`repo:acme/orders:ref:refs/heads/main`'],
            ['Job with `environment: production`', '`repo:acme/orders:environment:production`'],
            ['Pull request', '`repo:acme/orders:pull_request`'],
            ['Tag push', '`repo:acme/orders:ref:refs/tags/v2.3.0`'],
          ],
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Trust policy condition for deploy-prod',
            language: 'json',
            lines: [
              '"Condition": {',
              '  "StringEquals": {',
              '    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",',
              '    "token.actions.githubusercontent.com:sub": "repo:acme/orders:environment:production"',
              '  }',
              '}',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A job that sets `environment:` gets the environment form of `sub`, not the branch form. A wildcard such as `repo:acme/*` trusts every repository, branch, and pull request in the organization.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'AWS IAM now refuses a new GitHub trust policy with no `sub` condition. Older roles can still have one. A wide wildcard in `sub` is the same defect in a new form, so read the value, not only the key.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'GitHub repositories created after 15 July 2026 get a `sub` with fixed numeric IDs, such as `repo:acme@1234/orders@5678:…`. Older repositories keep the name form unless the owner opts in. `acme/orders` is an older repository.',
        },
      ],
    },
    {
      id: '27.3.s4',
      heading: 'One identity per job, per environment',
      blocks: [
        {
          kind: 'p',
          text: 'The pull-request plan job runs code from the branch. Providers run, and an `external` data source can run any program. So a plan is not read-only for security. Give it a {{term:plan-role|plan role}} with read rights and no write rights in production.',
        },
        {
          kind: 'table',
          head: ['Job', 'Trigger', '`sub` value', 'Role and rights', 'Approval'],
          rows: [
            ['PR plan', 'pull request', '`…:pull_request`', 'Plan role: read resources and state', 'None'],
            ['Image build', 'push to `main`', '`…:ref:refs/heads/main`', 'Push to one ECR repository', 'None'],
            ['Infra apply', 'merge, environment', '`…:environment:production`', '{{term:apply-role|Apply role}} for the prod account', 'Required reviewers'],
            ['Prod deploy', 'after staging pass', '`…:environment:production`', '{{term:deploy-role|Deploy role}}: update one service', 'Required reviewers'],
          ],
        },
        {
          kind: 'p',
          text: 'Protect the production environment with an {{term:environment-protection-rule|environment protection rule}}: required reviewers, and only `main` may deploy. The workflow needs `permissions: id-token: write` to request the token.',
        },
        {
          kind: 'ask',
          question: 'Why must the infrastructure apply and the image deploy use different roles?',
          answer:
            'The deploy job only updates a service to a new digest. If it has the apply rights, a defect or a compromised step in the deploy job can change networks, IAM, and databases. Separate roles limit the blast radius of each job.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the trust and the stage order for the orders production deploy',
    problem: [
      {
        kind: 'p',
        text: 'The `acme/orders` repository needs a production pipeline for the service image and its Terraform. Write the trust condition of `deploy-prod`, and order the stages so that production runs the staging digest.',
      },
    ],
    steps: [
      {
        text: 'List the jobs: PR plan, merge plan, production apply, image build, staging deploy, production deploy.',
        fade: 0,
      },
      {
        text: 'Give each job its trigger and its `sub` value. Only jobs with `environment: production` get the production form.',
        fade: 0,
      },
      {
        text: 'Write the `deploy-prod` trust: `StringEquals` on `aud = sts.amazonaws.com` and `sub = repo:acme/orders:environment:production`.',
        fade: 1,
      },
      {
        text: 'Order the stages: build once, push, deploy the digest to staging, verify, approve, deploy the same digest to production.',
        fade: 1,
      },
      {
        text: 'Add the gates: required reviewers on `production`, a `main`-only branch rule, and one concurrency group per state.',
        fade: 0,
      },
      {
        text: 'Test the trust against three callers. A fork pull request gets `…:pull_request`. Another repository has another `repo:`. `main` with no environment gets `…:ref:refs/heads/main`. Only the environment job matches.',
        fade: 2,
      },
    ],
    result:
      'Only the reviewed production job of `acme/orders` can assume `deploy-prod`, and it deploys the digest that staging verified.',
  },
  failureModes: [
    {
      title: 'Foreign repository assumes the role',
      symptom: 'Sessions of the production deploy role appear that no company pipeline started.',
      signals:
        'CloudTrail `AssumeRoleWithWebIdentity` events with `"subjectFromWebIdentityToken": "repo:unknown-user/test:environment:production"`. The trust policy has `StringLike` with `*` in `sub`, or an old role has a condition on `aud` only.',
      fix: 'Treat it as a credential incident (32.7). Restrict `sub` with `StringEquals`. Review every API call that the foreign sessions made.',
    },
    {
      title: 'Untested artifact in production',
      symptom: 'Production fails with an error that staging never showed. The code commit is the same in both environments.',
      signals:
        'The production image digest is not in the staging deploy events. The production job log has `docker build` and `docker push …:prod`.',
      fix: 'Deploy by digest from the staging record. Set tag immutability. Make the production job fail when the digest has no staging pass.',
    },
    {
      title: 'Two applies in a race',
      symptom: 'The infrastructure in production does not match the plan that the reviewer approved.',
      signals:
        'One run applies a plan made before another merge. The approved plan does not match the apply output, or the apply fails with `Saved plan is stale`.',
      fix: 'Use one concurrency group per state. Plan on the merge commit, and apply only that saved plan.',
    },
  ],
  drill: {
    id: '27.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the deploy workflow and the production deploy role for `acme/orders`. Mark each line that lets the wrong identity deploy, or that sends untested or unreviewed changes to production.',
    artifact: {
      title: '.github/workflows/deploy.yml and infra/iam-deploy.tf',
      language: 'yaml',
      lines: [
        'name: deploy',
        'on:',
        '  push:',
        '    branches: [main]',
        'permissions:',
        '  id-token: write',
        '  contents: read',
        'jobs:',
        '  build:',
        '    runs-on: ubuntu-24.04',
        '    outputs:',
        '      digest: ${{ steps.push.outputs.digest }}',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: aws-actions/configure-aws-credentials@v4',
        '        with: { role-to-assume: "arn:aws:iam::222233334444:role/ecr-push", aws-region: us-east-1 }',
        '      - id: push',
        '        run: ./ci/build-and-push.sh orders-api # writes digest=sha256:... to GITHUB_OUTPUT',
        '  deploy-staging:',
        '    needs: build',
        '    environment: staging',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: aws-actions/configure-aws-credentials@v4',
        '        with: { role-to-assume: "arn:aws:iam::333344445555:role/deploy-staging", aws-region: us-east-1 }',
        '      - run: ./ci/deploy.sh staging "orders-api@${{ needs.build.outputs.digest }}"',
        '  infra-prod:',
        '    needs: deploy-staging',
        '    environment: production',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: aws-actions/configure-aws-credentials@v4',
        '        with: { role-to-assume: "arn:aws:iam::444455556666:role/tf-apply-prod", aws-region: us-east-1 }',
        '      - run: terraform -chdir=infra/prod init -input=false',
        '      - run: terraform -chdir=infra/prod apply -auto-approve -input=false # plan was reviewed on the PR',
        '  deploy-prod:',
        '    needs: infra-prod',
        '    environment: production',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: aws-actions/configure-aws-credentials@v4',
        '        with: { role-to-assume: "arn:aws:iam::444455556666:role/deploy-prod", aws-region: us-east-1 }',
        '      - run: docker build -t "$ECR/orders-api:prod" . && docker push "$ECR/orders-api:prod"',
        '      - run: ./ci/deploy.sh production "orders-api:prod"',
        '',
        '# --- infra/iam-deploy.tf ---',
        'resource "aws_iam_role" "deploy_prod" {',
        '  name = "deploy-prod"',
        '  assume_role_policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [{',
        '      Effect    = "Allow"',
        '      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }',
        '      Action    = "sts:AssumeRoleWithWebIdentity"',
        '      Condition = {',
        '        StringEquals = {',
        '          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"',
        '        }',
        '        StringLike = {',
        '          "token.actions.githubusercontent.com:sub" = "repo:*:environment:production" # env has required reviewers',
        '        }',
        '      }',
        '    }]',
        '  })',
        '}',
      ],
    },
    defects: [
      {
        lines: [62, 63],
        title: 'The sub wildcard matches any repository on GitHub, so any repository can assume deploy-prod',
        why: '`repo:*` matches every owner and repository. Anyone can make a repository with an environment called `production` and get a matching token. The reviewers of `acme/orders` protect only that repository.',
        fix: 'Use `StringEquals` on `sub = repo:acme/orders:environment:production`. Review CloudTrail for foreign sessions.',
      },
      {
        lines: [46, 47],
        title: 'The production job rebuilds the image and deploys a mutable tag',
        why: 'The new build can pull other base layers and dependencies. Production then runs bytes that staging never verified, and the tag `:prod` can change under the deploy.',
        fix: 'Remove the build. Deploy `orders-api@${{ needs.build.outputs.digest }}`, the digest that staging verified. Set tag immutability on the repository.',
      },
      {
        lines: [37],
        title: 'The apply runs with -auto-approve, no saved plan, and no concurrency group',
        why: 'The reviewed plan ran on the pull-request head. The apply makes a new plan on the merge commit and applies it with no review. Two merges can also apply in parallel on one state.',
        fix: 'Plan on the merge commit with `-out=tfplan`, have a person approve that plan, and apply the file. Add `concurrency: { group: tf-prod, cancel-in-progress: false }`.',
      },
    ],
    decoys: [
      {
        lines: [6, 7],
        why: 'This is correct. The jobs need `id-token: write` to request the OIDC token, and the rest of the token rights are read-only.',
      },
    ],
    explanation:
      'The three defects stack. Any repository can get the production role. The production job deploys an image that no test ran. The infrastructure apply runs a plan that nobody saw. Each fix is small, and each one closes a path to an unreviewed change in production.',
  },
  retrieval: [
    {
      id: '27.3.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      prompt: 'Match each GitHub Actions trigger to the `sub` claim that its OIDC token carries for the repository `acme/orders`.',
      pairs: [
        { id: 'a', left: 'A job with `environment: production`', right: '`repo:acme/orders:environment:production`' },
        { id: 'b', left: 'A push to `main` in a job with no environment', right: '`repo:acme/orders:ref:refs/heads/main`' },
        { id: 'c', left: 'A `pull_request` event with no environment', right: '`repo:acme/orders:pull_request`' },
        { id: 'd', left: 'A push of the tag `v2.3.0` with no environment', right: '`repo:acme/orders:ref:refs/tags/v2.3.0`' },
      ],
      explanation:
        'The `sub` form depends on the context. A trust that expects the branch form never matches an environment job, so agents often widen it with a wildcard. Match the exact form instead.',
    },
    {
      id: '27.3.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the stages of a pipeline that builds once and promotes one image in order.',
      items: [
        { id: 'a', text: 'Build the image and run the unit tests.' },
        { id: 'b', text: 'Push the image and record its digest.' },
        { id: 'c', text: 'Deploy the digest to staging.' },
        { id: 'd', text: 'Verify staging with smoke tests and SLO signals.' },
        { id: 'e', text: 'A person approves the production environment.' },
        { id: 'f', text: 'Deploy the same digest to production.' },
      ],
      explanation:
        'Every stage after the push uses the recorded digest. No stage after the push builds or retags.',
    },
    {
      id: '27.3.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'The trust of `deploy-prod` has `StringEquals` on `aud` and `StringLike` on `sub = repo:acme/orders:*`. Which jobs can assume the role?',
      options: [
        {
          id: 'a',
          text: 'Every job in `acme/orders`: any branch, any environment, and pull requests from branches in the repository.',
          correct: true,
          why: 'The wildcard matches every context of the repository. A pull-request job that runs unreviewed branch code gets production rights.',
        },
        {
          id: 'b',
          text: 'Only jobs on `main`, because the workflow triggers only on `main`.',
          correct: false,
          why: 'The trust policy does not read the workflow file. Any workflow in the repository, on any trigger, can request a token.',
        },
        {
          id: 'c',
          text: 'Jobs in any repository of the `acme` organization.',
          correct: false,
          why: 'The repository name is fixed as `acme/orders`. Only `repo:acme/*` would match the whole organization.',
        },
      ],
      explanation:
        'Fix the context, not only the repository. Use `StringEquals` with the environment form for production.',
    },
    {
      id: '27.3.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent says: "The pull-request job only runs `terraform plan`, so it can use the production apply role. A plan changes nothing." What is wrong?',
      options: [
        {
          id: 'a',
          text: 'The plan runs code from the branch. An `external` data source or a changed provider can call any API with the role.',
          correct: true,
          why: 'Unreviewed branch code runs during the plan with the credentials of the job. With the apply role, it can change or destroy production.',
        },
        {
          id: 'b',
          text: 'Nothing is wrong. `terraform plan` never calls a write API.',
          correct: false,
          why: 'Terraform itself does not apply during a plan, but the code that the plan runs is not limited to read calls.',
        },
        {
          id: 'c',
          text: 'The plan holds the state lock for too long.',
          correct: false,
          why: 'Lock time is a cost, not a security defect. The issue is the rights of the role.',
        },
      ],
      explanation:
        'Give the plan job a plan role with read rights only. Keep the apply role for the reviewed job on `main`.',
    },
    {
      id: '27.3.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The apply job has `concurrency: { group: tf-prod, cancel-in-progress: false }`. Three pull requests merge within one minute. Run 1 is applying. What happens to runs 2 and 3?',
      options: [
        {
          id: 'a',
          text: 'Run 2 waits. When run 3 arrives, it replaces run 2. Run 3 starts after run 1 and plans on its own merge commit, which includes all three changes.',
          correct: true,
          why: 'A group keeps one active run and one pending run. A newer pending run cancels the older one. The last commit contains the earlier merges.',
        },
        {
          id: 'b',
          text: 'All three runs apply in parallel.',
          correct: false,
          why: 'That is the behavior with no concurrency group. The group makes the runs serial.',
        },
        {
          id: 'c',
          text: 'Runs 2 and 3 wait, then each one applies in order.',
          correct: false,
          why: 'GitHub Actions keeps only one pending run per group. It does not keep a queue of runs.',
        },
      ],
      explanation:
        'One group per state keeps applies serial. Planning on the merge commit makes the replaced run safe, because the later commit contains its change.',
    },
  ],
  checklist: [
    'Each OIDC trust matches `sub` exactly to one repository and one environment or branch, with `StringEquals`.',
    'Production deploys the same digest that staging verified, with no rebuild and no mutable tag.',
    'The apply uses a saved plan from the merge commit, approved by a person, in one concurrency group per state.',
    'The pull-request plan job uses a role with no write rights in production.',
    'The production environment allows only `main` and has required reviewers.',
  ],
  glossary: [
    'pipeline-stage',
    'deploy-gate',
    'oidc-federation-ci',
    'assume-role-with-web-identity',
    'sub-claim',
    'environment-protection-rule',
    'concurrency-group',
    'plan-role',
    'apply-role',
    'deploy-role',
  ],
};
