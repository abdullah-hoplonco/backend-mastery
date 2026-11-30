import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'cron-expression',
    term: 'Cron expression',
    definition:
      'A schedule in five fields: minute, hour, day of month, month, and day of week. For example, `0 2 * * *` means 02:00 every day in the time zone of the scheduler.',
  },
  {
    id: 'in-process-scheduler',
    term: 'In-process scheduler',
    definition:
      'A timer library, such as `node-cron`, that runs a schedule inside a service process. Each replica of the service has its own timer, so each replica runs the job.',
  },
  {
    id: 'central-scheduler',
    term: 'Central scheduler',
    definition:
      'A separate service that fires once per schedule time for the whole system, and usually enqueues a job or starts a task. It still delivers at least once.',
    aws: 'Amazon EventBridge Scheduler',
    gcp: 'Cloud Scheduler',
    azure: 'Azure Functions timer trigger; Logic Apps recurrence',
  },
  {
    id: 'logical-run-time',
    term: 'Logical run time',
    definition:
      'The schedule time that a run belongs to, such as 2026-11-30T02:00Z. It does not change when the run starts late or runs a second time. `now()` does change.',
  },
  {
    id: 'run-key',
    term: 'Run key',
    definition:
      'A unique key for one run of a scheduled job, built from the job name and the logical run time, for example `billing:2026-11-30`. A unique constraint on it stops a second run.',
  },
  {
    id: 'missed-run',
    term: 'Missed run',
    definition:
      'A schedule time with no run. Causes: the scheduler or the platform was down, a deploy was in progress, or the time did not exist that day.',
  },
  {
    id: 'overlapping-run',
    term: 'Overlapping run',
    definition:
      'A run that starts while the previous run of the same job is still in progress. It happens when the run time grows past the schedule interval.',
  },
  {
    id: 'concurrency-policy',
    term: 'Concurrency policy',
    definition:
      'The CronJob field that decides what happens when a run is due and the last run is still active. `Allow` (default) runs both. `Forbid` skips the new run. `Replace` stops the old run.',
  },
  {
    id: 'dead-mans-switch',
    term: 'Dead man’s switch',
    definition:
      'An alert that fires when an expected signal does not arrive in time, such as no `job success` for a daily job in 26 hours. It catches failures that log no error.',
  },
  {
    id: 'kubernetes-cronjob',
    term: 'CronJob (Kubernetes)',
    definition:
      'A Kubernetes object that creates a Job on a cron schedule. Fields that change a review: `schedule`, `timeZone`, `concurrencyPolicy`, `startingDeadlineSeconds`, and the Job `backoffLimit` (default 6).',
    aws: 'CronJob on Amazon EKS; ECS scheduled tasks through EventBridge Scheduler',
    gcp: 'CronJob on GKE; Cloud Run jobs with Cloud Scheduler',
    azure: 'CronJob on AKS; Container Apps jobs with a schedule trigger',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd13-3-cron-fanout',
    title: 'An in-process timer runs on every replica',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'p1', kind: 'process', label: 'api pod 1', sub: 'node-cron 02:00', col: 0, row: 0 },
      { id: 'p2', kind: 'process', label: 'api pod 2', sub: 'node-cron 02:00', col: 0, row: 1 },
      { id: 'p3', kind: 'process', label: 'api pod 3', sub: 'node-cron 02:00', col: 0, row: 2 },
      { id: 'db', kind: 'datastore', label: 'billing DB', sub: 'invoices', col: 2, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'p1', to: 'db', kind: 'sync', label: '02:00 run' },
      { id: 'r2', from: 'p2', to: 'db', kind: 'sync', label: '02:00 run' },
      { id: 'r3', from: 'p3', to: 'db', kind: 'sync', label: '02:00 run' },
    ],
    groups: [{ id: 'g-pods', label: 'api pods', col: 0, row: 0, w: 1, h: 3 }],
    steps: [
      {
        caption: 'In the test environment, one replica runs. The timer fires once at 02:00, and the test passes.',
        active: ['p1', 'db', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'In production, the autoscaler runs 3 replicas. Each process has its own timer, so 3 billing runs start at 02:00.',
        active: ['p1', 'p2', 'p3', 'db', 'r1', 'r2', 'r3'],
        failed: ['db'],
        packet: 'r2',
      },
      {
        caption: 'The replica count changes with load and deploys. During a rolling deploy, old and new pods both run the timer.',
        active: ['g-pods'],
      },
    ],
  },
  {
    id: 'd13-3-central-scheduler',
    title: 'A central scheduler enqueues one job',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sch', kind: 'service', label: 'scheduler', sub: '0 2 * * * UTC', col: 0, row: 0 },
      { id: 'q', kind: 'queue', label: 'job queue', col: 1, row: 0 },
      { id: 'w', kind: 'process', label: 'worker', col: 2, row: 0 },
      { id: 'runs', kind: 'datastore', label: 'job_runs', sub: 'unique run key', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'at least once', sub: 'can fire twice', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'sch', to: 'q', kind: 'async', label: 'enqueue' },
      { id: 'e2', from: 'q', to: 'w', kind: 'async', label: 'claim' },
      { id: 'e3', from: 'w', to: 'runs', kind: 'sync', label: 'insert key' },
    ],
    steps: [
      {
        caption: 'The scheduler fires once at 02:00 UTC. It enqueues a job with the run key `billing:2026-11-30`.',
        active: ['sch', 'q', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A worker claims the job and inserts the run key. One row returns, so the worker runs the billing.',
        active: ['q', 'w', 'runs', 'e2', 'e3'],
        packet: 'e3',
      },
      {
        caption: 'The scheduler delivers the same schedule time a second time. The worker inserts the same key, gets 0 rows, and stops.',
        active: ['sch', 'w', 'runs', 'n', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd13-3-dst-timeline',
    title: 'Daylight saving days in Europe/Berlin',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 's1', kind: 'note', label: '01:59 CET', sub: '29 Mar 2026', col: 0, row: 0 },
      { id: 's2', kind: 'note', label: '02:30', sub: 'does not exist', col: 1, row: 0 },
      { id: 's3', kind: 'note', label: '03:00 CEST', col: 2, row: 0 },
      { id: 'a1', kind: 'note', label: '02:30 CEST', sub: '25 Oct 2026', col: 0, row: 1 },
      { id: 'a2', kind: 'note', label: '03:00 -> 02:00', sub: 'clock goes back', col: 1, row: 1 },
      { id: 'a3', kind: 'note', label: '02:30 CET', sub: 'same local time', col: 2, row: 1 },
    ],
    edges: [
      { id: 't1', from: 's1', to: 's2', kind: 'link' },
      { id: 't2', from: 's2', to: 's3', kind: 'link', label: 'jump +1 h' },
      { id: 't3', from: 'a1', to: 'a2', kind: 'link' },
      { id: 't4', from: 'a2', to: 'a3', kind: 'link', label: 'repeat 1 h' },
    ],
    steps: [
      {
        caption: 'Spring: at 02:00 the clock jumps to 03:00. A local schedule at 02:30 has no matching time that day.',
        active: ['s1', 's2', 's3', 't1', 't2'],
        failed: ['s2'],
      },
      {
        caption: 'Autumn: at 03:00 the clock goes back to 02:00. The local time 02:30 occurs twice, one hour apart.',
        active: ['a1', 'a2', 'a3', 't3', 't4'],
        failed: ['a3'],
      },
      {
        caption: 'A schedule in UTC has neither problem. If the business needs local time, name the zone and test both days.',
        active: ['s1', 's3', 'a1', 'a3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '13.3',
  title: 'Scheduled jobs in distributed systems',
  minutes: 25,
  objectives: [
    'Find the defect when a cron job runs on every instance.',
    'Select a central scheduler that enqueues one job per period, and state why the job must still be idempotent.',
    'Diagnose a duplicate scheduled run from logs, and select the first mitigation before a root-cause action.',
  ],
  pretest: [
    {
      id: '13.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent adds `cron.schedule(\'0 2 * * *\', runBilling)` to the API startup code. At 02:00 the autoscaler runs 6 API pods. How many billing runs start?',
      options: [
        {
          id: 'a',
          text: '6, one in each pod.',
          correct: true,
          why: 'Each process loads the startup code and creates its own timer. Nothing tells the timers about each other.',
        },
        {
          id: 'b',
          text: '1, because the timers fire at the same moment and the first one wins.',
          correct: false,
          why: 'No shared state exists between the timers. Each one runs the full job.',
        },
        {
          id: 'c',
          text: '1, because Kubernetes runs startup code in one pod only.',
          correct: false,
          why: 'Kubernetes starts the same container in every pod. Every pod runs the same startup code.',
        },
      ],
      explanation:
        'An in-process timer runs once per process, not once per system. The run count equals the replica count, which changes with load.',
    },
    {
      id: '13.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A job is scheduled at `30 2 * * *` in the zone `Europe/Berlin`. On 29 March 2026, the clocks in Berlin move from 02:00 to 03:00. What happens to the 02:30 run on that day?',
      options: [
        {
          id: 'a',
          text: 'The time 02:30 does not exist that day. The run is skipped or moved, and the behavior depends on the scheduler.',
          correct: true,
          why: 'The local clock goes from 01:59:59 to 03:00:00. Some schedulers skip the run, and others run it at 03:00. You must test it.',
        },
        {
          id: 'b',
          text: 'It runs at 02:30 as normal.',
          correct: false,
          why: 'No local time 02:30 exists on that day. The scheduler cannot fire at a time that does not exist.',
        },
        {
          id: 'c',
          text: 'It runs twice.',
          correct: false,
          why: 'A double run can happen on the autumn day, when 02:30 occurs twice. On the spring day, the time is missing.',
        },
      ],
      explanation: 'Local-time schedules between 02:00 and 03:00 break on daylight saving days. UTC schedules do not.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds `cron.schedule(\'0 2 * * *\', runBilling)` to the API server startup code. Tests pass with one replica. At 02:00 in production, the autoscaler runs 6 instances, and each instance runs the billing job.',
    },
    {
      kind: 'p',
      text: 'Of all customers, 4,200 get 6 invoice emails each. Customers with auto-pay get 6 card charges. Support opens an incident at 02:20. You lead it, and later you review the fix.',
    },
  ],
  segments: [
    {
      id: '13.3.s1',
      heading: 'An in-process timer runs on every replica',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:in-process-scheduler|in-process scheduler}} starts a timer in each process that loads the code. With N replicas, a {{term:cron-expression|cron expression}} gives N runs. N changes with autoscaling and deploys, so tests with one replica pass.',
        },
        { kind: 'diagram', diagramId: 'd13-3-cron-fanout', caption: 'Step from one replica in test to three in production.' },
        {
          kind: 'ask',
          question: 'An agent adds `if (process.env.HOSTNAME.endsWith(\'-0\'))` around the timer. Why does this fail for a Deployment?',
          answer:
            'Deployment pods get random name suffixes, such as `api-7d9f8c6b5-2xkqp`. No pod name ends with `-0`, so no pod runs the job. Even with a StatefulSet, a rolling update or a lost node can leave zero or two runners.',
        },
      ],
    },
    {
      id: '13.3.s2',
      heading: 'A central scheduler enqueues one job',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:central-scheduler|central scheduler}} fires once per period for the whole system. Examples are EventBridge Scheduler, Cloud Scheduler, or a {{term:kubernetes-cronjob|Kubernetes CronJob}}. It enqueues a job or starts a task, and workers run it.',
        },
        {
          kind: 'p',
          text: 'The scheduler is still {{term:at-least-once-delivery|at least once}}. EventBridge Scheduler retries delivery for up to 24 hours and 185 attempts by default. A CronJob can create two Jobs for one time, or none. So the job uses a {{term:run-key|run key}} with a unique constraint (lesson 13.4).',
        },
        { kind: 'diagram', diagramId: 'd13-3-central-scheduler', caption: 'The run key turns a second delivery into a no-op.' },
        {
          kind: 'p',
          text: 'Build the run key from the {{term:logical-run-time|logical run time}}, not from `now()`. A second delivery at 02:00:03 has a different `now()` but the same logical time. EventBridge Scheduler can pass it in the target input as `<aws.scheduler.scheduled-time>`.',
        },
      ],
    },
    {
      id: '13.3.s3',
      heading: 'Time zones and daylight saving time',
      blocks: [
        {
          kind: 'p',
          text: 'Use UTC for system schedules. In a local zone, a day with a clock change has a missing hour or a repeated hour. A schedule inside that hour is skipped or runs twice, and the behavior differs by scheduler.',
        },
        { kind: 'diagram', diagramId: 'd13-3-dst-timeline', caption: 'Step through the spring and autumn days.' },
        {
          kind: 'p',
          text: 'Some jobs must follow local business time, such as "after the store closes in Berlin". Then name an {{term:iana-time-zone|IANA zone}} in the config, put the time outside 02:00–03:00, and test both clock-change days.',
        },
      ],
    },
    {
      id: '13.3.s4',
      heading: 'Missed runs, overlap, and absent runs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:missed-run|missed run}} happens during a scheduler outage or a deploy. State the catch-up rule: run once late, or skip. An {{term:overlapping-run|overlapping run}} starts when a run takes longer than the interval.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'k8s/billing-cronjob.yaml',
            language: 'yaml',
            lines: [
              'apiVersion: batch/v1',
              'kind: CronJob',
              'metadata:',
              '  name: billing-run',
              'spec:',
              '  schedule: "0 2 * * *"',
              '  timeZone: "Etc/UTC"',
              '  concurrencyPolicy: Forbid        # default is Allow: runs can overlap',
              '  startingDeadlineSeconds: 3600    # start up to 1 h late, else count as missed',
              '  jobTemplate:',
              '    spec:',
              '      backoffLimit: 2               # default is 6 pod retries',
              '      template:',
              '        spec:',
              '          restartPolicy: Never',
              '          containers:',
              '            - name: billing',
              '              image: registry.example.com/billing:3.2.0',
              '              args: ["run-billing"]',
            ],
          },
        },
        {
          kind: 'table',
          head: ['Risk', 'Setting', 'Alert'],
          rows: [
            ['Two runs at the same time', '{{term:concurrency-policy|`concurrencyPolicy`}}: `Forbid`, or a run lock', 'Run time above 80% of the interval'],
            ['Run in a missing or repeated hour', '`timeZone: "Etc/UTC"`', 'None needed in UTC'],
            ['Late start after an outage', '`startingDeadlineSeconds` and a stated catch-up rule', 'Start delay above the deadline'],
            ['Failed pods restart many times', 'Job `backoffLimit` (default 6)', 'Job failed'],
            ['No run at all, no error', 'Nothing in the CronJob', '{{term:dead-mans-switch|Dead man’s switch}}: no success in 26 h'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a daily job need an alert on an absent success, and not only on errors?',
          answer:
            'A missed run logs nothing. A suspended CronJob, a deleted schedule, or a wrong time zone produces no error line. Only the missing success shows that the job did not run.',
        },
      ],
    },
  ],
  worked: {
    title: 'Failure drill: duplicate invoices at 02:00',
    problem: [
      {
        kind: 'p',
        text: 'You are the incident lead. Use the logs and the autoscaler event to find the cause, and select the first mitigation. Open the hints only if you need them.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'api logs, 02:00:00 (filtered on billing.run)',
          language: 'log',
          lines: [
            '2026-11-30T02:00:00.004Z api-7d9f8c6b5-2xkqp info billing.run start run_date=2026-11-30 run_id=4c1e9a02',
            '2026-11-30T02:00:00.009Z api-7d9f8c6b5-8hvzn info billing.run start run_date=2026-11-30 run_id=b7d3f611',
            '2026-11-30T02:00:00.015Z api-7d9f8c6b5-k2m9w info billing.run start run_date=2026-11-30 run_id=0e58c2d4',
            '2026-11-30T02:00:00.021Z api-7d9f8c6b5-q8x4t info billing.run start run_date=2026-11-30 run_id=91aa7e3c',
            '2026-11-30T02:00:00.030Z api-7d9f8c6b5-tz6rb info billing.run start run_date=2026-11-30 run_id=5f2b0d97',
            '2026-11-30T02:00:00.041Z api-7d9f8c6b5-w5lcn info billing.run start run_date=2026-11-30 run_id=c3d81e45',
          ],
        },
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'kubectl get events -n shop (excerpt)',
          language: 'log',
          lines: [
            '01:50:12  Normal  SuccessfulRescale  horizontalpodautoscaler/api  New size: 6; reason: cpu resource utilization (percentage of request) above target',
          ],
        },
      },
      {
        kind: 'ask',
        question: 'Hint for steps 1 to 3: what do the six log lines have in common, and what differs?',
        answer: 'The time and the run date are the same. The pod name and the run id differ. Six processes started the same job at the same moment.',
      },
      {
        kind: 'ask',
        question: 'Hint for steps 4 and 5: what stops more harm in the next minutes, and what does a restart change?',
        answer:
          'Duplicate charges and emails still wait in the queues. A restart starts the same timer again in every pod and leaves the queued jobs in place.',
      },
    ],
    steps: [
      { text: 'Read the logs: `billing.run start` from 6 pod names within 40 ms, each with a different `run_id`.', fade: 0 },
      { text: 'Read the event: the autoscaler set 6 replicas at 01:50. The count of runs equals the count of replicas.', fade: 0 },
      { text: 'Name the cause: an in-process timer on each replica, with no run key to stop a second run.', fade: 1 },
      {
        text: 'Select the first mitigation: turn off the billing timer with its runtime flag, and pause the invoice-email and charge queues to stop pending duplicates.',
        fade: 0,
      },
      {
        text: 'Reject "restart all pods": the timer starts again on boot, and the restart does not remove the jobs in the queues.',
        fade: 2,
      },
      {
        text: 'Find the affected customers: query for more than one invoice per customer with `billing_date = \'2026-11-30\'`. Void the extra invoices and refund the extra charges.',
        fade: 1,
      },
      {
        text: 'State the root-cause actions: one CronJob in UTC with `concurrencyPolicy: Forbid`, and a unique run record per period (lesson 13.4).',
        fade: 0,
      },
    ],
    result:
      'The cause is one timer per replica. The flag and the paused queues stop new harm in minutes. The repair query and refunds fix the data, and the CronJob with a run key prevents a repeat.',
  },
  failureModes: [
    {
      title: 'Run per replica',
      symptom: 'Customers get several copies of a scheduled email or charge. The count changes from day to day.',
      signals:
        'The number of `job start` log lines per period equals the replica count at that time. Duplicates grow after a scale-out.',
      fix: 'Move the schedule to a central scheduler that enqueues one job, and add a run key with a unique constraint.',
    },
    {
      title: 'Overlapping runs',
      symptom: 'The job gets slower each day, and some rows are processed twice.',
      signals:
        'Two `run_id` values are in progress at the same time. Lock waits appear on the same rows. The run time grows toward the interval.',
      fix: 'Set `concurrencyPolicy: Forbid` or a run lock. Alert when the run time passes 80% of the interval.',
    },
    {
      title: 'Silent missed run',
      symptom: 'The finance report for the day is empty. No alert fired.',
      signals: 'No error lines. The last `job success` log is 49 h old. The CronJob shows `suspend: true` from an old maintenance.',
      fix: 'Add a dead man’s switch on the absent success, and state a catch-up rule for missed runs.',
    },
  ],
  drill: {
    id: '13.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent added a nightly usage export for finance. The job reads `usage_events` and inserts into `finance_exports`. Review the server code and the Deployment. Mark every line with a defect.',
    artifact: {
      title: 'src/server.ts and k8s/api-deployment.yaml (agent output)',
      language: 'ts',
      lines: [
        '// src/server.ts',
        "import express from 'express';",
        "import cron from 'node-cron';",
        "import { randomUUID } from 'node:crypto';",
        "import { routes } from './routes';",
        "import { runUsageExport } from './jobs/usage-export';",
        "import { logger } from './logger';",
        '',
        'const app = express();',
        'app.use(express.json());',
        'app.use(routes);',
        '',
        '// Nightly usage export for finance, after the business day closes.',
        'cron.schedule(',
        "  '30 2 * * *',",
        '  async () => {',
        '    const runId = randomUUID();',
        '    const startedAt = new Date().toISOString();',
        '    const rows = await runUsageExport(runId);',
        "    logger.info({ runId, startedAt, endedAt: new Date().toISOString(), rows }, 'usage-export done');",
        '  },',
        "  { timezone: 'Europe/Berlin' },",
        ');',
        '',
        "app.listen(8080, () => logger.info('api listening on 8080'));",
        '',
        '# k8s/api-deployment.yaml (excerpt)',
        'apiVersion: apps/v1',
        'kind: Deployment',
        'metadata:',
        '  name: api',
        'spec:',
        '  replicas: 4                     # HPA: minReplicas 4, maxReplicas 12',
        '  template:',
        '    spec:',
        '      containers:',
        '        - name: api',
        '          image: registry.example.com/api:2.14.0',
        '          env:',
        '            - name: DATABASE_URL',
        '              valueFrom:',
        '                secretKeyRef: { name: db-app-owner, key: url }   # same DB credentials as the API',
      ],
    },
    defects: [
      {
        lines: [14, 33],
        title: 'The timer starts in every replica',
        why: 'The Deployment runs 4 to 12 pods, and each pod creates its own timer. The export runs 4 to 12 times per night, and each run inserts its rows again.',
        fix: 'Remove the timer from the API. Use a CronJob or EventBridge Scheduler that enqueues one job, and insert a run key such as `usage-export:2026-11-30` with a unique constraint.',
      },
      {
        lines: [15, 22],
        title: 'A local schedule inside the daylight saving hour',
        why: 'In Europe/Berlin, 02:30 does not exist on the last Sunday of March and occurs twice on the last Sunday of October. The export is skipped or doubled on those days.',
        fix: 'Schedule in UTC, such as `30 1 * * *`, which is 02:30 in Berlin in winter and 03:30 in summer. If local time is a must, move it out of 02:00–03:00.',
      },
      {
        lines: [42],
        title: 'The job runs as the table owner role',
        why: 'The secret `db-app-owner` holds the credentials of the role that owns all tables. That role can drop and alter every table. The job needs only `SELECT` on `usage_events` and `INSERT` on `finance_exports`. A bug or an injection in the job can destroy data.',
        fix: 'Create a `usage_export` role with only those two grants, and give the job its own secret.',
      },
    ],
    decoys: [
      {
        lines: [20],
        why: 'Logging the run id, the start time, the end time, and the row count for each run is correct. These fields make duplicate runs and slow runs visible.',
      },
    ],
    explanation:
      'Every line works when one replica runs on an ordinary day with a trusted job. Production has many replicas, two clock-change days per year, and bugs. Ask how many processes run this code, on which days the time is special, and what the job can destroy.',
  },
  retrieval: [
    {
      id: '13.3.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Failure drill. The CronJob `ledger-close` runs every 15 minutes. Since 09:00, database lock waits rise, and finance finds some ledger entries twice. Diagnose and select the first mitigation. Open the hints only if you need them.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'ledger-close: run duration and active Jobs',
                unit: 'min / count',
                x: ['08:30', '08:45', '09:00', '09:15', '09:30', '09:45'],
                series: [
                  { label: 'run duration (min)', points: [9, 12, 15, 18, 22, 26] },
                  { label: 'active Jobs', points: [1, 1, 1, 2, 2, 3] },
                ],
                threshold: { value: 15, label: 'schedule interval' },
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Compare the run duration with the schedule interval, and look at the active Jobs line at the same time.',
            },
          ],
          prompt: 'What is happening?',
          options: [
            {
              id: 'a',
              text: 'Runs now take longer than 15 minutes, so the next run starts before the last one ends. The runs overlap.',
              correct: true,
              why: 'From 09:15 the duration passes the interval, and the active Jobs count rises to 2, then 3. The default policy `Allow` starts each new run anyway.',
            },
            {
              id: 'b',
              text: 'The scheduler fires twice per period.',
              correct: false,
              why: 'A double fire gives two short runs at the same start time. Here the duration grows, and active runs pile up.',
            },
            {
              id: 'c',
              text: 'The database is slow for an unrelated reason.',
              correct: false,
              why: 'Overlapping runs explain both the lock waits and the duplicates. Each new run adds load, so the runs get longer still.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl get cronjob ledger-close -o yaml (excerpt) and job logs',
                language: 'log',
                lines: [
                  'spec:',
                  '  schedule: "*/15 * * * *"',
                  '  timeZone: "Etc/UTC"',
                  '  jobTemplate: { spec: { backoffLimit: 6 } }',
                  '# concurrencyPolicy not set',
                  '09:31:02Z ledger-close-29933835-7wq2c run_id=8812 progress=61% batch=410',
                  '09:31:02Z ledger-close-29933850-b4n8d run_id=8813 progress=22% batch=146',
                  '09:31:03Z ledger-close-29933850-b4n8d WARN lock wait 4.2 s on ledger_entries',
                ],
              },
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Select the fast, reversible action that stops new overlapping runs. The data repair comes after it.',
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Patch the CronJob to `concurrencyPolicy: Forbid`, so no new run starts while a run is active. Let the two active runs finish.',
              correct: true,
              why: 'The patch takes seconds and is reversible. New runs stop piling up, and the load falls, so the active runs finish faster.',
            },
            {
              id: 'b',
              text: 'Delete all running ledger-close pods to clear the stuck state.',
              correct: false,
              why: 'The CronJob creates a new Job at the next schedule time, and runs overlap again. The killed runs also stop in the middle, with partial ledger writes.',
            },
            {
              id: 'c',
              text: 'Add CPU to the database.',
              correct: false,
              why: 'This takes longer and does not stop the overlap. The runs still collide on the same rows.',
            },
            {
              id: 'd',
              text: 'Change the schedule to every 5 minutes, so each run has less work.',
              correct: false,
              why: 'A shorter interval with a long run time makes the overlap worse.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'The two old runs have finished. Now only one run is active at a time, and the run time falls to 11 minutes.',
            },
            {
              kind: 'ask',
              question: 'Hint',
              answer: 'Think of the data that the overlapping runs already wrote, and of the guard that stops a repeat.',
            },
          ],
          prompt: 'Which follow-up actions are correct?',
          options: [
            {
              id: 'a',
              text: 'Find and reverse the duplicate ledger entries. Add a run record per period, and alert when the run time passes 80% of the interval.',
              correct: true,
              why: 'The repair fixes the data that already exists. The run record and the alert prevent the next overlap from writing twice.',
            },
            {
              id: 'b',
              text: 'Close the incident. `Forbid` solves the problem permanently.',
              correct: false,
              why: 'The duplicate entries are still in the ledger. `Forbid` also skips runs while the job stays slow, so a lag can grow without an alert.',
            },
            {
              id: 'c',
              text: 'Set `concurrencyPolicy: Replace` instead, so a new run always starts on time.',
              correct: false,
              why: '`Replace` stops the old run in the middle. A ledger job that stops in the middle leaves partial work.',
            },
          ],
        },
      ],
      debrief: [
        'The run duration crossed the interval, and the default `Allow` policy started each new run anyway.',
        'The first mitigation was a config patch that stops new overlapping runs. Deleting pods did not help, because the CronJob starts new ones.',
        'The repair and the run record came after the impact stopped. An alert on run time near the interval warns before the next overlap.',
      ],
      explanation:
        'Overlapping runs make each run slower, so the overlap grows by itself. Stop new runs first, then repair the data, then add a guard and an alert.',
    },
    {
      id: '13.3.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A billing job runs once a day and takes about 20 minutes. The service runs on ECS Fargate with 3 to 12 tasks. Which scheduling design do you approve?',
      options: [
        {
          id: 'a',
          text: 'EventBridge Scheduler in UTC sends one message to an SQS queue. A worker inserts a run key from the scheduled time before it starts.',
          correct: true,
          why: 'One central schedule fires per day, independent of the task count. The run key stops a second delivery, and SQS gives the job retries and a dead-letter queue.',
        },
        {
          id: 'b',
          text: 'A `node-cron` timer in each task, and only the task with index 0 runs it.',
          correct: false,
          why: 'ECS tasks have no stable index. After a deploy or a scale-in, zero tasks or two tasks can think they are first.',
        },
        {
          id: 'c',
          text: 'EventBridge Scheduler invokes a Lambda function that runs the billing.',
          correct: false,
          why: 'Lambda stops a function at 15 minutes. A 20-minute job never finishes, and each retry starts again from the beginning.',
        },
        {
          id: 'd',
          text: 'A crontab on one dedicated EC2 instance.',
          correct: false,
          why: 'When that instance fails or is patched, the run is missed with no alert. It is a single point of failure with no retry.',
        },
      ],
      explanation:
        'Separate the schedule from the replicas. A central scheduler fires once, a queue gives retries, and a run key absorbs the duplicate delivery.',
    },
    {
      id: '13.3.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Duplicate scheduled runs are sending extra charges. Put the incident actions in order.',
      items: [
        { id: 'a', text: 'Turn off the scheduled job with its flag. Pause the queues that hold pending charges and emails.' },
        { id: 'b', text: 'Query the customers with more than one charge for the run date.' },
        { id: 'c', text: 'Refund the extra charges and void the extra invoices for those customers.' },
        { id: 'd', text: 'Write the postmortem: the root cause, the refunds, and the design fix with a central scheduler and a unique run record.' },
      ],
      explanation:
        'Stop new harm first, so the list of affected customers stops growing. Then find the customers, and repair their data from that list. The postmortem comes last, because it records the refunds and the design fix.',
    },
    {
      id: '13.3.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A CronJob runs every 30 minutes with no `concurrencyPolicy` set. One night, each run takes 40 minutes. What happens?',
      options: [
        {
          id: 'a',
          text: 'A new run starts while the last one is still running, and the two runs work at the same time.',
          correct: true,
          why: 'The default policy is `Allow`. The controller creates a Job at each schedule time, even when an older Job is active.',
        },
        {
          id: 'b',
          text: 'The controller skips the new run until the last one ends.',
          correct: false,
          why: 'That is `Forbid`. It is not the default.',
        },
        {
          id: 'c',
          text: 'The controller stops the old run and starts the new one.',
          correct: false,
          why: 'That is `Replace`. It is not the default.',
        },
        {
          id: 'd',
          text: 'The job fails, because a CronJob run must finish inside its interval.',
          correct: false,
          why: 'No such limit exists. A run can take longer than the interval unless `activeDeadlineSeconds` stops it.',
        },
      ],
      explanation: 'Check `concurrencyPolicy` in every CronJob review. The default lets runs overlap.',
    },
    {
      id: '13.3.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b', 'a'],
      prompt:
        'A worker builds its run key as `billing:${new Date().toISOString()}` and inserts it with a unique constraint. The scheduler delivers the 02:00 event twice, at 02:00:00.120 and 02:00:03.480. What happens?',
      options: [
        {
          id: 'a',
          text: 'Both deliveries run the billing, because the two keys differ.',
          correct: true,
          why: 'The key comes from the time of the delivery, not from the schedule time. Two deliveries give two keys, so the unique constraint never fires.',
        },
        {
          id: 'b',
          text: 'The second insert fails, because both keys are for 02:00.',
          correct: false,
          why: 'The keys include seconds and milliseconds. They are different strings.',
        },
        {
          id: 'c',
          text: 'The scheduler stops the second delivery, because the first one succeeded.',
          correct: false,
          why: 'An at-least-once scheduler can deliver twice even after a success. The job must stop the duplicate itself.',
        },
      ],
      explanation:
        'Build the run key from the logical run time, such as `billing:2026-11-30`. It is the same for every delivery of that schedule time.',
    },
    {
      id: '13.3.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'c'],
      prompt: 'A daily export job did not run for 2 days, and no alert fired. Which alert catches this failure?',
      options: [
        {
          id: 'a',
          text: 'An alert when no `export success` event arrives in 26 hours.',
          correct: true,
          why: 'A dead man’s switch fires on the absence of a signal. A job that never starts logs no error, so only the missing success shows the failure.',
        },
        {
          id: 'b',
          text: 'An alert on the error rate of the export job.',
          correct: false,
          why: 'A job that does not start has no errors. The error rate stays at 0.',
        },
        {
          id: 'c',
          text: 'An alert on the CPU of the worker pods.',
          correct: false,
          why: 'CPU does not tell you that a specific job did not run.',
        },
      ],
      explanation:
        'Set the window a little longer than the interval, such as 26 hours for a daily job. Then a late but successful run does not page anyone.',
    },
  ],
  checklist: [
    'Does any scheduled code start inside a service process that has more than one replica?',
    'Does the scheduler enqueue a job with a run key from the logical schedule time, backed by a unique constraint?',
    'Is the schedule in UTC, or does it name a zone with a tested daylight saving rule?',
    'Is there a rule for overlap, missed runs, and catch-up, such as `concurrencyPolicy: Forbid` and `startingDeadlineSeconds`?',
    'Is there an alert on an absent success, and does the job use a least-privilege database role?',
  ],
  glossary: [
    'cron-expression',
    'in-process-scheduler',
    'central-scheduler',
    'logical-run-time',
    'run-key',
    'missed-run',
    'overlapping-run',
    'concurrency-policy',
    'dead-mans-switch',
    'kubernetes-cronjob',
  ],
};
