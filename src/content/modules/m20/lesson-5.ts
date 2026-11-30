import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'instance-family',
    term: 'Instance family',
    definition:
      'The letter group of an instance type. It sets the memory per vCPU and the special hardware: `c` compute, `m` general, `r` memory, `t` burstable, `g` GPU. The number after it is the generation.',
    aws: 'EC2 instance family (for example m7g)',
    gcp: 'Machine family (for example n2, c3, e2)',
    azure: 'VM series (for example Dsv5, Esv5)',
  },
  {
    id: 'graviton',
    term: 'Graviton',
    definition:
      'The AWS arm64 server CPU, shown by a `g` after the generation, as in `m7g`. One vCPU is one physical core. It costs about 20% less per hour than a same-size x86 type and needs an arm64 image.',
    aws: 'AWS Graviton (m7g, c7g, r7g, t4g)',
    gcp: 'Google Axion, Tau T2A',
    azure: 'Azure Cobalt (Dpsv6)',
  },
  {
    id: 'burstable-instance',
    term: 'Burstable instance',
    definition:
      'A VM type that runs at a baseline CPU share and bursts above it by spending CPU credits. It fits load whose 24-hour average is below the baseline.',
    aws: 'T3, T3a, T4g',
    gcp: 'E2 shared-core (e2-micro, e2-small, e2-medium)',
    azure: 'B-series (Bsv2, Basv2, Bpsv2)',
  },
  {
    id: 'baseline-utilization',
    term: 'Baseline utilization',
    definition:
      'The CPU share per vCPU that a burstable instance can use with no credit cost, for example 30% on `t3.large`. The instance earns credits at this rate.',
    aws: 'Baseline performance per vCPU',
  },
  {
    id: 'cpu-credit',
    term: 'CPU credit',
    definition:
      'One vCPU at 100% for one minute. A burstable instance earns credits at its baseline, spends them when it runs above, and holds at most 24 hours of earnings.',
    aws: 'CPUCreditBalance, CPUCreditUsage metrics',
  },
  {
    id: 'credit-standard-mode',
    term: 'Standard mode (credits)',
    definition:
      'A burstable setting where the instance can burst only while it has credits. At zero credits the hypervisor caps the CPU at the baseline.',
    aws: 'cpu_credits = "standard"',
    azure: 'B-series default behavior',
  },
  {
    id: 'credit-unlimited-mode',
    term: 'Unlimited mode (credits)',
    definition:
      'A burstable setting where the instance can burst past zero credits. You pay for surplus credits when the 24-hour average CPU is above the baseline. It is the default for T3, T3a, and T4g.',
    aws: 'cpu_credits = "unlimited"',
  },
  {
    id: 'surplus-credit',
    term: 'Surplus credit',
    definition:
      'A credit that an unlimited-mode instance spends past zero. The instance pays it back from later earnings, or AWS charges it, $0.05 per vCPU-hour on T3 Linux.',
    aws: 'CPUSurplusCreditsCharged metric',
  },
  {
    id: 'spot-instance',
    term: 'Spot Instance',
    definition:
      'A VM on spare cloud capacity at a large discount. The provider can take it back with a short notice, so the work on it must survive an interruption.',
    aws: 'EC2 Spot Instance (2-minute notice)',
    gcp: 'Spot VM (30-second notice)',
    azure: 'Azure Spot Virtual Machine (30-second notice)',
  },
  {
    id: 'spot-interruption-notice',
    term: 'Interruption notice',
    definition:
      'The warning before the provider takes back a spot VM: 2 minutes on AWS. It appears in instance metadata at `spot/instance-action` and as an EventBridge event. The OS gets no signal.',
    aws: 'EC2 Spot Instance Interruption Warning',
    gcp: 'Preemption notice (ACPI G2 soft off)',
    azure: 'Scheduled Events Preempt',
  },
  {
    id: 'rebalance-recommendation',
    term: 'Rebalance recommendation',
    definition:
      'An early signal that a spot VM has a higher risk of interruption. It can come before the interruption notice, so a group can start a replacement in time.',
    aws: 'EC2 Instance Rebalance Recommendation, capacity_rebalance',
  },
  {
    id: 'capacity-pool',
    term: 'Capacity pool',
    definition:
      'The spare capacity of one instance type in one zone. Interruptions hit a pool at once, so all instances in the same pool can stop together.',
    aws: 'Spot capacity pool',
  },
  {
    id: 'price-capacity-optimized',
    term: 'price-capacity-optimized',
    definition:
      'A spot allocation strategy that selects the pools with the most spare capacity and, among them, the lowest price. It decreases the interruption rate.',
    aws: 'spot_allocation_strategy = "price-capacity-optimized"',
  },
  {
    id: 'mixed-instances-policy',
    term: 'Mixed instances policy',
    definition:
      'A group setting that lists several instance types and the split between On-Demand and spot capacity. It spreads the group across many capacity pools.',
    aws: 'ASG mixed_instances_policy',
    gcp: 'MIG instance flexibility',
    azure: 'VMSS Spot Priority Mix',
  },
  {
    id: 'on-demand-base-capacity',
    term: 'On-Demand base capacity',
    definition:
      'The number of On-Demand instances that a mixed group keeps before it adds any spot capacity. It is the part of the group that an interruption cannot remove.',
    aws: 'on_demand_base_capacity',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd20-instance-name',
    title: 'Read an instance type name',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'f', kind: 'note', label: 'm', sub: 'family: general', col: 0, row: 0 },
      { id: 'g', kind: 'note', label: '7', sub: 'generation', col: 1, row: 0 },
      { id: 'o', kind: 'note', label: 'g', sub: 'Graviton, arm64', col: 2, row: 0 },
      { id: 's', kind: 'note', label: '.xlarge', sub: 'size: 4 vCPU', col: 3, row: 0 },
      { id: 'r', kind: 'service', label: 'm7g.xlarge', sub: '4 vCPU, 16 GiB', col: 1, row: 1 },
    ],
    edges: [
      { id: 'n1', from: 'f', to: 'r', kind: 'link' },
      { id: 'n2', from: 'g', to: 'r', kind: 'link' },
      { id: 'n3', from: 'o', to: 'r', kind: 'link' },
      { id: 'n4', from: 's', to: 'r', kind: 'link' },
    ],
  },
  {
    id: 'd20-spot-notice',
    title: 'A spot worker handles the interruption notice',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ec2', kind: 'service', label: 'EC2 Spot', sub: 'capacity pool', col: 0, row: 0 },
      { id: 'eb', kind: 'service', label: 'EventBridge', sub: 'warning event', col: 0, row: 1 },
      { id: 'w', kind: 'process', label: 'transcode worker', sub: 'job 3 h', col: 1, row: 0 },
      { id: 's3', kind: 'datastore', label: 'S3', sub: 'checkpoints', col: 3, row: 0 },
      { id: 'q', kind: 'queue', label: 'jobs queue', sub: 'SQS', col: 3, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'ec2', to: 'eb', kind: 'async', label: 'rebalance' },
      { id: 'k2', from: 'w', to: 'ec2', kind: 'sync', label: 'poll IMDS' },
      { id: 'k3', from: 'w', to: 's3', kind: 'sync', label: 'checkpoint' },
      { id: 'k4', from: 'w', to: 'q', kind: 'sync', label: 'visibility 0' },
    ],
    steps: [
      { caption: 'A rebalance recommendation arrives. With capacity rebalance on, the group starts a replacement in another pool.', active: ['ec2', 'eb', 'k1'], packet: 'k1' },
      { caption: 'The interruption warning appears at T − 120 s. The worker finds it at `spot/instance-action` in instance metadata.', active: ['w', 'ec2', 'k2'], packet: 'k2' },
      { caption: 'The worker stops polling for new jobs and saves a checkpoint of the running job to S3.', active: ['w', 's3', 'k3'], packet: 'k3' },
      { caption: 'The worker sets the visibility of its unfinished messages to 0, so other workers take them now.', active: ['w', 'q', 'k4'], packet: 'k4' },
      { caption: 'EC2 terminates the instance. The local disk data is gone, but the checkpoint and the message are safe.', active: ['w'], failed: ['w'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '20.5',
  title: 'Instance types, burstable credits, and spot interruptions',
  minutes: 25,
  objectives: [
    'Predict latency when CPU credits run out under steady load, and find a spot workload that loses work on interruption.',
    'Calculate the hours until a burstable instance falls to its baseline, from its credit earn and spend rates.',
    'Select an instance family, a CPU architecture, and a purchase option for a steady service and an interruptible batch job.',
  ],
  pretest: [
    {
      id: '20.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A `t3.large` in standard credit mode runs at 55% CPU all day. Its baseline is 30%. Its credit balance reaches zero at 18:00. What does the `CPUUtilization` graph show after 18:00?',
      options: [
        {
          id: 'a',
          text: 'A flat line at about 30%, while latency rises.',
          correct: true,
          why: 'At zero credits the hypervisor caps the instance at its baseline. The work still needs 55%, so requests queue.',
        },
        {
          id: 'b',
          text: 'A line at 100%, because the instance is overloaded.',
          correct: false,
          why: 'The guest cannot use more than the baseline. The overload shows as steal time inside the guest, not as 100% in the metric.',
        },
        {
          id: 'c',
          text: 'The same 55%, with extra charges.',
          correct: false,
          why: 'That is unlimited mode. Standard mode does not burst past zero credits.',
        },
        {
          id: 'd',
          text: 'A drop to 0%, because the instance stops.',
          correct: false,
          why: 'The instance keeps running at the baseline. It does not stop when credits run out.',
        },
      ],
      explanation: 'A flat CPU line at an odd value, such as 30% or 40%, with rising latency is the sign of a burstable baseline cap.',
    },
    {
      id: '20.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '12 transcode workers run on Spot, all `c6id.2xlarge` in one subnet. EC2 needs the capacity back in that zone. What do you expect?',
      options: [
        {
          id: 'a',
          text: 'Most or all 12 workers get interruption notices within the same few minutes.',
          correct: true,
          why: 'One instance type in one zone is one capacity pool. A capacity need in that pool hits all instances in it.',
        },
        {
          id: 'b',
          text: 'One worker at a time, spread over the day.',
          correct: false,
          why: 'Interruptions follow the pool, not the individual instance. One pool means correlated interruptions.',
        },
        {
          id: 'c',
          text: 'No interruptions, because the group has a maximum price.',
          correct: false,
          why: 'Since 2017 spot prices change slowly, and most interruptions come from capacity needs, not from price.',
        },
        {
          id: 'd',
          text: 'The workers move to On-Demand automatically.',
          correct: false,
          why: 'A group moves to On-Demand only when its mixed instances policy says so. The interrupted instances terminate.',
        },
      ],
      explanation: 'Spread spot capacity across many instance types and all zones, so that one pool event takes only a small share.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`pdf-render` runs on 4 × `t3.large`. An agent set `cpu_credits = "standard"` "to stop surprise charges". A 30-minute load test passed. In production, CPU is 5% at night and 55% from 08:00. At 18:00 p99 goes from 300 ms to 12 s. The `CPUUtilization` panel is flat at 30%, and `CPUCreditBalance` is zero.',
    },
    {
      kind: 'p',
      text: 'In the same week, `video-transcode` workers on Spot lose 3-hour jobs. All 12 workers stop within the same 2 minutes. You must decide the instance types and purchase options for both services.',
    },
  ],
  segments: [
    {
      id: '20.5.s1',
      heading: 'Instance names and what a vCPU is',
      blocks: [
        {
          kind: 'p',
          text: 'A type name has an {{term:instance-family}}, a generation, options, and a size. Options: `g` {{term:graviton}} arm64, `a` AMD, `i` Intel, `d` local NVMe, `n` more network.',
        },
        { kind: 'diagram', diagramId: 'd20-instance-name', caption: 'Each part of the name changes price, memory, or the image you need.' },
        {
          kind: 'table',
          head: ['Family', 'Memory per vCPU', 'Use'],
          rows: [
            ['`c` compute', 'about 2 GiB', 'CPU-bound services, encoders'],
            ['`m` general', 'about 4 GiB', 'Most services'],
            ['`r` memory', 'about 8 GiB', 'Caches, large heaps, databases'],
            ['`t` burstable', 'varies', 'Low average load with short peaks'],
          ],
        },
        {
          kind: 'p',
          text: 'On most x86 types a {{term:vcpu}} is one hyperthread, so 2 vCPU = 1 core. On Graviton and on 7th-generation AMD (`m7a`, `c7a`, `r7a`), a vCPU is a full core. Graviton needs an arm64 image (15.2).',
        },
      ],
    },
    {
      id: '20.5.s2',
      heading: 'Burstable credits',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:burstable-instance}} has a {{term:baseline-utilization}} per vCPU: 30% on `t3.large`. One {{term:cpu-credit}} is one vCPU at 100% for one minute. Earn rate per hour = vCPUs × baseline × 60, so `t3.large` earns 36. The balance holds at most 24 hours of earnings, 864.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'pdf-render instance: CPUCreditBalance over one day',
            unit: 'credits',
            x: ['22:00', '02:00', '06:00', '08:00', '12:00', '16:00', '18:00', '20:00'],
            series: [{ label: 'CPUCreditBalance', points: [0, 120, 240, 300, 180, 60, 0, 0] }],
          },
        },
        {
          kind: 'metric',
          chart: {
            title: 'pdf-render instance: CPUUtilization',
            unit: '%',
            x: ['22:00', '02:00', '06:00', '08:00', '12:00', '16:00', '18:00', '20:00'],
            series: [{ label: 'CPUUtilization', points: [5, 5, 5, 55, 55, 55, 30, 30] }],
            threshold: { value: 30, label: 'baseline' },
          },
        },
        {
          kind: 'p',
          text: 'In {{term:credit-standard-mode}}, at zero credits the CPU is capped at the baseline. `CPUUtilization` goes flat, and {{term:steal-time}} (`%st`) rises in the guest. In {{term:credit-unlimited-mode}}, the instance bursts past zero, and you pay for {{term:surplus-credit|surplus credits}} when the 24-hour average is above the baseline.',
        },
        {
          kind: 'ask',
          question: 'How does this cap differ from the CFS quota of lesson 15.4?',
          answer:
            'The credit cap acts at the hypervisor over hours, on the whole VM. The CFS quota acts in the kernel every 100 ms, on one cgroup. Both show as a flat CPU line and rising latency, but the fixes differ.',
        },
      ],
    },
    {
      id: '20.5.s3',
      heading: 'Spot capacity and the interruption notice',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:spot-instance}} uses spare EC2 capacity at a large discount. EC2 can take it back with a 2-minute {{term:spot-interruption-notice}}. A {{term:rebalance-recommendation}} can come earlier. The OS gets no signal at the notice, so an agent or a handler must act.',
        },
        { kind: 'diagram', diagramId: 'd20-spot-notice', caption: 'Step through the two minutes between the warning and the stop.' },
        {
          kind: 'list',
          items: [
            'ECS: set `ECS_ENABLE_SPOT_INSTANCE_DRAINING=true`. Kubernetes: run a node termination handler.',
            'A {{term:capacity-pool}} is one instance type in one zone. The Spot Instance Advisor shows interruption frequency per pool, from under 5% to over 20% per month.',
            'Use many instance types in a {{term:mixed-instances-policy}}, all zones, the {{term:price-capacity-optimized}} strategy, and an {{term:on-demand-base-capacity}} for latency-sensitive services.',
          ],
        },
        {
          kind: 'ask',
          question: 'A team moves its spot workers from AWS to GCP. What must change in the shutdown path?',
          answer:
            'GCP gives about 30 seconds of notice, not 2 minutes. A path that needs 90 seconds to save a checkpoint fails there. Design the shutdown path for the notice of the cloud you use, with margin.',
        },
      ],
    },
    {
      id: '20.5.s4',
      heading: 'Make work safe to interrupt',
      blocks: [
        {
          kind: 'list',
          items: [
            'Keep each work unit shorter than the notice, or save {{term:job-checkpoint|checkpoints}} (13.5) to durable storage such as S3.',
            'The instance store, the local NVMe disk of `d` types, loses its data at stop or terminate. Do not keep the only copy of progress there.',
            'Acknowledge a message after the work, not before (12.2).',
            'On the notice, set the visibility of unstarted messages to 0, so other workers take them now.',
          ],
        },
        {
          kind: 'table',
          head: ['Workload', 'Spot fit', 'Required design'],
          rows: [
            ['Stateless web service', 'Above an On-Demand base', 'Many types and zones; drain on notice'],
            ['Queue workers, batch jobs', 'Good', 'Ack after work; checkpoints; visibility 0 on notice'],
            ['Single stateful node, database', 'No', 'On-Demand or reserved capacity'],
            ['CI runners, test jobs', 'Good', 'Retry the job on interruption'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A worker that deletes the message when it receives it loses the job at the first interruption. Nothing in the queue or the logs shows the loss.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict when pdf-render falls to its baseline, and select the fix',
    problem: [
      {
        kind: 'p',
        text: '`t3.large`: 2 vCPU, baseline 30%, $0.0832 per hour. Load: 5% CPU from 22:00 to 08:00, 55% from 08:00 to 22:00. The balance is zero at 22:00. Prices are us-east-1 list prices; check the current price page.',
      },
    ],
    steps: [
      { text: 'Earn rate: 2 × 0.30 × 60 = 36 credits per hour.', fade: 0 },
      { text: 'Night spend at 5%: 2 × 0.05 × 60 = 6 per hour, so +30 per hour. After 10 hours the balance is 300.', fade: 0 },
      { text: 'Day spend at 55%: 2 × 0.55 × 60 = 66 per hour, so −30 per hour.', fade: 1 },
      { text: '300 ÷ 30 = 10 hours, so the balance is zero at 18:00.', fade: 1 },
      { text: 'At the baseline the capacity is 30% against a need of 55%, so the utilization is about 183%. The queue grows with no limit until 22:00.', fade: 0 },
      {
        text: 'Options per instance: unlimited mode adds at most (0.55 − 0.30) × 2 × $0.05 = $0.025 per hour, up to about $18 per month. `m7g.large` costs $0.0816 per hour with no cap, but needs an arm64 image. `m7i.large` costs $0.1008 per hour on x86.',
        fade: 2,
      },
      {
        text: 'Select `m7g.large` and write the reason: steady load above the baseline, a lower price than `t3.large`, and no credit cliff. First mitigation today: switch to unlimited mode.',
        fade: 0,
      },
    ],
    result:
      'The load test passed because it ran on a full credit balance. A burstable type fits only when the 24-hour average stays below the baseline, and this load does not.',
  },
  failureModes: [
    {
      title: 'Credit exhaustion',
      symptom: 'Latency rises at the same hour every day, with no traffic change at that hour.',
      signals:
        '`CPUCreditBalance` falls in a straight line to zero. Then `CPUUtilization` is flat at the baseline, and p99 rises. `top` shows high `%st`.',
      fix: 'Switch to unlimited mode as the first mitigation. Move steady load to a non-burstable family.',
    },
    {
      title: 'Surplus credit charges',
      symptom: 'The EC2 bill is higher than the instance-hours explain.',
      signals: '`CPUSurplusCreditsCharged` is above zero every day. A "CPU Credits" line appears on the bill.',
      fix: 'Move steady loads to an `m` or `c` family. Keep `t` types for load with a low daily average.',
    },
    {
      title: 'The full spot fleet stops at once',
      symptom: 'All workers stop within minutes, and long jobs restart from the beginning hours later.',
      signals:
        '`GroupInServiceInstances` falls from 12 to 0 in 2 minutes. The activity history shows Spot interruptions in one instance type and one zone. Jobs come back only after the 4-hour visibility timeout.',
      fix: 'Many instance types and zones, an On-Demand base, a notice handler, and checkpoints to S3.',
    },
  ],
  drill: {
    id: '20.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the `video-transcode` worker group and the worker loop. Jobs take up to 3 hours. Mark each defect that loses work or stops the whole fleet at once. Some suspicious lines are correct.',
    artifact: {
      title: 'infra/transcode.tf and worker/transcode.ts (agent output)',
      language: 'text',
      lines: [
        '# infra/transcode.tf',
        'resource "aws_autoscaling_group" "transcode" {',
        '  name                = "video-transcode"',
        '  min_size            = 0',
        '  max_size            = 12',
        '  vpc_zone_identifier = [aws_subnet.private_a.id]',
        '  capacity_rebalance  = true',
        '',
        '  mixed_instances_policy {',
        '    instances_distribution {',
        '      on_demand_base_capacity                  = 0',
        '      on_demand_percentage_above_base_capacity = 0',
        '      spot_allocation_strategy                 = "price-capacity-optimized"',
        '    }',
        '    launch_template {',
        '      launch_template_specification {',
        '        launch_template_id = aws_launch_template.transcode.id',
        '        version            = "$Latest"',
        '      }',
        '      override {',
        '        instance_type = "c6id.2xlarge"',
        '      }',
        '    }',
        '  }',
        '}',
        '',
        '// worker/transcode.ts',
        'export async function pollOnce(): Promise<void> {',
        '  const { Messages } = await sqs.send(new ReceiveMessageCommand({',
        '    QueueUrl, MaxNumberOfMessages: 1, WaitTimeSeconds: 20, VisibilityTimeout: 14400,',
        '  }));',
        '  for (const msg of Messages ?? []) {',
        '    // delete first, so that a slow job is never transcoded twice',
        '    await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: msg.ReceiptHandle! }));',
        '    const job = JSON.parse(msg.Body!);',
        '    const out = `/mnt/nvme/${job.id}.mp4`;',
        '    await transcode(job.sourceKey, out, {',
        '      onProgress: (p) => writeFileSync(`/mnt/nvme/${job.id}.progress`, String(p)),',
        '    });',
        "    await s3.send(new PutObjectCommand({ Bucket: 'videos-out', Key: `${job.id}.mp4`, Body: createReadStream(out) }));",
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [6, 11, 12, 21],
        title: 'The whole fleet is in one capacity pool',
        why: 'One subnet and one instance type make one capacity pool, with no On-Demand base. One capacity event in that pool interrupts all 12 workers in the same 2 minutes.',
        fix: 'Add subnets in all zones and 6 or more similar types as overrides (`c6id`, `c7i`, `c6a`, `m6id` sizes with the same vCPU count). Keep a small On-Demand base if a deadline matters.',
      },
      {
        lines: [33, 34],
        title: 'The message is deleted before the work',
        why: 'An interruption after the delete loses the job: no message returns to the queue, and no log line shows the loss.',
        fix: 'Delete the message after the upload succeeds. Make the job idempotent by `job.id`, and on the notice set the message visibility to 0.',
      },
      {
        lines: [36, 38],
        title: 'Progress lives only on the instance store',
        why: 'The output and the progress file are on `/mnt/nvme`, which a stop or terminate erases. An interruption at hour 3 loses 3 hours of work.',
        fix: 'Save checkpoints, such as finished segments and a progress record, to S3 every few minutes. On restart, resume from the last checkpoint.',
      },
    ],
    decoys: [
      {
        lines: [13, 7],
        why: '`price-capacity-optimized` with `capacity_rebalance = true` is correct. With many types and zones, it picks deep pools and starts replacements when a rebalance recommendation arrives. These lines do not cause the loss.',
      },
      {
        lines: [4],
        why: '`min_size = 0` is correct for a batch fleet. The group scales on the queue backlog and costs nothing when no jobs wait.',
      },
    ],
    explanation:
      'The three defects multiply. One pool makes all workers stop together, the early delete drops every running job, and the instance store erases the progress. Fix all three, and an interruption costs minutes, not hours.',
  },
  retrieval: [
    {
      id: '20.5.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd20-instance-name',
      prompt: 'Match each part of the type name `r7gd.2xlarge` to its meaning.',
      pairs: [
        { id: 'a', left: '`r`', right: 'Memory-optimized family, about 8 GiB per vCPU' },
        { id: 'b', left: '`7`', right: 'Generation' },
        { id: 'c', left: '`g`', right: 'Graviton CPU, needs an arm64 image' },
        { id: 'd', left: '`d`', right: 'Local NVMe instance store' },
        { id: 'e', left: '`2xlarge`', right: 'Size: 8 vCPU' },
      ],
      explanation:
        'Read the name before you approve it. Here the `g` means the image must be arm64, and the `d` means a fast local disk that a stop erases.',
    },
    {
      id: '20.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A `t3.medium` has 2 vCPU, a 20% baseline per vCPU, and a full balance of 576 credits. In standard mode it starts a steady load of 50% CPU. After how many hours does it fall to its baseline?',
      unit: 'hours',
      answer: 16,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'Earn rate: 2 × 0.20 × 60 = 24 credits per hour.',
        'Spend rate: 2 × 0.50 × 60 = 60 credits per hour.',
        'Net: −36 per hour. 576 ÷ 36 = 16 hours.',
      ],
      explanation:
        'A full balance hides a steady overload for most of a day. A short load test passes, and production falls to the baseline in the late afternoon.',
    },
    {
      id: '20.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'd'],
      justify: true,
      prompt:
        'A Node.js API runs at a steady 55% CPU, 24 hours a day, on 2-vCPU instances. The image builds for both arm64 and x86. The service must not lose capacity at random times. Which type and purchase option do you select?',
      options: [
        {
          id: 'a',
          text: '`m7g.large` On-Demand, with Savings Plans as a later cost step.',
          correct: true,
          why: 'The load is steady and above any burstable baseline. Graviton is the lowest hourly price per core here, and On-Demand cannot be taken back.',
        },
        {
          id: 'b',
          text: '`t3.large` in unlimited mode.',
          correct: false,
          why: 'It works, but it pays $0.0832 per hour plus surplus credits, more than `m7g.large` at $0.0816 per hour.',
        },
        {
          id: 'c',
          text: '`m7i.large` on Spot only.',
          correct: false,
          why: 'Spot can take back all instances of a pool at once. The requirement says the service must not lose capacity at random times.',
        },
        {
          id: 'd',
          text: '`t3.large` in standard mode.',
          correct: false,
          why: 'The 24-hour average of 55% is above the 30% baseline, so the credits run out every day and the CPU is capped.',
        },
      ],
      explanation:
        'Steady load wants a non-burstable family. Select the architecture by price per core when the image supports it, and the purchase option by how much interruption the service tolerates.',
    },
    {
      id: '20.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'e'],
      prompt:
        'A spot worker deletes each SQS message only after its job finishes. The queue visibility timeout is 4 hours. The worker has no notice handler. EC2 interrupts the worker 1 hour into a job. What happens to that job?',
      options: [
        {
          id: 'a',
          text: 'The message becomes visible again about 3 hours later, and another worker starts the job from the beginning.',
          correct: true,
          why: 'The message stays in flight until its visibility timeout ends. With no notice handler, nobody sets the visibility to 0, and with no checkpoint the job restarts at zero.',
        },
        {
          id: 'b',
          text: 'The job is lost.',
          correct: false,
          why: 'The worker did not delete the message, so the queue still owns it. The job is late, not lost.',
        },
        {
          id: 'c',
          text: 'Another worker takes the message at once.',
          correct: false,
          why: 'The message is invisible until the 4-hour timeout ends, unless a handler sets its visibility to 0.',
        },
        {
          id: 'd',
          text: 'SQS moves the message to the DLQ.',
          correct: false,
          why: 'One failed receive increases the receive count by 1. It moves to the DLQ only at `maxReceiveCount`.',
        },
      ],
      explanation:
        'Acknowledge after work prevents the loss. A notice handler and checkpoints prevent the delay and the repeated work.',
    },
    {
      id: '20.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Which statement about AWS T3 instances is correct?',
      options: [
        {
          id: 'a',
          text: 'They default to unlimited mode, so they can burst past zero credits and charge for surplus credits.',
          correct: true,
          why: 'T3, T3a, and T4g launch in unlimited mode unless you set `cpu_credits = "standard"`.',
        },
        {
          id: 'b',
          text: 'They default to standard mode, so they never cost more than the hourly price.',
          correct: false,
          why: 'Standard mode is the default for the older T2 family, not for T3.',
        },
        {
          id: 'c',
          text: 'Their credits never expire, so a week of idle time gives a week of burst.',
          correct: false,
          why: 'The balance holds at most 24 hours of earnings. Extra earnings are lost.',
        },
        {
          id: 'd',
          text: 'One CPU credit is one vCPU at 100% for one hour.',
          correct: false,
          why: 'One credit is one vCPU at 100% for one minute.',
        },
      ],
      explanation: 'An agent that sets standard mode "to stop surprise charges" trades a bill line for a latency cliff. Ask for the credit math.',
    },
  ],
  checklist: [
    'A burstable type serves only load whose 24-hour average stays below the baseline.',
    'For a T instance in standard mode, the design states the hours until the credits run out at peak load.',
    'The architecture of the image matches the instance family, for example arm64 for Graviton.',
    'A spot group uses many instance types and all zones, with an On-Demand base for latency-sensitive capacity.',
    'Each spot worker handles the 2-minute notice, acknowledges after work, and saves checkpoints to durable storage.',
  ],
  glossary: [
    'instance-family',
    'graviton',
    'burstable-instance',
    'baseline-utilization',
    'cpu-credit',
    'credit-standard-mode',
    'credit-unlimited-mode',
    'surplus-credit',
    'spot-instance',
    'spot-interruption-notice',
    'rebalance-recommendation',
    'capacity-pool',
    'price-capacity-optimized',
    'mixed-instances-policy',
    'on-demand-base-capacity',
  ],
};
