import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'compute-model',
    term: 'Compute model',
    definition:
      'The way a workload gets CPU and memory: VMs in a group, containers on nodes you run, serverless containers, or functions. Each model sets what you operate, how fast it scales, and how you pay.',
  },
  {
    id: 'serverless-container',
    term: 'Serverless container',
    definition:
      'A container task that the provider runs on its own hosts, with no nodes for you to manage. You choose the image and the CPU and memory size of each task.',
    aws: 'AWS Fargate (ECS or EKS)',
    gcp: 'Cloud Run',
    azure: 'Azure Container Apps',
  },
  {
    id: 'scale-to-zero',
    term: 'Scale to zero',
    definition:
      'A model that runs no capacity, and costs nothing for compute, when no requests arrive. The first request after idle time pays a cold start.',
    aws: 'Lambda (an ECS service keeps its desired count)',
    gcp: 'Cloud Run, Cloud Run functions',
    azure: 'Azure Container Apps, Azure Functions Flex Consumption',
  },
  {
    id: 'compute-density',
    term: 'Density',
    definition:
      'How much concurrent work one unit of paid capacity serves. A process with an event loop serves many requests at once; a function environment serves one.',
  },
  {
    id: 'bin-packing',
    term: 'Bin packing',
    definition:
      'Placing containers on nodes so that their CPU and memory requests fill each node with little waste. Good packing lowers the number of nodes you pay for.',
  },
  {
    id: 'operations-load',
    term: 'Operations load',
    definition:
      'The recurring work a team does to keep a compute model healthy: OS patches, image rebuilds, cluster upgrades, scaling settings, and on-call for these parts.',
  },
  {
    id: 'kubernetes-extended-support',
    term: 'Kubernetes extended support',
    definition:
      'A paid period after the standard support of a Kubernetes minor version ends. On EKS the cluster price goes from $0.10 to $0.60 per cluster-hour.',
    aws: 'Amazon EKS extended support',
    gcp: 'GKE extended channel',
    azure: 'AKS Long Term Support',
  },
  {
    id: 'capacity-pricing',
    term: 'Capacity pricing',
    definition:
      'Payment per hour of provisioned capacity, used or not. It has a fixed floor and grows in steps. It is cheaper at steady, high use.',
    aws: 'EC2, Fargate, ECS on EC2',
  },
  {
    id: 'request-pricing',
    term: 'Request pricing',
    definition:
      'Payment per request and per unit of work, such as GB-seconds. It is zero at idle and grows in a straight line with traffic. It is cheaper at low or spiky traffic.',
    aws: 'Lambda, API Gateway',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-ops-stack',
    title: 'What you operate in each compute model',
    cols: 4,
    rows: 4,
    nodes: [
      { id: 'a0', kind: 'service', label: 'Code: you', col: 0, row: 0 },
      { id: 'a1', kind: 'service', label: 'Runtime: you', col: 0, row: 1 },
      { id: 'a2', kind: 'service', label: 'OS: you', sub: 'AMI, patches', col: 0, row: 2 },
      { id: 'a3', kind: 'service', label: 'Scaling: you', sub: 'ASG policies', col: 0, row: 3 },
      { id: 'b0', kind: 'service', label: 'Code: you', col: 1, row: 0 },
      { id: 'b1', kind: 'service', label: 'Image: you', col: 1, row: 1 },
      { id: 'b2', kind: 'service', label: 'Nodes: you', sub: 'node AMI, upgrades', col: 1, row: 2 },
      { id: 'b3', kind: 'service', label: 'Scaling: you', sub: 'tasks and nodes', col: 1, row: 3 },
      { id: 'c0', kind: 'service', label: 'Code: you', col: 2, row: 0 },
      { id: 'c1', kind: 'service', label: 'Image: you', col: 2, row: 1 },
      { id: 'c2', kind: 'external', label: 'OS: AWS', sub: 'one microVM/task', col: 2, row: 2 },
      { id: 'c3', kind: 'service', label: 'Scaling: you', sub: 'task count', col: 2, row: 3 },
      { id: 'd0', kind: 'service', label: 'Code: you', sub: 'and dependencies', col: 3, row: 0 },
      { id: 'd1', kind: 'external', label: 'Runtime: AWS', sub: 'you pick version', col: 3, row: 1 },
      { id: 'd2', kind: 'external', label: 'OS: AWS', col: 3, row: 2 },
      { id: 'd3', kind: 'external', label: 'Scaling: AWS', sub: 'you set limits', col: 3, row: 3 },
    ],
    edges: [],
    groups: [
      { id: 'ga', label: 'EC2 + ASG', col: 0, row: 0, w: 1, h: 4 },
      { id: 'gb', label: 'ECS/EKS on EC2', col: 1, row: 0, w: 1, h: 4 },
      { id: 'gc', label: 'Fargate', col: 2, row: 0, w: 1, h: 4 },
      { id: 'gd', label: 'Lambda', col: 3, row: 0, w: 1, h: 4 },
    ],
  },
  {
    id: 'd20-density',
    title: 'Concurrent requests per unit of paid capacity',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'vm', kind: 'process', label: 'app process', sub: '40 conc. req.', col: 0, row: 1 },
      { id: 'k1', kind: 'process', label: 'container 1', sub: '20 conc. req.', col: 1, row: 0 },
      { id: 'k2', kind: 'process', label: 'container 2', sub: '20 conc. req.', col: 2, row: 0 },
      { id: 'k3', kind: 'process', label: 'container 3', sub: '20 conc. req.', col: 1, row: 1 },
      { id: 'k4', kind: 'process', label: 'container 4', sub: '20 conc. req.', col: 2, row: 1 },
      { id: 'f1', kind: 'process', label: 'environment 1', sub: '1 request', col: 3, row: 0 },
      { id: 'f2', kind: 'process', label: 'environment 2', sub: '1 request', col: 3, row: 1 },
      { id: 'f3', kind: 'process', label: 'environment 3', sub: '1 request', col: 3, row: 2 },
    ],
    edges: [],
    groups: [
      { id: 'gvm', label: 'one VM', col: 0, row: 0, w: 1, h: 3 },
      { id: 'gnode', label: 'one node', col: 1, row: 0, w: 2, h: 2 },
      { id: 'gfn', label: 'function', col: 3, row: 0, w: 1, h: 3 },
    ],
  },
];

export const lesson: Lesson = {
  id: '20.6',
  title: 'Selecting a compute model',
  minutes: 25,
  objectives: [
    'Compare VMs, containers, and serverless for density, start time, operations load, and cost, and select one for four workloads.',
    'Estimate the monthly compute cost of one workload on functions and on containers, at a low and a high traffic level.',
    'Write a decision note with the rejected options, the limit or number that rules out each one, and the trigger to revisit the choice.',
  ],
  pretest: [
    {
      id: '20.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An API runs at a steady 1,500 requests/s, 24 hours a day, with a duration of 40 ms. Which compute model is most likely the cheapest for compute?',
      options: [
        {
          id: 'a',
          text: 'Containers or VMs, priced per hour of capacity.',
          correct: true,
          why: 'At steady high use, capacity pricing wins. One process serves many concurrent requests, and the capacity is busy all day.',
        },
        {
          id: 'b',
          text: 'Functions, because you pay only for what you use.',
          correct: false,
          why: 'At 1,500 requests/s you use a lot, every second. Request pricing has no floor but a steep line, about 3.6× the container cost here.',
        },
        {
          id: 'c',
          text: 'They cost the same, because the CPU work is the same.',
          correct: false,
          why: 'The models charge for different units. Functions charge for memory during I/O waits, and containers share memory across concurrent requests.',
        },
        {
          id: 'd',
          text: 'Functions, because they scale to zero at night.',
          correct: false,
          why: 'Traffic is steady day and night, so there is no idle time to save.',
        },
      ],
      explanation: 'Price at the real traffic level. Steady high load favors capacity pricing; low or spiky load favors request pricing.',
    },
    {
      id: '20.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A nightly export job takes 2 hours. An agent puts it in one Lambda function. What happens?',
      options: [
        {
          id: 'a',
          text: 'The function times out at 15 minutes, and the export never completes.',
          correct: true,
          why: 'Lambda has a hard maximum duration of 15 minutes. A job of 2 hours needs a container task or a chain of short checkpointed steps.',
        },
        {
          id: 'b',
          text: 'It runs, but costs more than a container.',
          correct: false,
          why: 'It cannot run to the end. The 15-minute limit is not a setting you can raise.',
        },
        {
          id: 'c',
          text: 'Lambda moves it to a larger environment after 15 minutes.',
          correct: false,
          why: 'Lambda has no such feature. The invocation ends with `Task timed out after 900.00 seconds`.',
        },
        {
          id: 'd',
          text: 'It runs, because asynchronous invocations have no time limit.',
          correct: false,
          why: 'The limit applies to every invocation type. Asynchronous retries then run the job again from the start.',
        },
      ],
      explanation: 'Check hard limits first. A limit rules out a model before any cost comparison.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent proposes "all new services on Lambda" for four workloads. `catalog-api` runs at a steady 1,500 requests/s with a 40 ms duration. `ledger-export` is a nightly job of 2 hours. `partner-webhooks` gets 30,000 events per day, in bursts of 2,000 per minute. `live-scores` is a WebSocket feed with 50,000 open connections.',
    },
    {
      kind: 'p',
      text: 'The agent cost sheet prices `catalog-api` at 2.6 million invocations per month, which is about 1 per second. You must approve or change the decision for each workload.',
    },
  ],
  segments: [
    {
      id: '20.6.s1',
      heading: 'The models and what you operate',
      blocks: [
        {
          kind: 'p',
          text: 'Each {{term:compute-model}} moves a different share of the work to the provider (16.2). The work that stays with you is the {{term:operations-load}}. A {{term:serverless-container}} removes the nodes. A function also removes the runtime patches and the scaling logic.',
        },
        { kind: 'diagram', diagramId: 'd20-ops-stack', caption: 'Solid boxes are your work. Dashed boxes are the provider work.' },
        {
          kind: 'p',
          text: 'A cluster that you run adds cluster version upgrades. EKS charges $0.10 per cluster-hour, and $0.60 in {{term:kubernetes-extended-support}} after the standard support of a minor version ends.',
        },
        {
          kind: 'ask',
          question: 'Why does the operations load belong in a cost comparison?',
          answer:
            'Patches, upgrades, and on-call take engineer hours every month. A model with a lower bill can cost more in total when it needs a cluster owner that the team does not have.',
        },
      ],
    },
    {
      id: '20.6.s2',
      heading: 'Density and start time',
      blocks: [
        {
          kind: 'p',
          text: 'A process with an event loop serves many concurrent requests (01.4), and a node packs many containers by {{term:bin-packing}}. Fargate runs one task per microVM, in fixed CPU and memory pairs. Lambda runs one invocation per environment, so its {{term:compute-density}} is one request.',
        },
        { kind: 'diagram', diagramId: 'd20-density', caption: 'A function environment pays for its memory while its one request waits on I/O.' },
        {
          kind: 'table',
          head: ['Model', 'Start time of new capacity', 'At idle'],
          rows: [
            ['VM in an ASG', '2–10 minutes (20.1)', 'Keeps min size'],
            ['Container on a running node', 'Seconds plus the image pull (15.1)', 'Keeps desired count'],
            ['Fargate task', 'Tens of seconds', 'An ECS service keeps desired count'],
            ['Function', 'Milliseconds warm; 0.1–2 s cold (20.3)', '{{term:scale-to-zero|Scales to zero}}'],
          ],
        },
        {
          kind: 'ask',
          question: 'A spike doubles traffic in 30 seconds. Which model absorbs it with no headroom planning?',
          answer:
            'Functions, within the account limit and the scaling rate. Containers need headroom or tens of seconds per task, and VMs need minutes. The price is cold starts on the new environments.',
        },
      ],
    },
    {
      id: '20.6.s3',
      heading: 'Hard limits that rule out a model',
      blocks: [
        {
          kind: 'list',
          items: [
            'Lambda: 15 minutes, 10,240 MB, 6 vCPU, one invocation per environment (the database budget of 20.4), and no inbound long-lived connection on the function itself.',
            'API Gateway WebSocket APIs hold the connections and invoke a function per message. They charge per connection-minute and per message, so a broadcast feed costs connections × updates.',
            'Fargate: no GPU, at most 16 vCPU and 120 GB per task.',
            'VMs: GPUs, special kernels or licenses, and high, steady load.',
          ],
        },
        {
          kind: 'table',
          head: ['Workload', 'Lambda', 'Fargate (ECS)', 'EC2 + ASG'],
          rows: [
            ['`catalog-api`, 1,500/s steady', 'Fits; about 3.6× the container cost', 'Fits', 'Fits; you patch the OS'],
            ['`ledger-export`, 2 h nightly', 'Fails: 15-minute limit', 'Fits: scheduled task', 'Fits; idle 22 h a day'],
            ['`partner-webhooks`, bursts', 'Fits: idle most of the day', 'Fits; 2 tasks idle all day', 'Fits; idle all day'],
            ['`live-scores`, 50,000 WebSockets', 'Fails alone: no inbound long-lived connections', 'Fits behind an ALB', 'Fits behind an ALB'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A model that fails a hard limit is out, whatever its price. Check the limits before you compare costs.',
        },
      ],
    },
    {
      id: '20.6.s4',
      heading: 'Cost shape',
      blocks: [
        {
          kind: 'p',
          text: 'Functions use {{term:request-pricing}}: zero at idle and a straight line with traffic. Containers and VMs use {{term:capacity-pricing}}: a fixed floor, at least 2 tasks for two zones, and steps. The exact break-even point is in lesson 31.6.',
        },
        {
          kind: 'table',
          head: ['Traffic, `catalog-api`', 'Lambda (512 MB, 40 ms)', 'Fargate (1 vCPU, 2 GB tasks)'],
          rows: [
            ['2 requests/s', 'about $3 per month', 'about $72 (2-task floor)'],
            ['50 requests/s', 'about $70', 'about $72 (2-task floor)'],
            ['1,500 requests/s', 'about $2,100', 'about $577 (16 tasks)'],
          ],
        },
        {
          kind: 'p',
          text: 'Price each option at the real traffic level, and at a low and a high point. Prices are us-east-1 list prices; check the current price pages. Front-door costs, such as API Gateway or an ALB, come in lesson 31.3.',
        },
        {
          kind: 'ask',
          question: 'At which traffic level are the two options about equal in this table, and what does that tell you?',
          answer:
            'Near 50 requests/s. Below it, functions are cheaper; above it, containers are cheaper. A workload that moves across this level is a reason for a revisit trigger in the decision note.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate catalog-api on Lambda and on Fargate at two traffic levels',
    problem: [
      {
        kind: 'p',
        text: 'Lambda: 512 MB, 40 ms, $0.0000166667 per GB-second, $0.20 per million requests. Fargate: $0.04048 per vCPU-hour and $0.004445 per GB-hour. Each request uses 5 ms of CPU. A month is 730 hours, or 2,628,000 s.',
      },
    ],
    steps: [
      {
        text: 'Per invocation on Lambda: 0.5 GB × 0.04 s = 0.02 GB-s × $0.0000166667 = $0.00000033, plus $0.0000002 per request = $0.00000053.',
        fade: 0,
      },
      { text: 'At 1,500 requests/s: 1,500 × 2,628,000 = 3.94 billion invocations × $0.00000053 ≈ $2,100 per month.', fade: 0 },
      {
        text: 'On Fargate: 1,500 × 0.005 s = 7.5 vCPU busy. At a 50% target, 15 vCPU, so 16 tasks of 1 vCPU and 2 GB.',
        fade: 0,
      },
      { text: 'One task: $0.04048 + 2 × $0.004445 = $0.04937 per hour × 730 ≈ $36. 16 tasks ≈ $577 per month.', fade: 0 },
      { text: 'At 2 requests/s: Lambda 5,256,000 × $0.00000053 ≈ $2.80. Fargate keeps at least 2 tasks for two zones: about $72.', fade: 1 },
      { text: 'State the shape: containers are about 3.6× cheaper at steady high traffic, and functions are about 25× cheaper at low traffic.', fade: 2 },
      {
        text: 'Decision for `catalog-api`: containers on Fargate. Rejected: Lambda, about $1,500 more per month at 1,500 requests/s. Revisit trigger: traffic below 20 requests/s for a quarter.',
        fade: 0,
      },
    ],
    result:
      'The same workload is cheaper on functions at 2 requests/s and on containers at 1,500 requests/s. The decision depends on the real traffic level, so the cost sheet must use it.',
  },
  failureModes: [
    {
      title: 'A job hits the function time limit',
      symptom: 'A nightly export never completes, and partial output appears three times.',
      signals:
        '`Task timed out after 900.00 seconds` in the function log. The asynchronous retry runs the job two more times, each from the start.',
      fix: 'Run the job as a container task (ECS `RunTask` or AWS Batch), or as a chain of short checkpointed steps (13.5).',
    },
    {
      title: 'A steady load on functions grows the bill',
      symptom: 'The Lambda bill line grows every month in step with traffic, and nobody chose that.',
      signals:
        'Account `ConcurrentExecutions` is flat at about 60 all day. The Lambda line grows in step with the request count.',
      fix: 'Move the steady path to containers. Keep functions for the spiky and idle paths.',
    },
    {
      title: 'A cluster with no upgrade owner',
      symptom: 'The cluster bill rises 6×, and node images are months old.',
      signals:
        'An EKS line at $0.60 per cluster-hour appears on the bill, which means extended support. Node AMIs are older than the last three security releases.',
      fix: 'Name an owner and an upgrade calendar for the cluster version and the node images (16.2 pattern).',
    },
  ],
  drill: {
    id: '20.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'Review the agent design note and cost sheet for four new services. Mark each defect that makes a decision wrong or a service fail. Some suspicious lines are correct.',
    artifact: {
      title: 'Design note "All new services on Lambda" (agent output)',
      language: 'markdown',
      lines: [
        '# All new services on Lambda',
        'Goal: no servers to patch, pay only for use, one deploy model for all teams.',
        '',
        '## Services',
        '- catalog-api: API Gateway HTTP API -> Lambda (512 MB, 40 ms). Steady 1,500 requests/s.',
        '- ledger-export: EventBridge Scheduler at 01:00 -> one Lambda invocation that exports the full ledger (about 2 h).',
        '- partner-webhooks: API Gateway -> SQS -> Lambda. 30,000 events/day in bursts of 2,000/min.',
        '- live-scores: a Lambda function URL keeps the 50,000 WebSocket connections and pushes score updates.',
        '',
        '## Cost sheet (us-east-1, monthly)',
        '| Service | Volume | Formula | Cost |',
        '|---|---|---|---|',
        '| catalog-api | 2.6 M invocations | 2.6 M x (0.02 GB-s x $0.0000166667 + $0.0000002) | $1.40 |',
        '| ledger-export | 30 invocations | 30 x 7,200 s x 2 GB x $0.0000166667 | $7.20 |',
        '| partner-webhooks | 0.9 M events | 0.9 M x (0.05 GB-s x $0.0000166667 + $0.0000002) | $0.93 |',
        '| live-scores | 50,000 connections | included in function URL | $0.00 |',
        '| Total | | | $9.53 |',
        '',
        '## Decision',
        'Lambda for all four. Revisit if the bill passes $1,000 per month.',
      ],
    },
    defects: [
      {
        lines: [13],
        title: 'The cost sheet uses the wrong traffic for catalog-api',
        why: '2.6 million invocations per month is about 1 request/s. At 1,500 requests/s the volume is 3.94 billion, about $2,100 per month, not $1.40. The decision rests on a number that is 1,500× too low.',
        fix: 'Price at 1,500 × 2,628,000 invocations, and compare with a container option at the same traffic (about $577 on Fargate).',
      },
      {
        lines: [6, 14],
        title: 'ledger-export runs past the 15-minute limit',
        why: 'One invocation cannot run for 2 hours. It times out at 900 s, and asynchronous retries start it again two more times. The cost line assumes a run that cannot happen.',
        fix: 'Run it as a scheduled ECS task on Fargate, or split it into checkpointed steps under 15 minutes each.',
      },
      {
        lines: [8, 16],
        title: 'A function URL cannot hold WebSocket connections',
        why: 'A function URL serves request-response calls and cannot keep inbound long-lived connections. The cost line of $0 hides a design that does not work.',
        fix: 'Run `live-scores` in containers behind an ALB, or price API Gateway WebSocket APIs per connection-minute and per message.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'API Gateway → SQS → Lambda is correct for `partner-webhooks`. Traffic is spiky and idle most of the day, and the queue absorbs the bursts.',
      },
      {
        lines: [15],
        why: '30,000 events per day × 30 days = 0.9 million. The formula and the result are correct.',
      },
    ],
    explanation:
      'A uniform "one model for all" rule fails on limits and on traffic shape. Check each workload against the hard limits first, then price it at its real traffic.',
  },
  retrieval: [
    {
      id: '20.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt: '`ledger-export` runs once a night for 2 hours with 2 vCPU of work. Which compute model do you select?',
      options: [
        {
          id: 'a',
          text: 'A scheduled ECS task on Fargate (EventBridge Scheduler → `RunTask`).',
          correct: true,
          why: 'It has no time limit, costs only for the 2 hours it runs, and needs no node or cluster to operate.',
        },
        {
          id: 'b',
          text: 'One Lambda function with the maximum timeout.',
          correct: false,
          why: 'The maximum is 15 minutes. The job takes 2 hours.',
        },
        {
          id: 'c',
          text: 'An always-on EC2 instance with a cron entry.',
          correct: false,
          why: 'It works, but it pays for 24 hours to use 2, and the team must patch its OS.',
        },
        {
          id: 'd',
          text: 'A new EKS cluster with a CronJob.',
          correct: false,
          why: 'It works, but a cluster for one nightly job adds $73 per month in control plane fees and an upgrade calendar.',
        },
      ],
      explanation: 'For a long, rare job, select a model with no time limit that costs nothing between runs and adds no platform to operate.',
    },
    {
      id: '20.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'a'],
      justify: true,
      prompt:
        '`live-scores` holds 50,000 WebSocket connections and sends a score update to every connection every 5 seconds. Which compute model do you select?',
      options: [
        {
          id: 'a',
          text: 'Containers on Fargate behind an ALB, each task holding thousands of connections.',
          correct: true,
          why: 'An event-loop process holds many idle connections cheaply. Capacity pricing does not grow with the number of messages.',
        },
        {
          id: 'b',
          text: 'API Gateway WebSocket API with a Lambda function per message.',
          correct: false,
          why: 'It works, but 50,000 connections × one message per 5 s is about 26 billion messages per month. At list price, the message charges alone are more than $20,000 per month.',
        },
        {
          id: 'c',
          text: 'A Lambda function URL that keeps the connections.',
          correct: false,
          why: 'A function URL cannot hold inbound long-lived connections. The design does not work.',
        },
        {
          id: 'd',
          text: 'A long-polling API on Lambda.',
          correct: false,
          why: 'Each waiting poll holds one environment, so 50,000 clients need 50,000 concurrent environments, far above the account limit.',
        },
      ],
      explanation:
        'Long-lived connections need density: one process with many idle sockets. Count messages, not only connections, when a model charges per message.',
    },
    {
      id: '20.6.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An API runs on Lambda at a steady 300 requests/s, with 256 MB and a 100 ms duration. Use $0.0000166667 per GB-second, $0.20 per million requests, and 2,628,000 s per month. Estimate the monthly Lambda cost.',
      unit: 'USD per month',
      answer: 486,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Per invocation: 0.25 GB × 0.1 s = 0.025 GB-s × $0.0000166667 ≈ $0.00000042, plus $0.0000002 = $0.00000062.',
        'Invocations: 300 × 2,628,000 = 788.4 million.',
        'Cost: 788.4 million × $0.00000062 ≈ $486 per month.',
      ],
      explanation:
        'Write the cost per invocation first, then multiply by the real monthly volume. Most cost-sheet errors are in the volume, not in the rate.',
    },
    {
      id: '20.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Traffic to a service is zero from 01:00 to 06:00. At 06:00 it jumps to 200 requests/s. The same service runs either on Lambda or as an ECS service on Fargate with a desired count of 4. What do you predict?',
      options: [
        {
          id: 'a',
          text: 'Lambda costs nothing at night and has a wave of cold starts at 06:00. ECS pays for 4 tasks all night and serves 06:00 warm, if 4 tasks are enough.',
          correct: true,
          why: 'Lambda scales to zero, so the first requests need new environments. An ECS service keeps its desired count, so it pays at idle and has no cold start.',
        },
        {
          id: 'b',
          text: 'Both scale to zero at night and both have cold starts at 06:00.',
          correct: false,
          why: 'An ECS service on Fargate keeps its desired count. It does not scale to zero on requests.',
        },
        {
          id: 'c',
          text: 'Lambda keeps environments warm all night at no cost.',
          correct: false,
          why: 'Lambda removes idle environments. Warm capacity at night costs money as provisioned concurrency.',
        },
        {
          id: 'd',
          text: 'ECS starts new tasks at 06:00 in milliseconds.',
          correct: false,
          why: 'A new Fargate task needs tens of seconds. The 4 running tasks serve the first minutes.',
        },
      ],
      explanation: 'Each model trades idle cost against start latency. Know which side a workload needs before you select.',
    },
    {
      id: '20.6.r5',
      type: 'written',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      prompt:
        'Fill in the decision note for `catalog-api` (steady 1,500 requests/s, 40 ms). Use these lines: Context, Options, Decision, Rejected and why (with a number), Revisit trigger.',
      modelAnswer: [
        'Context: `catalog-api`, steady 1,500 requests/s all day, 40 ms duration, 5 ms CPU per request.',
        'Options: Lambda (512 MB), ECS on Fargate (1 vCPU, 2 GB tasks), EC2 Auto Scaling group.',
        'Decision: ECS on Fargate, 16 tasks at a 50% CPU target, about $577 per month.',
        'Rejected: Lambda at about $2,100 per month, 3.6× the cost at this traffic. EC2 is cheaper per hour, but adds OS patching that the team does not own.',
        'Revisit trigger: traffic below 20 requests/s for a full quarter, or a team that takes OS ownership.',
      ],
      rubric: [
        { id: 'r1', text: 'The context gives the traffic shape and the duration as numbers.' },
        { id: 'r2', text: 'At least two options are compared at the same traffic level.' },
        { id: 'r3', text: 'Each rejected option has the limit or the cost number that rules it out.' },
        { id: 'r4', text: 'The decision names the model and its size.' },
        { id: 'r5', text: 'The revisit trigger is a measurable condition, not "if needed".' },
      ],
      passCount: 4,
      explanation:
        'A decision note with numbers lets a later reader check whether the reason still holds. The revisit trigger turns a one-time choice into a condition that monitoring can watch.',
    },
    {
      id: '20.6.r6',
      type: 'defect',
      exercise: 'review',
      proofs: ['b', 'c'],
      prompt:
        'An agent wrote a decision note for `partner-webhooks`. Mark each defect that makes the note unfit for approval.',
      artifact: {
        title: 'Decision note: partner-webhooks compute (agent output)',
        language: 'markdown',
        lines: [
          '# Decision: partner-webhooks compute',
          'Context: 30,000 events/day; bursts of 2,000/min; idle about 20 h/day.',
          'Options: (1) API Gateway -> SQS -> Lambda; (2) ECS on Fargate, 2 tasks always on.',
          'Cost at the average rate (0.35 events/s): Lambda about $1 per month; Fargate about $72.',
          'Decision: option 1. The queue absorbs bursts; event source maximum concurrency 20.',
          'Rejected: option 2 costs about 70x more at this traffic.',
          'Revisit: when traffic grows a lot.',
        ],
      },
      defects: [
        {
          lines: [7],
          title: 'The revisit trigger is not measurable',
          why: '"Grows a lot" cannot fire an alert or end a discussion. Nobody can tell when the decision is out of date.',
          fix: 'Use a number, for example "sustained traffic above 50 events/s for 7 days", near the point where the two options cost the same.',
        },
      ],
      decoys: [
        {
          lines: [4],
          why: 'Pricing at the average rate is acceptable here, because Lambda cost is linear in volume and the Fargate floor does not change with bursts.',
        },
        {
          lines: [5],
          why: 'A maximum concurrency of 20 on the mapping is correct. It caps the load on downstream systems, and the queue holds the bursts.',
        },
      ],
      explanation:
        'The choice and the cost math are sound. The only blocker is the trigger: a decision note must say, in numbers, when to reopen it.',
    },
  ],
  checklist: [
    'The design gives each workload its traffic shape (steady, spiky, or idle), its run time, and its connection type.',
    'Each choice passes the hard limits: run time, memory, GPU, long-lived connections, and the database connection budget.',
    'The cost is computed at the real traffic level, with a low and a high case.',
    'The design names who patches and upgrades the OS, the cluster version, and the runtime.',
    'The decision note gives the revisit trigger as a number.',
  ],
  glossary: [
    'compute-model',
    'serverless-container',
    'scale-to-zero',
    'compute-density',
    'bin-packing',
    'operations-load',
    'kubernetes-extended-support',
    'capacity-pricing',
    'request-pricing',
  ],
};
