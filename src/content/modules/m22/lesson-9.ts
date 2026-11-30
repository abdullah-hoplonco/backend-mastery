import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'pod-phase',
    term: 'Pod phase',
    definition:
      'The coarse state of a Pod: `Pending`, `Running`, `Succeeded`, `Failed`, or `Unknown`. A Pod in CrashLoopBackOff is still `Running` in its phase, so read the container state too.',
  },
  {
    id: 'container-state',
    term: 'Container state',
    definition:
      'The state of one container: `Waiting` (with a reason such as `CrashLoopBackOff` or `ImagePullBackOff`), `Running`, or `Terminated` (with a reason and an exit code).',
  },
  {
    id: 'last-state',
    term: 'Last State',
    definition:
      'The `lastState` of a container in `kubectl describe pod`: how the previous run ended, with the reason, the exit code, and the start and end times. It explains a restart loop.',
  },
  {
    id: 'oomkilled',
    term: 'OOMKilled',
    definition:
      'The Kubernetes termination reason for a cgroup OOM kill: the kernel killed the container because it reached its memory limit. The exit code is 137. No shutdown code runs.',
  },
  {
    id: 'failedscheduling',
    term: 'FailedScheduling',
    definition:
      'The event when the scheduler finds no node for a Pod. Its message counts the nodes by reason, such as `12 Insufficient memory` or `3 node(s) had untolerated taint`.',
  },
  {
    id: 'kubectl-logs-previous',
    term: 'kubectl logs --previous',
    definition: 'The command that shows the logs of the previous run of a container. After a crash, the current container has no useful logs yet.',
  },
  {
    id: 'kubectl-rollout-undo',
    term: 'kubectl rollout undo',
    definition:
      'The command that scales a Deployment back to its previous ReplicaSet. It is fast, but Git and the pipeline still name the bad release until they are changed too.',
  },
  {
    id: 'incident-lead',
    term: 'Incident lead',
    definition:
      'The one person who directs the response to an incident: sets the severity, assigns the work, decides the mitigation, and keeps the timeline. Others do the hands-on work.',
  },
  {
    id: 'incident-timeline',
    term: 'Incident timeline',
    definition:
      'A list of times, actions, and the evidence for each action, written during the incident. It is the source for the postmortem.',
  },
  {
    id: 'five-line-postmortem',
    term: 'Five-line postmortem',
    definition:
      'A short incident record: impact, trigger, cause, what stopped it, and one action item with an owner and a mechanism. Lesson 25.8 gives the full template.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-9-evidence-order',
    title: 'The evidence order for a failing workload',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'e1', kind: 'note', label: 'get pods', sub: 'state, restarts', col: 0, row: 0 },
      { id: 'e2', kind: 'note', label: 'describe pod', sub: 'Last State, events', col: 1, row: 0 },
      { id: 'e3', kind: 'note', label: 'logs --previous', sub: 'last crash', col: 2, row: 0 },
      { id: 'e4', kind: 'note', label: 'node events', sub: 'and autoscaler', col: 2, row: 1 },
      { id: 'e5', kind: 'note', label: 'change log', sub: 'deploys, config', col: 1, row: 1 },
    ],
    edges: [
      { id: 'o1', from: 'e1', to: 'e2', kind: 'link' },
      { id: 'o2', from: 'e2', to: 'e3', kind: 'link' },
      { id: 'o3', from: 'e3', to: 'e4', kind: 'link' },
      { id: 'o4', from: 'e4', to: 'e5', kind: 'link' },
    ],
    steps: [
      { caption: '`kubectl get pods` shows the state and the restart count of each Pod. It is the map, not the cause.', active: ['e1'] },
      { caption: '`kubectl describe pod` shows `Last State`, the reason, the exit code, and the recent events.', active: ['e2', 'o1'] },
      { caption: '`kubectl logs --previous` shows what the crashed container wrote before it ended.', active: ['e3', 'o2'] },
      { caption: 'Node conditions and autoscaler events explain Pending Pods and evictions.', active: ['e4', 'o3'] },
      { caption: 'The change log, such as deploys, config, and flags, tells you if the failure started with a change.', active: ['e5', 'o4'] },
    ],
  },
  {
    id: 'd22-9-mitigation-choice',
    title: 'The first mitigation',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'q', kind: 'note', label: 'change at start?', sub: 'deploy, config', col: 1, row: 0 },
      { id: 'rb', kind: 'service', label: 'roll back', sub: 'last good digest', col: 0, row: 1 },
      { id: 'del', kind: 'process', label: 'delete Pods', sub: 'same release', col: 1, row: 1 },
      { id: 'more', kind: 'process', label: 'more nodes', sub: 'same release', col: 2, row: 1 },
      { id: 'dg', kind: 'service', label: 'diagnose', sub: 'then mitigate', col: 3, row: 1 },
    ],
    edges: [
      { id: 'm1', from: 'q', to: 'rb', kind: 'sync', label: 'yes' },
      { id: 'm2', from: 'q', to: 'del', kind: 'sync' },
      { id: 'm3', from: 'q', to: 'more', kind: 'sync' },
      { id: 'm4', from: 'q', to: 'dg', kind: 'sync', label: 'no' },
    ],
    failures: ['m2', 'm3'],
  },
  {
    id: 'd22-9-incident-record',
    title: 'The incident timeline',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 't1', kind: 'note', label: '10:02 deploy', sub: 'release 2.4', col: 0, row: 0 },
      { id: 't2', kind: 'note', label: '10:06 alert', sub: '18% errors', col: 1, row: 0 },
      { id: 't3', kind: 'note', label: '10:09 declared', sub: 'SEV2, lead named', col: 2, row: 0 },
      { id: 't4', kind: 'note', label: '10:12 rollback', sub: 'to 2.3 digests', col: 2, row: 1 },
      { id: 't5', kind: 'note', label: '10:19 recovered', sub: 'API and queue', col: 1, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 't1', to: 't2', kind: 'link' },
      { id: 'k2', from: 't2', to: 't3', kind: 'link' },
      { id: 'k3', from: 't3', to: 't4', kind: 'link' },
      { id: 'k4', from: 't4', to: 't5', kind: 'link' },
    ],
    steps: [
      { caption: '10:02. CI deploys release 2.4 of `ledger-api` and `ledger-worker`. Record the digests.', active: ['t1'] },
      { caption: '10:06. The error-rate alert fires. Record the alert and the first evidence.', active: ['t2', 'k1'] },
      { caption: '10:09. The incident is declared, the severity set, and one incident lead named.', active: ['t3', 'k2'] },
      { caption: '10:12. The lead orders the rollback, before anyone knows the cause.', active: ['t4', 'k3'] },
      { caption: '10:19. Recovery is confirmed with evidence for every affected workload, not only the API.', active: ['t5', 'k4'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.9',
  title: 'Workload failure drill',
  minutes: 25,
  objectives: [
    'Diagnose CrashLoopBackOff, Pending, and OOMKilled states from events and logs.',
    'Declare the incident, select the first mitigation before a root-cause action, and record a timeline.',
    'Write a five-line postmortem.',
  ],
  pretest: [
    {
      id: '22.9.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Pod shows `CrashLoopBackOff`. `kubectl describe pod` shows `Last State: Terminated, Reason: OOMKilled, Exit Code: 137`. What happened?',
      options: [
        {
          id: 'a',
          text: 'The container reached its memory limit, and the kernel killed it.',
          correct: true,
          why: 'OOMKilled is the reason the kernel gives for a cgroup memory kill. 137 is 128 + 9, SIGKILL.',
        },
        {
          id: 'b',
          text: 'The node ran out of memory, and the kubelet evicted the Pod.',
          correct: false,
          why: 'An eviction gives a Pod status `Evicted` and a new Pod, not a restart of the same container with OOMKilled.',
        },
        {
          id: 'c',
          text: 'The liveness probe killed the container.',
          correct: false,
          why: 'A liveness kill shows a probe event and usually exit code 143. The reason would not be OOMKilled.',
        },
      ],
      explanation: 'The reason and the exit code in `Last State` separate a memory kill from a probe kill and an eviction.',
    },
    {
      id: '22.9.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Errors start 4 minutes after a deploy. Several Pods crash with different reasons. What is the first action?',
      options: [
        {
          id: 'a',
          text: 'Roll back the deploy, then find the causes.',
          correct: true,
          why: 'The failures started with the change, so removing the change is the fastest reversible mitigation (05.6).',
        },
        {
          id: 'b',
          text: 'Find the cause of each crash first, so the fix is correct.',
          correct: false,
          why: 'Users stay affected during the whole investigation. The cause can wait until the impact stops.',
        },
        {
          id: 'c',
          text: 'Delete the crashing Pods so they start clean.',
          correct: false,
          why: 'The new Pods run the same release and crash the same way.',
        },
      ],
      explanation: 'When the failure starts with a change, the first mitigation is to remove the change.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 10:02 CI deploys release 2.4 of `ledger-api` and `ledger-worker`. At 10:06 the API error rate is 18%, and the queue lag of `ledger-worker` grows by 4,000 messages per minute.',
    },
    {
      kind: 'p',
      text: '`kubectl get pods` shows three states at once: `Pending`, `CrashLoopBackOff` with `Last State: OOMKilled`, and `CrashLoopBackOff` with `Exit Code: 1`. You are on call. You must stop the impact, find the causes, and leave a record.',
    },
  ],
  segments: [
    {
      id: '22.9.s1',
      heading: 'The evidence order',
      blocks: [
        {
          kind: 'p',
          text: 'Start with the {{term:pod-phase|Pod phase}}, the {{term:container-state|container state}}, and the recent events. Then read the {{term:last-state|Last State}}, then the logs of the previous container, then the node and autoscaler events. Last, compare the start time with the change log.',
        },
        { kind: 'diagram', diagramId: 'd22-9-evidence-order', caption: 'Step through the five sources in order.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'Commands for each step',
            language: 'shell',
            lines: [
              'kubectl get pods -n ledger -o wide',
              'kubectl describe pod ledger-api-5f7d9c8b6-x8k2m -n ledger',
              'kubectl logs ledger-worker-7b6c5d4f9-q2r7t -n ledger --previous',
              'kubectl get events -n ledger --sort-by=.lastTimestamp',
              'kubectl rollout history deployment/ledger-api -n ledger',
            ],
          },
        },
      ],
    },
    {
      id: '22.9.s2',
      heading: 'Read the state names',
      blocks: [
        {
          kind: 'table',
          head: ['State', 'First evidence', 'Common cause'],
          rows: [
            ['`Pending`', '{{term:failedscheduling|FailedScheduling}} event, autoscaler events', 'Requests do not fit; node limit; taints; volume zone (22.2, 22.7)'],
            ['`CrashLoopBackOff`', '`Last State` reason and exit code', 'Any repeated exit; the reason is in the previous run'],
            ['{{term:oomkilled|OOMKilled}}, {{term:exit-code-137|exit 137}}', 'Memory working set against the limit', 'Container passed its memory limit (15.4)'],
            ['Exit code 1 after seconds', '{{term:kubectl-logs-previous|kubectl logs --previous}}', 'The app stopped itself, often a config error'],
            ['Exit code 143 after a probe event', 'Liveness events', 'Probe killed it (22.3)'],
            ['`Evicted`', 'Node condition, eviction message', 'Node pressure (22.2)'],
            ['`ImagePullBackOff`', 'Pull error in the events', 'Wrong tag or digest, registry access (15.2)'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Several states at once after one deploy usually means one change with several effects. Do not open three separate investigations before you check the change log.',
        },
      ],
    },
    {
      id: '22.9.s3',
      heading: 'Mitigate first',
      blocks: [
        {
          kind: 'p',
          text: 'When the failures start with a change, roll the change back first, then find the root cause (05.6). The command {{term:kubectl-rollout-undo|kubectl rollout undo}} goes back to the last ReplicaSet in minutes. The pipeline must then deploy the last good digest, so that Git and the cluster agree.',
        },
        { kind: 'diagram', diagramId: 'd22-9-mitigation-choice', caption: 'Deleting Pods and adding nodes keep the bad release.' },
        {
          kind: 'p',
          text: 'Check that the rollback is safe: no schema migration and no contract change in the release (27.7). Deleting Pods, adding replicas, or raising node limits does not fix a bad release, and it adds load.',
        },
        {
          kind: 'ask',
          question: 'The release also ran a migration that drops a column. Is the rollback still the first action?',
          answer:
            'Not without a check. The old release may read the dropped column and fail in a new way. Then the mitigation is a forward fix or a feature flag. This is why every release states its rollback safety before it ships.',
        },
      ],
    },
    {
      id: '22.9.s4',
      heading: 'Declare and record',
      blocks: [
        {
          kind: 'p',
          text: 'Declare an incident when the user impact is clear: 18% errors on a ledger path is high severity. Name one {{term:incident-lead|incident lead}}. Record each action with a time and the evidence for it in the {{term:incident-timeline|incident timeline}}. After the incident, write a {{term:five-line-postmortem|five-line postmortem}}.',
        },
        { kind: 'diagram', diagramId: 'd22-9-incident-record', caption: 'Step through the timeline of this incident.' },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Impact: who was affected, how much, and for how long.',
            'Trigger: the change or the event that started it.',
            'Cause: why the trigger broke the system.',
            'What stopped it: the mitigation and the evidence of recovery.',
            'One action item, with an owner and a mechanism, not a wish.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why must "recovered" include the queue lag of `ledger-worker`, not only the API error rate?',
          answer:
            'The worker had its own impact: 4,000 messages per minute of growing lag. After the rollback, the backlog still has to drain. Until the lag is back to normal, ledger entries are late, so the incident is not over.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose the Pending stage',
    problem: [
      {
        kind: 'p',
        text: 'Some `ledger-worker` Pods of release 2.4 stay Pending. Use the evidence to find why. The two other stages are the drill.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'Events for ledger-worker-7b6c5d4f9-m4z8w',
          language: 'log',
          lines: [
            'Warning  FailedScheduling  2m   default-scheduler   0/12 nodes are available: 12 Insufficient memory. preemption: 0/12 nodes are available: 12 No preemption victims found for incoming pod.',
            'Normal   NotTriggerScaleUp 2m   cluster-autoscaler  pod didn\'t trigger scale-up: 1 max node group size reached',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the scheduler event: no node has enough free memory requests, and no lower-priority Pod can be preempted.',
        fade: 0,
      },
      {
        text: 'Compare the new memory request, 6 GiB, with the allocatable memory of the 8 GiB nodes, about 6.5 GiB after DaemonSets. At most one such Pod fits on an empty node, and no node is empty.',
        fade: 1,
      },
      {
        text: 'Read the autoscaler event: the node group is at its maximum of 12, so no node can come.',
        fade: 0,
      },
      {
        text: 'Find the change: the release 2.4 diff raised the request of `ledger-worker` from 1 GiB to 6 GiB.',
        fade: 0,
      },
      {
        text: 'Decide: the cause is the release, not the node limit. The rollback fixes this stage too, so no node change is needed now.',
        fade: 2,
      },
    ],
    result:
      'The Pending stage comes from the release, through an inflated request. Raising the node group maximum would hide it at a large cost and fix nothing else.',
  },
  failureModes: [
    {
      title: 'OOMKilled loop',
      symptom: 'New `ledger-api` Pods serve for about 90 s, then die, and clients get errors at each death.',
      signals:
        '`Last State: Terminated, Reason: OOMKilled, Exit Code: 137`. `container_memory_working_set_bytes` climbs to the 2 GiB limit within 90 s after each start. Release 2.4 loads the full ledger index into memory.',
      fix: 'Roll back. Then fix the memory use, or size the limit from a load test.',
    },
    {
      title: 'Config crash',
      symptom: '`ledger-worker` Pods restart every few seconds and never process a message.',
      signals:
        'Exit code 1 after 2 s. `kubectl logs --previous` shows `Error: missing required env LEDGER_DB_URL`. Release 2.4 renamed the ConfigMap key to `LEDGER_DATABASE_URL`, and the code still reads the old name.',
      fix: 'Roll back. Then add a CI check that starts the app config loader against the rendered manifests.',
    },
    {
      title: 'False lead',
      symptom: 'The team spends 15 minutes on signals that look bad but have no part in the incident.',
      signals:
        '`Readiness probe failed: connection refused` events on new Pods in their first 20 s. One node at 85% CPU from an unrelated batch job. Both are normal or unrelated.',
      fix: 'Take no action. Record both in the timeline as checked and ruled out, with the evidence.',
    },
  ],
  drill: {
    id: '22.9.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'e'],
    prompt:
      'An ops agent drafted the incident summary for the release 2.4 incident. The evidence shows three stages: `ledger-worker` Pending (6 GiB request), `ledger-api` OOMKilled (index in memory), and `ledger-worker` exit code 1 (renamed config key). Mark the lines with defects.',
    artifact: {
      title: 'incidents/2026-11-30-ledger-2.4.md (agent draft)',
      language: 'markdown',
      lines: [
        '# Incident summary: ledger release 2.4',
        'Severity: SEV2. Incident lead: on-call SRE.',
        'Impact: 10:06–10:19, ledger-api error rate up to 18%; ledger-worker queue lag up to 52,000 messages.',
        '',
        '## Timeline (UTC)',
        '10:02 CI deploys release 2.4 of ledger-api and ledger-worker.',
        '10:06 Alert: ledger-api 5xx rate 18%.',
        '10:09 Incident declared.',
        '10:12 Rollback of both Deployments to the release 2.3 digests started through the pipeline.',
        '10:19 Incident resolved: ledger-api error rate under 0.5%.',
        '',
        '## Root cause',
        'Node capacity. ledger-worker Pods were Pending with "Insufficient memory", and the cluster could not add nodes ("max node group size reached").',
        '',
        '## Rollback safety',
        'Release 2.4 had no schema migration and no API contract change (deploy diff attached), so the rollback to 2.3 was safe.',
        '',
        '## Action items',
        '1. Raise the node group maximum from 12 to 40, so that this cannot happen again.',
        '2. Be more careful with ConfigMaps.',
      ],
    },
    defects: [
      {
        lines: [13, 19],
        title: 'The root cause and the fix name one symptom, not the trigger',
        why: '"Node capacity" explains only the Pending stage. It does not explain the OOMKilled API Pods or the config crash. The trigger was release 2.4. Raising the maximum to 40 hides an inflated request at a large cost and fixes neither of the other stages.',
        fix: 'Name the trigger (release 2.4) and the three causes: the 6 GiB request, the index loaded into memory, and the renamed config key. Give one action item for each cause.',
      },
      {
        lines: [10],
        title: 'Recovery is declared on the API alone',
        why: 'The impact included 52,000 messages of worker lag. At 10:19 the backlog was still draining, so ledger entries were still late. The record has no evidence that the worker recovered.',
        fix: 'Add the time when the queue lag returned to its normal level, with the metric as evidence, and end the incident then.',
      },
      {
        lines: [20],
        title: 'An action item with no owner and no mechanism',
        why: '"Be more careful" depends on memory and good intent. It has no owner, so nobody does it, and it would not stop the next renamed key.',
        fix: 'Write: "Add a CI step that runs the config loader against the rendered manifests. Owner: ledger team lead. Due: next sprint."',
      },
    ],
    decoys: [
      {
        lines: [16],
        why: 'This line is correct, and it matters. The attached deploy diff shows no migration and no contract change, so the rollback was safe to start before the diagnosis.',
      },
    ],
    explanation:
      'A postmortem draft from an agent often names the last symptom that it saw as the cause. Check the cause against every stage of the evidence, the recovery against every affected workload, and each action item for an owner and a mechanism.',
  },
  retrieval: [
    {
      id: '22.9.r1',
      type: 'drill',
      exercise: 'drill',
      proofs: ['e', 'a'],
      prompt: 'Failure drill, no hints. You are the incident lead for the release 2.4 incident. It is 10:07.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'p',
              text: '`ledger-worker` uses the `Recreate` strategy, so no Pod of release 2.3 consumes the queue. `ledger-api` uses a rolling update.',
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl get pods -n ledger (10:07)',
                language: 'shell',
                lines: [
                  'NAME                             READY   STATUS             RESTARTS      AGE',
                  'ledger-api-5f7d9c8b6-x8k2m       0/1     CrashLoopBackOff   3 (40s ago)   5m',
                  'ledger-api-5f7d9c8b6-t6w9p       0/1     CrashLoopBackOff   3 (25s ago)   5m',
                  'ledger-api-6c9b8f7d5-2hzrq       1/1     Running            0             3d',
                  'ledger-api-6c9b8f7d5-9vnkd       1/1     Running            0             3d',
                  'ledger-worker-7b6c5d4f9-q2r7t    0/1     CrashLoopBackOff   5 (12s ago)   5m',
                  'ledger-worker-7b6c5d4f9-m4z8w    0/1     Pending            0             5m',
                  'ledger-worker-7b6c5d4f9-c3j6s    0/1     Pending            0             5m',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'ledger-api 5xx rate and ledger-worker queue lag',
                unit: 'value',
                x: ['10:00', '10:02', '10:04', '10:06', '10:07'],
                series: [
                  { label: '5xx rate (%)', points: [0.2, 0.3, 6, 18, 17] },
                  { label: 'queue lag (thousands)', points: [1, 1, 5, 12, 16] },
                ],
              },
            },
          ],
          prompt: 'What do you do first?',
          options: [
            {
              id: 'a',
              text: 'Declare the incident, then roll back both Deployments to the release 2.3 digests after a check of the rollback notes.',
              correct: true,
              why: 'All failing Pods belong to the new ReplicaSets, and the impact started after the deploy. Removing the change is the fastest mitigation.',
            },
            {
              id: 'b',
              text: 'Delete all Pending and crashing Pods so that they start again.',
              correct: false,
              why: 'The ReplicaSets make the same Pods from the same release. They go Pending or crash again, and the deletions remove the backoff state that shows the cause.',
            },
            {
              id: 'c',
              text: 'Raise the node group maximum so that the Pending Pods can run.',
              correct: false,
              why: 'This targets one stage only. The crashing Pods have room and still fail, and more nodes take minutes and add cost.',
            },
            {
              id: 'd',
              text: 'Find the cause of the OOM kills first, because the API errors are the largest impact.',
              correct: false,
              why: 'The diagnosis can take an hour while 18% of requests fail. The rollback stops the impact in minutes, and the evidence stays available.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl describe pod ledger-api-5f7d9c8b6-x8k2m (excerpt)',
                language: 'log',
                lines: [
                  '    State:          Waiting',
                  '      Reason:       CrashLoopBackOff',
                  '    Last State:     Terminated',
                  '      Reason:       OOMKilled',
                  '      Exit Code:    137',
                  '      Started:      Mon, 30 Nov 2026 10:04:51 +0000',
                  '      Finished:     Mon, 30 Nov 2026 10:06:20 +0000',
                  '    Limits:',
                  '      memory:  2Gi',
                  '    Requests:',
                  '      cpu:     500m',
                  '      memory:  2Gi',
                ],
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'ledger-api new Pod: container_memory_working_set_bytes',
                unit: 'GiB',
                x: ['+0 s', '+30 s', '+60 s', '+75 s', '+89 s'],
                series: [{ label: 'working set', points: [0.3, 0.9, 1.5, 1.8, 2.0] }],
                threshold: { value: 2, label: 'limit 2 GiB' },
              },
            },
          ],
          prompt: 'The rollback runs. What caused the `ledger-api` stage?',
          options: [
            {
              id: 'a',
              text: 'Release 2.4 uses much more memory: it climbs to the 2 GiB limit in about 90 s after each start, and the kernel kills it.',
              correct: true,
              why: 'The reason is OOMKilled, the run lasted 89 s, and the working set climbs in a straight line to the limit. Old Pods with the same limit run for days.',
            },
            {
              id: 'b',
              text: 'The node is out of memory and evicts the Pod.',
              correct: false,
              why: 'An eviction gives status Evicted and a new Pod. Here the same container restarts with reason OOMKilled.',
            },
            {
              id: 'c',
              text: 'The liveness probe is too strict.',
              correct: false,
              why: 'A probe kill gives a probe event and exit code 143, not OOMKilled with 137.',
            },
            {
              id: 'd',
              text: 'The 2 GiB limit is too low for normal traffic.',
              correct: false,
              why: 'The old release runs for days within the same limit. The change in use came with the release, so the release is the cause.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'kubectl logs ledger-worker-7b6c5d4f9-q2r7t -n ledger --previous',
                language: 'log',
                lines: [
                  '{"level":"info","time":"2026-11-30T10:06:41.102Z","msg":"ledger-worker 2.4.0 starting"}',
                  '{"level":"error","time":"2026-11-30T10:06:41.388Z","msg":"config validation failed","error":"Error: missing required env LEDGER_DB_URL"}',
                ],
              },
            },
            {
              kind: 'artifact',
              artifact: {
                title: 'release 2.4 diff: k8s/ledger-worker-config.yaml',
                language: 'yaml',
                lines: ['data:', '-  LEDGER_DB_URL: postgres://ledger-db.ledger:5432/ledger', '+  LEDGER_DATABASE_URL: postgres://ledger-db.ledger:5432/ledger'],
              },
            },
          ],
          prompt: 'What caused the `ledger-worker` crash loop?',
          options: [
            {
              id: 'a',
              text: 'Release 2.4 renamed the config key, but the worker code still reads `LEDGER_DB_URL`, so it exits with code 1 at start.',
              correct: true,
              why: 'The log names the missing variable, and the diff shows the rename. The exit 0.3 s after start fits a config check.',
            },
            {
              id: 'b',
              text: 'The database is down, so the worker cannot connect.',
              correct: false,
              why: 'The worker never tries to connect. It stops at config validation, and the old API Pods use the same database without errors.',
            },
            {
              id: 'c',
              text: 'The worker is OOMKilled like the API.',
              correct: false,
              why: 'An OOM kill gives exit code 137 and no log line. This exit is code 1 with a clear error message.',
            },
          ],
        },
        {
          id: 's4',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'Other signals seen at 10:15',
                language: 'log',
                lines: [
                  'Warning  Unhealthy  pod/ledger-api-6c9b8f7d5-7pltx  Readiness probe failed: Get "http://10.0.6.21:8080/ready": dial tcp 10.0.6.21:8080: connect: connection refused   (Pod age 12s)',
                  'node ip-10-0-4-77.ec2.internal  CPU 85%  (batch job nightly-export, started 09:30)',
                ],
              },
            },
          ],
          prompt: 'What do you do with these signals?',
          options: [
            {
              id: 'a',
              text: 'Record both as checked and ruled out. The probe failure is a normal start of a 12-second-old Pod, and the batch job started before the incident.',
              correct: true,
              why: 'Readiness fails until the server listens, which is expected. The CPU load predates the deploy and touches no failing Pod.',
            },
            {
              id: 'b',
              text: 'Stop the batch job, because it takes CPU from the ledger Pods.',
              correct: false,
              why: 'It started at 09:30 with no impact until the deploy. Stopping it changes nothing and costs the export.',
            },
            {
              id: 'c',
              text: 'Raise the readiness probe timeout.',
              correct: false,
              why: 'Connection refused at 12 s of age means the server is not listening yet. It is the probe doing its job.',
            },
          ],
        },
      ],
      debrief: [
        'One change caused three stages. The rollback stopped all of them before any root cause was known.',
        '`Last State` and the working-set graph proved the OOM stage. The previous logs and the diff proved the config stage.',
        'Deleting Pods or adding nodes would have kept the bad release in place.',
        'False leads go into the timeline as ruled out, with their evidence, so the postmortem does not chase them again.',
      ],
      explanation:
        'Mitigate first when the failure starts with a change. Then read the previous run of each failing container, and keep a record of what you ruled out.',
    },
    {
      id: '22.9.r2',
      type: 'order',
      exercise: 'order',
      proofs: ['e'],
      prompt: 'Put the incident actions in order.',
      items: [
        { id: 'a', text: 'The alert fires, and the on-call engineer checks the impact.' },
        { id: 'b', text: 'Declare the incident, set the severity, and name one incident lead.' },
        { id: 'c', text: 'Check the rollback notes, then roll back to the last good digests.' },
        { id: 'd', text: 'Confirm recovery for every affected workload: API errors and queue lag.' },
        { id: 'e', text: 'Find the root causes from the evidence of the failed runs.' },
        { id: 'f', text: 'Write the postmortem with action items that have owners.' },
      ],
      explanation: 'Impact first, cause second, record last. The rollback check takes a minute and prevents a second incident.',
    },
    {
      id: '22.9.r3',
      type: 'written',
      exercise: 'spec',
      proofs: ['e', 'c'],
      prompt:
        'Write the five-line postmortem for the release 2.4 incident: impact, trigger, cause, what stopped it, and one action item. Use the facts from the drill.',
      modelAnswer: [
        'Impact: 10:04–10:31, up to 18% of ledger API requests failed, and ledger entries were up to 25 minutes late (worker lag peak 52,000 messages).',
        'Trigger: release 2.4 of `ledger-api` and `ledger-worker`, deployed at 10:02.',
        'Cause: three defects in one release. The API loaded the full ledger index into memory (OOMKilled at 2 GiB). The worker read a renamed config key (exit 1), and its request grew to 6 GiB (Pending).',
        'What stopped it: rollback to the 2.3 digests at 10:12. The API recovered at 10:19, and the queue lag was normal at 10:31.',
        'Action item: add a CI step that starts each service config loader against the rendered manifests and runs a 10-minute memory soak. Owner: ledger team lead. Due: 2026-12-11.',
      ],
      rubric: [
        { id: 'r1', text: 'Impact gives numbers and a time window for both workloads.' },
        { id: 'r2', text: 'The trigger is the release, with its time.' },
        { id: 'r3', text: 'The cause covers all three stages, not only the Pending Pods.' },
        { id: 'r4', text: 'What stopped it names the rollback and the evidence of recovery, queue lag included.' },
        { id: 'r5', text: 'The action item has an owner, a date, and a mechanism that would catch the next case.' },
      ],
      passCount: 4,
      explanation: 'Five lines are enough when each one is specific. A vague cause or an action item with no owner makes the record useless.',
    },
    {
      id: '22.9.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'Two Pods of the same service failed overnight. Pod A: `Last State: Terminated, Reason: OOMKilled, Exit Code: 137`, same Pod name, `RESTARTS 4`. Pod B: status `Evicted`, message `The node was low on resource: memory`. Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'Pod A passed its own memory limit. Pod B was removed because the node ran short, maybe without any fault of its own.',
          correct: true,
          why: 'OOMKilled is a cgroup kill at the container limit. An eviction is a kubelet action under node pressure, ranked by use against requests.',
        },
        {
          id: 'b',
          text: 'Both passed their memory limits.',
          correct: false,
          why: 'An eviction can hit a Pod that is under its limit, when other Pods push the node over the threshold.',
        },
        {
          id: 'c',
          text: 'Both were killed by the node OOM killer.',
          correct: false,
          why: 'The kubelet evicts before the kernel acts at node level. Pod B shows the kubelet message, not a kernel kill.',
        },
      ],
      explanation: 'Fix an OOMKilled container in its own memory use or limit. Fix evictions in the requests of all Pods on the node.',
    },
    {
      id: '22.9.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['e'],
      prompt: 'Match each state to the first evidence that you read.',
      pairs: [
        { id: 'a', left: '`Pending`', right: 'The FailedScheduling event and the autoscaler events' },
        { id: 'b', left: '`CrashLoopBackOff`', right: '`Last State` and `kubectl logs --previous`' },
        { id: 'c', left: '`OOMKilled`', right: 'The memory working set against the container limit' },
        { id: 'd', left: '`ImagePullBackOff`', right: 'The pull error message in the Pod events' },
        { id: 'e', left: '`Evicted`', right: 'The node condition and the eviction message' },
      ],
      explanation: 'Each state has one best first source. Start there, then confirm with the change log.',
    },
  ],
  checklist: [
    'The diagnosis uses `Last State` and the previous logs, not only the current state name.',
    'The first mitigation removed the change before any root-cause work.',
    'Rollback safety was checked against schema and contract changes.',
    'Recovery evidence covers every affected workload, the queue consumers included.',
    'The postmortem names the trigger, the cause, and one action item with an owner and a mechanism.',
  ],
  glossary: [
    'pod-phase',
    'container-state',
    'last-state',
    'oomkilled',
    'failedscheduling',
    'kubectl-logs-previous',
    'kubectl-rollout-undo',
    'incident-lead',
    'incident-timeline',
    'five-line-postmortem',
  ],
};
