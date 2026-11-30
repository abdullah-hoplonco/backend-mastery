import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'peak-hour-share',
    term: 'Peak-hour share',
    definition:
      'The fraction of the daily volume that arrives in the busiest hour, such as 15%. Peak-hour average rate = daily volume × share ÷ 3,600.',
  },
  {
    id: 'burst-factor',
    term: 'Burst factor',
    definition:
      'The ratio of the highest short-window rate inside the peak hour to the peak-hour average. A campaign that sends at 3x the hour average for 10 minutes has a burst factor of 3.',
  },
  {
    id: 'per-unit-provider-fee',
    term: 'Per-unit provider fee',
    definition:
      'A price per message, per call, or per item that a provider charges, such as a price per SMS part or per 1,000 emails. It grows with volume, not with servers.',
  },
  {
    id: 'dominant-bill-line',
    term: 'Dominant bill line',
    definition:
      'The cost line that makes up most of a monthly estimate. Check it first and attach a budget alarm to it, because an error there changes the total most.',
  },
  {
    id: 'origination-number',
    term: 'Origination number',
    definition:
      'The phone number or code that an SMS comes from, such as a toll-free number, a 10DLC number, or a short code. Its type sets the throughput and the registration rules.',
    aws: 'AWS End User Messaging SMS (origination identities)',
    gcp: 'No first-party general SMS service',
    azure: 'Azure Communication Services SMS',
  },
  {
    id: 'sms-mps',
    term: 'Messages per second (MPS)',
    definition:
      'The SMS throughput limit of one origination number. Messages above the limit wait in a queue or the provider rejects them.',
  },
  {
    id: 'toll-free-number',
    term: 'Toll-free number (SMS)',
    definition:
      'A US or Canada number with an 8XX prefix that can send SMS after verification. On AWS it gives 3 MPS by default.',
  },
  {
    id: 'short-code',
    term: 'Short code',
    definition:
      'A 5- or 6-digit SMS number for high volume. It needs carrier approval that takes weeks. On AWS a US short code gives 100 MPS by default.',
  },
  {
    id: 'ten-dlc',
    term: '10DLC',
    definition:
      'A 10-digit long code registered for business SMS in the US. The brand and campaign registration set its throughput.',
  },
  {
    id: 'snowshoeing',
    term: 'Snowshoeing',
    definition:
      'Spreading one SMS campaign over many numbers to get past the per-number limit or the spam filters. Carriers prohibit it and block the numbers.',
  },
  {
    id: 'transactional-traffic',
    term: 'Transactional traffic',
    definition:
      'Messages that one user action starts and that the user waits for, such as a one-time passcode or a password reset. They need low latency and priority.',
  },
  {
    id: 'campaign-traffic',
    term: 'Campaign traffic',
    definition:
      'Bulk messages that a tenant sends to many recipients at one time, such as a promotion. They arrive in bursts and can wait minutes.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd36-sms-backlog',
    title: 'SMS backlog: arrivals above the drain rate',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'camp', kind: 'client', label: 'Campaign SMS', sub: 'burst 10/s', col: 0, row: 0 },
      { id: 'otp', kind: 'client', label: 'OTP SMS', sub: 'login codes', col: 0, row: 1 },
      { id: 'q', kind: 'queue', label: 'sms-queue', sub: 'one shared queue', col: 1, row: 0 },
      { id: 'snd', kind: 'process', label: 'SMS sender', sub: '3 MPS', col: 2, row: 0 },
      { id: 'car', kind: 'external', label: 'Carrier', sub: 'toll-free number', col: 3, row: 0 },
      { id: 'exp', kind: 'note', label: 'OTP expired', sub: 'after 5 min', col: 3, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'camp', to: 'q', kind: 'async', label: 'campaign' },
      { id: 'b2', from: 'otp', to: 'q', kind: 'async', label: 'OTP' },
      { id: 'b3', from: 'q', to: 'snd', kind: 'async', label: 'drain 3/s' },
      { id: 'b4', from: 'snd', to: 'car', kind: 'sync', label: 'send' },
      { id: 'b5', from: 'car', to: 'exp', kind: 'link', label: 'too late' },
    ],
    steps: [
      {
        caption: 'A campaign starts. SMS arrive at 10 per second into the one queue that OTP messages also use.',
        active: ['camp', 'q', 'b1'],
        packet: 'b1',
      },
      {
        caption: 'One toll-free number drains 3 per second. The backlog grows by 10 − 3 = 7 messages each second.',
        active: ['q', 'snd', 'car', 'b3', 'b4'],
        packet: 'b3',
      },
      {
        caption: 'After about 130 s the backlog is 900. A new OTP waits 900 ÷ 3 = 300 s behind it and expires before it arrives.',
        active: ['otp', 'b2', 'exp', 'b5'],
        failed: ['exp'],
        packet: 'b2',
      },
      {
        caption: 'The fix separates the OTP queue with priority, adds origination throughput, and caps campaign sends below the number limit.',
        active: ['otp', 'snd', 'car'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '36.3',
  title: 'Decide: notification service',
  minutes: 24,
  objectives: [
    'Estimate peak QPS and monthly cost within 2x of the model answer, and write an approve, reject, or change decision.',
    'Find the bill line that dominates and the provider throughput limit that the peak exceeds.',
    'Predict the SMS backlog and the wait time when arrivals exceed the provider throughput.',
  ],
  pretest: [
    {
      id: '36.3.p1',
      type: 'choice',
      exercise: 'predict',
      prompt: 'A capacity plan for 4 million sends per day says "peak 46 sends/s". What does 46 sends/s measure?',
      options: [
        {
          id: 'a',
          text: 'The daily average: 4,000,000 ÷ 86,400 s.',
          correct: true,
          why: 'The number is the total divided by the seconds in a day. It ignores the busy hour and the bursts inside it.',
        },
        {
          id: 'b',
          text: 'The peak-hour rate.',
          correct: false,
          why: 'A peak-hour rate needs the share of traffic in the busiest hour. A day with 15% in one hour has a peak-hour rate near 167/s.',
        },
        {
          id: 'c',
          text: 'The burst rate of a campaign.',
          correct: false,
          why: 'A burst is above the peak-hour average. Campaigns can send at several times the hour average for minutes.',
        },
        {
          id: 'd',
          text: 'The p99 send rate.',
          correct: false,
          why: 'A p99 of a rate needs a distribution of short-window rates. A plain division has no distribution.',
        },
      ],
      explanation:
        'Divide the daily total by 86,400 and you get the average. Size for the peak hour and its bursts, because limits apply per second.',
    },
    {
      id: '36.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service sends 84 million emails and 2.4 million SMS per month on six small EC2 workers. Which line do you expect to dominate the bill?',
      options: [
        {
          id: 'a',
          text: 'The per-message provider fees for SMS and email.',
          correct: true,
          why: 'At about $0.0083 per SMS and $0.10 per 1,000 emails, the fees are near $28,000 per month. Six small workers cost a few hundred dollars.',
        },
        {
          id: 'b',
          text: 'The EC2 workers.',
          correct: false,
          why: 'Six small instances cost hundreds of dollars per month. Per-message fees grow with volume and are much larger here.',
        },
        {
          id: 'c',
          text: 'The SQS requests.',
          correct: false,
          why: 'SQS costs $0.40 per million requests. With batches of 10, the monthly SQS line is about $15.',
        },
        {
          id: 'd',
          text: 'The CloudWatch logs.',
          correct: false,
          why: 'Logs can be large in chatty services, but at about 120 GB per month they cost about $60.',
        },
      ],
      explanation:
        'In messaging systems, the per-unit provider fees usually dominate. List them first, before compute.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The agent adds a "Capacity and cost" section to the `notify` proposal. It says: "Peak 46 sends/s. Monthly cost about $650 (6 workers, SQS, logs)." The review findings from 36.2 are known and are not part of this session.',
    },
    {
      kind: 'p',
      text: 'Inputs from product: 4 million sends per day. Mix: email 70%, push 20%, webhook 8%, SMS 2%. The peak hour holds 15% of the daily volume. For 10 minutes in that hour, campaigns send at 3x the hour average.',
    },
    {
      kind: 'p',
      text: 'One-time passcode (OTP) SMS and campaign SMS share one queue and one toll-free number. You must give the estimate, find the dominant bill line, and write the decision.',
    },
  ],
  segments: [
    {
      id: '36.3.s1',
      heading: 'Peak from the daily total',
      blocks: [
        {
          kind: 'p',
          text: 'The daily average hides the campaign peak. Build the peak from two inputs: the {{term:peak-hour-share}} and the {{term:burst-factor}}. This is the {{term:peak-factor}} method of lesson 05.8, with the burst made visible.',
        },
        {
          kind: 'table',
          head: ['Rate', 'Formula', 'Value'],
          rows: [
            ['Daily average', '4,000,000 ÷ 86,400', '46/s'],
            ['Peak-hour average', '4,000,000 × 0.15 ÷ 3,600', '167/s'],
            ['Campaign burst', '167 × 3', '500/s'],
            ['Email at burst (70%)', '500 × 0.70', '350/s'],
            ['SMS at burst (2%)', '500 × 0.02', '10/s'],
          ],
        },
        {
          kind: 'ask',
          question: 'The workers handle 2,500 sends/s, which is far above 500/s. Why does the peak still matter?',
          answer:
            'Provider limits apply per channel and per second. The workers can go faster than SES or one SMS number allow. At 350 emails/s or 10 SMS/s, the provider limit is the bottleneck, not the workers.',
        },
      ],
    },
    {
      id: '36.3.s2',
      heading: 'Bill lines: per-unit provider fees first',
      blocks: [
        {
          kind: 'p',
          text: 'List each line with its unit, units per month, and a given price. In messaging, the {{term:per-unit-provider-fee|per-unit provider fees}} often dominate compute and queues. Find the {{term:dominant-bill-line}} and attach a budget alarm to it.',
        },
        {
          kind: 'table',
          head: ['Line', 'Unit', 'Units per month', 'Price (given)', 'Monthly'],
          rows: [
            ['SMS', 'message part', '2.4 million', '$0.0083', '$19,920'],
            ['Email (SES)', '1,000 emails', '84,000', '$0.10', '$8,400'],
            ['Agent lines: EC2, EBS, ALB, NAT, logs, SQS', 'mixed', '—', 'from the note', 'about $650'],
            ['Push (SNS mobile)', '1 million publishes', '24', '$0.50', '$12'],
            ['Total', '', '', '', 'about $29,000'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Prices here are AWS `us-east-1` list prices given as inputs. Check the current price pages. SMS adds carrier fees per message, so the real SMS line is higher. The estimate ignores the free tier.',
        },
      ],
    },
    {
      id: '36.3.s3',
      heading: 'Throughput limits per channel',
      blocks: [
        {
          kind: 'p',
          text: 'Each channel has its own drain rate. SES has a sending rate per account. SMS has a {{term:sms-mps|messages-per-second}} limit per {{term:origination-number}}. On AWS, a {{term:toll-free-number}} gives 3 MPS and a {{term:short-code}} gives 100 MPS by default.',
        },
        {
          kind: 'p',
          text: 'When arrivals exceed the drain rate, the backlog grows by the difference each second, as lesson 12.8 teaches. The wait for a new message is the backlog divided by the drain rate.',
        },
        { kind: 'diagram', diagramId: 'd36-sms-backlog', caption: 'Step through the shared queue. Campaign SMS push the OTP messages past their expiry.' },
        {
          kind: 'ask',
          question: 'Why not send the campaign over 50 toll-free numbers to get 150 MPS?',
          answer:
            'Carriers call this {{term:snowshoeing}} and block the numbers. Use a sender type that is approved for the volume: a short code, or registered {{term:ten-dlc}} throughput. Keep a campaign rate limit below the approved rate.',
        },
      ],
    },
    {
      id: '36.3.s4',
      heading: 'The decision with conditions',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:decision-note}} says approve, reject, or change. A change decision lists each condition with a number and an owner. Without a number, nobody can check the condition at re-review.',
        },
        {
          kind: 'table',
          head: ['Condition', 'Number', 'Owner'],
          rows: [
            ['Separate OTP queue with priority, apart from {{term:campaign-traffic}}', 'OTP wait p99 < 10 s', 'notify lead'],
            ['SMS origination throughput', '≥ 10 MPS (short code or 10DLC)', 'messaging admin'],
            ['SES sending rate', '≥ 700/s (2x the email peak)', 'platform on-call'],
            ['Recipient cap and per-tenant send budget', '≤ 1,000 per request; daily budget', 'API owner'],
            ['Budget alarm on the SMS line', 'alarm at 80% of $20,000', 'finance partner'],
          ],
        },
        {
          kind: 'p',
          text: 'Treat {{term:transactional-traffic}}, such as OTP and password resets, as a separate class. Users wait for it, and it expires. Campaigns can wait minutes.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decide on an OTP-only SMS service',
    problem: [
      {
        kind: 'p',
        text: 'An agent proposes an OTP-only SMS service. Inputs: 300,000 OTP messages per day, 12% in the peak hour, burst factor 2, price $0.0083 per message (given), one toll-free number. Estimate and decide.',
      },
    ],
    steps: [
      {
        text: 'Peak-hour average: 300,000 × 0.12 = 36,000 messages in the hour. 36,000 ÷ 3,600 = 10 messages per second.',
        fade: 0,
      },
      {
        text: 'Burst: 10 × 2 = 20 messages per second.',
        fade: 1,
      },
      {
        text: 'Throughput: one toll-free number gives 3 MPS, so the backlog grows by 17 per second at burst. Do not spread over many numbers. Select a short code or registered 10DLC throughput.',
        fade: 0,
      },
      {
        text: 'Monthly cost: 300,000 × 30 = 9,000,000 messages. 9,000,000 × $0.0083 = $74,700 per month, plus carrier fees.',
        fade: 1,
      },
      {
        text: 'Abuse: an attacker can trigger OTPs to premium numbers. Add an {{term:otp-attempt-limit}} per account and phone number, and a {{term:send-budget}} per day, as lesson 26.4 teaches.',
        fade: 0,
      },
      {
        text: 'Decision: change. Conditions: origination throughput ≥ 20 MPS before launch, an attempt limit and a daily send budget, and a budget alarm on the SMS line.',
        fade: 2,
      },
    ],
    result:
      'Peak 20 messages/s against 3 MPS, and about $74,700 per month. The decision is change, with throughput and abuse conditions that each have a number.',
  },
  failureModes: [
    {
      title: 'Peak taken from the daily average',
      symptom: 'At the first campaign, sends fall behind for many minutes, although the workers are idle.',
      signals:
        'The plan says 46/s. At 09:00 the campaign sends 500/s. `ApproximateAgeOfOldestMessage` reaches 14 minutes. Worker CPU stays at 15%, and SES returns `Throttling: Maximum sending rate exceeded`.',
      fix: 'Build the peak from the peak-hour share and the burst factor, from real traffic. Check each provider limit against the channel peak.',
    },
    {
      title: 'Provider fees missing from the estimate',
      symptom: 'The first monthly bill is about 45 times the estimate.',
      signals:
        'The estimate says $650. The first bill is about $29,000. Cost Explorer shows most of it under the SMS and SES services, not EC2.',
      fix: 'List each per-unit provider fee before compute. Attach a budget alarm to the dominant line.',
    },
    {
      title: 'Throughput limit exceeded',
      symptom: 'Users cannot log in during campaigns, because OTP codes arrive after they expire.',
      signals:
        'SMS arrivals are 10/s against 3/s, so the backlog grows 7/s. After about 130 s the backlog is 900, and new OTPs wait 5 minutes. Login failures with "code expired" rise in step with the campaign.',
      fix: 'Use a separate OTP queue with priority and enough origination throughput. Rate-limit campaigns below the number throughput.',
    },
  ],
  drill: {
    id: '36.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'd'],
    prompt: 'Review the "Capacity and cost" section that the agent added to the `notify` proposal. Mark the lines that make the estimate or the capacity check wrong.',
    artifact: {
      title: 'docs/design.md — Capacity and cost (agent draft)',
      language: 'markdown',
      lines: [
        '## Capacity and cost',
        '',
        '### Inputs',
        '- Volume: 4,000,000 sends per day (product forecast for month 6).',
        '- Mix: email 70%, push 20%, webhook 8%, SMS 2%.',
        '- Mean send time in the dispatcher: 120 ms (load test, all channels).',
        '',
        '### Peak load',
        '- 4,000,000 / 86,400 s = 46 sends/s. We size for a peak of 46 sends/s.',
        '- One c7g.large worker runs 50 concurrent sends: 50 / 0.12 s = 416 sends/s.',
        '- 6 workers give about 2,500 sends/s, which is 54x the peak.',
        '',
        '### Queues',
        '- One SQS standard queue (send-queue) for all channels, plus send-dlq.',
        '- OTP SMS and campaign SMS use the same queue and the same toll-free number.',
        '',
        '### Monthly cost (us-east-1, 30 days, list prices)',
        '| Line | Unit | Units/month | Price | Cost |',
        '|---|---|---|---|---|',
        '| Dispatcher EC2 | c7g.large-hour | 4,320 | $0.0725 | $313 |',
        '| EBS gp3 | GB-month | 120 | $0.08 | $10 |',
        '| ALB | hours + LCU | 720 | $0.0225 + LCU | $95 |',
        '| NAT gateways (2) | hours + GB | 1,440 + 2,000 | $0.045 | $155 |',
        '| CloudWatch Logs | GB ingested | 120 | $0.50 | $60 |',
        '| SQS | 1M requests | 36 | $0.40 | $15 |',
        '| **Total** | | | | **$648** |',
        '',
        'SQS: 120M messages x 3 calls (send, receive, delete) = 360M calls; batches of 10 = 36M requests.',
        '',
        '### Quotas',
        '| Quota | Current | Needed | Status |',
        '|---|---|---|---|',
        '| EC2 on-demand standard vCPUs | 640 | 12 | OK |',
        '| SQS in-flight messages (standard queue) | 120,000 | 500 | OK |',
        '',
        '### Conclusion',
        'Large headroom at peak. Monthly cost is about $650. Approve as is.',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'Peak taken from the daily average',
        why: 'The line divides the daily total by 86,400. It has no peak-hour share and no burst factor. The real burst is 4,000,000 × 0.15 ÷ 3,600 × 3 = 500 sends/s, about 11x the number used.',
        fix: 'Peak = daily volume × peak-hour share ÷ 3,600 × burst factor, from real traffic data. Use the peak per channel for each provider check.',
      },
      {
        lines: [26, 37],
        title: 'No SES or SMS per-message fees in the cost table',
        why: 'The table lists infrastructure only. SMS at 2.4 million × $0.0083 is about $19,900, and email at 84 million × $0.10 per 1,000 is $8,400. The real total is about $29,000, so the dominant lines are missing.',
        fix: 'Add a line for each per-unit provider fee: SMS parts, SES emails, and SNS publishes. Mark the dominant line and add a budget alarm on it.',
      },
      {
        lines: [15, 31, 33, 34],
        title: 'No provider throughput check, and OTP shares a queue with campaigns',
        why: 'The quota table checks EC2 and SQS but not the SES sending rate or SMS MPS. The SMS burst is 10/s against 3 MPS on one toll-free number. OTP waits behind campaign SMS and expires.',
        fix: 'Add the SES sending rate (≥ 2x the 350/s email peak) and the SMS MPS per channel to the quota table. Give OTP its own queue with priority and enough origination throughput.',
      },
    ],
    decoys: [
      {
        lines: [25, 28],
        why: 'The SQS line is correct. 120 million messages × 3 calls is 360 million calls. In batches of 10 that is 36 million requests, and at $0.40 per million the cost is about $15.',
      },
    ],
    explanation:
      'The worker math is right, and so is the SQS line. The note is wrong about the peak, the bill, and the limits that matter: provider fees and provider throughput. Decision: change.',
  },
  retrieval: [
    {
      id: '36.3.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A notification service sends 4 million messages per day. The peak hour holds 15% of the daily volume. For 10 minutes in that hour, campaigns send at 3x the hour average. Estimate the peak send rate in messages per second.',
      unit: 'messages/s',
      answer: 500,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Peak-hour volume: 4,000,000 × 0.15 = 600,000 messages.',
        'Peak-hour average: 600,000 ÷ 3,600 ≈ 167 messages/s.',
        'Burst: 167 × 3 ≈ 500 messages/s.',
        'Check against the 03.8 card: the daily average is 46/s, so the peak is about 11x the average.',
      ],
      explanation:
        'Size for the burst inside the peak hour. Provider limits apply per second, so the daily average hides the overload.',
    },
    {
      id: '36.3.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Monthly volume (30 days): 84 million emails at $0.10 per 1,000 and 2.4 million SMS at $0.0083 each. Add 24 million push publishes at $0.50 per million and $650 of infrastructure. Prices are given; check the current price pages. Estimate the monthly total in US dollars.',
      unit: 'USD',
      answer: 29000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Email: 84,000,000 ÷ 1,000 × $0.10 = $8,400.',
        'SMS: 2,400,000 × $0.0083 ≈ $19,920.',
        'Push: 24 × $0.50 = $12.',
        'Total: 8,400 + 19,920 + 12 + 650 ≈ $29,000. SMS is the dominant line.',
      ],
      explanation:
        'Per-unit provider fees make up about 98% of this bill. An estimate without them is wrong by a factor of about 45.',
    },
    {
      id: '36.3.r3',
      type: 'numeric',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'SMS arrive at 10 per second for 10 minutes into one queue. One toll-free number drains 3 per second. The queue was empty at the start. How many minutes does an OTP that arrives at the end of the burst wait before it is sent?',
      unit: 'minutes',
      answer: 23,
      tolerance: { kind: 'abs', value: 3 },
      steps: [
        'Backlog growth: 10 − 3 = 7 messages per second.',
        'Backlog after 600 s: 7 × 600 = 4,200 messages.',
        'Wait for a new message: 4,200 ÷ 3 = 1,400 s ≈ 23 minutes.',
      ],
      explanation:
        'When arrivals exceed the drain rate, the wait grows every second of the burst. An OTP with a 5-minute expiry is useless after about 130 s of this burst.',
    },
    {
      id: '36.3.r4',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'The `notify` estimate is $650 per month, and the real estimate is about $29,000. SMS peaks at 10/s on one 3 MPS number, and OTP shares the queue with campaigns. Which decision do you write?',
      options: [
        {
          id: 'a',
          text: 'Change: separate OTP queue and ≥ 10 MPS SMS throughput, SES rate ≥ 700/s, a recipient cap and send budget, and an SMS budget alarm. Each condition has an owner.',
          correct: true,
          why: 'The design can work, but the limits and the cost controls are missing. Each condition has a number, so the re-review can check it.',
        },
        {
          id: 'b',
          text: 'Approve, and open a ticket to fix the estimate later.',
          correct: false,
          why: 'The OTP expiry breaks logins at the first campaign, and the bill is 45x the plan. A ticket does not stop either before launch.',
        },
        {
          id: 'c',
          text: 'Reject, because the cost is 45x the estimate.',
          correct: false,
          why: 'The cost comes from the product volume, not from a bad design. Product can accept $29,000 if it knows. Reject is for designs that cannot meet the need.',
        },
        {
          id: 'd',
          text: 'Change: rewrite the dispatcher in a faster language.',
          correct: false,
          why: 'The workers are not the bottleneck. They handle 2,500 sends/s. The limits are the provider throughput and the shared OTP queue.',
        },
      ],
      explanation:
        'A change decision fixes the gaps that block launch and gives each condition a number and an owner. The cost is a business input, so make it visible and add an alarm.',
    },
    {
      id: '36.3.r5',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c', 'b'],
      prompt:
        'Campaign SMS peak at 10/s, and one toll-free number gives 3 MPS. An agent proposes to buy 4 more toll-free numbers and send the campaign round-robin over all 5. What do you decide?',
      options: [
        {
          id: 'a',
          text: 'Reject the round-robin plan. Get approved throughput, such as a short code or registered 10DLC, and put OTP on its own queue.',
          correct: true,
          why: 'Spreading one campaign over many numbers is snowshoeing. Carriers filter or block the numbers, and OTP then fails too.',
        },
        {
          id: 'b',
          text: 'Approve it: 5 × 3 = 15 MPS is above the 10/s peak.',
          correct: false,
          why: 'The arithmetic is right, but carriers prohibit this pattern. Blocked numbers stop all SMS, including OTP.',
        },
        {
          id: 'c',
          text: 'Approve it, but add a sixth number for headroom.',
          correct: false,
          why: 'More numbers make the snowshoeing pattern stronger. The problem is the sender type, not the count.',
        },
        {
          id: 'd',
          text: 'Send campaign SMS through email instead.',
          correct: false,
          why: 'This changes the product, not the design. Tenants chose SMS for a reason. Decide on the throughput, not on the channel.',
        },
      ],
      explanation:
        'Throughput must come from a sender type that is approved for the volume. Keep transactional and campaign traffic apart.',
    },
    {
      id: '36.3.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'The SES account sending rate is 200 emails per second. During a 10-minute burst, email arrives at 350 per second. The dispatcher retries throttled sends at once. What happens?',
      options: [
        {
          id: 'a',
          text: 'SES rejects the excess with throttling errors. The backlog grows about 150/s, and the instant retries add more calls that SES also rejects.',
          correct: true,
          why: 'SES enforces the rate per second. Retries without backoff use the same limited rate, so they add load but no throughput.',
        },
        {
          id: 'b',
          text: 'SES queues the excess and sends it later at no extra cost.',
          correct: false,
          why: 'SES does not buffer over the sending rate. It rejects the call, and your service must keep the message.',
        },
        {
          id: 'c',
          text: 'SES raises the limit for the burst automatically.',
          correct: false,
          why: 'SES can raise quotas over time based on history, but not inside a burst. You request an increase before launch.',
        },
        {
          id: 'd',
          text: 'Emails are lost with no error.',
          correct: false,
          why: 'SES returns an error for each throttled call. The loss risk is in your code, if it drops the message after the errors.',
        },
      ],
      explanation:
        'Check each provider rate against the channel peak. Above the rate, the backlog grows by the difference, and retries need backoff.',
    },
  ],
  checklist: [
    'Is the peak built from the peak-hour share and a burst factor, not from the daily average?',
    'Does the cost table list each per-unit provider fee, and which line dominates?',
    'Is each channel provider throughput at least the peak rate of that channel?',
    'Do urgent messages (OTP) have their own queue and priority?',
    'Does a change decision give each condition a number and an owner?',
  ],
  glossary: [
    'peak-hour-share',
    'burst-factor',
    'per-unit-provider-fee',
    'dominant-bill-line',
    'origination-number',
    'sms-mps',
    'toll-free-number',
    'short-code',
    'ten-dlc',
    'snowshoeing',
    'transactional-traffic',
    'campaign-traffic',
  ],
};
