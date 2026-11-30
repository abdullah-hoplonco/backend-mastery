import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-udp-drop',
    title: 'Silent loss at a full UDP receive buffer',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'snd', kind: 'service', label: 'Metrics client', sub: 'send() returns OK', col: 0, row: 0 },
      { id: 'buf', kind: 'queue', label: 'Socket buffer', sub: '208 KB default', col: 1, row: 0 },
      { id: 'app', kind: 'process', label: 'Collector', sub: 'one reader thread', col: 2, row: 0 },
      { id: 'drop', kind: 'note', label: 'Dropped', sub: 'UdpRcvbufErrors', col: 1, row: 1 },
    ],
    edges: [
      { id: 'dg', from: 'snd', to: 'buf', kind: 'async', label: 'datagrams' },
      { id: 'rd', from: 'buf', to: 'app', kind: 'sync', label: 'recvmsg()' },
      { id: 'ov', from: 'buf', to: 'drop', kind: 'link', label: 'overflow' },
    ],
    groups: [{ id: 'gcol', label: 'collector host', col: 1, row: 0, w: 2, h: 2 }],
    steps: [
      {
        caption: 'The client sends datagrams. `send()` succeeds when the local kernel queues the datagram. Nothing confirms delivery.',
        active: ['snd', 'buf', 'dg'],
        packet: 'dg',
      },
      {
        caption: 'At peak, datagrams arrive faster than the collector reads them. The socket buffer fills.',
        active: ['buf', 'app', 'rd'],
      },
      {
        caption: 'The kernel drops each new datagram and increments `UdpRcvbufErrors`. The sender gets no error and no signal.',
        active: ['buf', 'drop', 'ov'],
        failed: ['drop'],
      },
      {
        caption: 'Fix the cause: a larger buffer, more reader sockets with `SO_REUSEPORT`, or client-side aggregation.',
        active: ['snd', 'buf', 'app', 'dg', 'rd'],
      },
    ],
  },
  {
    id: 'd03-udp-amplification',
    title: 'Reflection and amplification',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'att', kind: 'external', label: 'Attacker', sub: 'spoofs source IP', col: 0, row: 0 },
      { id: 'srv', kind: 'service', label: 'Open UDP server', sub: 'your service', col: 1, row: 0 },
      { id: 'vic', kind: 'service', label: 'Victim', sub: '203.0.113.7', col: 2, row: 1 },
    ],
    edges: [
      { id: 'req', from: 'att', to: 'srv', kind: 'async', label: '60 B request' },
      { id: 'rep', from: 'srv', to: 'vic', kind: 'async', label: 'large reply' },
    ],
    steps: [
      {
        caption: 'The attacker sends a small request. It writes the address of the victim in the source field. UDP has no handshake that checks this address.',
        active: ['att', 'srv', 'req'],
        packet: 'req',
      },
      {
        caption: 'Your server sends its reply to the source address. The reply is many times larger than the request.',
        active: ['srv', 'vic', 'rep'],
        packet: 'rep',
      },
      {
        caption: 'Thousands of open servers do the same. The victim gets a flood, and your server is part of the attack.',
        active: ['vic', 'rep'],
        failed: ['vic'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'udp',
    term: 'UDP',
    definition:
      'User Datagram Protocol. It sends independent datagrams with ports and a checksum. It has no handshake, no retransmission, no ordering and no congestion control.',
  },
  {
    id: 'datagram',
    term: 'Datagram',
    definition:
      'One self-contained UDP packet. The receiver gets the whole datagram or nothing. The boundaries between datagrams stay the same from sender to receiver.',
  },
  {
    id: 'ip-fragmentation',
    term: 'IP fragmentation',
    definition:
      'The split of an IP packet that is larger than the MTU into fragments. If one fragment is lost, the receiver drops the whole packet. Many firewalls drop fragments.',
  },
  {
    id: 'jitter',
    term: 'Jitter',
    definition:
      'The variation in delay between packets of one flow. Real-time audio and video use a jitter buffer that holds packets for a short time to play them at a steady rate.',
  },
  {
    id: 'amplification-attack',
    term: 'Amplification attack',
    definition:
      'A denial-of-service attack that sends small UDP requests with a forged source address to open servers. The servers send large replies to the victim.',
    aws: 'AWS Shield',
    gcp: 'Google Cloud Armor',
    azure: 'Azure DDoS Protection',
  },
];

export const lesson: Lesson = {
  id: '03.3',
  title: 'UDP and when to use it',
  minutes: 20,
  objectives: [
    'Select TCP or UDP for four workloads. Give the trade-off.',
    'Identify silent UDP loss from kernel counters.',
    'Find a UDP design that sends data that must not be lost, or datagrams that are too large.',
  ],
  pretest: [
    {
      id: '03.3.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A service sends a UDP datagram, and the network drops it. What happens next?',
      options: [
        {
          id: 'a',
          text: 'Nothing. The sender does not know, and the application must detect the loss if it cares.',
          correct: true,
          why: 'UDP has no acknowledgments and no retransmission. Any recovery is the job of the application.',
        },
        {
          id: 'b',
          text: 'The sender kernel retransmits it after a timeout.',
          correct: false,
          why: 'Retransmission is a TCP feature. Engineers who assume it for UDP lose data silently.',
        },
        {
          id: 'c',
          text: 'The `send()` call returns an error.',
          correct: false,
          why: '`send()` returns when the local kernel accepts the datagram. It does not wait for delivery.',
        },
      ],
      explanation:
        'UDP delivers a datagram once or not at all, and nobody reports the loss. Choose UDP only when the application can accept or repair loss.',
    },
    {
      id: '03.3.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'Which workload gains the most from UDP instead of TCP?',
      options: [
        {
          id: 'a',
          text: 'Live voice, where a packet that arrives 300 ms late is useless.',
          correct: true,
          why: 'TCP retransmits a lost packet and holds all later data until it arrives. For voice, a short gap is better than a long delay.',
        },
        {
          id: 'b',
          text: 'A file upload of 2 GB.',
          correct: false,
          why: 'Every byte must arrive in order. TCP gives this, and its congestion control uses the path well.',
        },
        {
          id: 'c',
          text: 'Order creation calls between two services.',
          correct: false,
          why: 'Lost order requests are lost money. You need reliable delivery and a clear error, which TCP gives.',
        },
      ],
      explanation: 'UDP fits data that loses its value when it is late. It does not fit data that must arrive complete.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The orders dashboard counts orders from StatsD counters. The counters travel over UDP to a collector on port 8125. On a sale day, the dashboard shows 12% fewer orders than the database.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'collector host: nstat -az | grep Udp',
        language: 'shell',
        lines: [
          'UdpInDatagrams                  918244311          0.0',
          'UdpNoPorts                      12                 0.0',
          'UdpInErrors                     110193447          0.0',
          'UdpRcvbufErrors                 110193447          0.0',
        ],
      },
    },
    {
      kind: 'p',
      text: 'No service logged an error. The collector socket buffer was full, and the kernel dropped the datagrams. The design accepted this loss without anyone saying so.',
    },
  ],
  segments: [
    {
      id: '03.3.s1',
      heading: 'What UDP gives, and what it does not',
      blocks: [
        {
          kind: 'p',
          text: '{{term:udp}} adds only ports and a checksum to IP. The header is 8 bytes. Each {{term:datagram}} is independent: there is no connection, no ordering and no retransmission. UDP also has no congestion control, so the application must limit its own send rate.',
        },
        {
          kind: 'table',
          head: ['Property', 'TCP', 'UDP'],
          rows: [
            ['Setup before data', '1 RTT handshake', 'None'],
            ['Lost data', 'Retransmitted', 'Lost, nobody is told'],
            ['Order', 'Kept', 'Not kept'],
            ['Message boundaries', 'None, a byte stream', 'Kept, one datagram'],
            ['Congestion control', 'In the kernel', 'The application must do it'],
            ['A lost packet delays later data', 'Yes', 'No'],
          ],
        },
        {
          kind: 'p',
          text: 'The last row is the main reason to use UDP. In TCP, one lost segment holds back all later bytes until the retransmission arrives. In UDP, later datagrams arrive on time.',
        },
      ],
    },
    {
      id: '03.3.s2',
      heading: 'Loss is silent',
      blocks: [
        {
          kind: 'p',
          text: 'The sender `send()` call succeeds when the local kernel accepts the datagram. If the receiver socket buffer is full, the receiving kernel drops the datagram. Only a kernel counter on the receiving host shows the loss.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-udp-drop',
          caption: 'Loss happens on the receiving host. The sender has no way to see it.',
        },
        {
          kind: 'list',
          items: [
            'Read `UdpRcvbufErrors` with `nstat`, or "receive buffer errors" in `netstat -su`.',
            'The Linux default receive buffer is 208 KB (`net.core.rmem_default`). The application can request more, up to `net.core.rmem_max`.',
            'The default `net.core.rmem_max` is also 208 KB. Increase it first, or a larger `SO_RCVBUF` request has no effect.',
            'Alert on the rate of the counter, not on its total value.',
          ],
        },
      ],
    },
    {
      id: '03.3.s3',
      heading: 'Datagram size and fragmentation',
      blocks: [
        {
          kind: 'p',
          text: 'A datagram larger than the path MTU is split by {{term:ip-fragmentation}}. If one fragment is lost, the whole datagram is lost. Many firewalls, NAT devices and cloud load balancers drop fragments, so large datagrams can fail on one path and work on another.',
        },
        {
          kind: 'table',
          head: ['Path', 'Max payload without fragments'],
          rows: [
            ['IPv4, MTU 1500', '1500 - 20 - 8 = 1472 bytes'],
            ['IPv6, MTU 1500', '1500 - 40 - 8 = 1452 bytes'],
            ['Internet, safe value', 'about 1200 bytes (QUIC minimum)'],
            ['DNS over UDP (EDNS)', '1232 bytes recommended'],
            ['IPv4 absolute maximum', '65,507 bytes, always fragmented on a 1500 MTU'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A test inside one VPC uses an MTU of 9001 and hides the problem. The same datagrams fail across a VPN or the internet, where the MTU is 1500 or less.',
        },
      ],
    },
    {
      id: '03.3.s4',
      heading: 'When UDP is the correct choice',
      blocks: [
        {
          kind: 'p',
          text: 'Use UDP when late data has no value. Also use it when a request fits in one datagram, or when the application builds its own reliability. Use TCP when every byte must arrive and the data must stay in order.',
        },
        {
          kind: 'table',
          head: ['Workload', 'Choice', 'Reason'],
          rows: [
            ['Voice and video calls', 'UDP (RTP)', 'A 20 ms frame is useless after about 150 ms'],
            ['DNS queries', 'UDP, TCP for large answers', 'One datagram each way, no handshake cost'],
            ['Metrics to a local agent', 'UDP, if loss is acceptable', 'Never blocks the request path'],
            ['HTTP/3', 'QUIC over UDP', 'QUIC does reliability per stream in user space'],
            ['Payments, orders, audit', 'TCP', 'Loss is not acceptable'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a voice call prefer a short gap to a delayed packet?',
          answer:
            'The listener hears audio in real time. The {{term:jitter}} buffer plays each frame at a fixed time. A frame that arrives after its play time is useless, and waiting for it would delay all later frames.',
        },
      ],
    },
    {
      id: '03.3.s5',
      heading: 'Risks of an open UDP service',
      blocks: [
        {
          kind: 'p',
          text: 'UDP has no handshake, so the server cannot verify the source address. An attacker can forge it. If your reply is larger than the request, your server becomes a tool in an {{term:amplification-attack}}.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-udp-amplification',
          caption: 'In 2018, open memcached servers on UDP port 11211 sent a 1.35 Tbit/s flood with an amplification factor of up to about 50,000.',
        },
        {
          kind: 'list',
          items: [
            'Never expose a UDP service to the internet unless it must be public.',
            'Keep replies no larger than requests, or require a token that proves the source address, as QUIC does.',
            'Expect NAT devices and firewalls to forget idle UDP flows. Linux conntrack forgets an unanswered UDP flow after 30 s by default.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Select a transport for four workloads',
    problem: [
      {
        kind: 'p',
        text: 'An agent proposes UDP for all four new workloads "for lower latency". Review each choice:',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Payment capture calls between two internal services.',
          'Voice for support calls, with 20 ms audio frames.',
          'Per-request latency metrics at 50,000 events per second to an agent on the same node.',
          'Service name lookups in the VPC.',
        ],
      },
    ],
    steps: [
      {
        text: 'Ask three questions for each workload: must every message arrive? Does late data still have value? Does one message fit in one datagram?',
        fade: 0,
      },
      {
        text: 'Payment capture: every request must arrive, and the caller needs a clear error. Select TCP. A lost capture is lost money.',
        fade: 0,
      },
      {
        text: 'Voice: late frames are useless, and TCP retransmission would delay later frames. Select UDP with a jitter buffer.',
        fade: 1,
      },
      {
        text: 'Metrics: a small loss is acceptable, and the node-local path rarely drops. Select UDP to the local agent. The agent aggregates and forwards over TCP. Monitor `UdpRcvbufErrors` on the node.',
        fade: 2,
      },
      {
        text: 'Name lookups: each query and answer fits in one datagram. Select UDP, and allow TCP on port 53 for large or truncated answers.',
        fade: 1,
      },
    ],
    result:
      'Accept UDP for voice, local metrics and DNS. Reject it for payment capture. Write the accepted loss for each UDP workload in the design note.',
  },
  failureModes: [
    {
      title: 'Receive buffer overflow',
      symptom: 'Counts in metrics or logs are lower than the real numbers at peak. No error appears anywhere.',
      signals:
        '`nstat` shows `UdpRcvbufErrors` that increase with traffic. The collector shows one CPU core at 100% on its reader thread.',
      fix: 'Increase `SO_RCVBUF` and `net.core.rmem_max`. Add reader sockets with `SO_REUSEPORT`. Aggregate on the client so that it sends fewer datagrams.',
    },
    {
      title: 'Large datagrams dropped as fragments',
      symptom: 'Lookups or messages fail only for large payloads, and only across some paths, for example across a VPN.',
      signals:
        'Resolver logs show timeouts only for records with large answers, such as many TXT records. `nstat` shows `IpReasmFails` on the receiver, or the receiver sees nothing at all.',
      fix: 'Keep datagrams below 1200 to 1472 bytes. For DNS, use an EDNS buffer size of 1232 and allow TCP on port 53.',
    },
    {
      title: 'Your UDP service used for amplification',
      symptom: 'Outbound traffic from one service increases by 100 times without a change in your own traffic. Egress cost increases.',
      signals:
        'Flow logs show many small inbound UDP packets from random addresses and large replies to a few addresses. The provider may send an abuse report.',
      fix: 'Remove the public exposure with security group rules. If the service must be public, rate-limit replies per source and keep replies small.',
    },
  ],
  drill: {
    id: '03.3.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent changed the audit emitter to UDP "so that it never blocks the request path". The collector is in a shared-services VPC, connected by a transit gateway. Mark the defects.',
    artifact: {
      title: 'src/audit/emitter.ts',
      language: 'ts',
      lines: [
        "import dgram from 'node:dgram';",
        "import { logger } from '../logger';",
        "import type { AuditEvent } from './types';",
        '',
        "const socket = dgram.createSocket('udp4');",
        "const HOST = process.env.AUDIT_COLLECTOR_HOST ?? 'audit-collector.internal';",
        'const PORT = Number(process.env.AUDIT_COLLECTOR_PORT ?? 5140);',
        'const MAX_BATCH_BYTES = 16384; // 16 KB batches = fewer syscalls',
        '',
        'let batch: string[] = [];',
        'let batchBytes = 0;',
        '',
        '// Compliance: every money movement must have an audit record.',
        'export function recordAudit(event: AuditEvent): void {',
        '  const line = JSON.stringify(event);',
        '  const size = Buffer.byteLength(line) + 1; // +1 for the newline',
        '  if (batchBytes + size > MAX_BATCH_BYTES) flush();',
        '  batch.push(line);',
        '  batchBytes += size;',
        '}',
        '',
        'function flush(): void {',
        '  if (batch.length === 0) return;',
        "  const payload = Buffer.from(batch.join('\\n'));",
        '  batch = [];',
        '  batchBytes = 0;',
        '  socket.send(payload, PORT, HOST, (err) => {',
        "    if (err) logger.warn({ err }, 'audit send failed');",
        '  });',
        '}',
        '',
        'setInterval(flush, 1000).unref();',
      ],
    },
    defects: [
      {
        lines: [5, 27],
        title: 'Records that must not be lost go over UDP without acknowledgment',
        why: 'Line 13 says every money movement needs an audit record. UDP gives no delivery signal. A full collector buffer or a lost packet removes records, and the callback reports only local send errors.',
        fix: 'Send audit records over TCP with an acknowledgment, for example to a durable queue. Buffer locally and retry with an event id, so that the collector can remove duplicates.',
      },
      {
        lines: [8],
        title: 'Datagrams of up to 16 KB are fragmented',
        why: 'The path through the transit gateway has an MTU of 8500 at most, and a VPN path 1500 or less. A 16 KB datagram becomes several fragments. One lost fragment removes the whole batch, and some devices drop all fragments.',
        fix: 'Keep each datagram below 1472 bytes, or use a stream transport for batches.',
      },
      {
        lines: [32],
        title: 'The batch in memory is lost at shutdown or crash',
        why: 'Up to 1 s of audit records waits in process memory. The timer does not keep the process alive, and no code flushes on SIGTERM. Every deploy, scale-in or crash removes the last batch, with no log line.',
        fix: 'Write records to a durable local buffer or a queue before the call returns. Flush and wait for acknowledgment in the SIGTERM handler.',
      },
    ],
    decoys: [
      {
        lines: [17],
        why: 'The function counts bytes, not characters, and flushes before a line would make the batch too large. The logic is correct.',
      },
      {
        lines: [25, 26],
        why: 'Line 24 already copied the batch into a new Buffer. To clear the batch before the send completes is safe, and new events start a new batch.',
      },
    ],
    explanation:
      '"It never blocks" is true for UDP, but the price is silent loss. For audit, payment or order data, that price is not acceptable. For any UDP design, check the datagram size against the smallest MTU on the path. Also check what happens to records in memory when the process stops.',
  },
  retrieval: [
    {
      id: '03.3.r1',
      proofs: ['c', 'a'],
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      prompt:
        'A team adds voice to its support tool. The codec sends a 20 ms audio frame 50 times per second. An agent proposes TCP "for reliability". Which transport do you select?',
      options: [
        {
          id: 'a',
          text: 'UDP with a jitter buffer of about 40 to 60 ms. Accept small gaps.',
          correct: true,
          why: 'Late frames are useless. UDP delivers later frames on time even when one is lost, and the codec hides a short gap.',
        },
        {
          id: 'b',
          text: 'TCP with Nagle disabled (`TCP_NODELAY`).',
          correct: false,
          why: 'This removes a send delay, but one lost segment still holds back all later frames until the retransmission. The listener hears a long stall.',
        },
        {
          id: 'c',
          text: 'TCP with large socket buffers.',
          correct: false,
          why: 'Large buffers add queue delay. They do not remove the stall after a loss, and they make the call feel slower.',
        },
        {
          id: 'd',
          text: 'UDP, and resend each lost frame until the receiver acknowledges it.',
          correct: false,
          why: 'This builds TCP again in the application. The resent frame arrives after its play time, so the work has no value.',
        },
      ],
      explanation:
        'For real-time media, freshness matters more than completeness. UDP with a jitter buffer and loss concealment is the standard design.',
    },
    {
      id: '03.3.r2',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'recall',
      prompt: 'An IPv4 path has an MTU of 1500 bytes. What is the largest UDP payload that does not need fragmentation?',
      unit: 'bytes',
      answer: 1472,
      tolerance: { kind: 'abs', value: 0 },
      steps: ['The IPv4 header is 20 bytes. The UDP header is 8 bytes.', '1500 - 20 - 8 = 1472 bytes.'],
      explanation: 'Subtract both headers from the MTU. For IPv6, the header is 40 bytes, so the limit is 1452 bytes.',
    },
    {
      id: '03.3.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A StatsD client sends counters over UDP. The receive buffer of the collector is full. What does the client see?',
      options: [
        {
          id: 'a',
          text: 'Nothing. Its `send()` calls succeed.',
          correct: true,
          why: 'The drop happens in the kernel of the collector host. No message comes back to the client.',
        },
        {
          id: 'b',
          text: 'An ICMP "port unreachable" error.',
          correct: false,
          why: 'ICMP port unreachable comes back only when no socket listens on the port. Here the socket exists, but it is full.',
        },
        {
          id: 'c',
          text: 'Slower `send()` calls, because UDP applies back-pressure.',
          correct: false,
          why: 'UDP has no back-pressure between hosts. Only the local send buffer can block, and it empties at link speed.',
        },
      ],
      explanation: 'UDP loss at the receiver is invisible to the sender. Monitor `UdpRcvbufErrors` on the receiving host.',
    },
    {
      id: '03.3.r4',
      proofs: ['c'],
      type: 'match',
      exercise: 'recall',
      prompt: 'Match each workload to the transport choice that fits it.',
      pairs: [
        { id: 'a', left: 'Order creation calls between services', right: 'TCP' },
        { id: 'b', left: 'Audio frames every 20 ms in a live call', right: 'UDP, drop late packets' },
        { id: 'c', left: 'A DNS lookup with a 3 KB answer', right: 'UDP first, then TCP' },
        { id: 'd', left: 'HTTP/3 requests to a public API', right: 'QUIC over UDP' },
      ],
      explanation:
        'DNS answers above the EDNS size come back truncated, and the client retries over TCP. QUIC builds reliable streams on UDP. Real-time media drops late data.',
    },
    {
      id: '03.3.r5',
      proofs: ['a', 'b'],
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      prompt: 'Why can an attacker use an open UDP service for an amplification attack? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'UDP has no handshake, so the server cannot verify the source address.',
          correct: true,
          why: 'TCP requires the client to answer the SYN-ACK, which proves the address. UDP has no such step.',
        },
        {
          id: 'b',
          text: 'The reply can be much larger than the request.',
          correct: true,
          why: 'The attacker sends little and the server sends much. The ratio is the amplification factor.',
        },
        {
          id: 'c',
          text: 'UDP packets are not encrypted.',
          correct: false,
          why: 'Encryption does not prevent reflection. An encrypted protocol with large replies and no address check is also a risk.',
        },
        {
          id: 'd',
          text: 'UDP uses fewer ports than TCP.',
          correct: false,
          why: 'Both protocols have 65,536 ports. The port count has no effect on reflection.',
        },
      ],
      explanation:
        'Amplification needs two things: no proof of the source address, and a reply larger than the request. Remove one of them.',
    },
  ],
  checklist: [
    'Every UDP workload states which loss is acceptable and how the team measures it.',
    'Data that must not be lost (payments, orders, audit) does not use UDP without acknowledgment.',
    'Datagrams stay below the smallest MTU on the path, about 1200 to 1472 bytes.',
    'Receiving hosts alert on the rate of `UdpRcvbufErrors`.',
    'No UDP service is exposed to the internet without a source check or a rate limit.',
  ],
  glossary: ['udp', 'datagram', 'ip-fragmentation', 'jitter', 'amplification-attack'],
};
