import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'agent-identity',
    term: 'Agent identity',
    definition:
      'A separate identity for each agent task, never a human credential. The audit trail then shows which actions the agent took and for which task.',
    aws: 'IAM role session with a source identity',
    gcp: 'Service account (impersonation, Workload Identity Federation)',
    azure: 'Managed identity, Microsoft Entra workload identity federation',
  },
  {
    id: 'credential-blast-radius',
    term: 'Credential blast radius',
    definition:
      'What a leaked or misused credential can do: its scope (actions and resources) × its lifetime × its reach (repositories, accounts, environments).',
  },
  {
    id: 'github-app-installation-token',
    term: 'GitHub App installation token',
    definition:
      'A token that a GitHub App gets for one installation. It is limited to the repositories and permissions of that installation, can be narrowed further, and expires after 1 hour.',
  },
  {
    id: 'ruleset-bypass-list',
    term: 'Ruleset bypass list',
    definition:
      'The `bypass_actors` field of a GitHub ruleset: the roles, teams, and apps that may skip its rules. An agent app with `bypass_mode: always` can merge with no review.',
  },
  {
    id: 'required-workflow',
    term: 'Required workflow',
    definition:
      'A CI workflow that an organization ruleset requires on pull requests and that lives outside the repository under review. A PR cannot edit it to make its own check pass.',
  },
  {
    id: 'code-owner-review',
    term: 'Code owner review',
    definition:
      'A required approval from an owner listed in `CODEOWNERS` for the paths that a PR changes. It puts a named human between an agent and paths such as `infra/` and `.github/`.',
  },
  {
    id: 'weakened-control',
    term: 'Weakened control',
    definition:
      'A change of a security setting from secure to insecure, or the delete or replace of a control resource. Examples: an S3 public access block, deletion protection.',
  },
  {
    id: 'plan-policy-rule',
    term: 'Policy rule (plan)',
    definition:
      'A rule, for example in Rego, that reads the plan JSON and denies changes such as a weakened control. CI runs it before the apply.',
  },
  {
    id: 'fixture-plan',
    term: 'Fixture plan',
    definition:
      'A small plan JSON file made for a policy test, with one known change: an update, a delete, or a replace. Tests run the rule against each fixture.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd35-agent-identity',
    title: 'One identity per agent task',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ag', kind: 'process', label: 'agent task 8812', sub: 'via broker', col: 0, row: 0 },
      { id: 'st', kind: 'service', label: 'AWS STS', sub: 'AssumeRole', col: 1, row: 0 },
      { id: 'ar', kind: 'note', label: 'agent role', sub: 'source identity', col: 2, row: 0 },
      { id: 'lg', kind: 'datastore', label: 'staging logs', sub: 'read only', col: 3, row: 0 },
      { id: 'hu', kind: 'client', label: 'Alice', sub: 'engineer', col: 0, row: 1 },
      { id: 'hr', kind: 'note', label: 'Alice role', sub: 'SSO session', col: 2, row: 1 },
      { id: 'ct', kind: 'datastore', label: 'CloudTrail', sub: 'who did what', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'ag', to: 'st', kind: 'sync', label: 'task id' },
      { id: 'e2', from: 'st', to: 'ar', kind: 'sync', label: '1 h session' },
      { id: 'e3', from: 'ar', to: 'lg', kind: 'sync', label: 'read' },
      { id: 'e4', from: 'hu', to: 'hr', kind: 'sync', label: 'SSO' },
      { id: 'e5', from: 'ar', to: 'ct', kind: 'async', label: 'agent-8812' },
      { id: 'e6', from: 'hr', to: 'ct', kind: 'async', label: 'alice' },
    ],
    steps: [
      {
        caption: 'A broker assumes the agent role for the task and sets `SourceIdentity` to the task id. The session lasts 1 hour.',
        active: ['ag', 'st', 'ar', 'e1', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'Every call of the session reaches CloudTrail with the source identity. The session cannot change it, and it stays through role chaining.',
        active: ['ar', 'lg', 'ct', 'e3', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'Alice uses her own role. Her actions and the agent actions are separate in the audit trail.',
        active: ['hu', 'hr', 'ct', 'e4', 'e6'],
        packet: 'e6',
      },
    ],
  },
  {
    id: 'd35-blast-radius',
    title: 'Scope, lifetime, and reach of agent credentials',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'or', kind: 'service', label: 'other repos', sub: 'no access', col: 0, row: 0 },
      { id: 'tk', kind: 'process', label: 'App token', sub: '1 repo, 1 h', col: 0, row: 2 },
      { id: 'pr', kind: 'service', label: 'branch + PR', sub: 'no merge', col: 1, row: 2 },
      { id: 'ps', kind: 'datastore', label: 'prod tf state', sub: 'no access', col: 3, row: 0 },
      { id: 'sr', kind: 'process', label: 'staging role', sub: '1 h session', col: 2, row: 2 },
      { id: 'lg', kind: 'datastore', label: 'staging logs', sub: 'read only', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'tk', to: 'pr', kind: 'sync', label: 'write' },
      { id: 'e2', from: 'sr', to: 'lg', kind: 'sync', label: 'read' },
    ],
    groups: [
      { id: 'g1', label: 'GitHub org', col: 0, row: 0, w: 2, h: 3 },
      { id: 'g2', label: 'payments-service', col: 0, row: 2, w: 2, h: 1 },
      { id: 'g3', label: 'AWS organization', col: 2, row: 0, w: 2, h: 3 },
      { id: 'g4', label: 'staging account', col: 2, row: 2, w: 2, h: 1 },
    ],
    steps: [
      {
        caption: 'The code credential reaches one repository. It can push a branch and open a PR, but a ruleset stops the merge.',
        active: ['tk', 'pr', 'e1', 'g2'],
        packet: 'e1',
      },
      {
        caption: 'The cloud credential reaches one account and reads logs. It has no write, and it expires after 1 hour.',
        active: ['sr', 'lg', 'e2', 'g4'],
        packet: 'e2',
      },
      {
        caption: 'Production state holds secrets in plain text (27.2). It stays out of reach, together with every other repository.',
        active: ['ps', 'or'],
      },
    ],
  },
  {
    id: 'd35-approval-gates',
    title: 'Gates between an agent and production',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'a', kind: 'process', label: 'Agent PR', sub: 'App token', col: 0, row: 0 },
      { id: 'c', kind: 'process', label: 'Required checks', sub: 'protected wf', col: 1, row: 0 },
      { id: 'o', kind: 'client', label: 'Code owner', sub: 'human review', col: 2, row: 0 },
      { id: 'm', kind: 'note', label: 'Merge', sub: 'no bypass', col: 3, row: 0 },
      { id: 'p', kind: 'process', label: 'Pipeline plan', sub: 'plan role', col: 3, row: 1 },
      { id: 'k', kind: 'process', label: 'Policy check', sub: 'Conftest', col: 2, row: 1 },
      { id: 'e', kind: 'client', label: 'Env approval', sub: 'required reviewer', col: 1, row: 1 },
      { id: 'y', kind: 'service', label: 'Apply', sub: 'apply role', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'a', to: 'c', kind: 'sync' },
      { id: 'e2', from: 'c', to: 'o', kind: 'sync' },
      { id: 'e3', from: 'o', to: 'm', kind: 'sync' },
      { id: 'e4', from: 'm', to: 'p', kind: 'sync' },
      { id: 'e5', from: 'p', to: 'k', kind: 'sync' },
      { id: 'e6', from: 'k', to: 'e', kind: 'sync' },
      { id: 'e7', from: 'e', to: 'y', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'The agent can only open a PR. Its token has no `workflows` permission, so it cannot change `.github/`.',
        active: ['a', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The required checks come from a workflow that the PR cannot change: a required workflow, or CODEOWNERS on `.github/`.',
        active: ['c', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'A code owner approves changes under `infra/`, `.github/`, and `policy/`. The agent is not on the bypass list, so nothing skips this step.',
        active: ['o', 'm', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'After the merge, the pipeline makes the plan and runs the policy check on the plan JSON.',
        active: ['p', 'k', 'e4', 'e5'],
        packet: 'e5',
      },
      {
        caption: 'Production apply waits for an environment reviewer. Only the pipeline role can apply.',
        active: ['e', 'y', 'e6', 'e7'],
        packet: 'e7',
      },
    ],
  },
  {
    id: 'd35-policy-check',
    title: 'A policy rule on the plan JSON',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pl', kind: 'note', label: 'tfplan', sub: 'plan -out', col: 0, row: 0 },
      { id: 'pj', kind: 'note', label: 'plan.json', sub: 'show -json', col: 1, row: 0 },
      { id: 'cf', kind: 'process', label: 'Conftest', sub: 'policy/*.rego', col: 2, row: 0 },
      { id: 'dn', kind: 'note', label: 'deny', sub: 'weakened control', col: 3, row: 0 },
      { id: 'ok', kind: 'note', label: 'pass', sub: 'to approval', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'pl', to: 'pj', kind: 'sync' },
      { id: 'e2', from: 'pj', to: 'cf', kind: 'sync', label: 'input' },
      { id: 'e3', from: 'cf', to: 'dn', kind: 'sync', label: 'violation' },
      { id: 'e4', from: 'cf', to: 'ok', kind: 'sync', label: 'no violation' },
    ],
    failures: ['dn'],
  },
];

export const lesson: Lesson = {
  id: '35.8',
  title: 'Agent credentials, blast radius, and guardrails',
  minutes: 25,
  objectives: [
    'Design the credential set and approval gates for an agent task, and write one policy rule that blocks a weakened security control.',
    'Predict the blast radius of an agent credential from its scope, its lifetime, and the paths it can write.',
    'Find a gate that the agent can bypass: a bypass entry, a CI file that it can edit, or a token that can approve PRs.',
  ],
  pretest: [
    {
      id: '35.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent runs on a laptop with the long-lived access key of `user/dev-alice`. CloudTrail shows `DeletePublicAccessBlock` from `user/dev-alice` at 02:14. What can the audit trail tell you?',
      options: [
        {
          id: 'a',
          text: 'Only that the key of Alice was used. It cannot show whether Alice or the agent acted, or for which task.',
          correct: true,
          why: 'A shared credential makes every action look like the human. There is no field that separates them.',
        },
        {
          id: 'b',
          text: 'It shows the agent, because agents use a different user agent string.',
          correct: false,
          why: 'The user agent string is set by the client and is not an identity. Many tools share one SDK string.',
        },
        {
          id: 'c',
          text: 'It shows the task id in `sourceIdentity`.',
          correct: false,
          why: 'Source identity exists only on role sessions that set it. A long-lived user key has none.',
        },
        {
          id: 'd',
          text: 'It shows the laptop IP address, which proves who acted.',
          correct: false,
          why: 'Alice and the agent use the same laptop and the same address.',
        },
      ],
      explanation: 'Attribution needs a separate identity per agent task. A human key on an agent removes it.',
    },
    {
      id: '35.8.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent token is a GitHub App installation token for one repository, with contents and pull-request write, no `workflows` permission, and no administration. It leaks. What can an attacker do?',
      options: [
        {
          id: 'a',
          text: 'For up to 1 hour, push branches and open PRs in that one repository. A ruleset with code owner review still stops a merge.',
          correct: true,
          why: 'The token expires after 1 hour and reaches one repository. With no bypass entry, the merge still needs a human.',
        },
        {
          id: 'b',
          text: 'Change the CI workflows to steal secrets.',
          correct: false,
          why: 'Changing `.github/workflows` needs the `workflows` permission, which the token does not have.',
        },
        {
          id: 'c',
          text: 'Read every repository in the organization for weeks.',
          correct: false,
          why: 'The installation covers one repository, and the token lives 1 hour.',
        },
        {
          id: 'd',
          text: 'Delete the repository.',
          correct: false,
          why: 'That needs administration permission.',
        },
      ],
      explanation: 'Blast radius = scope × lifetime × reach. Each of the three is a separate setting that you review.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent runs on a developer laptop with the developer long-lived AWS access key (`AdministratorAccess`). Its task is "fix Terraform drift in staging". It runs `terraform apply -auto-approve` with the wrong variable file.',
    },
    {
      kind: 'p',
      text: 'The apply deletes `aws_s3_bucket_public_access_block.exports` in production. CloudTrail shows `DeletePublicAccessBlock` from `user/dev-alice` at 02:14. Alice was asleep. The bucket was open for 6 hours.',
    },
  ],
  segments: [
    {
      id: '35.8.s1',
      heading: 'One identity per agent task',
      blocks: [
        {
          kind: 'p',
          text: 'An agent never uses the credentials of a human. Give each agent task its own {{term:agent-identity}}, so that the audit trail shows what the agent did (30.8).',
        },
        {
          kind: 'p',
          text: 'In AWS, a broker assumes the agent role and sets {{term:source-identity}} to the task id. CloudTrail records it on every call, the session cannot change it, and it stays through role chaining. The trust policy must allow `sts:SetSourceIdentity`.',
        },
        { kind: 'diagram', diagramId: 'd35-agent-identity', caption: 'Step through the agent path and the human path.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'trust policy of agent-staging (excerpt)',
            language: 'json',
            lines: [
              '{ "Effect": "Allow",',
              '  "Principal": { "AWS": "arn:aws:iam::210987654321:role/agent-broker" },',
              '  "Action": ["sts:AssumeRole", "sts:SetSourceIdentity"],',
              '  "Condition": { "StringLike": { "sts:SourceIdentity": "agent-task-*" } } }',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'Why require the source identity in the trust policy instead of trusting the broker to set it?',
          answer:
            'The condition makes a session without a task id impossible. If the broker has a bug or somebody calls the role by hand, the call fails instead of producing an action that nobody can attribute.',
        },
      ],
    },
    {
      id: '35.8.s2',
      heading: 'Scope, lifetime, and reach',
      blocks: [
        {
          kind: 'p',
          text: '{{term:credential-blast-radius|Credential blast radius}} = what the credential can do × how long it lives × where it can reach. Review each of the three.',
        },
        {
          kind: 'list',
          items: [
            'Code: a {{term:github-app-installation-token}} for one repository, with contents and pull-request write, no `workflows` permission, and no administration. It expires after 1 hour.',
            'Cloud: no production write. A staging role through OIDC with a 1-hour session, and read-only access to staging logs and metrics.',
            'Never: read access to production Terraform state, because the state holds secrets in plain text ({{term:secrets-in-state}}, 27.2).',
          ],
        },
        { kind: 'diagram', diagramId: 'd35-blast-radius', caption: 'Each boundary is a separate setting. Step through them.' },
        {
          kind: 'table',
          head: ['Setting', 'AWS', 'Behavior that changes a review'],
          rows: [
            ['Session lifetime', 'STS `DurationSeconds`, role `max_session_duration`', '15 minutes to the role maximum (1–12 hours). Role chaining limits a session to 1 hour.'],
            ['Narrow one session', '{{term:session-policy}}, permission boundary', 'A session policy only removes permissions: the result is the intersection with the role policy.'],
            ['Organization guardrail', '{{term:service-control-policy}}', 'An SCP never grants. It does not apply to the management account.'],
          ],
        },
      ],
    },
    {
      id: '35.8.s3',
      heading: 'Gates the agent cannot pass',
      blocks: [
        {
          kind: 'p',
          text: 'The agent opens a PR, and that is all. A {{term:code-owner-review}} is required for `infra/`, `.github/`, and `policy/`. The agent identity is not on the {{term:ruleset-bypass-list}}. The setting "Allow GitHub Actions to create and approve pull requests" is off.',
        },
        {
          kind: 'p',
          text: 'Required checks come from a workflow that the PR cannot change. Use a {{term:required-workflow}} in an organization ruleset where the plan supports it, or CODEOWNERS on `.github/`. Production apply runs only in the pipeline, behind an {{term:environment-protection-rule}} with required reviewers.',
        },
        { kind: 'diagram', diagramId: 'd35-approval-gates', caption: 'Step through the gates.' },
        {
          kind: 'ask',
          question: 'An agent token has the `workflows` permission "to fix CI". What can go wrong?',
          answer:
            'The agent can edit the workflow that runs the required check, for example `if: false` on the policy job. The check then reports green with nothing tested. The gate depends on a file that the gated party can change.',
        },
      ],
    },
    {
      id: '35.8.s4',
      heading: 'A policy rule for weakened controls',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:plan-policy-rule}} runs on the {{term:plan-json}} (`terraform show -json`). A {{term:weakened-control}} is a change from secure to insecure, or the delete of a control resource. Check `change.before`, `change.after`, and `change.actions`.',
        },
        { kind: 'diagram', diagramId: 'd35-policy-check', caption: 'The rule reads the plan, not the HCL, so it sees the real change.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'policy/s3_public_access.rego (Rego v1, run with Conftest)',
            language: 'text',
            lines: [
              'package main',
              '',
              'flags := ["block_public_acls", "block_public_policy", "ignore_public_acls", "restrict_public_buckets"]',
              '',
              'deny contains msg if {',
              '  rc := input.resource_changes[_]',
              '  rc.type == "aws_s3_bucket_public_access_block"',
              '  "delete" in rc.change.actions',
              '  msg := sprintf("%s: deletes a public access block", [rc.address])',
              '}',
              '',
              'deny contains msg if {',
              '  rc := input.resource_changes[_]',
              '  rc.type == "aws_s3_bucket_public_access_block"',
              '  some flag in flags',
              '  rc.change.before[flag] == true',
              '  rc.change.after[flag] == false',
              '  msg := sprintf("%s: %s changes from true to false", [rc.address, flag])',
              '}',
            ],
          },
        },
        {
          kind: 'p',
          text: 'A replace has the actions `["delete", "create"]` or `["create", "delete"]`, so the first rule also stops a replace. That is correct: a replace removes the control for a short time, and a human must approve it.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Keep the rule files under a code-owned path, and test them with a {{term:fixture-plan}} for each case: update, delete, and replace (`conftest verify`). A rule with no delete fixture usually misses the delete.',
        },
      ],
    },
  ],
  worked: {
    title: 'Credentials and gates for a driver upgrade task',
    problem: [
      {
        kind: 'p',
        text: 'Task: "upgrade the PostgreSQL driver in `payments-service` and tune the pool size in staging". Design the credential set, the gates, and one policy rule.',
      },
    ],
    steps: [
      {
        text: 'List the actions: read and write one repository, run CI, read staging logs, and change staging config through a PR.',
        fade: 0,
      },
      {
        text: 'Code credential: a GitHub App token for `payments-service` only, contents and pull requests write, no `workflows`, 1 hour.',
        fade: 1,
      },
      {
        text: 'Cloud credential: no direct write. The pipeline deploys staging after the merge. The agent gets a read-only staging logs role, 1-hour session, source identity `agent-task-8812`.',
        fade: 1,
      },
      {
        text: 'Gates: code owner review, required checks from a protected workflow, automatic staging deploy, and an environment reviewer for production.',
        fade: 0,
      },
      {
        text: 'Policy rule: deny `deletion_protection` from `true` to `false` on `aws_db_instance`, and deny any `delete` action on the instance.',
        fade: 2,
      },
      {
        text: 'Predict the blast radius if the token leaks: one repository, at most 1 hour, and no merge without a human.',
        fade: 0,
      },
      {
        text: 'Write the credential set and the gates into the task card, so that the agent and the reviewer read the same limits.',
        fade: 0,
      },
    ],
    result:
      'The agent can do the task and nothing else. A leaked token reaches one repository for 1 hour, and every path to production passes a human.',
  },
  failureModes: [
    {
      title: 'An agent action that no one can attribute',
      symptom: 'A production bucket is open for 6 hours, and the team cannot say who changed it.',
      signals:
        'CloudTrail `userIdentity.arn` is `arn:aws:iam::123456789012:user/dev-alice` at 02:14, when Alice was offline. The event has no `sourceIdentity`, and the access key is 14 months old.',
      fix: 'Use a separate agent role whose trust policy requires a source identity. Add an SCP that denies `iam:CreateAccessKey` to all principals except the identity team role.',
    },
    {
      title: 'An agent that edits its own gate',
      symptom: 'A Terraform change that removes encryption merges with all checks green.',
      signals:
        'The PR diff changes `.github/workflows/policy.yml`: the job `conftest` gets `if: false`. The check run shows "skipped", and the ruleset counts skipped as passing for that check.',
      fix: 'Give the agent token no `workflows` permission. Use a required workflow that the PR cannot change, and CODEOWNERS on `.github/`.',
    },
    {
      title: 'A rule that misses the delete',
      symptom: 'A public access block disappears in production, and the policy check was green.',
      signals:
        'Conftest passes. The plan shows `aws_s3_bucket_public_access_block.exports will be destroyed`. The rule checks only `before` and `after` flag values, and `after` is `null` on a delete.',
      fix: 'Also deny the `delete` action on control resources. Test the rule with fixture plans for update, delete, and replace.',
    },
  ],
  drill: {
    id: '35.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent drafted the access design for its own maintenance work, with the ruleset, the IAM role, and the policy file. Mark every line where a gate can be bypassed or a claim in the note is false.',
    artifact: {
      title: 'agent access design and config (draft by coding agent)',
      language: 'text',
      lines: [
        '# Agent access design: payments-service maintenance agent',
        '- Code: GitHub App "acme-maint-agent" (id 912345), installed on payments-service only.',
        '  Permissions: contents write, pull_requests write; no workflows, no administration.',
        '- Merge: the agent cannot merge; a code owner must approve every PR.',
        '- Cloud: role agent-staging-readonly through GitHub OIDC; only payments-service can assume it.',
        '- Session: 1 hour (role max 3600 s; the workflow requests 3600 s).',
        '- Production: no agent access; deploys go through the pipeline with an environment reviewer.',
        '- Guardrail: policy/s3.rego blocks any weakening of S3 public access blocks in plans.',
        '',
        '--- rulesets/main-protection.json ---',
        '{ "name": "main-protection", "target": "branch", "enforcement": "active",',
        '  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },',
        '  "bypass_actors": [',
        '    { "actor_id": 912345, "actor_type": "Integration", "bypass_mode": "always" }',
        '  ],',
        '  "rules": [',
        '    { "type": "deletion" }, { "type": "non_fast_forward" },',
        '    { "type": "pull_request", "parameters": { "required_approving_review_count": 1,',
        '      "require_code_owner_review": true, "dismiss_stale_reviews_on_push": true, "require_last_push_approval": true } },',
        '    { "type": "required_status_checks", "parameters": { "strict_required_status_checks_policy": true,',
        '      "required_status_checks": [{ "context": "policy-check", "integration_id": 15368 }] } }',
        '  ] }',
        '',
        '--- infra/agent-role.tf ---',
        'resource "aws_iam_role" "agent_staging" {',
        '  name                 = "agent-staging-readonly"',
        '  max_session_duration = 3600',
        '  assume_role_policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [{',
        '      Effect    = "Allow"',
        '      Principal = { Federated = "arn:aws:iam::210987654321:oidc-provider/token.actions.githubusercontent.com" }',
        '      Action    = "sts:AssumeRoleWithWebIdentity"',
        '      Condition = {',
        '        StringEquals = { "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com" }',
        '        StringLike   = { "token.actions.githubusercontent.com:sub" = "repo:acme/*" }',
        '      }',
        '    }]',
        '  })',
        '}',
        'resource "aws_iam_role_policy_attachment" "agent_logs" {',
        '  role       = aws_iam_role.agent_staging.name',
        '  policy_arn = "arn:aws:iam::aws:policy/CloudWatchLogsReadOnlyAccess"',
        '}',
        '',
        '--- policy/s3.rego ---',
        'package main',
        'flags := ["block_public_acls", "block_public_policy", "ignore_public_acls", "restrict_public_buckets"]',
        'deny contains msg if {',
        '  rc := input.resource_changes[_]',
        '  rc.type == "aws_s3_bucket_public_access_block"',
        '  some flag in flags',
        '  rc.change.before[flag] == true',
        '  rc.change.after[flag] == false',
        '  msg := sprintf("%s: %s changes from true to false", [rc.address, flag])',
        '}',
        '# policy/s3_test.rego: one fixture (update, block_public_policy true -> false). conftest verify: PASS',
      ],
    },
    defects: [
      {
        lines: [4, 14],
        title: 'The agent app is on the bypass list with bypass_mode always',
        why: 'Line 14 lets integration 912345, the agent app, skip every rule of the ruleset: review, code owners, and the required check. The note on line 4 says the agent cannot merge, but the ruleset says it can, directly to main.',
        fix: 'Remove the agent app from `bypass_actors`. If a break-glass path is needed, give it to a human team with `bypass_mode: pull_request` and audit its use.',
      },
      {
        lines: [5, 36],
        title: 'The trust condition accepts every repository in the organization',
        why: '`StringLike` with `repo:acme/*` matches the OIDC subject of any repository, branch, or PR workflow in `acme`. The note on line 5 says only `payments-service` can assume the role. Any repository that can run a workflow can now read staging logs.',
        fix: 'Use `StringEquals` on the exact subject, for example `repo:acme/payments-service:ref:refs/heads/main`, or the environment subject if the job uses an environment.',
      },
      {
        lines: [8, 53, 54, 57],
        title: 'The policy misses the delete of a public access block',
        why: 'The rule compares `before` and `after` flag values. On a delete, `after` is `null`, so no flag "changes to false" and the rule passes. The only fixture is an update, so `conftest verify` passes too. The note on line 8 claims the rule blocks any weakening.',
        fix: 'Add a rule: deny when `"delete" in rc.change.actions` for this type. Add fixture plans for delete and replace.',
      },
    ],
    decoys: [
      {
        lines: [6, 27],
        why: 'The role allows sessions up to 3,600 s, and the workflow requests 3,600 s. The request is within the limit, and 1 hour is the target lifetime for an agent session.',
      },
    ],
    explanation:
      'Each defect is a note claim that a config line contradicts. The merge claim meets the bypass list, the repository claim meets the trust condition, and the guardrail claim meets the rule body. Review the config, and treat the note as a list of claims to check.',
  },
  retrieval: [
    {
      id: '35.8.r1',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'An agent task: "add a dead-letter queue to `orders-worker` in the staging Terraform". Write the credential set (code and cloud) and the gates up to production. Add one policy rule that blocks a weakened audit control: CloudTrail logging off or the trail deleted.',
      modelAnswer: [
        'Code: GitHub App token for `orders-infra` only; contents and pull requests write; no `workflows`, no administration; 1 hour.',
        'Cloud: no agent write. The pipeline plans and applies staging after the merge. The agent may get a read-only staging role, 1-hour session, source identity = task id.',
        'Gates: code owner review on `infra/`, and required checks from a workflow the PR cannot change. The agent is not on the bypass list. Production apply waits for an environment reviewer.',
        'Rule: deny if `rc.type == "aws_cloudtrail"` and `"delete" in rc.change.actions`. Deny if `rc.change.before.enable_logging == true` and `rc.change.after.enable_logging == false`.',
        'Tests: fixture plans for update, delete, and replace of the trail.',
      ],
      rubric: [
        { id: 'k1', text: 'The code credential is limited to one repository, has no workflows or administration permission, and expires within about 1 hour.' },
        { id: 'k2', text: 'The cloud credential has no production write and no direct staging write, or only through the pipeline.' },
        { id: 'k3', text: 'The gates include code owner review, protected required checks, no agent bypass, and a human approval before production.' },
        { id: 'k4', text: 'The rule denies both the weakened setting (`enable_logging` true to false) and the delete or replace of the trail.' },
        { id: 'k5', text: 'The rule is tested with fixture plans that include a delete.' },
      ],
      passCount: 4,
      explanation:
        'A credential set is scope, lifetime, and reach for each credential. A policy rule must cover both the setting change and the delete, or it misses the most direct way to weaken the control.',
    },
    {
      id: '35.8.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The agent role policy allows `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::acme-staging-logs/*`. The broker requests a 1-hour session with a session policy that allows only `s3:GetObject` and `s3:ListBucket`. What can the session do?',
      options: [
        {
          id: 'a',
          text: 'Read objects in `acme-staging-logs` for at most 1 hour. It cannot write, because the session policy does not allow `PutObject`.',
          correct: true,
          why: 'The effective permissions are the intersection of the role policy and the session policy. `ListBucket` is in the session policy but not in the role policy, so it is not allowed either.',
        },
        {
          id: 'b',
          text: 'Read and write, because the role policy allows `PutObject`.',
          correct: false,
          why: 'A session policy removes permissions. The intersection excludes `PutObject`.',
        },
        {
          id: 'c',
          text: 'Read, write, and list, because the session policy adds `ListBucket`.',
          correct: false,
          why: 'A session policy never adds a permission that the role does not grant.',
        },
        {
          id: 'd',
          text: 'Nothing after 15 minutes, the default session lifetime.',
          correct: false,
          why: 'The default `AssumeRole` duration is 1 hour, and 15 minutes is the minimum. The session lasts what the caller requested, within the role maximum: here 1 hour.',
        },
      ],
      explanation: 'Predict reach as the intersection of all policies that apply, and lifetime as the requested duration within the role maximum.',
    },
    {
      id: '35.8.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the gates between an agent change and a production apply in order.',
      items: [
        { id: 'a', text: 'The agent opens a PR with its installation token.' },
        { id: 'b', text: 'Required checks run from a workflow that the PR cannot change.' },
        { id: 'c', text: 'A code owner approves the PR; no bypass applies.' },
        { id: 'd', text: 'The pipeline makes the plan and runs the policy rule on the plan JSON.' },
        { id: 'e', text: 'An environment reviewer approves the production apply.' },
        { id: 'f', text: 'The pipeline role applies the plan.' },
      ],
      explanation: 'Each gate is held by someone or something other than the agent. The agent only starts the chain.',
    },
    {
      id: '35.8.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Which setting lets an agent that runs inside GitHub Actions approve its own pull request and pass a one-approval rule?',
      options: [
        {
          id: 'a',
          text: '"Allow GitHub Actions to create and approve pull requests" is on, and the agent workflow uses `GITHUB_TOKEN` with `pull-requests: write`.',
          correct: true,
          why: 'With that setting, a workflow can submit an approving review. If the PR author is a different identity, the approval counts toward the rule.',
        },
        {
          id: 'b',
          text: 'The repository has a `CODEOWNERS` file.',
          correct: false,
          why: 'CODEOWNERS adds a required owner review. It makes approval harder, not easier.',
        },
        {
          id: 'c',
          text: 'The ruleset requires the last push to be approved.',
          correct: false,
          why: 'This rule forces a new approval after each push. It does not give anybody approval rights.',
        },
        {
          id: 'd',
          text: 'The workflow pins actions to full SHAs.',
          correct: false,
          why: 'SHA pinning protects against changed actions. It has nothing to do with approvals.',
        },
      ],
      explanation: 'List every identity that can approve. If the agent controls any of them, the approval gate is open.',
    },
    {
      id: '35.8.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A plan JSON has `"actions": ["create", "delete"]` for `aws_s3_bucket_public_access_block.exports`. Which rule condition catches it?',
      options: [
        {
          id: 'a',
          text: '`"delete" in rc.change.actions`',
          correct: true,
          why: 'A replace includes a delete, in either order. The control is gone between the two steps, so a human must approve it.',
        },
        {
          id: 'b',
          text: '`rc.change.before[flag] == true; rc.change.after[flag] == false`',
          correct: false,
          why: 'A replace with the same settings keeps `true` in `after`, so this condition does not match.',
        },
        {
          id: 'c',
          text: '`rc.change.actions == ["delete"]`',
          correct: false,
          why: 'Exact equality misses both replace orders. Use membership.',
        },
        {
          id: 'd',
          text: '`rc.change.actions[0] == "delete"`',
          correct: false,
          why: 'This matches `["delete", "create"]` but misses `["create", "delete"]` (create before destroy).',
        },
      ],
      explanation: 'Use membership on `change.actions` for deletes and replaces, and the `before`/`after` values for setting changes.',
    },
  ],
  checklist: [
    'Does each agent task have its own identity, and can the audit trail show the task id?',
    'Is each agent credential limited to the task repository and account, and does it expire within about 1 hour?',
    'Can the agent change anything that gates it: CI files, policy files, rulesets, or the bypass list?',
    'Does production change only through the pipeline, behind a human approval?',
    'Does the policy rule deny both a weakened setting and the delete or replace of the control resource, and do fixture plans test it?',
  ],
  glossary: [
    'agent-identity',
    'credential-blast-radius',
    'github-app-installation-token',
    'ruleset-bypass-list',
    'required-workflow',
    'code-owner-review',
    'weakened-control',
    'plan-policy-rule',
    'fixture-plan',
  ],
};
