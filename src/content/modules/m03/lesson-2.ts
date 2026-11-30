import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-tcp-handshake',
    title: 'TCP handshake and the first request',
    cols: 3,
    rows: 5,
    nodes: [
      { id: 'c0', kind: 'client', label: 'Client t=0', sub: 'SYN_SENT', col: 0, row: 0 },
      { id: 's1', kind: 'service', label: 'Server t=0.5', sub: 'SYN_RECV', col: 2, row: 1 },
      { id: 'c2', kind: 'client', label: 'Client t=1 RTT', sub: 'ESTABLISHED', col: 0, row: 2 },
      { id: 's3', kind: 'service', label: 'Server t=1.5', sub: 'ESTABLISHED', col: 2, row: 3 },
      { id: 'c4', kind: 'client', label: 'Client t=2 RTT', sub: 'first response', col: 0, row: 4 },
    ],
    edges: [
      { id: 'syn', from: 'c0', to: 's1', kind: 'sync', label: 'SYN' },
      { id: 'synack', from: 's1', to: 'c2', kind: 'reply', label: 'SYN-ACK' },
      { id: 'ack', from: 'c2', to: 's3', kind: 'sync', label: 'ACK + request' },
      { id: 'resp', from: 's3', to: 'c4', kind: 'reply', label: 'response' },
    ],
    groups: [
      { id: 'gc', label: 'client host', col: 0, row: 0, w: 1, h: 5 },
      { id: 'gs', label: 'server :443', col: 2, row: 0, w: 1, h: 5 },
    ],
    steps: [
      {
        caption: 'The client calls `connect()`. The kernel sends a SYN with its initial sequence number and options such as MSS and window scale.',
        active: ['c0', 's1', 'syn'],
        packet: 'syn',
      },
      {
        caption: 'The server kernel replies with SYN-ACK. The connection waits in the SYN queue of the listening socket.',
        active: ['s1', 'c2', 'synack'],
        packet: 'synack',
      },
      {
        caption: 'After one full round trip, the client is ESTABLISHED. It sends the ACK and the first request bytes in the same flight.',
        active: ['c2', 's3', 'ack'],
        packet: 'ack',
      },
      {
        caption: 'The server reads the request and sends the response. The client gets the first response byte after two round trips plus server time.',
        active: ['s3', 'c4', 'resp'],
        packet: 'resp',
      },
    ],
  },
  {
    id: 'd03-2-tail-loss',
    title: 'A lost last segment waits 200 ms',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'c0', kind: 'client', label: 'Client t=0', sub: 'sends request', col: 0, row: 0 },
      { id: 'lost', kind: 'note', label: 'Dropped', sub: 'no ACK comes back', col: 1, row: 0 },
      { id: 'c1', kind: 'client', label: 'Client t=200 ms', sub: 'RTO fires', col: 0, row: 1 },
      { id: 's2', kind: 'service', label: 'Server', sub: 'gets request', col: 2, row: 2 },
      { id: 'c3', kind: 'client', label: 'Client', sub: 'about 200 ms late', col: 0, row: 3 },
    ],
    edges: [
      { id: 'req', from: 'c0', to: 'lost', kind: 'sync', label: 'request' },
      { id: 'wait', from: 'c0', to: 'c1', kind: 'link', label: 'waits' },
      { id: 'retx', from: 'c1', to: 's2', kind: 'sync', label: 'retransmit' },
      { id: 'resp', from: 's2', to: 'c3', kind: 'reply', label: 'response' },
    ],
    groups: [
      { id: 'gcl', label: 'client host', col: 0, row: 0, w: 1, h: 4 },
      { id: 'gsv', label: 'server host', col: 2, row: 0, w: 1, h: 4 },
    ],
    steps: [
      {
        caption: 'The client sends a small request in one segment on a pooled connection. A congested hop drops the segment.',
        active: ['c0', 'lost', 'req'],
        failed: ['req'],
        packet: 'req',
      },
      {
        caption: 'No later segment reaches the server, so the server sends no duplicate ACK. Fast retransmit cannot start.',
        active: ['c0', 'c1', 'wait'],
      },
      {
        caption: 'The loss probe timer or the retransmission timer fires. With one segment in flight, both wait at least 200 ms. The kernel sends the segment again.',
        active: ['c1', 's2', 'retx'],
        packet: 'retx',
      },
      {
        caption: 'The server answers as usual. The call succeeds, but it took about 200 ms more than normal. No log shows an error.',
        active: ['s2', 'c3', 'resp'],
        packet: 'resp',
      },
    ],
  },
  {
    id: 'd03-tcp-flow-window',
    title: 'Flow control with the receive window',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'snd', kind: 'service', label: 'Sender', sub: 'sends <= rwnd', col: 0, row: 0 },
      { id: 'buf', kind: 'queue', label: 'Receive buffer', sub: 'kernel memory', col: 1, row: 0 },
      { id: 'app', kind: 'process', label: 'App reader', sub: 'read() is slow', col: 2, row: 0 },
      { id: 'rk', kind: 'process', label: 'Receiver kernel', sub: 'sends ACK + rwnd', col: 1, row: 1 },
    ],
    edges: [
      { id: 'data', from: 'snd', to: 'buf', kind: 'sync', label: 'segments' },
      { id: 'read', from: 'buf', to: 'app', kind: 'sync', label: 'read()' },
      { id: 'free', from: 'buf', to: 'rk', kind: 'link', label: 'free space' },
      { id: 'win', from: 'rk', to: 'snd', kind: 'reply', label: 'ACK, rwnd' },
    ],
    groups: [{ id: 'grecv', label: 'receiver host', col: 1, row: 0, w: 2, h: 2 }],
    steps: [
      {
        caption: 'The sender sends data up to the window that the receiver advertised.',
        active: ['snd', 'buf', 'data'],
        packet: 'data',
      },
      {
        caption: 'The application reads slowly, for example because its event loop is busy. The receive buffer fills.',
        active: ['buf', 'app', 'read'],
      },
      {
        caption: 'The receiver kernel advertises `rwnd = 0`. The sender must stop. This is a zero window.',
        active: ['rk', 'snd', 'win', 'free'],
        failed: ['data'],
        packet: 'win',
      },
      {
        caption: 'The application reads 64 KB. The kernel sends a window update, and the sender continues.',
        active: ['app', 'rk', 'snd', 'win', 'data'],
        packet: 'win',
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'tcp',
    term: 'TCP',
    definition:
      'Transmission Control Protocol. It gives a reliable, ordered byte stream between two sockets. It adds a handshake, acknowledgments, retransmission, flow control and congestion control on top of IP.',
  },
  {
    id: 'round-trip-time',
    term: 'Round-trip time (RTT)',
    definition:
      'The time for a packet to go from one host to another and for the reply to come back. Most network costs are a multiple of the RTT.',
  },
  {
    id: 'three-way-handshake',
    term: 'Three-way handshake',
    definition:
      'The SYN, SYN-ACK, ACK exchange that opens a TCP connection. The client can send data only after one full round trip.',
  },
  {
    id: 'retransmission-timeout',
    term: 'Retransmission timeout (RTO)',
    definition:
      'The time a TCP sender waits for an acknowledgment before it sends a segment again. On Linux it is the smoothed RTT plus at least 200 ms. The first SYN waits 1 s. The timeout doubles after each retry.',
  },
  {
    id: 'fast-retransmit',
    term: 'Fast retransmit',
    definition:
      'Loss recovery that resends a segment when later segments arrive and the receiver sends duplicate ACKs. It costs about one extra RTT. It cannot work when the lost segment is the last one in flight.',
  },
  {
    id: 'receive-window',
    term: 'Receive window (rwnd)',
    definition:
      'The free space in the receive buffer, which the receiver advertises in each ACK. The sender must not send more unacknowledged data than this window. This is flow control.',
  },
  {
    id: 'bandwidth-delay-product',
    term: 'Bandwidth-delay product',
    definition:
      'Bandwidth multiplied by the RTT. It is the amount of data that must be in flight to fill the path. A window smaller than this limits throughput to window / RTT.',
  },
  {
    id: 'congestion-window',
    term: 'Congestion window (cwnd)',
    definition:
      'A sender-side limit on unacknowledged data that protects the network. The sender increases it when data arrives and decreases it when it detects loss.',
  },
  {
    id: 'slow-start',
    term: 'Slow start',
    definition:
      'The first phase of TCP congestion control. A new connection starts with a congestion window of 10 segments on Linux. The window doubles every round trip until a loss occurs or it reaches the slow start threshold.',
  },
  {
    id: 'mtu',
    term: 'MTU',
    definition:
      'Maximum transmission unit: the largest IP packet a link carries without fragmentation. It is 1500 bytes on most internet paths and 9001 bytes inside an AWS VPC.',
  },
  {
    id: 'mss',
    term: 'MSS',
    definition:
      'Maximum segment size: the largest TCP payload in one segment. It is the MTU minus the IP and TCP headers, 1460 bytes for a 1500-byte MTU with IPv4.',
  },
];

export const lesson: Lesson = {
  id: '03.2',
  title: 'TCP: handshake and reliability',
  minutes: 25,
  objectives: [
    'Calculate connection setup time from the round-trip time, and predict the delay that one lost packet adds to tail latency.',
    'Identify retransmission timeouts, SYN retries and zero-window stalls from kernel counters and logs.',
    'Find a latency budget or a timeout that ignores the cost of packet loss.',
  ],
  pretest: [
    {
      id: '03.2.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'The round-trip time between a client and a server is 80 ms. The client calls `connect()`. When can it send the first request byte?',
      options: [
        {
          id: 'a',
          text: 'After 80 ms.',
          correct: true,
          why: 'The client sends SYN and must wait for SYN-ACK. That is one full round trip. Then it sends the ACK and the request together.',
        },
        {
          id: 'b',
          text: 'After 40 ms.',
          correct: false,
          why: 'Half a round trip is the time for the SYN to reach the server. The client does not know that the connection exists until SYN-ACK comes back.',
        },
        {
          id: 'c',
          text: 'After 160 ms.',
          correct: false,
          why: 'This counts the final ACK as a separate round trip. The client sends the ACK and the data in the same flight, so no extra wait occurs.',
        },
        {
          id: 'd',
          text: 'Immediately, because the request goes with the SYN.',
          correct: false,
          why: 'Only TCP Fast Open sends data with the SYN, and it needs a cookie from an earlier connection. Most production paths do not use it.',
        },
      ],
      explanation:
        'The three-way handshake costs one round trip before data. Every new connection pays this cost again.',
    },
    {
      id: '03.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An internal call has an RTT of 0.5 ms and normally takes 3 ms. The request and the response fit in one segment each. The network drops the response segment once. About how long does this call take?',
      options: [
        {
          id: 'a',
          text: 'About 200 ms.',
          correct: true,
          why: 'No later segment follows the lost one, so no duplicate ACKs arrive. The server waits for its loss probe or retransmission timer. With one segment in flight, both wait at least 200 ms on Linux.',
        },
        {
          id: 'b',
          text: 'About 3.5 ms, because TCP resends after one extra RTT.',
          correct: false,
          why: 'One extra RTT is the cost of fast retransmit. It needs later segments to trigger duplicate ACKs, and a one-segment response has none.',
        },
        {
          id: 'c',
          text: 'About 1 s.',
          correct: false,
          why: '1 s is the first timeout for a SYN, before the kernel has an RTT sample. On an open connection, the timeout starts near 200 ms.',
        },
        {
          id: 'd',
          text: 'The call fails with a connection error.',
          correct: false,
          why: 'TCP recovers the loss without telling the application. The call succeeds, only later, so error metrics show nothing.',
        },
      ],
      explanation:
        'On a fast network, one lost packet can make a call 60 times slower. The loss shows up in tail latency, not in error rates.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'The orders service calls the inventory service in the same zone. After a change to the node pool, p99 latency rises from 11 ms to 212 ms. The p50 stays at 4 ms, and the error rate is flat.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'orders node: nstat -az (counters since boot; the node started at the change)',
        language: 'shell',
        lines: [
          '$ nstat -az TcpRetransSegs TcpExtTCPTimeouts TcpExtTCPLossProbes TcpExtTCPSynRetrans',
          '#kernel',
          'TcpRetransSegs                  48211              0.0',
          'TcpExtTCPTimeouts               20877              0.0',
          'TcpExtTCPLossProbes             19504              0.0',
          'TcpExtTCPSynRetrans             1630               0.0',
        ],
      },
    },
    {
      kind: 'p',
      text: 'A team member wants to add pods. The lead must explain the step of exactly 200 ms first. It is the cost of one lost packet, and more pods do not remove it.',
    },
  ],
  segments: [
    {
      id: '03.2.s1',
      heading: 'What TCP gives you',
      blocks: [
        {
          kind: 'p',
          text: '{{term:tcp}} gives a reliable, ordered byte stream between two sockets. IP can drop, reorder or duplicate packets. TCP numbers each byte, waits for acknowledgments, and sends lost data again.',
        },
        {
          kind: 'table',
          head: ['Mechanism', 'Protects', 'Cost you can see'],
          rows: [
            ['Handshake', 'Both ends agree on state', '1 RTT per new connection'],
            ['ACK and retransmission', 'Data integrity and order', '1 RTT per loss, or 200 ms and more on a timeout'],
            ['Receive window', 'The receiver buffer', 'Throughput cap of window / RTT'],
            ['Congestion window', 'The network', 'Several RTTs to reach full speed'],
          ],
        },
        {
          kind: 'p',
          text: 'The application sees none of this. A loss that TCP repairs looks like a slow call, not like an error. So reliability problems show first in latency percentiles.',
        },
      ],
    },
    {
      id: '03.2.s2',
      heading: 'The handshake costs one round trip',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:three-way-handshake}} opens a connection: SYN, SYN-ACK, ACK. The client can send data only after the SYN-ACK arrives. So the minimum cost is one {{term:round-trip-time|round-trip time}} (RTT) before the first request byte.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-tcp-handshake',
          caption: 'A new connection: the first response byte arrives after 2 RTT plus server time.',
        },
        {
          kind: 'table',
          head: ['Connection type', 'RTTs before the request', 'RTTs to the first response byte'],
          rows: [
            ['Reused TCP connection', '0', '1'],
            ['New TCP, no TLS', '1', '2'],
            ['New TCP + TLS 1.3', '2', '3'],
            ['New TCP + TLS 1.2', '3', '4'],
          ],
        },
        {
          kind: 'p',
          text: 'Inside one zone, an RTT is about 0.1 to 0.3 ms, so the handshake is cheap. Between continents, an RTT is 70 to 250 ms, and each new connection adds that cost again.',
        },
      ],
    },
    {
      id: '03.2.s3',
      heading: 'How TCP recovers a lost segment',
      blocks: [
        {
          kind: 'p',
          text: 'The receiver acknowledges the bytes it has. When a segment is missing, each later segment makes the receiver send a duplicate ACK. Three duplicates start {{term:fast-retransmit}}, which costs about one extra RTT. Linux also detects loss from ACK timing (RACK), with a similar cost.',
        },
        {
          kind: 'p',
          text: 'When no ACK arrives at all, the sender waits for the {{term:retransmission-timeout}}. Linux sets it to the smoothed RTT plus a variance term of at least 200 ms. So on a 0.5 ms path, `ss -ti` shows `rto:201`, not `rto:2`.',
        },
        {
          kind: 'p',
          text: 'A lost SYN or SYN-ACK is worse. The kernel has no RTT sample yet, so the first retry waits 1 s. Each retry doubles the wait. With the default `net.ipv4.tcp_syn_retries = 6`, `connect()` gives up after about 127 s.',
        },
        {
          kind: 'table',
          head: ['SYN attempt', 'Sent at', 'Wait before next'],
          rows: [
            ['1', '0 s', '1 s'],
            ['2', '1 s', '2 s'],
            ['3', '3 s', '4 s'],
            ['4', '7 s', '8 s'],
            ['5 to 7', '15 s, 31 s, 63 s', '16 s, 32 s, 64 s'],
          ],
        },
        {
          kind: 'ask',
          question: 'Why does a latency histogram show a peak at about 1 s and another at about 3 s?',
          answer:
            'These are connections that lost one or two SYN or SYN-ACK packets. The first retry happens after 1 s, and the second after 3 s in total. The peaks point to packet loss or a full SYN queue on the server.',
        },
      ],
    },
    {
      id: '03.2.s4',
      heading: 'One lost packet in the tail',
      blocks: [
        {
          kind: 'p',
          text: 'Most service calls are small. The request and the response often fit in one segment each. When such a segment is lost, no later segment exists to cause duplicate ACKs. The sender must wait for the timeout.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-2-tail-loss',
          caption: 'A one-segment message has no fast path for recovery. The call waits for the 200 ms timer.',
        },
        {
          kind: 'table',
          head: ['Lost packet', 'Recovery', 'Added delay'],
          rows: [
            ['A segment in the middle of a large response', 'Fast retransmit or RACK', 'About 1 RTT'],
            ['The last segments of a multi-segment response', 'Tail loss probe, else RTO', 'A few RTT, else 200 ms or more'],
            ['A one-segment request or response', 'Tail loss probe or RTO', 'About 200 ms or more'],
            ['A SYN or SYN-ACK', 'SYN timer', '1 s, then 3 s'],
            ['A pure ACK', 'The next ACK covers it', 'Usually none'],
          ],
        },
        {
          kind: 'p',
          text: 'Linux first tries a tail loss probe: it sends the last segment again after about 2 RTT, and `TcpExtTCPLossProbes` counts it. With only one segment in flight, the probe waits 2 RTT plus 200 ms, because the receiver can delay its ACK. The probe never waits longer than the RTO. So a lost one-segment message costs about 200 ms either way.',
        },
        {
          kind: 'p',
          text: 'To predict the tail, multiply the packet loss rate by the data packets per call. That is the share of calls that wait for a timer. If the share is above 1%, p99 moves up by about 200 ms. If it is between 0.1% and 1%, only p99.9 moves.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A client timeout below about 200 ms turns each of these slow calls into an error. A retry then adds load, often on the same lossy path.',
        },
      ],
    },
    {
      id: '03.2.s5',
      heading: 'Flow control and congestion control, in short',
      blocks: [
        {
          kind: 'p',
          text: 'The receiver advertises its {{term:receive-window}} in each ACK. The sender cannot have more unacknowledged bytes than this window. If the application does not read, the window falls to zero and the sender stops.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-tcp-flow-window',
          caption: 'A slow reader stops a fast sender. The cause is in the receiving application, not in the network.',
        },
        {
          kind: 'p',
          text: 'Maximum throughput is window / RTT. To fill a path, the window must be at least the {{term:bandwidth-delay-product}}. For 1 Gbit/s and 70 ms, that is 8.75 MB, more than the Linux default maximum of 6 MB in `net.ipv4.tcp_rmem`.',
        },
        {
          kind: 'p',
          text: 'The sender also keeps a {{term:congestion-window}} that protects the network. A new connection starts in {{term:slow-start}} with 10 segments of one {{term:mss}} each, about 14 KB when the {{term:mtu}} is 1500. The window doubles each RTT. A loss cuts it, so loss also lowers throughput after the recovery.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Lesson 04.4 counts the slow start rounds of a large response on a cold connection. Here, remember the direction: new connections and loss both make transfers slower.',
        },
      ],
    },
  ],
  worked: {
    title: 'Predict p99 for an internal call with packet loss',
    problem: [
      {
        kind: 'p',
        text: 'The orders service calls inventory in the same zone. The RTT is 0.5 ms, and a call takes 4 ms at p50. Calls use pooled connections. The request and the response are one segment each. A faulty node drops 0.8% of packets. 2% of calls open a new connection.',
      },
    ],
    steps: [
      {
        text: 'Setup cost of a new connection: 1 RTT = 0.5 ms before the request. Inside one zone, this cost is small.',
        fade: 0,
      },
      {
        text: 'Count the data packets per call: one request segment and one response segment. Share of calls with a lost data packet: 2 × 0.8% = 1.6%.',
        fade: 1,
      },
      {
        text: 'Find the recovery: each message is one segment, so no duplicate ACKs arrive. The loss probe or the RTO fires after about 200 ms. These calls take about 204 ms.',
        fade: 1,
      },
      {
        text: 'Place the slow calls: 1.6% is more than 1%, so the p99 call is one of them. Predict p99 at about 204 ms, while p50 stays at 4 ms.',
        fade: 2,
      },
      {
        text: 'Add SYN loss: 2% of calls are new, with a SYN and a SYN-ACK each. 2 × 0.8% × 2% ≈ 0.03% of calls wait 1 s. That is below 0.1%, so it shows only beyond p99.9.',
        fade: 2,
      },
      {
        text: 'Select the action: find and remove the lossy hop. More pods do not change the loss rate, and retries do not help a call that succeeds slowly.',
        fade: 0,
      },
    ],
    result:
      'Predict p99 at about 204 ms and a small 1 s tail. The step size of 200 ms identifies a timeout after packet loss. The fix is on the network path, not in capacity.',
  },
  failureModes: [
    {
      title: 'Packet loss raises tail latency',
      symptom: 'p50 latency is normal, but p99 latency increases by steps of about 200 ms or 1 s. Error rates do not change.',
      signals:
        '`nstat` shows `TcpRetransSegs` and `TcpExtTCPTimeouts` increasing. `ss -ti` shows lines such as `rto:204 retrans:0/37`. A host on the path logs `nf_conntrack: nf_conntrack: table full, dropping packet`.',
      fix: 'Find the hop that drops packets: a full conntrack table, an overloaded NAT, or a bad link. Fix that hop. Alert on the rate of `TcpExtTCPTimeouts` per node, so loss shows before p99 does.',
    },
    {
      title: 'Connect hangs on an unreachable host',
      symptom: 'A dependency host disappears. Requests to the caller pile up and memory grows. After about two minutes, a wave of errors arrives.',
      signals:
        '`ss -tn state syn-sent` shows hundreds of sockets. Logs show `Error: connect ETIMEDOUT 10.0.4.12:5432` about 127 s after each attempt.',
      fix: 'Set an application connect timeout. Inside a region, 1 to 3 s is common. A shorter timeout turns each lost SYN into an error, so pair it with a retry to another endpoint.',
    },
    {
      title: 'Throughput cap on a long path',
      symptom: 'A cross-region backup copies at 40 Mbit/s on a 10 Gbit/s link with an RTT of 80 ms. CPU and disk are idle.',
      signals:
        'Throughput is close to window / RTT: 400 KB / 0.08 s = 40 Mbit/s. `ss -ti` shows a small `rcv_space` or `snd_wnd`. If throughput is near 64 KB / RTT, a middlebox removed the window scale option from the SYN.',
      fix: 'Keep window scaling on, and increase the maximum of `net.ipv4.tcp_rmem` and `tcp_wmem` to the bandwidth-delay product. Use parallel streams if you cannot change the buffers.',
    },
  ],
  drill: {
    id: '03.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a', 'd'],
    prompt:
      'An agent wrote a latency budget for a cross-region call. The SLO for this step is 250 ms at p50 and 400 ms at p99. Mark the lines with wrong calculations or settings that fail under real conditions.',
    artifact: {
      title: 'design-notes/orders-to-payments.md',
      language: 'markdown',
      lines: [
        '## Design note: orders -> payments (cross-region)',
        'Path: orders (eu-west-1) -> payments API (us-east-1). Measured RTT: 72 ms.',
        'Measured packet loss on the path: 0.5% (site-to-site VPN over the internet).',
        '',
        '### Latency budget per call',
        '- TCP handshake: 36 ms (client sends data after half a round trip)',
        '- TLS 1.3 handshake: 72 ms (one round trip)',
        '- Request and response, 1 segment each: 72 ms + 20 ms server time',
        '- p50 total: 200 ms. Fits the 250 ms SLO.',
        '- p99 total: 272 ms. A lost packet costs one extra RTT, because TCP retransmits fast.',
        '',
        '### Client settings',
        '- Calls are rare (2 per minute per pod). Each call opens a new connection.',
        '- Connect timeout: 100 ms. Fail fast and retry once.',
        '- Linux 6.x defaults on both sides (tcp_syn_retries = 6, CUBIC, initial cwnd 10).',
      ],
    },
    defects: [
      {
        lines: [6, 9],
        title: 'The handshake costs a full round trip',
        why: 'The client can send data only after the SYN-ACK arrives. That takes one full RTT, 72 ms, not 36 ms. The real p50 is about 236 ms, close to the SLO.',
        fix: 'Count 1 RTT for the TCP handshake and recalculate the p50 total.',
      },
      {
        lines: [10],
        title: 'The p99 ignores timeout-based recovery',
        why: 'The request and the response are one segment each, so a lost one waits for the RTO: about 72 + 200 ms or more. A lost SYN waits 1 s. With about 8 packets per new connection at 0.5% loss, roughly 4% of calls hit a loss. So the p99 is several hundred milliseconds to over 1 s.',
        fix: 'Budget p99 with RTO and SYN timeouts. Reduce loss on the path, or keep a warm connection so that calls skip the SYN.',
      },
      {
        lines: [14],
        title: 'The connect timeout turns jitter and SYN loss into errors',
        why: 'A normal handshake takes 72 ms, so jitter above 28 ms fails the call. A lost SYN retries only after 1 s, so each one becomes an error. The retry opens a new connection on the same lossy path.',
        fix: 'Set the connect timeout to several RTTs and above the 1 s SYN retry across regions, for example 1.5 to 2 s. Keep one total deadline for the call.',
      },
    ],
    decoys: [
      {
        lines: [7],
        why: 'TLS 1.3 needs one round trip for a full handshake. This line is correct.',
      },
      {
        lines: [15],
        why: 'These are the Linux defaults. The line is correct, and it is the input for the SYN retry and RTO numbers.',
      },
    ],
    explanation:
      'Latency budgets for long paths must count round trips, and p99 budgets must count timeouts after loss. A timeout close to the RTT turns normal jitter into errors.',
  },
  retrieval: [
    {
      id: '03.2.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'The RTT between two services is 40 ms. A client opens a new plain TCP connection and sends a small request. The server time is 0. When does the first response byte arrive?',
      unit: 'ms',
      answer: 80,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'The handshake takes 1 RTT: 40 ms.',
        'The request goes with the final ACK. The response comes back 1 RTT later: 40 ms.',
        'Total: 2 RTT = 80 ms.',
      ],
      explanation: 'A new plain TCP connection needs 2 RTT for the first response byte. A reused connection needs 1 RTT.',
    },
    {
      id: '03.2.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Linux 6.x client connects to a host that silently drops all SYN packets. The kernel settings are default and the application sets no connect timeout. When does `connect()` fail?',
      options: [
        {
          id: 'a',
          text: 'After about 127 s.',
          correct: true,
          why: 'With 6 SYN retries and doubling waits from 1 s, the attempts happen at 0, 1, 3, 7, 15, 31 and 63 s. The kernel gives up 64 s after the last one.',
        },
        {
          id: 'b',
          text: 'After about 1 s.',
          correct: false,
          why: '1 s is the wait before the first retry, not the total. Engineers who expect a fast failure leave requests hanging.',
        },
        {
          id: 'c',
          text: 'After about 21 s.',
          correct: false,
          why: '21 s was the default on old Windows versions. Linux tries for much longer.',
        },
        {
          id: 'd',
          text: 'Never. It waits until the host returns.',
          correct: false,
          why: 'The kernel has a retry limit, so the call fails in the end. But two minutes is long enough to exhaust workers and memory.',
        },
      ],
      explanation:
        'Without an application connect timeout, the kernel default decides, and it is about 127 s. Always set a connect timeout in service clients.',
    },
    {
      id: '03.2.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'Service calls in one zone take 2 ms at p50. Each call sends one request segment and gets one response segment on a pooled connection. The path drops 0.3% of packets. What do you predict for p99 and p99.9?',
      options: [
        {
          id: 'a',
          text: 'p99 stays near the normal value. p99.9 is about 200 ms.',
          correct: true,
          why: 'About 2 × 0.3% = 0.6% of calls lose a segment and wait for the RTO. That is less than 1% but more than 0.1%, so only p99.9 lands on a slow call.',
        },
        {
          id: 'b',
          text: 'p99 is about 200 ms. p99.9 is about 200 ms.',
          correct: false,
          why: 'p99 moves only when more than 1% of calls are slow. Here 0.6% are slow, so the p99 call is still a normal one.',
        },
        {
          id: 'c',
          text: 'Both rise by about 0.5 ms, one extra RTT.',
          correct: false,
          why: 'One extra RTT is the cost of fast retransmit. One-segment messages cannot trigger it, so each loss costs the 200 ms timer.',
        },
        {
          id: 'd',
          text: 'Both stay normal, because 0.3% loss is too small to matter.',
          correct: false,
          why: 'Each loss costs 100 times the normal call time. Even a small loss rate shows clearly in the far tail.',
        },
      ],
      explanation:
        'Share of slow calls = loss rate × data packets per call. Compare the share with 1% and 0.1% to see which percentile moves, and by about 200 ms.',
    },
    {
      id: '03.2.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt:
        'On a Linux 6.x host, `ss -ti` shows `rtt:0.42/0.1` and `rto:201` for a connection inside one zone. Why is the retransmission timeout nearly 500 times the RTT?',
      options: [
        {
          id: 'a',
          text: 'Linux adds a variance term of at least 200 ms to the smoothed RTT.',
          correct: true,
          why: 'The 200 ms floor protects against false retransmissions from delayed ACKs and short stalls. On fast paths it dominates the RTO.',
        },
        {
          id: 'b',
          text: 'The kernel measured a very unstable path.',
          correct: false,
          why: 'A variance of 0.1 ms is small. The 200 ms comes from the fixed floor, not from the measurement.',
        },
        {
          id: 'c',
          text: 'The RTO is always exactly 200 ms, on every path.',
          correct: false,
          why: 'The RTO grows with the RTT. On a 72 ms path it is about 272 ms or more. 200 ms is only the floor of the variance term.',
        },
        {
          id: 'd',
          text: 'The connection is still in the handshake, so the 1 s SYN timer applies.',
          correct: false,
          why: 'The connection has an RTT sample, so it is open. The 1 s timer applies only before the first RTT sample.',
        },
      ],
      explanation:
        'On fast networks, one timeout costs hundreds of RTTs. This is why a small loss rate has a large effect on tail latency.',
    },
    {
      id: '03.2.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A connection has a fixed window of 64 KiB (65,536 bytes) because window scaling is off. The RTT is 100 ms. What is the maximum throughput in Mbit/s?',
      unit: 'Mbit/s',
      answer: 5.24,
      tolerance: { kind: 'abs', value: 0.3 },
      steps: [
        'Throughput = window / RTT = 65,536 bytes / 0.1 s = 655,360 bytes/s.',
        'Convert to bits: 655,360 × 8 = 5,242,880 bit/s.',
        'Result: about 5.24 Mbit/s, independent of the link speed.',
      ],
      explanation:
        'The window caps throughput at window / RTT. On long paths, window scaling and large buffers are necessary.',
    },
    {
      id: '03.2.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Which mechanism stops a fast sender from overflowing the buffer of a slow receiving application?',
      options: [
        {
          id: 'a',
          text: 'The receive window that the receiver advertises.',
          correct: true,
          why: 'The receive window is the free buffer space. When it is zero, the sender must stop.',
        },
        {
          id: 'b',
          text: 'The congestion window.',
          correct: false,
          why: 'The congestion window protects the network, not the receiver. It does not know about the receiver buffer.',
        },
        {
          id: 'c',
          text: 'The retransmission timeout.',
          correct: false,
          why: 'The RTO recovers lost data. It does not limit how much data the sender puts in flight.',
        },
        {
          id: 'd',
          text: 'The three-way handshake.',
          correct: false,
          why: 'The handshake only opens the connection. It exchanges the first window value, but flow control happens on every ACK after that.',
        },
      ],
      explanation:
        'Flow control protects the receiver with rwnd. Congestion control protects the network with cwnd. The sender uses the smaller of the two.',
    },
  ],
  checklist: [
    'Latency budgets count 1 RTT for each new TCP connection and the TLS round trips on top.',
    'p99 budgets state the packet loss rate, and count about 200 ms for each RTO and 1 s for a lost SYN.',
    'Every client sets a connect timeout of several RTTs. A timeout below 1 s comes with a retry to another endpoint.',
    'Client timeouts are not below the 200 ms RTO floor, or the design accepts the resulting errors.',
    'Retries have a total deadline, so that packet loss does not multiply load.',
    'Dashboards show the retransmission and timeout rates per node next to p99 latency.',
  ],
  glossary: [
    'tcp',
    'round-trip-time',
    'three-way-handshake',
    'retransmission-timeout',
    'fast-retransmit',
    'receive-window',
    'bandwidth-delay-product',
    'congestion-window',
    'slow-start',
    'mtu',
    'mss',
  ],
};
