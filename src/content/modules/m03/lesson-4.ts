import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-five-tuple',
    title: 'One listening port, many connections',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'process', label: 'Conn 1', sub: '10.0.3.21:40112', col: 0, row: 0 },
      { id: 'c2', kind: 'process', label: 'Conn 2', sub: '10.0.3.21:40113', col: 0, row: 1 },
      { id: 'c3', kind: 'process', label: 'Conn 3', sub: '10.0.9.8:40112', col: 0, row: 2 },
      { id: 'lst', kind: 'service', label: 'Listener :443', sub: '10.0.12.7', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'c1', to: 'lst', kind: 'sync', label: 'tcp' },
      { id: 'e2', from: 'c2', to: 'lst', kind: 'sync', label: 'tcp' },
      { id: 'e3', from: 'c3', to: 'lst', kind: 'sync', label: 'tcp' },
    ],
    groups: [
      { id: 'gp1', label: 'pod 10.0.3.21', col: 0, row: 0, w: 1, h: 2 },
      { id: 'gp2', label: 'pod 10.0.9.8', col: 0, row: 2, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'Each connection has a unique five-tuple: protocol, source IP, source port, destination IP and destination port.',
        active: ['c1', 'c2', 'lst', 'e1', 'e2'],
      },
      {
        caption: 'Conn 3 uses the same source port as Conn 1. The source IP is different, so the tuple is still unique.',
        active: ['c1', 'c3', 'e1', 'e3'],
      },
      {
        caption: 'The server uses port 443 for every connection. A server does not use up its own ports when it accepts connections.',
        active: ['lst', 'e1', 'e2', 'e3'],
      },
    ],
  },
  {
    id: 'd03-tcp-close',
    title: 'TCP close sequence and states',
    cols: 3,
    rows: 6,
    nodes: [
      { id: 'a0', kind: 'client', label: 'Client', sub: 'FIN_WAIT_1', col: 0, row: 0 },
      { id: 'b1', kind: 'service', label: 'Server', sub: 'CLOSE_WAIT', col: 2, row: 1 },
      { id: 'a2', kind: 'client', label: 'Client', sub: 'FIN_WAIT_2', col: 0, row: 2 },
      { id: 'b3', kind: 'service', label: 'Server', sub: 'LAST_ACK', col: 2, row: 3 },
      { id: 'a4', kind: 'client', label: 'Client', sub: 'TIME_WAIT 60 s', col: 0, row: 4 },
      { id: 'b5', kind: 'service', label: 'Server', sub: 'CLOSED', col: 2, row: 5 },
    ],
    edges: [
      { id: 'fin1', from: 'a0', to: 'b1', kind: 'sync', label: 'FIN' },
      { id: 'ack1', from: 'b1', to: 'a2', kind: 'reply', label: 'ACK' },
      { id: 'cl', from: 'b1', to: 'b3', kind: 'link', label: 'app close()' },
      { id: 'fin2', from: 'b3', to: 'a4', kind: 'sync', label: 'FIN' },
      { id: 'ack2', from: 'a4', to: 'b5', kind: 'reply', label: 'ACK' },
    ],
    groups: [
      { id: 'gca', label: 'active closer', col: 0, row: 0, w: 1, h: 6 },
      { id: 'gsb', label: 'passive closer', col: 2, row: 0, w: 1, h: 6 },
    ],
    steps: [
      {
        caption: 'The client application calls `close()`. The kernel sends FIN and moves to FIN_WAIT_1. The client is the active closer.',
        active: ['a0', 'b1', 'fin1'],
        packet: 'fin1',
      },
      {
        caption: 'The server kernel acknowledges the FIN and moves to CLOSE_WAIT. It now waits for its own application to call `close()`.',
        active: ['b1', 'a2', 'ack1'],
        packet: 'ack1',
      },
      {
        caption: 'The server application calls `close()`. If it never does, the socket stays in CLOSE_WAIT forever. That is a leak.',
        active: ['b1', 'b3', 'cl'],
      },
      {
        caption: 'The server sends its FIN and moves to LAST_ACK. The client moves to TIME_WAIT when the FIN arrives.',
        active: ['b3', 'a4', 'fin2'],
        packet: 'fin2',
      },
      {
        caption: 'The client sends the last ACK. The server is CLOSED. The client keeps the tuple in TIME_WAIT for 60 s.',
        active: ['a4', 'b5', 'ack2'],
        packet: 'ack2',
      },
    ],
  },
  {
    id: 'd03-close-quiz',
    title: 'Name the states in a TCP close',
    cols: 3,
    rows: 6,
    nodes: [
      { id: 'qa', kind: 'client', label: 'Client', sub: 'State A', col: 0, row: 0 },
      { id: 'qb', kind: 'service', label: 'Server', sub: 'State B', col: 2, row: 1 },
      { id: 'qc', kind: 'client', label: 'Client', sub: 'State C', col: 0, row: 2 },
      { id: 'qd', kind: 'service', label: 'Server', sub: 'State D', col: 2, row: 3 },
      { id: 'qe', kind: 'client', label: 'Client', sub: 'State E', col: 0, row: 4 },
      { id: 'qf', kind: 'service', label: 'Server', sub: 'CLOSED', col: 2, row: 5 },
    ],
    edges: [
      { id: 'q1', from: 'qa', to: 'qb', kind: 'sync', label: 'FIN' },
      { id: 'q2', from: 'qb', to: 'qc', kind: 'reply', label: 'ACK' },
      { id: 'q3', from: 'qb', to: 'qd', kind: 'link', label: 'app close()' },
      { id: 'q4', from: 'qd', to: 'qe', kind: 'sync', label: 'FIN' },
      { id: 'q5', from: 'qe', to: 'qf', kind: 'reply', label: 'ACK' },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'port',
    term: 'Port',
    definition:
      'A 16-bit number, from 0 to 65,535, that identifies a socket on a host for TCP or UDP. Ports below 1024 are privileged on Linux.',
  },
  {
    id: 'socket',
    term: 'Socket',
    definition:
      'The kernel object for one end of a network connection or one listening endpoint. The process holds it as a file descriptor.',
  },
  {
    id: 'five-tuple',
    term: 'Five-tuple',
    definition:
      'Protocol, source IP, source port, destination IP and destination port. It identifies one connection. No two open connections on a host have the same five-tuple.',
  },
  {
    id: 'ephemeral-port',
    term: 'Ephemeral port',
    definition:
      'A source port that the kernel picks for an outbound connection. On Linux the default range is 32768 to 60999, which is 28,232 ports.',
    aws: 'NAT gateway port allocation (55,000 per destination)',
  },
  {
    id: 'time-wait',
    term: 'TIME_WAIT',
    definition:
      'The state of the side that closed a TCP connection first. Linux keeps the tuple for 60 s, so that late segments of the old connection do not enter a new one.',
  },
  {
    id: 'close-wait',
    term: 'CLOSE_WAIT',
    definition:
      'The state of a socket whose peer has closed, while the local application has not called `close()` yet. Many sockets in this state show a socket leak in the application.',
  },
];

export const lesson: Lesson = {
  id: '03.4',
  title: 'Ports, sockets, and connection states',
  minutes: 25,
  objectives: [
    'Identify TIME_WAIT build-up and ephemeral port exhaustion from connection-state data.',
    'Calculate the maximum rate of new connections from one host to one destination.',
    'Identify a socket leak from CLOSE_WAIT counts.',
  ],
  pretest: [
    {
      id: '03.4.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A server listens on port 443 and has 50,000 open connections. How is each connection identified?',
      options: [
        {
          id: 'a',
          text: 'By the five-tuple: protocol, source IP, source port, destination IP and destination port.',
          correct: true,
          why: 'All five values together are unique. The server port is the same for all connections.',
        },
        {
          id: 'b',
          text: 'By a separate server port for each connection.',
          correct: false,
          why: 'The server keeps port 443 for every accepted connection. Engineers who believe this expect a 65,535 limit on the server side, which does not exist.',
        },
        {
          id: 'c',
          text: 'By the client IP address only.',
          correct: false,
          why: 'One client IP can open many connections. The source port tells them apart.',
        },
      ],
      explanation:
        'A connection is a five-tuple. The limit on ports applies to the side that opens connections, because it needs a new source port for each one.',
    },
    {
      id: '03.4.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A client opens a new TCP connection to one server for every request, and the client closes it after the response. It sends 1,000 requests per second. What builds up?',
      options: [
        {
          id: 'a',
          text: 'TIME_WAIT sockets on the client, until they fill the ephemeral port range.',
          correct: true,
          why: 'The side that closes first holds TIME_WAIT for 60 s on Linux. The load needs 1,000 × 60 = 60,000 tuples, but only 28,232 default ephemeral ports exist. New connections then fail.',
        },
        {
          id: 'b',
          text: 'TIME_WAIT sockets on the server.',
          correct: false,
          why: 'The server would hold TIME_WAIT only if it closed first. Here the client closes first.',
        },
        {
          id: 'c',
          text: 'Nothing, because closed connections free their ports at once.',
          correct: false,
          why: 'The tuple stays reserved during TIME_WAIT. This is the most common wrong belief behind port exhaustion.',
        },
      ],
      explanation:
        'The active closer holds TIME_WAIT. On a client, each TIME_WAIT tuple blocks one ephemeral port for that destination.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A checkout pod calls a fraud-score service at `10.0.12.7:443` through an internal load balancer. A library upgrade turned off connection reuse. At 520 requests per second per pod, about 10% of calls fail.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'checkout pod logs and ss -s',
        language: 'log',
        lines: [
          '{"level":"error","msg":"fraud score failed","err":"connect EADDRNOTAVAIL 10.0.12.7:443 - Local (0.0.0.0:0)"}',
          '$ ss -s',
          'TCP:   29874 (estab 1203, closed 28511, orphaned 0, timewait 28498)',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The pod has about 28,500 sockets in TIME_WAIT, almost all to one destination. It has no free source ports for that destination. The incident lead must find this in minutes, from connection-state data.',
    },
  ],
  segments: [
    {
      id: '03.4.s1',
      heading: 'Ports, sockets and the five-tuple',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:port}} is a 16-bit number. A {{term:socket}} is the kernel object for one endpoint, and the process holds it as a {{term:file-descriptor}}. A listening socket waits for new connections. Each accepted connection gets its own socket.',
        },
        {
          kind: 'p',
          text: 'The {{term:five-tuple}} identifies a connection. The server port stays the same for every connection. The client needs a different source port for each connection to the same destination IP and port.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-five-tuple',
          caption: 'Port limits apply per tuple. One listener can hold hundreds of thousands of connections.',
        },
      ],
    },
    {
      id: '03.4.s2',
      heading: 'Connection states',
      blocks: [
        {
          kind: 'p',
          text: 'The kernel keeps a state for every TCP socket. `ss -tan` shows it. Most states last milliseconds. Large counts in a state that should be short show a problem.',
        },
        {
          kind: 'table',
          head: ['State', 'Meaning', 'Large count means'],
          rows: [
            ['LISTEN', 'Waits for connections', 'Not a count problem'],
            ['SYN-SENT', 'Client sent SYN, no reply yet', 'Destination down or packets dropped'],
            ['SYN-RECV', 'Server sent SYN-ACK', 'SYN flood or a slow final ACK'],
            ['ESTAB', 'Open, data can flow', 'Normal, compare with pool size'],
            ['CLOSE-WAIT', 'Peer closed, app has not closed', 'Socket leak in the application'],
            ['TIME-WAIT', 'Closed, tuple reserved for 60 s', 'High rate of new connections'],
          ],
        },
        {
          kind: 'diagram',
          diagramId: 'd03-tcp-close',
          caption: 'The side that sends the first FIN ends in TIME_WAIT. The other side passes through CLOSE_WAIT.',
        },
      ],
    },
    {
      id: '03.4.s3',
      heading: 'Why TIME_WAIT exists',
      blocks: [
        {
          kind: 'p',
          text: '{{term:time-wait}} has two jobs. It keeps the tuple, so that a late segment from the old connection cannot enter a new connection with the same tuple. It also lets the closer send the last ACK again if the peer did not get it.',
        },
        {
          kind: 'p',
          text: 'Linux keeps TIME_WAIT for 60 s. The sysctl `net.ipv4.tcp_fin_timeout` does not change this. It sets the time for the FIN_WAIT_2 state of orphaned sockets.',
        },
        {
          kind: 'ask',
          question: 'A server closes idle client connections first. Where does TIME_WAIT build up, and is that a port problem?',
          answer:
            'It builds up on the server, because the server is the active closer. It costs a small amount of kernel memory for each socket. It does not exhaust ports, because the server port stays 443 and the client ports differ.',
        },
      ],
    },
    {
      id: '03.4.s4',
      heading: 'Ephemeral port exhaustion',
      blocks: [
        {
          kind: 'p',
          text: 'For each outbound connection, the kernel picks an {{term:ephemeral-port}} from `net.ipv4.ip_local_port_range`. The Linux default is 32768 to 60999: 28,232 ports for each destination IP and port. When all of them are in use or in TIME_WAIT, `connect()` fails with `EADDRNOTAVAIL`.',
        },
        {
          kind: 'table',
          head: ['Quantity', 'Formula', 'Default value'],
          rows: [
            ['Ports per destination', '60999 - 32768 + 1', '28,232'],
            ['TIME_WAIT count', 'new connections/s × 60 s', 'rate dependent'],
            ['Max new connections/s', '28,232 / 60 s', 'about 470 per second'],
            ['AWS NAT gateway', 'per unique destination', '55,000 at the same time'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A NAT gateway or an egress proxy puts the connections of many pods behind one source IP. The limit then applies to all of them together.',
        },
      ],
    },
    {
      id: '03.4.s5',
      heading: 'Fixes, from best to worst',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Reuse connections with a {{term:connection-pool}}. This removes most new connections and most TIME_WAIT sockets.',
            'Add destination IPs, for example more load balancer addresses. Each destination tuple has its own port range.',
            'Set `net.ipv4.tcp_tw_reuse = 1` on clients. The kernel then reuses a TIME_WAIT tuple for a new outbound connection, with timestamps for safety. The Linux 6.x default is 2, which means loopback only.',
            'Widen `ip_local_port_range`, but keep it above every port that a local service listens on.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not close connections with `SO_LINGER` set to 0 to avoid TIME_WAIT. The socket sends a RST, and the peer can lose data that is still in flight. `tcp_tw_recycle` was removed in Linux 4.12, because it broke clients behind NAT.',
        },
      ],
    },
    {
      id: '03.4.s6',
      heading: 'CLOSE_WAIT leaks and the listen backlog',
      blocks: [
        {
          kind: 'p',
          text: '{{term:close-wait}} means that the peer closed and the local application did not. Only the application can leave this state. A growing count is a socket leak, often a code path that does not release a connection after an error.',
        },
        {
          kind: 'p',
          text: 'The {{term:accept-queue|accept queue}} holds connections that finished the handshake. If the application does not call `accept()` fast enough, the queue fills, and the kernel drops new handshakes. The clients then retry the SYN after 1 s and 3 s.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'ss output on an API host',
            language: 'shell',
            lines: [
              '$ ss -Htan state close-wait | wc -l',
              '4127',
              '$ ss -lnt sport = :8080',
              'State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port',
              'LISTEN  512     511     0.0.0.0:8080        0.0.0.0:*',
              '$ nstat -az TcpExtListenOverflows',
              'TcpExtListenOverflows           18342              0.0',
            ],
          },
        },
        {
          kind: 'p',
          text: 'For a LISTEN socket, `Recv-Q` is the current accept queue and `Send-Q` is its limit. Here the queue is full: 512 waiting connections against a limit of 511. The Node.js default backlog is 511, even when `somaxconn` is 4096.',
        },
      ],
    },
  ],
  worked: {
    title: 'Find the maximum safe call rate per pod',
    problem: [
      {
        kind: 'p',
        text: 'A pod opens a new connection for each call to one destination, `10.0.12.7:443`, and closes it first. Normal load is 300 calls per second. Peak load is 600. The kernel settings are default.',
      },
    ],
    steps: [
      {
        text: 'Find the port range: `ip_local_port_range` is 32768 to 60999, so 60999 - 32768 + 1 = 28,232 ports for this destination.',
        fade: 1,
      },
      {
        text: 'Find TIME_WAIT at normal load: 300 per second × 60 s = 18,000 tuples. That is 64% of the range.',
        fade: 1,
      },
      {
        text: 'Find TIME_WAIT at peak: 600 × 60 = 36,000 tuples. That is more than 28,232, so `connect()` fails with `EADDRNOTAVAIL`.',
        fade: 0,
      },
      {
        text: 'Find the maximum rate: 28,232 / 60 ≈ 470 new connections per second, minus the open connections.',
        fade: 2,
      },
      {
        text: 'Select the fix: reuse connections. A pool of 50 connections serves 600 calls per second at 20 ms each, with no new connections at steady state.',
        fade: 0,
      },
    ],
    result:
      'The pod fails above about 470 calls per second. Connection reuse removes the limit. Kernel settings only move it.',
  },
  failureModes: [
    {
      title: 'Ephemeral port exhaustion',
      symptom: 'Calls to one dependency fail at peak. Calls to other dependencies from the same pod work.',
      signals:
        'Logs show `connect EADDRNOTAVAIL`. `ss -s` shows `timewait` close to 28,000. On AWS, the NAT gateway metric `ErrorPortAllocation` is above 0.',
      fix: 'Reuse connections. Roll back any change that turned off reuse. Alert when TIME_WAIT to one destination is above 50% of the port range.',
    },
    {
      title: 'CLOSE_WAIT leak',
      symptom: 'A service slowly loses capacity over hours or days. A restart fixes it for a while.',
      signals:
        '`ss -Htan state close-wait | wc -l` grows without limit. The process fd count grows to its limit, then logs show `accept EMFILE` or `EMFILE: too many open files`.',
      fix: 'Find the code path that does not release a connection. Often it is an error path, or a response stream that nobody consumes. Close or release the socket in a `finally` block.',
    },
    {
      title: 'Accept queue overflow',
      symptom: 'Under bursts, some requests take 1 s or 3 s longer, while server CPU looks normal on average.',
      signals:
        '`TcpExtListenOverflows` and `TcpExtListenDrops` increase. `ss -lnt` shows `Recv-Q` equal to `Send-Q` on the listening socket.',
      fix: 'Find why `accept()` is slow, for example a blocked event loop. Increase the backlog in `listen()` and in `net.core.somaxconn`. Add capacity for the burst.',
    },
  ],
  drill: {
    id: '03.4.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote kernel tuning to fix `EADDRNOTAVAIL` on an egress proxy. Mark the settings that do not work as the comments claim, or that cause a new failure.',
    artifact: {
      title: '/etc/sysctl.d/90-egress-proxy.conf',
      language: 'shell',
      lines: [
        '# Agent: fix "connect EADDRNOTAVAIL" on the egress proxy.',
        '# Envoy listens on :10000, admin on :15000, node exporter on :9100.',
        '',
        '# More ephemeral ports: use everything above the privileged range.',
        'net.ipv4.ip_local_port_range = 1024 65535',
        '',
        '# Reuse TIME_WAIT sockets for new outbound connections.',
        'net.ipv4.tcp_tw_reuse = 1',
        '',
        '# Shorten TIME_WAIT from 60 s to 5 s.',
        'net.ipv4.tcp_fin_timeout = 5',
        '',
        '# Cap TIME_WAIT sockets so they cannot use up the port range.',
        'net.ipv4.tcp_max_tw_buckets = 2000',
        '',
        '# Keep the accept queue limit and SYN cookies explicit (both are defaults).',
        'net.core.somaxconn = 4096',
        'net.ipv4.tcp_syncookies = 1',
      ],
    },
    defects: [
      {
        lines: [5],
        title: 'The port range includes the ports of local listeners',
        why: 'The range contains 9100, 10000 and 15000. After a restart of Envoy or the exporter, an outbound connection can hold that port first. The listener then fails with `EADDRINUSE` and does not start.',
        fix: 'Start the range above all listener ports, or add them to `net.ipv4.ip_local_reserved_ports = 9100,10000,15000`.',
      },
      {
        lines: [11],
        title: '`tcp_fin_timeout` does not shorten TIME_WAIT',
        why: 'This sysctl controls FIN_WAIT_2 for orphaned sockets. Linux keeps TIME_WAIT for 60 s. The team believes the problem is fixed, and it returns at the next peak.',
        fix: 'Remove the line and the wrong comment. Fix the cause with connection reuse to the upstreams.',
      },
      {
        lines: [14],
        title: 'A low TIME_WAIT cap removes protection and hides the cause',
        why: 'Above 2,000 sockets, the kernel closes new sockets without TIME_WAIT and logs `TCP: time wait bucket table overflow`. Late segments can then enter a new connection with the same tuple. The real connection churn stays invisible.',
        fix: 'Keep the default. Measure the rate of new connections and decrease it.',
      },
    ],
    decoys: [
      {
        lines: [8],
        why: '`tcp_tw_reuse = 1` is safe for outbound connections when TCP timestamps are on, which is the default. It helps an egress proxy.',
      },
      {
        lines: [17, 18],
        why: '4096 is the default for `somaxconn` since Linux 5.4, and SYN cookies are on by default. The lines do what the comment says, and they are harmless.',
      },
    ],
    explanation:
      'Kernel tuning is the last fix for port exhaustion, not the first. Check each sysctl against what it controls. The durable fix is fewer new connections.',
  },
  retrieval: [
    {
      id: '03.4.r1',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A Linux host has the default `ip_local_port_range` of 32768 to 60999. It opens connections to one destination IP and port, and it closes them first. What is the maximum sustained rate of new connections per second?',
      unit: 'connections/s',
      answer: 470,
      tolerance: { kind: 'abs', value: 10 },
      steps: [
        'Port count: 60999 - 32768 + 1 = 28,232.',
        'Each closed connection keeps its port in TIME_WAIT for 60 s.',
        '28,232 / 60 ≈ 470 new connections per second.',
      ],
      explanation:
        'The limit is per destination tuple and per source IP. Connection reuse is the fix, because it removes the new connections.',
    },
    {
      id: '03.4.r2',
      proofs: ['a'],
      type: 'match',
      exercise: 'label',
      diagramId: 'd03-close-quiz',
      prompt: 'The diagram shows a TCP close. The client closes first. Match each marked state to its name.',
      pairs: [
        { id: 'a', left: 'State A', right: 'FIN_WAIT_1' },
        { id: 'b', left: 'State B', right: 'CLOSE_WAIT' },
        { id: 'c', left: 'State C', right: 'FIN_WAIT_2' },
        { id: 'd', left: 'State D', right: 'LAST_ACK' },
        { id: 'e', left: 'State E', right: 'TIME_WAIT' },
      ],
      explanation:
        'The active closer goes through FIN_WAIT_1, FIN_WAIT_2 and TIME_WAIT. The passive closer goes through CLOSE_WAIT and LAST_ACK, and it waits for its application to call `close()`.',
    },
    {
      id: '03.4.r3',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An API host shows 4,127 sockets in CLOSE_WAIT, and the count grew all week. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The application does not close sockets after the peer closes them.',
          correct: true,
          why: 'Only the local application can leave CLOSE_WAIT, by calling `close()`. A growing count is a leak in the code.',
        },
        {
          id: 'b',
          text: 'The host opens too many new outbound connections.',
          correct: false,
          why: 'A high rate of new connections makes TIME_WAIT grow, not CLOSE_WAIT.',
        },
        {
          id: 'c',
          text: 'The kernel TIME_WAIT timeout is too long.',
          correct: false,
          why: 'TIME_WAIT is a different state, on the active closer. No kernel timeout ends CLOSE_WAIT.',
        },
        {
          id: 'd',
          text: 'The peers are slow to send their FIN.',
          correct: false,
          why: 'The peer has already sent its FIN. That is how the socket entered CLOSE_WAIT.',
        },
      ],
      explanation:
        'CLOSE_WAIT is an application bug. Kernel tuning does not fix it. Find the code path that keeps the socket open.',
    },
    {
      id: '03.4.r4',
      proofs: ['b'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'An agent sets `net.ipv4.tcp_fin_timeout = 5` "to shorten TIME_WAIT to 5 seconds". What does the setting control?',
      options: [
        {
          id: 'a',
          text: 'It sets the timeout of FIN_WAIT_2 for orphaned sockets. TIME_WAIT stays 60 s.',
          correct: true,
          why: 'The name is misleading, and many tuning guides repeat the same mistake. The TIME_WAIT duration on Linux is fixed.',
        },
        {
          id: 'b',
          text: 'It shortens TIME_WAIT to 5 s, as the agent says.',
          correct: false,
          why: 'This is the common misunderstanding. Port exhaustion continues, and the team thinks it is fixed.',
        },
        {
          id: 'c',
          text: 'It closes idle ESTABLISHED connections after 5 s.',
          correct: false,
          why: 'Idle connections are a matter for keepalive settings and application timeouts, not for this sysctl.',
        },
      ],
      explanation:
        'Check what a sysctl controls before you accept it as a fix. For TIME_WAIT build-up, decrease the rate of new connections.',
    },
    {
      id: '03.4.r5',
      proofs: ['a', 'd'],
      type: 'drill',
      exercise: 'drill',
      prompt: 'You lead an incident on the checkout service. Use the data in each step to decide.',
      steps: [
        {
          id: 's1',
          situation: [
            {
              kind: 'p',
              text: 'At 12:03 a deploy upgraded the HTTP client library. At 12:04 the error rate of calls to the fraud-score service started to increase.',
            },
            {
              kind: 'metric',
              chart: {
                title: 'Fraud-score call errors, one pod',
                unit: '%',
                x: ['12:00', '12:01', '12:02', '12:03', '12:04', '12:05', '12:06', '12:07'],
                series: [{ label: 'errors', points: [0.1, 0.1, 0.1, 0.2, 2.5, 7.9, 8.4, 8.2] }],
                threshold: { value: 1, label: 'SLO budget' },
              },
            },
            {
              kind: 'metric',
              chart: {
                title: 'Sockets in TIME_WAIT, one pod',
                unit: 'sockets',
                x: ['12:00', '12:01', '12:02', '12:03', '12:04', '12:05', '12:06', '12:07'],
                series: [{ label: 'time-wait', points: [310, 305, 320, 4100, 24800, 28100, 28200, 28200] }],
                threshold: { value: 28232, label: 'port range' },
              },
            },
          ],
          prompt: 'What is your first hypothesis?',
          options: [
            {
              id: 'a',
              text: 'The new library opens a new connection per call, and the pod runs out of ephemeral ports.',
              correct: true,
              why: 'TIME_WAIT jumps at the deploy and stops at the size of the port range. The errors start when the range is full.',
            },
            {
              id: 'b',
              text: 'The fraud-score service is overloaded.',
              correct: false,
              why: 'Overload shows as latency and server errors. It does not make TIME_WAIT on the client stop at 28,232.',
            },
            {
              id: 'c',
              text: 'DNS for the fraud-score service fails.',
              correct: false,
              why: 'A DNS failure prevents connections, so TIME_WAIT would fall, not rise.',
            },
          ],
        },
        {
          id: 's2',
          situation: [
            {
              kind: 'artifact',
              artifact: {
                title: 'checkout pod',
                language: 'log',
                lines: [
                  '{"time":"12:06:11.204","level":"error","err":"connect EADDRNOTAVAIL 10.0.12.7:443 - Local (0.0.0.0:0)"}',
                  '{"time":"12:06:11.209","level":"error","err":"connect EADDRNOTAVAIL 10.0.12.7:443 - Local (0.0.0.0:0)"}',
                  '$ ss -tan state time-wait | awk \'{print $4}\' | sort | uniq -c | sort -rn | head -1',
                  '  28187 10.0.12.7:443',
                ],
              },
            },
          ],
          prompt: 'The hypothesis is confirmed. What is the best mitigation now?',
          options: [
            {
              id: 'a',
              text: 'Roll back the deploy of the HTTP client library.',
              correct: true,
              why: 'The rollback removes the cause, and the TIME_WAIT sockets expire within 60 s. It is fast and known to be safe.',
            },
            {
              id: 'b',
              text: 'Push a sysctl change with `tcp_fin_timeout = 5`.',
              correct: false,
              why: 'This setting does not change TIME_WAIT. You lose time, and the errors continue.',
            },
            {
              id: 'c',
              text: 'Restart all checkout pods.',
              correct: false,
              why: 'New pods start with free ports, but the code is the same. The range fills again within about a minute, and the restarts drop requests.',
            },
          ],
        },
        {
          id: 's3',
          situation: [
            {
              kind: 'p',
              text: 'After the rollback, errors return to 0.1%. You write the postmortem.',
            },
          ],
          prompt: 'Which prevention action has the most value?',
          options: [
            {
              id: 'a',
              text: 'A test that checks connection reuse in the client, plus an alert on TIME_WAIT per destination above 50% of the port range.',
              correct: true,
              why: 'The test catches the regression before deploy. The alert gives early warning with time to act.',
            },
            {
              id: 'b',
              text: 'Widen the port range to 1024 to 65535 on all nodes.',
              correct: false,
              why: 'This only moves the limit, and it can take ports that local services need. The regression would still reach production.',
            },
            {
              id: 'c',
              text: 'Add a rule that library upgrades need two reviewers.',
              correct: false,
              why: 'More review does not make this behavior visible. A test and an alert detect it every time.',
            },
          ],
        },
      ],
      debrief: [
        'A state count that stops at a fixed number points to a limit. Here the limit was 28,232 ports.',
        'Roll back first when a deploy matches the start of the incident. Investigate after the users are safe.',
        'Prevention must detect the behavior, not only add process.',
      ],
      explanation:
        'Ephemeral port exhaustion shows as TIME_WAIT at the size of the port range and `EADDRNOTAVAIL` in logs. Connection reuse is the durable fix.',
    },
  ],
  checklist: [
    'Clients to the same destination reuse connections. No code opens a new connection per request at high rates.',
    'The design states the rate of new connections per source IP and per destination, and it is below 470 per second with default settings.',
    'Kernel tuning matches what each sysctl controls. No `tcp_fin_timeout` change claims to shorten TIME_WAIT.',
    'The ephemeral port range does not include ports of local listeners.',
    'Every error path releases or closes its socket, and monitoring tracks CLOSE_WAIT counts.',
    'The listen backlog in the application and `somaxconn` fit the expected bursts.',
  ],
  glossary: ['port', 'socket', 'five-tuple', 'ephemeral-port', 'time-wait', 'close-wait'],
};
