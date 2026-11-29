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
      'The time a TCP sender waits for an acknowledgment before it sends a segment again. On Linux the minimum is 200 ms, and the first SYN waits 1 s. The timeout doubles after each retry.',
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
  title: 'TCP: handshake, reliability, flow and congestion control',
  minutes: 25,
  objectives: [
    'Calculate the minimum time to open a TCP connection from the round-trip time.',
    'Calculate how many round trips a response needs on a new connection, from the slow start rule.',
    'Identify retransmission, zero-window and connect-timeout problems from kernel counters and logs.',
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
      prompt: 'The RTT is 100 ms. A client downloads a 1 MB file twice: once on a new TCP connection, and once on a connection that sent data a moment ago. Which is faster?',
      options: [
        {
          id: 'a',
          text: 'The recent connection, by several round trips.',
          correct: true,
          why: 'A new connection pays one round trip for the handshake. Then slow start needs about 7 round trips for 1 MB. A recent connection already has a large congestion window.',
        },
        {
          id: 'b',
          text: 'Both take the same time after the handshake, because the link bandwidth is the same.',
          correct: false,
          why: 'Bandwidth is not the limit at first. The congestion window limits a new connection, and it grows only once per round trip.',
        },
        {
          id: 'c',
          text: 'The new connection, because its buffers are empty.',
          correct: false,
          why: 'Empty buffers do not help the sender. The small starting congestion window is the bottleneck.',
        },
      ],
      explanation:
        'A new connection pays for the handshake and for slow start. On long paths, slow start often costs more than the handshake.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An orders service in `eu-west-1` calls a payments API in `us-east-1`. The RTT is 70 ms. The payments server reports 20 ms per request, but the orders service measures 240 ms at p50.',
    },
    {
      kind: 'p',
      text: 'The client opens a new connection for each call. One round trip goes to the TCP handshake, one to TLS, and one to the request. The agent that wrote the client set a 100 ms connect timeout, and 2% of calls fail at peak.',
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
          kind: 'p',
          text: 'TCP also protects the receiver and the network. Flow control stops a fast sender from filling a slow receiver. Congestion control stops all senders together from filling the network.',
        },
        {
          kind: 'table',
          head: ['Mechanism', 'Protects', 'Cost you can see'],
          rows: [
            ['Handshake', 'Both ends agree on state', '1 RTT per new connection'],
            ['ACK and retransmission', 'Data integrity and order', 'About 1 RTT per loss, 200 ms or more on a timeout'],
            ['Receive window', 'The receiver buffer', 'Throughput cap of window / RTT'],
            ['Congestion window', 'The network', 'Several RTTs to reach full speed'],
          ],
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
      heading: 'Reliability: acknowledgments and retransmission',
      blocks: [
        {
          kind: 'p',
          text: 'The receiver acknowledges the bytes it has. If three duplicate ACKs arrive, the sender assumes a loss and sends the segment again at once. This fast retransmit costs about one extra RTT. Linux also detects loss from ACK timing (RACK), with a similar cost. If no ACK arrives at all, the sender waits for the {{term:retransmission-timeout}}.',
        },
        {
          kind: 'p',
          text: 'On Linux the minimum RTO is 200 ms. A lost SYN is worse: the first retry waits 1 s, and each retry doubles the wait. With the default `net.ipv4.tcp_syn_retries = 6`, `connect()` gives up after about 127 s.',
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
            'These are connections that lost one or two SYN packets. The first SYN retry happens after 1 s, and the second after 3 s in total. The peaks point to packet loss or a full SYN queue on the server.',
        },
      ],
    },
    {
      id: '03.2.s4',
      heading: 'Flow control and the bandwidth-delay product',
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
          text: 'The window also limits throughput on long paths. Maximum throughput is window / RTT. To fill a path, the window must be at least the {{term:bandwidth-delay-product}}. For 1 Gbit/s and 70 ms, that is 8.75 MB, which is more than the Linux default maximum of 6 MB in `net.ipv4.tcp_rmem`.',
        },
      ],
    },
    {
      id: '03.2.s5',
      heading: 'Congestion control and slow start',
      blocks: [
        {
          kind: 'p',
          text: 'The sender also keeps a {{term:congestion-window}}. It sends at most the smaller of cwnd and rwnd. A new connection starts in {{term:slow-start}} with 10 segments. Each segment carries up to one {{term:mss}} of payload, 1460 bytes when the {{term:mtu}} is 1500.',
        },
        {
          kind: 'metric',
          chart: {
            title: 'cwnd of one new connection (CUBIC, one loss)',
            unit: 'segments',
            x: ['RTT 1', 'RTT 2', 'RTT 3', 'RTT 4', 'RTT 5', 'RTT 6', 'RTT 7', 'RTT 8'],
            series: [{ label: 'cwnd', points: [10, 20, 40, 80, 160, 112, 118, 126] }],
          },
        },
        {
          kind: 'p',
          text: 'The window doubles each RTT until a loss occurs. CUBIC, the Linux default, then cuts it to 70% and grows it more slowly. By default, Linux also resets cwnd after the connection is idle for longer than one RTO (`tcp_slow_start_after_idle = 1`).',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Slow start is why a reused, recently active connection is much faster for large responses. Module M04 covers connection reuse and pools.',
        },
      ],
    },
  ],
  worked: {
    title: 'Time for a 60 KB response on a new connection',
    problem: [
      {
        kind: 'p',
        text: 'A service in Frankfurt calls a service in Virginia over plain TCP. The RTT is 90 ms. The response is 60 KB (61,440 bytes). The MSS is 1460 bytes and the initial cwnd is 10 segments. Ignore server time.',
      },
    ],
    steps: [
      {
        text: 'Handshake: the client can send the request after 1 RTT = 90 ms.',
        fade: 0,
      },
      {
        text: 'Count the segments: 61,440 / 1460 ≈ 42.1, so the response needs 43 segments.',
        fade: 1,
      },
      {
        text: 'Slow start rounds: round 1 sends 10 segments, round 2 sends 20 (30 in total), round 3 sends the last 13. The response needs 3 rounds.',
        fade: 2,
      },
      {
        text: 'Each round costs 1 RTT, because the sender waits for ACKs to grow the window. Data time = 3 × 90 ms = 270 ms.',
        fade: 1,
      },
      {
        text: 'Total: 90 ms handshake + 270 ms data = 360 ms, which is 4 RTT.',
        fade: 0,
      },
      {
        text: 'Compare with a warm connection whose cwnd is above 43 segments: the response arrives in 1 RTT = 90 ms.',
        fade: 0,
      },
    ],
    result:
      'The new connection needs 360 ms. The warm connection needs 90 ms. On long paths, the handshake and slow start cost more than the server work.',
  },
  failureModes: [
    {
      title: 'Packet loss and retransmissions',
      symptom: 'p50 latency is normal, but p99 latency increases by steps of 200 ms or 1 s. Large transfers become slow.',
      signals:
        '`nstat` shows `TcpRetransSegs` and `TcpTimeouts` increasing. `ss -ti` shows lines such as `rto:204 retrans:0/37`. A host on the path logs `nf_conntrack: table full, dropping packet`.',
      fix: 'Find the hop that drops packets: a full conntrack table, an overloaded NAT, or a bad link. Fix that hop. Retries in the application do not fix loss; they add load.',
    },
    {
      title: 'Connect hangs on an unreachable host',
      symptom: 'A dependency host disappears. Requests to the caller pile up and memory grows. After about two minutes, a wave of errors arrives.',
      signals:
        '`ss -tn state syn-sent` shows hundreds of sockets. Logs show `Error: connect ETIMEDOUT 10.0.4.12:5432` about 127 s after each attempt.',
      fix: 'Set an application connect timeout. Inside a region, 1 to 3 s is common. Across regions, use several RTTs, so that one lost SYN does not fail the call.',
    },
    {
      title: 'Throughput cap on a long path',
      symptom: 'A cross-region backup copies at 40 Mbit/s on a 10 Gbit/s link with an RTT of 80 ms. CPU and disk are idle.',
      signals:
        'Throughput is close to window / RTT: 400 KB / 0.08 s = 40 Mbit/s. `ss -ti` shows a small `rcv_space` or `snd_wnd`. If throughput is near 64 KB / RTT, a middlebox removed the window scale option from the SYN.',
      fix: 'Keep window scaling on and increase the maximum of `net.ipv4.tcp_rmem` and `tcp_wmem` to the bandwidth-delay product. Use parallel streams if you cannot change the buffers.',
    },
  ],
  drill: {
    id: '03.2.d',
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote a latency budget for a cross-region call. The checkout SLO for this step is 250 ms. Mark the lines with wrong calculations or settings that fail under real conditions.',
    artifact: {
      title: 'design-notes/orders-to-payments.md',
      language: 'markdown',
      lines: [
        '## Design note: orders -> payments (cross-region)',
        'Path: orders (eu-west-1) -> payments API (us-east-1). Measured RTT: 72 ms.',
        '',
        '### Latency budget per call (p50)',
        '- TCP handshake: 36 ms (client sends data after half a round trip)',
        '- TLS 1.3 handshake: 72 ms (one round trip)',
        '- Request and response: 72 ms + 20 ms server time',
        '- Response body: 180 KB receipt PDF, included in the line above',
        '- Total: 200 ms. Fits the 250 ms SLO.',
        '',
        '### Client settings',
        '- Calls are rare (2 per minute per pod). Each call opens a new connection.',
        '- Connect timeout: 100 ms. Fail fast and retry once.',
        '- Server uses default kernel settings (CUBIC, initial cwnd 10).',
      ],
    },
    defects: [
      {
        lines: [5],
        title: 'The handshake costs a full round trip',
        why: 'The client can send data only after the SYN-ACK arrives. That takes one full RTT, 72 ms, not 36 ms.',
        fix: 'Count 1 RTT for the TCP handshake.',
      },
      {
        lines: [8],
        title: 'The 180 KB body needs several round trips on a new connection',
        why: '180 KB is about 126 segments. Slow start sends 10, 20, 40 and 80 segments in four rounds. The body needs about 4 RTT, not part of 1 RTT. The real total is about 72 + 72 + 4 × 72 + 20 = 452 ms.',
        fix: 'Count slow start rounds for large responses. Send a small reply and fetch the PDF out of the critical path, or keep a warm connection.',
      },
      {
        lines: [13],
        title: 'The connect timeout is barely above one RTT',
        why: 'A normal handshake takes 72 ms. Jitter above 28 ms fails the call, and a lost SYN waits 1 s for its retry. The retry adds load at the moment the path is weak.',
        fix: 'Set the connect timeout to several RTTs across regions, for example 1 to 2 s. Keep one total deadline for the call.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: 'TLS 1.3 needs one round trip for a full handshake. This line is correct.',
      },
      {
        lines: [14],
        why: 'CUBIC and an initial cwnd of 10 segments are the Linux defaults. The line is correct, and it is the input for the slow start count.',
      },
    ],
    explanation:
      'Latency budgets for long paths must count round trips: the handshake, TLS, and slow start for large bodies. A timeout close to the RTT turns normal jitter into errors.',
  },
  retrieval: [
    {
      id: '03.2.r1',
      type: 'numeric',
      exercise: 'estimate',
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
      type: 'numeric',
      exercise: 'estimate',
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
      id: '03.2.r4',
      type: 'order',
      exercise: 'order',
      prompt: 'Put the congestion control events of one new Linux TCP connection in order.',
      items: [
        { id: 'a', text: 'The connection starts with a congestion window of 10 segments.' },
        { id: 'b', text: 'The window doubles every round trip in slow start.' },
        { id: 'c', text: 'Three duplicate ACKs arrive, and the sender detects a loss.' },
        { id: 'd', text: 'The sender retransmits the lost segment and cuts the window to 70%.' },
        { id: 'e', text: 'The window grows again, more slowly than in slow start.' },
      ],
      explanation:
        'Slow start grows fast until loss. CUBIC then reduces the window by 30% and grows it with a cubic curve. A timeout, unlike duplicate ACKs, resets the window to a small value.',
    },
    {
      id: '03.2.r5',
      type: 'choice',
      exercise: 'recall',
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
    'Large responses on new or idle connections include slow start rounds in the budget.',
    'Every client sets a connect timeout of several RTTs, not the 127 s kernel default and not one RTT.',
    'Retries have a total deadline, so that packet loss does not multiply load.',
    'Bulk transfers on long paths have buffers sized to the bandwidth-delay product.',
  ],
  glossary: [
    'tcp',
    'round-trip-time',
    'three-way-handshake',
    'retransmission-timeout',
    'receive-window',
    'bandwidth-delay-product',
    'congestion-window',
    'slow-start',
    'mtu',
    'mss',
  ],
};
