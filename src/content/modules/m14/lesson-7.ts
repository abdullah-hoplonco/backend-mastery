import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'secret',
    term: 'Secret',
    definition:
      'A value that gives access when a party knows it, such as a database password, an API key, a signing key, or a client secret. Anybody who copies it gets the same access.',
  },
  {
    id: 'secret-sprawl',
    term: 'Secret sprawl',
    definition:
      'Copies of one secret in many places: env files, CI variables, images, logs, and chat. Each copy is a leak path, and rotation must reach all of them.',
  },
  {
    id: 'secret-store',
    term: 'Secret store',
    definition:
      'A service that keeps secrets encrypted, gives them only to authorized identities at runtime, records each read, and can rotate them.',
    aws: 'AWS Secrets Manager; SSM Parameter Store SecureString',
    gcp: 'Secret Manager',
    azure: 'Key Vault (secrets)',
  },
  {
    id: 'secret-scanning',
    term: 'Secret scanning',
    definition:
      'A tool that searches code, history, and logs for patterns of known secret formats, such as `AKIA` access key IDs or private key headers.',
  },
  {
    id: 'push-protection',
    term: 'Push protection',
    definition: 'A repository setting that blocks a `git push` when secret scanning finds a secret in the new commits, before it reaches the remote.',
  },
  {
    id: 'dual-credential-rotation',
    term: 'Dual-credential rotation',
    definition:
      'A rotation that keeps two valid credentials during the change. Create the new one, test it, move consumers, verify zero use of the old one, then revoke it.',
  },
  {
    id: 'alternating-users-rotation',
    term: 'Alternating-users rotation',
    definition:
      'A database rotation with two users, such as `app` and `app_clone`. Each rotation changes the password of the user not in use, so the current password keeps working.',
    aws: 'Secrets Manager alternating users strategy',
  },
  {
    id: 'single-user-rotation',
    term: 'Single-user rotation',
    definition:
      'A rotation that changes the password of the only database user in place. Any consumer with the old password fails at its next login.',
    aws: 'Secrets Manager single user strategy',
  },
  {
    id: 'staging-label',
    term: 'Staging label',
    definition:
      'A label on a secret version in AWS Secrets Manager. `AWSCURRENT` is the version consumers read, `AWSPENDING` is the version under test, and `AWSPREVIOUS` is the last current version.',
    aws: 'AWSCURRENT, AWSPENDING, AWSPREVIOUS',
  },
  {
    id: 'rotation-function',
    term: 'Rotation function',
    definition:
      'The code that rotates one secret. In Secrets Manager it is a Lambda function with four steps: `createSecret`, `setSecret`, `testSecret`, and `finishSecret`.',
    aws: 'Secrets Manager rotation Lambda',
    gcp: 'Your own code, triggered by a Secret Manager Pub/Sub notification',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-7-leak-paths',
    title: 'Where secrets leak',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'repo', kind: 'note', label: 'Repository', sub: '.env in history', col: 0, row: 0 },
      { id: 'ci', kind: 'note', label: 'CI runner', sub: 'debug echo', col: 1, row: 0 },
      { id: 'svc', kind: 'note', label: 'Service process', sub: 'logs its config', col: 2, row: 0 },
      { id: 'log', kind: 'note', label: 'Log platform', sub: '300 readers', col: 1, row: 1 },
      { id: 'crash', kind: 'note', label: 'Crash report', sub: 'conn string', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'repo', to: 'ci', kind: 'async', label: 'clone' },
      { id: 'p2', from: 'ci', to: 'log', kind: 'async', label: 'job log' },
      { id: 'p3', from: 'svc', to: 'log', kind: 'async', label: 'startup log' },
      { id: 'p4', from: 'svc', to: 'crash', kind: 'async', label: 'error text' },
    ],
    failures: ['log', 'repo'],
  },
  {
    id: 'd14-7-secret-fetch',
    title: 'Read the secret at runtime',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'app', kind: 'process', label: 'orders process', sub: 'own IAM role', col: 0, row: 0 },
      { id: 'sc', kind: 'cache', label: 'Secret cache', sub: 'refresh 10 min', col: 0, row: 1 },
      { id: 'sm', kind: 'datastore', label: 'Secrets Manager', sub: 'encrypted value', col: 1, row: 0 },
      { id: 'kms', kind: 'external', label: 'KMS key', col: 2, row: 0 },
    ],
    edges: [
      { id: 'f1', from: 'app', to: 'sc', kind: 'sync', label: 'get' },
      { id: 'f2', from: 'app', to: 'sm', kind: 'sync', label: 'GetSecretValue' },
      { id: 'f3', from: 'sm', to: 'kms', kind: 'sync', label: 'Decrypt' },
    ],
    groups: [{ id: 'g', label: 'orders pod', col: 0, row: 0, w: 1, h: 2 }],
    steps: [
      { caption: 'The process reads the secret with its own IAM role. The role may read only `prod/orders/*` secrets.', active: ['app', 'sm', 'f2'], packet: 'f2' },
      { caption: 'Secrets Manager decrypts the value with a KMS key. The role needs permission on the secret and on the key.', active: ['sm', 'kms', 'f3'], packet: 'f3' },
      { caption: 'The process keeps the value in memory and refreshes it every 10 minutes, so it makes no store call per request.', active: ['app', 'sc', 'f1'], packet: 'f1' },
    ],
  },
  {
    id: 'd14-7-dual-rotation',
    title: 'Alternating-users rotation',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'sm', kind: 'datastore', label: 'Secrets Manager', sub: 'version labels', col: 0, row: 0 },
      { id: 'fn', kind: 'process', label: 'Rotation fn', sub: 'Lambda', col: 0, row: 1 },
      { id: 'pods', kind: 'service', label: 'orders pods', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'app, app_clone', col: 2, row: 0 },
    ],
    edges: [
      { id: 'r1', from: 'fn', to: 'sm', kind: 'sync', label: 'labels' },
      { id: 'r2', from: 'fn', to: 'db', kind: 'sync', label: 'ALTER ROLE' },
      { id: 'r3', from: 'pods', to: 'sm', kind: 'sync', label: 'read current' },
      { id: 'r4', from: 'pods', to: 'db', kind: 'sync', label: 'login' },
    ],
    steps: [
      { caption: '`createSecret`: the function makes a new version for `app_clone` with a new password, labeled `AWSPENDING`.', active: ['fn', 'sm', 'r1'], packet: 'r1' },
      { caption: '`setSecret`: it sets the new password on `app_clone`. The user `app` and its password do not change.', active: ['fn', 'db', 'r2'], packet: 'r2' },
      { caption: '`testSecret`: it logs in as `app_clone` with the pending value. On failure, it stops here, and consumers see no change.', active: ['fn', 'db', 'r2'] },
      { caption: '`finishSecret`: `AWSCURRENT` moves to the new version, and the old version becomes `AWSPREVIOUS`.', active: ['fn', 'sm', 'r1'], packet: 'r1' },
      { caption: 'Pods read the new current value at their next refresh and log in as `app_clone`. Open connections as `app` keep working. The next rotation changes `app`, when no pod uses it.', active: ['pods', 'sm', 'db', 'r3', 'r4'], packet: 'r4' },
    ],
  },
  {
    id: 'd14-7-delayed-failure',
    title: 'A broken rotation fails later',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'old', kind: 'service', label: 'Old pods', sub: 'env = old pw', col: 0, row: 0 },
      { id: 'new', kind: 'service', label: 'New pods', sub: 'env = old pw', col: 0, row: 1 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'new pw at 02:00', col: 2, row: 0 },
    ],
    edges: [
      { id: 'o1', from: 'old', to: 'db', kind: 'sync', label: 'open conns' },
      { id: 'n1', from: 'new', to: 'db', kind: 'sync', label: 'new login' },
    ],
    steps: [
      { caption: 'T0, 02:00: the rotation changes the password. Open connections are already authenticated, so old pods keep working.', active: ['old', 'db', 'o1'], packet: 'o1' },
      { caption: 'T1, 02:40: an autoscale event starts new pods. Each new login uses the old password and fails with `28P01`.', active: ['new', 'db', 'n1'], failed: ['n1'] },
      { caption: 'T2, 03:10: old pods close connections at the 60-minute maximum age. Each reconnect fails, so all pods fail.', active: ['old', 'new', 'db', 'o1', 'n1'], failed: ['o1', 'n1'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.7',
  title: 'Secrets management and rotation',
  minutes: 25,
  objectives: [
    'Find secret-handling defects in config, logs, and CI files, and order a dual-credential rotation with no downtime.',
    'Diagnose a rotation failure from database errors and pool metrics, and select the first mitigation.',
    'Write a rotation spec for one database credential.',
  ],
  pretest: [
    {
      id: '14.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The deploy pipeline copies the database password into an env var. At 02:00 the secret store changes the password in place. Pods keep a pool of open connections. What happens at 02:01?',
      options: [
        {
          id: 'a',
          text: 'Nothing visible: open connections keep working. Failures start later, when pods open new connections.',
          correct: true,
          why: 'PostgreSQL checks the password only at login. Authenticated sessions are not affected by a password change.',
        },
        {
          id: 'b',
          text: 'Every query fails at once.',
          correct: false,
          why: 'Existing sessions stay authenticated. This delay hides the defect, which is why rotation failures surprise teams.',
        },
        {
          id: 'c',
          text: 'Pods read the new password from the env var.',
          correct: false,
          why: 'An env var is set at process start. It does not change when the store changes.',
        },
        {
          id: 'd',
          text: 'The secret store rolls back the rotation when it sees errors.',
          correct: false,
          why: 'The store does not watch your service. The rotation succeeded from its view.',
        },
      ],
      explanation:
        'A broken rotation shows up on new connections: new pods, pool recycling, or the next deploy. Expect a delay of minutes to hours.',
    },
    {
      id: '14.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'A CI debug step runs `echo "$DB_URL" | cut -d/ -f3` to show the user and the host. `DB_URL` is a registered CI secret with the value `postgres://app:PASSWORD@db.internal:5432/orders`. What does the job log show?',
      options: [
        {
          id: 'a',
          text: 'The text `app:PASSWORD@db.internal:5432`, with the password readable.',
          correct: true,
          why: 'CI masking hides the full registered value and some common encodings of it. A part of the value is a different string, so the runner prints it.',
        },
        {
          id: 'b',
          text: '`***`, because the runner masks secrets.',
          correct: false,
          why: 'The runner masks the full value. The output is only a part of the value, so no mask matches it.',
        },
        {
          id: 'c',
          text: 'Nothing, because secrets are not available in `run` steps.',
          correct: false,
          why: 'A secret passed through `env:` is available to the step as a normal variable.',
        },
        {
          id: 'd',
          text: 'An error, because CI blocks commands that read secrets.',
          correct: false,
          why: 'CI does not inspect commands. It only masks exact values in the output.',
        },
      ],
      explanation: 'Masking is a last defense, not a control. Never print a secret, in any form.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 02:00, the secret store rotates the `app` database password in place, with single-user rotation. The rotation succeeds. The service does not read the store: last week, the deploy pipeline copied the password into an env var.',
    },
    {
      kind: 'p',
      text: 'Old pods keep working. New pods from a 02:40 autoscale event fail with `FATAL: password authentication failed for user "app"`. At 03:10, old pods recycle their pool connections at the 60-minute maximum age, and the error rate goes to 100%.',
    },
  ],
  segments: [
    {
      id: '14.7.s1',
      heading: 'Where secrets leak',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:secret|secret}} gives access to anybody who copies it. {{term:secret-sprawl|Secret sprawl}} makes many copies, and each copy is a leak path. CI masks the full value of a registered secret, and some encodings of it. It does not mask a part of the value or other changed copies.',
        },
        { kind: 'diagram', diagramId: 'd14-7-leak-paths', caption: 'The usual leak paths end in a log that many people read.' },
        {
          kind: 'list',
          items: [
            'Committed `.env` files and config files.',
            'Env vars printed at startup or by a debug endpoint.',
            'Request logs with `Authorization` headers, and error messages with connection strings.',
            'CI job logs.',
          ],
        },
        {
          kind: 'p',
          text: 'Use {{term:secret-scanning|secret scanning}} and {{term:push-protection|push protection}} to find and block leaks. A secret in git history stays leaked after a delete, so rotate it.',
        },
      ],
    },
    {
      id: '14.7.s2',
      heading: 'A secret store and runtime fetch',
      blocks: [
        {
          kind: 'p',
          text: 'The service reads secrets from a {{term:secret-store|secret store}} with its own identity, at startup and on a refresh interval. Each service reads only its own secrets (02.2). The store encrypts with a KMS key, so a read needs permission on the secret and on the key.',
        },
        { kind: 'diagram', diagramId: 'd14-7-secret-fetch', caption: 'Step through a runtime read with a cache.' },
        {
          kind: 'p',
          text: 'Secrets Manager has managed rotation. SSM Parameter Store has no built-in rotation. GCP Secret Manager only sends a notification, so you write the rotation code. Lesson 21.5 teaches KMS in full.',
        },
      ],
    },
    {
      id: '14.7.s3',
      heading: 'Dual-credential rotation',
      blocks: [
        {
          kind: 'p',
          text: '{{term:dual-credential-rotation|Dual-credential rotation}} keeps two valid credentials during the change. Create the new one, test it, move consumers to it, verify zero use of the old one, and then revoke the old one.',
        },
        {
          kind: 'p',
          text: 'A Secrets Manager {{term:rotation-function|rotation function}} runs four steps and moves the {{term:staging-label|staging labels}}. {{term:alternating-users-rotation|Alternating-users rotation}} keeps two database users, so the current password still works. {{term:single-user-rotation|Single-user rotation}} changes the only password.',
        },
        { kind: 'diagram', diagramId: 'd14-7-dual-rotation', caption: 'Step through the four rotation steps with two users.' },
        {
          kind: 'p',
          text: 'The same pattern applies to API keys and signing keys. For a signing key: publish the new key, then sign with it, then retire the old key after the longest token lifetime (14.3).',
        },
      ],
    },
    {
      id: '14.7.s4',
      heading: 'Delayed failure',
      blocks: [
        {
          kind: 'p',
          text: 'PostgreSQL checks a password only when a connection opens. Existing sessions keep working after the password changes. So a broken rotation shows up later: on new pods, on pool recycling (07.7), or at the next deploy.',
        },
        { kind: 'diagram', diagramId: 'd14-7-delayed-failure', caption: 'Step through the timeline of the scenario.' },
        {
          kind: 'ask',
          question: 'The service caches the secret for 24 hours. The rotation is correct and uses alternating users. Is the service safe?',
          answer:
            'Yes, for one rotation: the old user keeps its password until the next rotation. If rotations run more often than the cache refresh, the second rotation changes the user that the cache still holds. Keep the refresh much shorter than the rotation interval.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose the 02:00 rotation incident',
    problem: [
      {
        kind: 'artifact',
        artifact: {
          title: 'PostgreSQL log, pod status, secret history',
          language: 'log',
          lines: [
            '2026-11-30 02:00:07 UTC secretsmanager RotationSucceeded secret=prod/app/db version=v42 strategy=single-user',
            '2026-11-30 02:40:13.412 UTC [88123] app@orders FATAL:  password authentication failed for user "app"',
            '2026-11-30 02:40:13.412 UTC [88123] app@orders DETAIL:  Connection matched pg_hba.conf line 5: "hostssl all all 10.0.0.0/8 scram-sha-256"',
            'pods orders-7f9c (started 01:12) errors=0.0%   orders-b21d (started 02:40) errors=100%',
            'secret prod/app/db: v42 AWSCURRENT, v41 AWSPREVIOUS; pod env DB_PASSWORD sha256 prefix matches v41',
          ],
        },
      },
    ],
    steps: [
      { text: 'Align the timeline: the rotation at 02:00, the first auth errors at 02:40, on new pods only.', fade: 0 },
      { text: 'Read the error: SQLSTATE `28P01`, password authentication failed. It is not a connection limit or a network error.', fade: 1 },
      { text: 'Find the source of the password in the pods: the env var holds the `AWSPREVIOUS` value, not `AWSCURRENT`.', fade: 0 },
      { text: 'Predict the next step: old pods fail when their connections reach the 60-minute age, at about 03:10.', fade: 0 },
      { text: 'First mitigation: set the `app` password back to the `AWSPREVIOUS` value with `ALTER ROLE`. Every pod and the database then agree again.', fade: 1 },
      { text: 'Reject "restart all pods": all pods start with the old env value, lose their working connections, and fail at once.', fade: 2 },
      { text: 'Root-cause actions: read the secret from the store at runtime, use alternating-users rotation, and alert on auth errors after each rotation.', fade: 0 },
    ],
    result:
      'The cause is a secret copied at deploy time plus single-user rotation. The mitigation makes the database match the pods. The fix makes the pods read the store.',
  },
  failureModes: [
    {
      title: 'Single-user rotation gap',
      symptom: 'A short burst of login failures after each scheduled rotation, even when the service reads the store.',
      signals:
        'A spike of `28P01` errors starts at the rotation time and lasts up to the secret refresh interval, for example 10 minutes, every 30 days.',
      fix: 'Use alternating-users rotation, or a client that refetches the secret and retries once on an auth error.',
    },
    {
      title: 'Secret in logs',
      symptom: 'A password or token is readable by everybody with log access.',
      signals:
        'A log search finds `Bearer eyJ` or `postgres://app:` strings. Secret scanning on the log export raises an alert.',
      fix: 'Redact headers and connection strings at the logger. Rotate every exposed secret. Check the log retention and delete what you can.',
    },
    {
      title: 'Rotation never runs',
      symptom: 'A secret is years old, although the policy says 90 days.',
      signals:
        'The secret `LastRotatedDate` is older than the policy. CloudTrail shows `RotationFailed` for every scheduled run, with no alert.',
      fix: 'Alert on rotation failure and on secret age. Test the rotation function after each change to it.',
    },
  ],
  drill: {
    id: '14.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the production config, the startup code, and the deploy workflow of the orders service. Mark the defects.',
    artifact: {
      title: 'config/production.yaml, src/main.ts, .github/workflows/deploy.yml',
      language: 'text',
      lines: [
        '# config/production.yaml',
        'database:',
        '  url: secret://prod/orders/db   # resolved by the loader at startup and every 10 min',
        '  pool: { max: 20, maxLifetimeSeconds: 3600 }',
        'payments:',
        '  apiKey: secret://prod/orders/payments-key',
        '',
        '// src/main.ts',
        "import { loadConfig } from './config';",
        "import { logger } from './logger';",
        "import { startServer } from './server';",
        '',
        "const config = await loadConfig('config/production.yaml'); // secret:// values resolved",
        "logger.info({ config }, 'orders starting');",
        'await startServer(config);',
        '',
        '# .github/workflows/deploy.yml',
        'name: deploy',
        'on: { push: { branches: [main] } }',
        'jobs:',
        '  deploy:',
        '    runs-on: ubuntu-24.04',
        '    steps:',
        '      - uses: actions/checkout@v4',
        '      - uses: aws-actions/configure-aws-credentials@v4',
        '        with:',
        '          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}',
        '          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}',
        '          aws-region: eu-west-1',
        '      - name: Debug connection string',
        '        run: echo "$DB_URL" | cut -d/ -f3   # show user and host only',
        '        env:',
        '          DB_URL: ${{ secrets.MIGRATION_DB_URL }}',
        '      - name: Run migrations',
        '        run: ./scripts/migrate.sh   # reads $DB_PASSWORD, never prints it',
        '        env:',
        '          DB_PASSWORD: ${{ secrets.MIGRATION_DB_PASSWORD }}',
        '      - run: ./scripts/deploy.sh',
      ],
    },
    defects: [
      {
        lines: [14],
        title: 'Startup logs the full config with resolved secrets',
        why: 'The config object holds the database URL with the password and the payments API key, after the loader resolves them. Every start writes both to the log platform.',
        fix: 'Log only safe fields, such as the pool size and the secret IDs. Add a redaction rule at the logger for `password`, `apiKey`, and `url` keys.',
      },
      {
        lines: [30, 31],
        title: 'The debug step prints a part of the secret that holds the password',
        why: 'Field 3 of `postgres://app:PASSWORD@host:5432/orders` is `app:PASSWORD@host:5432`. The runner masks the full secret value and some encodings of it, not a part of it. So the job log shows the password to everybody who can read the logs.',
        fix: 'Delete the step. Rotate the migration credential, because the old job logs hold it.',
      },
      {
        lines: [27, 28],
        title: 'CI uses a long-lived cloud access key',
        why: 'An IAM user key in CI secrets never expires, and it works from anywhere. A leak through a log, a fork, or a third-party action gives deploy rights until somebody notices.',
        fix: 'Use OIDC federation with `role-to-assume` and `id-token: write`, so each job gets credentials for one hour. Lesson 27.3 teaches the trust conditions.',
      },
    ],
    decoys: [
      {
        lines: [35, 36, 37],
        why: 'The secret goes to one step through `env:`, and the script reads it as a variable without printing it. This is correct use.',
      },
      {
        lines: [4],
        why: 'A maximum connection age of 60 minutes is correct. It also makes a broken rotation show up within one hour, not at the next deploy.',
      },
      {
        lines: [3, 6],
        why: '`secret://` references keep the values out of the file. The loader reads them at runtime with the service identity.',
      },
    ],
    explanation:
      'Each defect copies a secret to a new place: the log platform, the CI log, or a key with no expiry. Follow every secret from the store to each place it can reach.',
  },
  retrieval: [
    {
      id: '14.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['a', 'b'],
      prompt:
        'Failure drill. At 02:05, the error rate of the `billing` service starts to climb. Services read the database secret from Secrets Manager with a 5-minute cache. Find the cause and select the first action.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'billing: failed DB logins and HTTP 5xx',
                unit: 'per min',
                x: ['01:55', '02:00', '02:05', '02:10', '02:15', '02:20'],
                series: [
                  { label: 'failed DB logins', points: [0, 0, 14, 38, 61, 80] },
                  { label: 'HTTP 5xx', points: [2, 3, 40, 160, 310, 420] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'PostgreSQL log',
                language: 'log',
                lines: [
                  '2026-11-30 02:05:44.102 UTC [51877] billing@billing FATAL:  password authentication failed for user "billing"',
                  '2026-11-30 02:05:44.102 UTC [51877] billing@billing DETAIL:  Connection matched pg_hba.conf line 5: "hostssl all all 10.0.0.0/8 scram-sha-256"',
                ],
              },
            },
            { kind: 'ask', question: 'Hint', answer: 'The database rejects the login itself. Which value does the database compare, and where does the service get it?' },
          ],
          prompt: 'What is the most probable cause?',
          options: [
            {
              id: 'a',
              text: 'The password that the service sends does not match the password in the database.',
              correct: true,
              why: 'SQLSTATE `28P01` means the server compared the password and rejected it. The rise follows new connections as old ones close.',
            },
            {
              id: 'b',
              text: 'The database reached `max_connections`.',
              correct: false,
              why: 'That error is `FATAL: sorry, too many clients already`, SQLSTATE `53300`. This log shows a password failure.',
            },
            {
              id: 'c',
              text: 'A network problem between the pods and the database.',
              correct: false,
              why: 'The connection reached the server and matched a `pg_hba.conf` line. The network works.',
            },
            {
              id: 'd',
              text: 'The `pg_hba.conf` rule blocks the pod subnet.',
              correct: false,
              why: 'The log says the connection matched line 5, which allows `10.0.0.0/8` with SCRAM. The rule is applied; the password fails.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'CloudTrail events and rotation function log, secret prod/billing/db',
                language: 'log',
                lines: [
                  '02:00:01 RotationStarted secret=prod/billing/db strategy=single-user',
                  '02:00:03 rotation-fn step=createSecret version=v9 label=AWSPENDING',
                  '02:00:05 rotation-fn step=setSecret ALTER ROLE billing PASSWORD (v9) ok',
                  '02:00:06 rotation-fn step=testSecret login with v9 ok; test query failed: relation "rotation_check" does not exist',
                  '02:00:06 RotationFailed secret=prod/billing/db',
                  'versions: v8 [AWSCURRENT], v9 [AWSPENDING]',
                ],
              },
            },
            { kind: 'ask', question: 'Hint', answer: 'Compare what the database now holds with what the label `AWSCURRENT` gives to the services.' },
          ],
          prompt: 'What is the state of the system?',
          options: [
            {
              id: 'a',
              text: 'The database has the v9 password, but services read v8 as current. Every new login fails.',
              correct: true,
              why: '`setSecret` changed the role password, then `testSecret` failed, so `finishSecret` never moved `AWSCURRENT` to v9.',
            },
            {
              id: 'b',
              text: 'The database and the store both have v9, and the services have a stale cache.',
              correct: false,
              why: 'The store still labels v8 as current. A cache refresh reads v8 again.',
            },
            {
              id: 'c',
              text: 'Nothing changed, because the rotation failed.',
              correct: false,
              why: 'The failure came after `setSecret`, so the database password already changed. A failed rotation can leave a half-done change.',
            },
            {
              id: 'd',
              text: 'The KMS key is missing, so the services cannot decrypt the secret.',
              correct: false,
              why: 'The services get a value and send it. The database rejects it, so decryption works.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            { kind: 'p', text: 'Old connections close at a 30-minute maximum age, so the error rate keeps rising. Last week, an agent changed the test query of the rotation function to read a table that does not exist.' },
            { kind: 'ask', question: 'Hint', answer: 'Select the action that makes the database and every running service agree at once, with no wait for caches.' },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Set the `billing` role password back to the v8 value with `ALTER ROLE`.',
              correct: true,
              why: 'Every service already holds v8, so new logins work at once. The store and the database agree again.',
            },
            {
              id: 'b',
              text: 'Move `AWSCURRENT` to v9 in Secrets Manager.',
              correct: false,
              why: 'This also ends in a consistent state, but services keep failing until their 5-minute cache expires. It is slower, and it moves a label outside the rotation process.',
            },
            {
              id: 'c',
              text: 'Restart all billing pods so they read the secret again.',
              correct: false,
              why: 'They read `AWSCURRENT`, which is still v8, the wrong value. The restart also closes the old connections that still work, so the outage becomes total.',
            },
            {
              id: 'd',
              text: 'Run the rotation again.',
              correct: false,
              why: 'The test query still fails, so the function stops at the same step and leaves the same half-done state. Fix and test the function before the next rotation.',
            },
          ],
        },
      ],
      debrief: [
        'The `28P01` log line proved a password mismatch, not a capacity or network problem.',
        'The rotation history showed a half-done rotation: the database changed, and the label did not move.',
        'The first action made the database match the value that every service already held.',
        'Root-cause actions: fix and test the rotation function, alert on `RotationFailed`, and use alternating users so a failed rotation never touches the user in use.',
      ],
      explanation:
        'A failed rotation is not a no-op. Check each step of the rotation function, then make the database and the consumers agree with the fastest action.',
    },
    {
      id: '14.7.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the steps of a dual-credential rotation of an API key in order, with no downtime.',
      items: [
        { id: 'a', text: 'Create a new key at the provider. The old key stays valid.' },
        { id: 'b', text: 'Test a call with the new key.' },
        { id: 'c', text: 'Store the new key as the current secret version.' },
        { id: 'd', text: 'Wait until every consumer has refreshed and uses the new key.' },
        { id: 'e', text: 'Verify zero use of the old key in the provider logs.' },
        { id: 'f', text: 'Revoke the old key.' },
      ],
      explanation: 'Two keys are valid from step 1 to step 6. Revoke the old key only after evidence of zero use.',
    },
    {
      id: '14.7.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['c'],
      prompt:
        'Write a rotation spec for the `orders` PostgreSQL credential in AWS. Include the strategy, the interval, how consumers read the secret, the checks before the old credential ends, and the alerts.',
      modelAnswer: [
        'Strategy: Secrets Manager alternating-users rotation with users `orders` and `orders_clone`, every 30 days.',
        'Consumers read `AWSCURRENT` at runtime with their own IAM role, refresh every 10 minutes, and refetch once on a `28P01` error.',
        'The pool maximum connection age is 60 minutes, so every pod uses the new user within 70 minutes.',
        'Before the next rotation changes the old user, `pg_stat_activity` must show zero sessions for that user.',
        'Alerts: `RotationFailed` events, secret age over 35 days, and any rise of `28P01` errors after a rotation.',
      ],
      rubric: [
        { id: 'a', text: 'Selects a strategy that keeps the current credential valid during the change, such as alternating users.' },
        { id: 'b', text: 'Consumers read the secret from the store at runtime, with a refresh interval shorter than the rotation interval.' },
        { id: 'c', text: 'States a check of zero use of the old credential before it changes or ends.' },
        { id: 'd', text: 'Alerts on rotation failure and on secret age.' },
        { id: 'e', text: 'Handles an auth error with one refetch and retry, with a limit.' },
      ],
      passCount: 4,
      explanation: 'A rotation spec is complete when a failed or half-done rotation cannot cause an outage, and when somebody hears about it.',
    },
    {
      id: '14.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A single-user rotation changes the database password at 04:00. The pods read the secret only at startup. The pool has no maximum connection age and an idle timeout of 10 minutes. Traffic follows a normal daily curve, with small bursts. When do errors start?',
      options: [
        {
          id: 'a',
          text: 'Soon after 04:00, as the pool closes idle connections and opens new ones. The error rate grows over time.',
          correct: true,
          why: 'Each new connection uses the old password and fails. Idle timeouts and small traffic changes make the pool open connections all the time.',
        },
        {
          id: 'b',
          text: 'Never, while no pod restarts.',
          correct: false,
          why: 'The pool closes idle connections after 10 minutes and opens new ones when load changes. Each new one fails.',
        },
        {
          id: 'c',
          text: 'At 04:00 exactly, for all requests.',
          correct: false,
          why: 'Open sessions keep working. Only new logins fail.',
        },
        {
          id: 'd',
          text: 'At 04:10, all at once, when every connection is idle.',
          correct: false,
          why: 'Normal traffic keeps most connections busy. Connections close and open at different times, so errors start gradually.',
        },
      ],
      explanation: 'The time to failure depends on how often the pool opens new connections. Read the pool settings to predict it.',
    },
    {
      id: '14.7.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'A developer deletes a committed `.env` file with a production API key in a new commit. Which actions are needed? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Rotate the API key.',
          correct: true,
          why: 'The key stays in git history and in every clone and fork. Only rotation ends its use.',
        },
        {
          id: 'b',
          text: 'Check the provider logs for use of the key from unknown sources.',
          correct: true,
          why: 'Bots scan public repositories within minutes. Find out if the key was used before the rotation.',
        },
        {
          id: 'c',
          text: 'Turn on push protection for the repository.',
          correct: true,
          why: 'It blocks the next commit with a secret before it reaches the remote.',
        },
        {
          id: 'd',
          text: 'Nothing more: the delete commit removed the key.',
          correct: false,
          why: 'Git keeps the old commit. `git log -p` shows the key to anybody with read access.',
        },
      ],
      explanation: 'A leaked secret is a credential incident. Rotate first, investigate use, then prevent the next leak.',
    },
  ],
  checklist: [
    'Every secret is in a store and read at runtime with the service own identity.',
    'Logs, errors, and CI steps never print a secret, a part of it, or a changed copy of it.',
    'Rotation keeps two valid credentials until the old one shows zero use.',
    'There is an alert on rotation failure and on secret age.',
    'The service refetches a secret on an auth error, with a limit, and CI uses short-lived credentials.',
  ],
  glossary: [
    'secret',
    'secret-sprawl',
    'secret-store',
    'secret-scanning',
    'push-protection',
    'dual-credential-rotation',
    'alternating-users-rotation',
    'single-user-rotation',
    'staging-label',
    'rotation-function',
  ],
};
