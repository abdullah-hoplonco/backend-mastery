import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'rollback',
    term: 'Rollback',
    definition:
      'Returning a service to a previous version of its code or config. It is safe only when the previous version can handle everything the new version wrote.',
  },
  {
    id: 'roll-forward',
    term: 'Roll-forward',
    definition:
      'Fixing a bad release with a new release that keeps the new data formats. Use it when a rollback is not safe.',
  },
  {
    id: 'rollback-safety',
    term: 'Rollback safety',
    definition:
      'The property that the previous version can read all new data, accept all new messages, and run with the current schema. It also needs the previous version to have no known critical defect.',
  },
  {
    id: 'forward-incompatible-write',
    term: 'Forward-incompatible write',
    definition:
      'A write by the new version that the previous version cannot read. Examples are a new enum value, a new event version, and a new cache entry shape.',
  },
  {
    id: 'n-1-compatibility',
    term: 'N-1 compatibility',
    definition:
      'The rule that each release works with the data of the previous release and of the next release. Then a rollback by one version is safe.',
  },
  {
    id: 'two-phase-release',
    term: 'Two-phase release (reader first)',
    definition:
      'Shipping a new data format in two releases. The first release reads the new format and still writes the old one. The second release starts to write the new format.',
  },
  {
    id: 'irreversible-change',
    term: 'Irreversible change',
    definition:
      'A change that no rollback can undo, such as a dropped column, a sent email, a captured payment, or a destroyed resource. Data comes back only from a backup.',
  },
  {
    id: 'gitops',
    term: 'Pull-based deploy (GitOps)',
    definition:
      'A deploy model in which a controller in the cluster applies what Git says. Git is the system of record for the desired state.',
    aws: 'EKS with the Argo CD or Flux add-on',
    gcp: 'Config Sync',
    azure: 'AKS GitOps with Flux v2',
  },
  {
    id: 'self-heal',
    term: 'Self-heal',
    definition:
      'An Argo CD setting that syncs the cluster back to Git when the live state drifts, for example after a manual `kubectl` change.',
  },
  {
    id: 'git-revert-rollback',
    term: 'Git revert rollback',
    definition:
      'A rollback made by a revert commit that sets the last good digest in Git. The controller then applies it, and the history records it.',
  },
  {
    id: 'expedited-path',
    term: 'Expedited path',
    definition:
      'A faster pipeline path for a fix during an incident. It has fewer waves and shorter bakes, and it keeps the abort checks and an approval.',
  },
  {
    id: 'dlq-replay',
    term: 'DLQ replay',
    definition:
      'Moving messages from a dead-letter queue back to the source queue after a consumer that can process them is running.',
    aws: 'SQS dead-letter queue redrive',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd27-7-safety',
    title: 'Is a rollback safe?',
    cols: 2,
    rows: 5,
    nodes: [
      { id: 'q1', kind: 'note', label: 'new values?', sub: 'old code rejects', col: 0, row: 0 },
      { id: 'q2', kind: 'note', label: 'contract step?', sub: 'column dropped', col: 0, row: 1 },
      { id: 'q3', kind: 'note', label: 'external action?', sub: 'email, payment', col: 0, row: 2 },
      { id: 'q4', kind: 'note', label: 'old image CVE?', sub: 'fixed in release', col: 0, row: 3 },
      { id: 'rf', kind: 'service', label: 'roll forward', sub: 'or other target', col: 1, row: 1 },
      { id: 'rb', kind: 'service', label: 'rollback', sub: 'through Git', col: 0, row: 4 },
    ],
    edges: [
      { id: 'y1', from: 'q1', to: 'rf', kind: 'sync', label: 'yes' },
      { id: 'n1', from: 'q1', to: 'q2', kind: 'sync', label: 'no' },
      { id: 'y2', from: 'q2', to: 'rf', kind: 'sync', label: 'yes' },
      { id: 'n2', from: 'q2', to: 'q3', kind: 'sync', label: 'no' },
      { id: 'y3', from: 'q3', to: 'rf', kind: 'sync', label: 'yes' },
      { id: 'n3', from: 'q3', to: 'q4', kind: 'sync', label: 'no' },
      { id: 'y4', from: 'q4', to: 'rf', kind: 'sync', label: 'yes' },
      { id: 'n4', from: 'q4', to: 'rb', kind: 'sync', label: 'no' },
    ],
    steps: [
      {
        caption: 'Did the new version write values that the old code rejects? A new enum value or event version makes the rollback fail on reads.',
        active: ['q1', 'rf', 'y1'],
        packet: 'y1',
      },
      {
        caption: 'Did a contract step run, such as a dropped column? The old code needs that column, and a rollback cannot bring it back.',
        active: ['q2', 'rf', 'y2', 'n1'],
        packet: 'y2',
      },
      {
        caption: 'Did the release send emails or capture payments? A rollback of code does not undo them.',
        active: ['q3', 'rf', 'y3', 'n2'],
        packet: 'y3',
      },
      {
        caption: 'Does the old image have a critical CVE that the release fixed? A rollback reopens it.',
        active: ['q4', 'rf', 'y4', 'n3'],
        packet: 'y4',
      },
      {
        caption: 'Only when all four answers are no is a rollback safe. Make it through Git and the pipeline.',
        active: ['q4', 'rb', 'n4'],
        packet: 'n4',
      },
    ],
  },
  {
    id: 'd27-7-gitops',
    title: 'Manual rollback against self-heal',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'eng', kind: 'client', label: 'on-call', sub: 'kubectl undo', col: 0, row: 0 },
      { id: 'cl', kind: 'service', label: 'cluster', sub: 'v2.13 ↔ v2.14', col: 1, row: 0 },
      { id: 'argo', kind: 'process', label: 'Argo CD', sub: 'self-heal on', col: 2, row: 0 },
      { id: 'pr', kind: 'client', label: 'revert commit', sub: 'last good digest', col: 0, row: 1 },
      { id: 'git', kind: 'datastore', label: 'Git', sub: 'desired state', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'eng', to: 'cl', kind: 'sync', label: 'undo' },
      { id: 'e2', from: 'git', to: 'argo', kind: 'link', label: 'desired' },
      { id: 'e3', from: 'argo', to: 'cl', kind: 'sync', label: 'self-heal' },
      { id: 'e4', from: 'pr', to: 'git', kind: 'sync', label: 'revert' },
    ],
    steps: [
      {
        caption: 'The on-call engineer runs `kubectl rollout undo`. The cluster runs v2.13, but Git still says v2.14.',
        active: ['eng', 'cl', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Argo CD sees `OutOfSync` and self-heal applies v2.14 again. The two actions fight, and errors switch with each change.',
        active: ['git', 'argo', 'cl', 'e2', 'e3'],
        failed: ['e3'],
        packet: 'e3',
      },
      {
        caption: 'The safe path: a revert commit sets the last good digest in Git. Argo CD applies it, and the history records it.',
        active: ['pr', 'git', 'argo', 'cl', 'e4', 'e2', 'e3'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd27-7-recovery',
    title: 'Order of a safe recovery',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 's1', kind: 'process', label: 'stop, freeze', col: 0, row: 0 },
      { id: 's2', kind: 'process', label: 'mitigate', sub: 'flag, weight', col: 1, row: 0 },
      { id: 's3', kind: 'process', label: 'find writes', sub: 'rows, events', col: 2, row: 0 },
      { id: 's4', kind: 'process', label: 'decide', sub: 'back or forward', col: 3, row: 0 },
      { id: 's5', kind: 'process', label: 'execute', sub: 'through pipeline', col: 3, row: 1 },
      { id: 's6', kind: 'process', label: 'verify', sub: 'SLO and data', col: 2, row: 1 },
      { id: 's7', kind: 'process', label: 'repair', sub: 'rows, DLQ', col: 1, row: 1 },
      { id: 'rs', kind: 'process', label: 'restart Pods', sub: 'same 500s', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 's1', to: 's2', kind: 'sync' },
      { id: 'e2', from: 's2', to: 's3', kind: 'sync' },
      { id: 'e3', from: 's3', to: 's4', kind: 'sync' },
      { id: 'e4', from: 's4', to: 's5', kind: 'sync' },
      { id: 'e5', from: 's5', to: 's6', kind: 'sync' },
      { id: 'e6', from: 's6', to: 's7', kind: 'sync' },
      { id: 'ex', from: 's1', to: 'rs', kind: 'sync', label: 'wrong path' },
    ],
    failures: ['rs'],
    steps: [
      { caption: 'Stop the rollout and freeze other releases of the service, so each action has a clear effect.', active: ['s1'] },
      { caption: 'Take the smallest reversible mitigation, such as a kill switch or a weight change.', active: ['s1', 's2', 'e1'], packet: 'e1' },
      { caption: 'Find what the new version wrote: rows, messages, cache entries, and external calls.', active: ['s2', 's3', 'e2'], packet: 'e2' },
      { caption: 'Decide: rollback if the old version handles all of it. Else roll forward, or roll back to a release that reads the new data.', active: ['s3', 's4', 'e3'], packet: 'e3' },
      { caption: 'Execute through the pipeline, then verify the SLO and the data. Last, repair rows and replay the DLQ.', active: ['s4', 's5', 's6', 's7', 'e4', 'e5', 'e6'], packet: 'e4' },
      { caption: 'A restart does not help. The old code still meets the new data, and the same errors return.', active: ['rs', 'ex'], failed: ['rs'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '27.7',
  title: 'Rollback and roll-forward',
  minutes: 25,
  objectives: [
    'Identify when rollback is not safe, and order a safe recovery.',
    'Predict what the previous version does with data and messages that the new version wrote.',
    'Decide rollback or roll-forward for a drill incident, and fill in a timeline and a five-line postmortem.',
  ],
  pretest: [
    {
      id: '27.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Release v5 writes a new order status `on_hold` to 2,000 rows. Release v4 maps the status column to a fixed enum. You roll back to v4. What happens to requests for those orders?',
      options: [
        {
          id: 'a',
          text: 'They fail. v4 cannot map `on_hold` and throws on each read of those rows.',
          correct: true,
          why: 'The rows stay in the database after the rollback. Old code with a closed enum rejects a value it has never seen.',
        },
        {
          id: 'b',
          text: 'They work. The rollback also undoes the writes.',
          correct: false,
          why: 'A code rollback changes only the running code. Data written by v5 stays.',
        },
        {
          id: 'c',
          text: 'They work. v4 treats the unknown value as null.',
          correct: false,
          why: 'Only code written to tolerate unknown values does that. A closed enum mapping throws.',
        },
      ],
      explanation:
        'A rollback is safe only when the old version can read what the new version wrote. Check the data, not only the code.',
    },
    {
      id: '27.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Argo CD manages a Deployment with automated sync and self-heal on. Git says v2.14. An engineer runs `kubectl rollout undo` to go back to v2.13. What happens next?',
      options: [
        {
          id: 'a',
          text: 'Argo CD detects the drift and applies v2.14 again.',
          correct: true,
          why: 'Self-heal syncs the live state back to Git. Git still says v2.14, so the manual rollback is reverted.',
        },
        {
          id: 'b',
          text: 'The cluster stays on v2.13, and Argo CD updates Git.',
          correct: false,
          why: 'Argo CD never writes to Git. It only applies what Git says.',
        },
        {
          id: 'c',
          text: 'Argo CD marks the app `OutOfSync` and waits for a person.',
          correct: false,
          why: 'That is the behavior with self-heal off. With self-heal on, it syncs on its own.',
        },
      ],
      explanation:
        'With GitOps, Git is the system of record. Roll back through a Git revert, not through a manual command.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 10:05 UTC, `orders-api` v2.14 reaches 100%. It writes a new order status `partially_refunded` and publishes `OrderUpdated` events with schema version 2. At 10:40, p99 on the refund path rises to 1.8 s.',
    },
    {
      kind: 'p',
      text: 'The on-call engineer runs `kubectl rollout undo` on `orders-api` and its billing consumer. v2.13 returns 500 on `GET /orders/{id}` for 3,100 orders: `Unknown order status: partially_refunded`. The v2.13 billing consumer cannot read version 2 events, and 48,000 messages go to the DLQ.',
    },
    {
      kind: 'p',
      text: 'Four minutes later, Argo CD self-heal applies v2.14 again, because Git still says v2.14. The engineer runs the undo again.',
    },
  ],
  segments: [
    {
      id: '27.7.s1',
      heading: 'When rollback is not safe',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:rollback|rollback}} is safe only when the old version can read everything the new version wrote. {{term:rollback-safety|Rollback safety}} fails in four cases.',
        },
        {
          kind: 'list',
          items: [
            'A {{term:forward-incompatible-write|forward-incompatible write}}: a new enum value, a new event version, or a new cache entry shape.',
            'A contract step of a migration, such as a dropped column (23.4).',
            'An {{term:irreversible-change|irreversible change}}: sent emails, captured payments, or a Terraform apply that destroyed data. A revert is a new plan, and the data comes back only from a backup (21.4).',
            'A security fix: the old image has a critical {{term:cve|CVE}} that the release fixed.',
          ],
        },
        { kind: 'diagram', diagramId: 'd27-7-safety', caption: 'Step through the four questions before a rollback.' },
        {
          kind: 'p',
          text: 'If any answer is yes, select a {{term:roll-forward|roll-forward}}, or roll back to a release that reads the new data.',
        },
      ],
    },
    {
      id: '27.7.s2',
      heading: 'N-1 compatibility makes rollback possible',
      blocks: [
        {
          kind: 'p',
          text: '{{term:n-1-compatibility|N-1 compatibility}} means each release works with the data of the next release and the previous one. A {{term:two-phase-release|two-phase release}} ships a new format reader first.',
        },
        {
          kind: 'table',
          head: ['Release', 'Reads', 'Writes', 'Safe rollback to'],
          rows: [
            ['N', 'old format', 'old format', 'N-1'],
            ['N+1', 'old and new', 'old format', 'N'],
            ['N+2', 'old and new', 'new format', 'N+1'],
          ],
        },
        {
          kind: 'p',
          text: 'For events, keep the {{term:compatibility-mode|compatibility mode}} of the {{term:schema-registry|schema registry}} (12.9). Consumers must read the new version before producers write it.',
        },
        {
          kind: 'ask',
          question: 'v2.14 both started to read and started to write `partially_refunded`. What should the release plan have been?',
          answer:
            'v2.14 reads the new status and still writes the old ones. v2.15 starts to write `partially_refunded`. A rollback from v2.15 to v2.14 is then safe, because v2.14 reads every value that v2.15 writes.',
        },
      ],
    },
    {
      id: '27.7.s3',
      heading: 'Rollback through the system of record',
      blocks: [
        {
          kind: 'p',
          text: 'With a {{term:gitops|pull-based deploy}}, a controller applies what Git says. A manual `kubectl rollout undo` makes drift, and Argo CD {{term:self-heal|self-heal}} reverts it, often within seconds to minutes.',
        },
        { kind: 'diagram', diagramId: 'd27-7-gitops', caption: 'Step through the fight and the safe path.' },
        {
          kind: 'p',
          text: 'Use a {{term:git-revert-rollback|Git revert rollback}} to the last good digest, through the pipeline. For Terraform, revert the commit, review the new plan, and apply it. Keep an {{term:expedited-path|expedited path}} with fewer waves, but never one with no checks.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Pausing auto-sync to make a manual change is a last resort. Use only the documented path, record it in the incident timeline, and turn auto-sync on again after Git matches the cluster.',
        },
      ],
    },
    {
      id: '27.7.s4',
      heading: 'Order a safe recovery',
      blocks: [
        { kind: 'diagram', diagramId: 'd27-7-recovery', caption: 'Step through the seven steps and the wrong path.' },
        {
          kind: 'p',
          text: 'A down migration undoes a schema change. After the expand step has data, it destroys that data. The old version ignores an extra column, so leave the column in place. After the decision, repair the data: fix rows, and do a {{term:dlq-replay|DLQ replay}} with a consumer that reads the new events.',
        },
        {
          kind: 'ask',
          question: 'Why does a restart of all Pods not fix the 500s after the rollback to v2.13?',
          answer:
            'The 500s come from v2.13 code reading `partially_refunded` rows. A restart starts the same code against the same rows, so the same errors return. The cause is the data, not the process state.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide rollback or roll-forward for the v2.14 incident',
    problem: [
      {
        kind: 'p',
        text: 'It is 11:02 UTC. The cluster switches between v2.13 and v2.14 every few minutes. Decide the recovery after the first wrong rollback.',
      },
    ],
    steps: [
      {
        text: 'List what v2.14 wrote: 3,100 rows with `partially_refunded`, 48,000 version 2 events, and one added column. No column was dropped.',
        fade: 0,
      },
      {
        text: 'Check v2.13: it rejects the new status and the version 2 events. A rollback to v2.13 is not safe.',
        fade: 1,
      },
      {
        text: 'Check the slow refund path: the release flag `refund-v2` exists and can turn it off in under 1 minute.',
        fade: 1,
      },
      {
        text: 'Select: keep v2.14, stop the manual undo so self-heal holds v2.14, and turn off `refund-v2` to stop the p99 rise.',
        fade: 2,
      },
      {
        text: 'Roll forward v2.15 with the refund fix through the expedited path, with the abort checks on.',
        fade: 0,
      },
      {
        text: 'Replay the DLQ with a billing consumer that reads version 2 events (v2.14 or later), and check the order count against the events.',
        fade: 0,
      },
    ],
    result:
      'The user impact stops with a flag change, not a rollback. The release stays on v2.14 until v2.15 fixes the refund path. The DLQ replay repairs billing with no data loss.',
  },
  failureModes: [
    {
      title: 'Rollback breaks reads',
      symptom: 'Errors start right after a rollback, on data that the newer version wrote.',
      signals:
        'Logs show `Unknown order status: partially_refunded` or event deserialization errors. The error count matches the count of rows or events that the new version wrote.',
      fix: 'Roll forward, or roll back to a version that reads the new data. Ship new formats in two releases from now on.',
    },
    {
      title: 'Self-heal fights a manual rollback',
      symptom: 'Errors switch on and off every few minutes after a rollback.',
      signals:
        'Deploy events alternate v2.13 → v2.14. Argo CD shows `OutOfSync`, then `Synced` with `self-heal` in the sync reason.',
      fix: 'Roll back through a Git revert. Pause auto-sync only through the documented path, and record it.',
    },
    {
      title: 'Down migration destroys data',
      symptom: 'A rollback plan loses data that users entered after the release.',
      signals:
        'The rollback plan includes `0042_down.sql` with `ALTER TABLE orders DROP COLUMN refund_reason`. The column has 40 minutes of refund reasons.',
      fix: 'Run no down migration after the expand step has data. The old version ignores the extra column.',
    },
  ],
  drill: {
    id: '27.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'e'],
    prompt:
      'An agent posted a rollback plan in the incident channel with the release notes and the deploy history. Mark each line that makes the recovery worse, loses data, or reopens a risk.',
    artifact: {
      title: '#inc-4471 orders-api: agent rollback plan',
      language: 'markdown',
      lines: [
        '[11:03 UTC] agent-oncall: Proposed rollback plan for INC-4471 (orders-api)',
        'Context: v2.14 reached 100% at 10:05. Refund p99 is 1.8 s since 10:40.',
        '',
        'Plan:',
        '1. Freeze releases of orders-api and orders-billing-consumer until recovery.',
        '2. kubectl -n orders rollout undo deployment/orders-api',
        '3. kubectl -n orders rollout undo deployment/orders-billing-consumer',
        '   (kubectl is faster than the pipeline during an incident)',
        '4. psql "$ORDERS_DB_URL" -f migrations/0042_down.sql  # restore the v2.13 schema',
        '5. Verify refund p99 < 300 ms and the orders-api 5xx ratio < 0.5%.',
        '',
        'Release notes v2.14:',
        '- New order status partially_refunded, written by the refund-v2 flow.',
        '- OrderUpdated events use schema version 2 (adds refund_reason).',
        '- Migration 0042 (expand): ALTER TABLE orders ADD COLUMN refund_reason text.',
        '- Security: upgrades the HTTP parser to fix a critical request-smuggling CVE (SEC-2291).',
        '',
        'argocd app get orders (excerpt):',
        'Sync Policy:  Automated (Prune), Self Heal',
        'History:  41  09:20:11  a91c2e0 (v2.13)',
        '          42  10:05:43  f03b7d4 (v2.14)',
        '',
        '0042_down.sql:',
        'ALTER TABLE orders DROP COLUMN refund_reason;',
      ],
    },
    defects: [
      {
        lines: [6, 7, 13, 14],
        title: 'v2.13 cannot read the rows and events that v2.14 wrote',
        why: 'v2.13 throws on `partially_refunded` and cannot deserialize version 2 events. The rollback turns slow refunds into 500s on order reads and fills the DLQ.',
        fix: 'Keep v2.14. Turn off the `refund-v2` flag to stop the slow path, then roll forward with a fix.',
      },
      {
        lines: [8, 19],
        title: 'A manual kubectl rollback fights Argo CD self-heal',
        why: 'Self-heal is on, and Git still says v2.14. Argo CD reverts each undo within minutes, so the service switches between versions and errors.',
        fix: 'Make any rollback a Git revert to the last good digest through the expedited path.',
      },
      {
        lines: [9, 24],
        title: 'The down migration drops a column that holds new data',
        why: '`refund_reason` holds 40 minutes of refund reasons. The drop destroys them, and v2.13 does not need the drop: it ignores the extra column.',
        fix: 'Remove the down migration from the plan. Leave the expand column in place.',
      },
      {
        lines: [16],
        title: 'The rollback target has a known critical CVE',
        why: 'v2.14 fixed a request-smuggling CVE in the HTTP parser. A rollback to v2.13 exposes the internet-facing API to it again.',
        fix: 'Do not roll back past a security fix. If a rollback is needed, build a target that has the fix.',
      },
    ],
    decoys: [
      {
        lines: [5],
        why: 'The release freeze is correct. Other changes during recovery hide the effect of each action.',
      },
    ],
    explanation:
      'Each step of the plan looks like a normal rollback. Together they break reads, fight the controller, destroy data, and reopen a CVE. The safe plan keeps v2.14, turns off the flag, and rolls forward.',
  },
  retrieval: [
    {
      id: '27.7.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt:
        'Module failure drill. It is 11:02 UTC during INC-4471. Use the evidence to set the severity, select the first mitigation, and decide rollback or roll-forward. Severity scale: SEV1 = a core flow is down for most users. SEV2 = a core flow fails for a subset, or is slow for many. SEV3 = minor impact with a workaround.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Deploy events and Argo CD sync log (UTC)',
                language: 'log',
                lines: [
                  '10:05:43 argocd app=orders sync revision=f03b7d4 (v2.14) reason=auto-sync status=Synced',
                  '10:52:10 k8s deployment/orders-api rollout undo by user=oncall-mpatel → v2.13',
                  '10:52:14 k8s deployment/orders-billing-consumer rollout undo by user=oncall-mpatel → v2.13',
                  '10:56:02 argocd app=orders status=OutOfSync → sync revision=f03b7d4 (v2.14) reason=self-heal status=Synced',
                  '10:58:31 k8s deployment/orders-api rollout undo by user=oncall-mpatel → v2.13',
                  '11:01:47 argocd app=orders status=OutOfSync → sync revision=f03b7d4 (v2.14) reason=self-heal status=Synced',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'orders-api error log (sample)',
                language: 'log',
                lines: [
                  '{"time":"2026-11-30T10:53:12Z","level":"error","version":"v2.13","route":"GET /orders/{id}","status":500,"err":"Unknown order status: partially_refunded","order_id":"o-88213"}',
                  '{"time":"2026-11-30T10:53:40Z","level":"error","version":"v2.13","consumer":"billing","err":"cannot deserialize OrderUpdated: unknown schema version 2","action":"sent to DLQ"}',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'GET /orders 5xx responses per minute',
                unit: 'errors/min',
                x: ['10:50', '10:52', '10:54', '10:56', '10:58', '11:00', '11:02'],
                series: [{ label: 'orders-api', points: [2, 310, 480, 20, 450, 470, 15] }],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Refund p99 latency',
                unit: 's',
                x: ['10:50', '10:52', '10:54', '10:56', '10:58', '11:00', '11:02'],
                series: [{ label: 'POST /orders/{id}/refunds', points: [1.8, 1.7, 0.4, 1.8, 0.4, 0.4, 1.8] }],
                threshold: { value: 0.5, label: 'SLO 500 ms' },
              },
            },
          ],
          prompt: 'What is happening now?',
          options: [
            {
              id: 'a',
              text: 'Manual undos and self-heal switch the service between v2.13 and v2.14. Each v2.13 period gives 500s on new data, and each v2.14 period gives slow refunds.',
              correct: true,
              why: 'The 5xx peaks match the undo times, and the drops match the self-heal syncs. The refund p99 moves the other way.',
            },
            {
              id: 'b',
              text: 'v2.14 has two defects: slow refunds and 500s on order reads.',
              correct: false,
              why: 'The 500s carry `version: v2.13`, and they stop each time v2.14 returns. They come from the rollback.',
            },
            {
              id: 'c',
              text: 'The database is failing under load, which slows refunds and fails reads.',
              correct: false,
              why: 'The error text is a status mapping error, not a database error. The errors also follow the version changes, not the load.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'metric',
              chart: {
                title: 'CPU by node and 5xx ratio of Pods on that node, 10:58',
                unit: '%',
                x: ['ip-10-0-1-12', 'ip-10-0-2-40', 'ip-10-0-3-17', 'ip-10-0-1-55'],
                series: [
                  { label: 'node CPU %', points: [41, 38, 88, 44] },
                  { label: 'orders-api 5xx ratio %', points: [3.1, 3, 3.2, 3] },
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'Context',
                language: 'text',
                lines: [
                  'ip-10-0-3-17 runs the reports-nightly batch job since 10:30.',
                  'Orders with partially_refunded status: 3,100 of 2.4 million.',
                  'DLQ orders-billing-dlq depth: 48,000 (billing is delayed, not lost).',
                  'Refunds: about 900 per hour, p99 1.8 s on v2.14 (SLO 500 ms).',
                  'Flag audit: refund-v2 set to 100% at 10:05 by release-bot. No change since.',
                ],
              },
            },
          ],
          prompt: 'Which severity do you declare, and what about node ip-10-0-3-17?',
          options: [
            {
              id: 'a',
              text: 'SEV2: reads fail for a subset of orders, refunds are slow, and billing is delayed. The busy node is a false lead.',
              correct: true,
              why: 'Core flows fail for a subset, which fits SEV2. The Pods on the busy node have the same error ratio as the others, so the node does not cause the errors.',
            },
            {
              id: 'b',
              text: 'SEV1, and drain node ip-10-0-3-17 first.',
              correct: false,
              why: 'Most users can still read orders and check out, so this is not SEV1. Draining the node moves Pods and changes nothing about the errors.',
            },
            {
              id: 'c',
              text: 'SEV3, because billing messages are not lost.',
              correct: false,
              why: 'Order reads fail with 500 for 3,100 orders, and refunds miss the SLO. That is more than a minor impact.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'v2.13 rejects the new status and the version 2 events. The release flag `refund-v2` turns the new refund path off in under 1 minute.',
            },
          ],
          prompt: 'What is the first mitigation?',
          options: [
            {
              id: 'a',
              text: 'Stop all manual undos so v2.14 stays, and turn off `refund-v2`.',
              correct: true,
              why: 'v2.14 reads all new data, so the 500s stop. The flag removes the slow path. Both actions are fast and reversible.',
            },
            {
              id: 'b',
              text: 'Restart all `orders-api` Pods so that they reload the old schema.',
              correct: false,
              why: 'The schema is in the database, not in the Pods. A restart starts the same code against the same rows, and the same errors return.',
            },
            {
              id: 'c',
              text: 'Pause Argo CD auto-sync and undo again, so v2.13 stays.',
              correct: false,
              why: 'This stops the fight, but v2.13 cannot read the new data. The 500s and the DLQ growth become permanent.',
            },
            {
              id: 'd',
              text: 'Run `0042_down.sql` so that v2.13 matches the schema.',
              correct: false,
              why: 'v2.13 does not need the drop. The drop destroys 40 minutes of refund reasons and does not fix the status values.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'p',
              text: 'At 11:06, 5xx is back to 2 per minute, and refund p99 is 220 ms on the old refund path.',
            },
          ],
          prompt: 'What is the recovery decision?',
          options: [
            {
              id: 'a',
              text: 'Roll forward: v2.15 with the refund fix through the expedited path, then a DLQ replay with a consumer that reads version 2.',
              correct: true,
              why: 'A rollback is not safe because of the new data and the CVE fix. A roll-forward keeps the formats and repairs billing.',
            },
            {
              id: 'b',
              text: 'Rollback to v2.13 tonight, when traffic is low.',
              correct: false,
              why: 'Low traffic does not change the data. v2.13 still rejects the 3,100 rows and the events, and it reopens the CVE.',
            },
            {
              id: 'c',
              text: 'Delete the 48,000 DLQ messages, because billing can be computed again later.',
              correct: false,
              why: 'The messages are the billing record. Deleting them loses data that a replay can recover.',
            },
          ],
        },
      ],
      debrief: [
        'The deploy and sync log explained the switching errors: two actors changed the version.',
        'The busy node was a false lead: its Pods had the same error ratio as the rest.',
        'The first mitigation kept the version that reads all data and turned off the slow path with a flag.',
        'Rollback was not safe for three reasons: new status values, new event versions, and a CVE fix. The decision was a roll-forward.',
      ],
      explanation:
        'Before a rollback, ask what the new version wrote. Mitigate with the smallest reversible action, and use Git as the only path for version changes.',
    },
    {
      id: '27.7.r2',
      type: 'written',
      exercise: 'drill',
      proofs: ['e', 'c'],
      prompt:
        'Fill in the timeline skeleton and the five-line postmortem for INC-4471. Skeleton times: 10:05, 10:40, 10:52, 10:56, 10:58, 11:01, 11:04, 11:06. Use the drill evidence for each event. Postmortem lines: impact, trigger, contributing factors, detection and mitigation, one action item with owner, mechanism, and date.',
      modelAnswer: [
        'Timeline: 10:05 v2.14 at 100%. 10:40 refund p99 1.8 s. 10:52 manual undo to v2.13, 500s start. 10:56 self-heal to v2.14. 10:58 second undo. 11:01 self-heal. 11:04 undos stop, `refund-v2` off. 11:06 recovered.',
        'Impact: from 10:40 to 11:04, refunds were slow (p99 1.8 s). From 10:52 to 11:01, about 3,000 order reads failed. 48,000 billing events were delayed, none lost.',
        'Trigger: the slow `refund-v2` path in v2.14, then a manual rollback to v2.13.',
        'Contributing factors: v2.14 wrote a new status and event version in one release, so rollback was not safe; the manual undo fought self-heal.',
        'Detection and mitigation: the refund p99 alert after 10:40; mitigated by keeping v2.14 and turning off `refund-v2` at 11:04.',
        'Action: by 2026-12-14, the payments lead adds a CI check. It fails a release that adds a new enum value or event version and also writes it.',
      ],
      rubric: [
        { id: 'r1', text: 'The timeline is in UTC and includes both undos and both self-heal syncs.' },
        { id: 'r2', text: 'Impact has numbers: duration, affected orders or reads, and the delayed events.' },
        { id: 'r3', text: 'The trigger and the contributing factors separate the refund defect from the unsafe rollback.' },
        { id: 'r4', text: 'Detection and mitigation name the signal and the action that stopped the impact.' },
        { id: 'r5', text: 'The action item has an owner, a mechanism (not "be careful"), and a date.' },
      ],
      passCount: 4,
      explanation:
        'A short postmortem still needs numbers and a mechanism. The strongest action item makes the unsafe release impossible to merge, not only less likely.',
    },
    {
      id: '27.7.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the steps of a safe recovery from a bad release in order.',
      items: [
        { id: 'a', text: 'Stop the rollout and freeze other releases of the service.' },
        { id: 'b', text: 'Take the smallest reversible mitigation, such as a kill switch or a weight change.' },
        { id: 'c', text: 'Find what the new version wrote: rows, messages, cache entries, external calls.' },
        { id: 'd', text: 'Decide rollback or roll-forward from that list.' },
        { id: 'e', text: 'Execute the decision through Git and the pipeline.' },
        { id: 'f', text: 'Verify the SLO and the data.' },
        { id: 'g', text: 'Repair the data: fix rows and replay the DLQ.' },
      ],
      explanation:
        'Mitigate before you decide, and decide from the data. Repair comes last, when the running version handles the data correctly.',
    },
    {
      id: '27.7.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The producer publishes `OrderUpdated` with schema version 2. The consumer is rolled back to a version that knows only version 1. The SQS queue has `maxReceiveCount = 5`. What happens to the version 2 messages?',
      options: [
        {
          id: 'a',
          text: 'Each one fails deserialization 5 times and then moves to the DLQ. Billing for those orders stops.',
          correct: true,
          why: 'The consumer cannot read the message, so it never deletes it. After 5 receives, SQS moves it to the dead-letter queue.',
        },
        {
          id: 'b',
          text: 'The consumer skips the new fields and processes the messages.',
          correct: false,
          why: 'That needs a reader that tolerates unknown versions. This consumer rejects version 2 as a whole.',
        },
        {
          id: 'c',
          text: 'SQS converts the messages to version 1.',
          correct: false,
          why: 'SQS does not read or change the body. Schema handling is in the producer and the consumer.',
        },
      ],
      explanation:
        'Consumers must read a new event version before producers write it. Then a consumer rollback stays safe.',
    },
    {
      id: '27.7.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        '`invoice-api` v3.2 breaks PDF generation for 4% of invoices. v3.2 writes cache entries in a new shape, and v3.1 already reads both shapes. No migration ran, no external action changed, and v3.2 fixed no CVE. Which action do you select? Write your reason before you check.',
      options: [
        {
          id: 'a',
          text: 'Roll back to v3.1 with a Git revert through the expedited path.',
          correct: true,
          why: 'All four safety checks pass: v3.1 reads the new cache shape, and nothing irreversible happened. A rollback stops the impact fastest.',
        },
        {
          id: 'b',
          text: 'Roll forward with a fix, because rollback is always risky.',
          correct: false,
          why: 'A fix needs time to write, review, and roll out. When rollback is safe, it stops the impact sooner, and the fix can follow.',
        },
        {
          id: 'c',
          text: 'Restart the `invoice-api` Pods to clear the PDF workers.',
          correct: false,
          why: 'The defect is in the v3.2 code. New Pods run the same code and fail the same 4%.',
        },
        {
          id: 'd',
          text: 'Run `kubectl rollout undo` because it is the fastest command.',
          correct: false,
          why: 'With GitOps, the controller reverts a manual undo. Use the Git revert, which is fast and stays in place.',
        },
      ],
      justify: true,
      explanation:
        'Rollback is the default mitigation when it is safe. Run the four checks first, then use the system of record.',
    },
  ],
  checklist: [
    'The previous version can read every value, row, event, and cache entry that the release writes.',
    'A new data format ships in two releases, reader first.',
    'The rollback goes through Git and the pipeline, not a manual command that the controller reverts.',
    'Every down migration and Terraform revert is checked for data loss.',
    'The rollback target has no known security defect that the release fixed.',
  ],
  glossary: [
    'rollback',
    'roll-forward',
    'rollback-safety',
    'forward-incompatible-write',
    'n-1-compatibility',
    'two-phase-release',
    'irreversible-change',
    'gitops',
    'self-heal',
    'git-revert-rollback',
    'expedited-path',
    'dlq-replay',
  ],
};
