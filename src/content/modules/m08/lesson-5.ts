import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'server-sent-events',
    term: 'Server-sent events (SSE)',
    definition:
      'One HTTP response that stays open with the `text/event-stream` content type. The server writes events to it, and the client cannot send on it. Clients reconnect on their own.',
  },
  {
    id: 'last-event-id',
    term: 'Last-Event-ID',
    definition:
      'The request header that an SSE client sends when it reconnects. It holds the `id:` of the last event it got, so the server can resume after that event.',
  },
  {
    id: 'websocket',
    term: 'WebSocket',
    definition:
      'A protocol that turns one HTTP connection into a two-way channel of frames. It has ping and pong frames, but no built-in reconnect or resume.',
    aws: 'API Gateway WebSocket APIs (10 min idle, 2 h maximum)',
    gcp: 'Cloud Run (WebSocket support, request timeout up to 60 min)',
    azure: 'Azure Web PubSub',
  },
  {
    id: 'websocket-upgrade',
    term: 'WebSocket upgrade',
    definition:
      'The HTTP/1.1 `GET` with `Upgrade: websocket` that starts a WebSocket. The server answers `101 Switching Protocols`, and the connection then carries frames.',
  },
  {
    id: 'heartbeat',
    term: 'Heartbeat',
    definition:
      'A small message sent at a fixed interval on an idle connection. It keeps balancer idle timers from closing the connection, and it finds dead peers.',
  },
  {
    id: 'message-fan-out',
    term: 'Message fan-out',
    definition:
      'Sending one published message to every subscriber or connection that wants it. Fan-out work = published messages per second × subscribers per message.',
  },
  {
    id: 'pubsub-backplane',
    term: 'Pub/sub backplane',
    definition:
      'A publish channel that all push nodes subscribe to. A message for any user reaches every node, and the node that holds the connection sends it.',
    aws: 'ElastiCache for Redis (Pub/Sub)',
    gcp: 'Memorystore for Redis',
    azure: 'Azure Cache for Redis',
  },
  {
    id: 'reconnect-storm',
    term: 'Reconnect storm',
    definition:
      'Many clients reconnect within seconds after a node or a network path fails. Each reconnect costs a handshake, an auth lookup, and a resync, so the backends get a load spike.',
  },
  {
    id: 'close-code',
    term: 'WebSocket close code',
    definition:
      'The number in a WebSocket close frame that says why the connection ends. Examples: `1000` normal, `1008` policy violation, `1012` service restart, `1013` try again later.',
  },
  {
    id: 'slow-consumer',
    term: 'Slow consumer',
    definition:
      'A client that reads messages slower than the server sends them. Its send buffer on the server grows until a limit stops it.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd08-5-sse-vs-ws',
    title: 'SSE and WebSocket through one balancer',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'c1', kind: 'client', label: 'status client', sub: 'SSE', col: 0, row: 0 },
      { id: 'c2', kind: 'client', label: 'courier app', sub: 'WebSocket', col: 0, row: 2 },
      { id: 'lb', kind: 'balancer', label: 'ALB', sub: 'idle 60 s', col: 1, row: 1 },
      { id: 'sv', kind: 'service', label: 'push service', col: 3, row: 1 },
      { id: 'nt', kind: 'note', label: '1 socket + 1 fd', sub: 'per connection', col: 3, row: 2 },
    ],
    edges: [
      { id: 'a', from: 'c1', to: 'lb', kind: 'sync', label: 'GET /events' },
      { id: 'u', from: 'c2', to: 'lb', kind: 'sync', label: 'Upgrade 101' },
      { id: 'k', from: 'lb', to: 'sv', kind: 'link', label: 'open sockets' },
      { id: 'r', from: 'sv', to: 'c1', kind: 'reply', label: 'event-stream' },
    ],
    steps: [
      {
        caption: 'The SSE client sends a normal `GET`. The server answers with `text/event-stream` and does not end the response.',
        active: ['c1', 'lb', 'sv', 'a'],
        packet: 'a',
      },
      {
        caption: 'The server writes events with `id:` and `data:` lines. After a drop, the client sends `Last-Event-ID` to resume.',
        active: ['sv', 'c1', 'r'],
        packet: 'r',
      },
      {
        caption: 'The courier app sends `GET` with `Upgrade: websocket`. The server answers `101`, and both sides send frames.',
        active: ['c2', 'lb', 'sv', 'u', 'k'],
        packet: 'u',
      },
      {
        caption: 'Both connections stay open and hold one socket and one file descriptor each. The ALB closes any connection with no bytes for 60 s.',
        active: ['lb', 'nt', 'k'],
      },
    ],
  },
  {
    id: 'd08-5-fanout-backplane',
    title: 'A backplane carries each message to the right node',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'or', kind: 'service', label: 'orders', sub: 'publisher', col: 0, row: 1 },
      { id: 'rd', kind: 'queue', label: 'Redis Pub/Sub', sub: 'at most once', col: 1, row: 1 },
      { id: 'w1', kind: 'service', label: 'ws-1', col: 2, row: 0 },
      { id: 'w2', kind: 'service', label: 'ws-2', sub: 'holds user U', col: 2, row: 1 },
      { id: 'w3', kind: 'service', label: 'ws-3', col: 2, row: 2 },
      { id: 'u1', kind: 'client', label: 'user A', col: 3, row: 0 },
      { id: 'u2', kind: 'client', label: 'user U', col: 3, row: 1 },
      { id: 'u3', kind: 'client', label: 'user B', col: 3, row: 2 },
    ],
    edges: [
      { id: 'p', from: 'or', to: 'rd', kind: 'async', label: 'PUBLISH' },
      { id: 's1', from: 'rd', to: 'w1', kind: 'async' },
      { id: 's2', from: 'rd', to: 'w2', kind: 'async', label: 'message' },
      { id: 's3', from: 'rd', to: 'w3', kind: 'async' },
      { id: 'k1', from: 'w1', to: 'u1', kind: 'link' },
      { id: 'k2', from: 'w2', to: 'u2', kind: 'link', label: 'socket' },
      { id: 'k3', from: 'w3', to: 'u3', kind: 'link' },
    ],
    steps: [
      {
        caption: 'Orders publishes a status event for user U. It does not know which node holds the connection of U.',
        active: ['or', 'rd', 'p'],
        packet: 'p',
      },
      {
        caption: 'Redis sends the message to every subscribed node.',
        active: ['rd', 'w1', 'w2', 'w3', 's1', 's2', 's3'],
        packet: 's2',
      },
      {
        caption: 'Only ws-2 has a socket for U, so only ws-2 sends the event. The other nodes drop it.',
        active: ['w2', 'u2', 'k2'],
      },
      {
        caption: 'If ws-3 loses its Redis connection for a moment, it misses the message. Its clients must resume from their last event id.',
        active: ['w3', 's3'],
        failed: ['s3'],
      },
    ],
  },
  {
    id: 'd08-5-reconnect-storm',
    title: 'One node stops and its clients reconnect at once',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'cl', kind: 'client', label: 'clients', sub: '40,000 on ws-3', col: 0, row: 1 },
      { id: 'w1', kind: 'service', label: 'ws-1', col: 1, row: 0 },
      { id: 'w2', kind: 'service', label: 'ws-2', col: 1, row: 1 },
      { id: 'w3', kind: 'service', label: 'ws-3', sub: 'deploy restart', col: 1, row: 2 },
      { id: 'w4', kind: 'service', label: 'ws-4', col: 2, row: 0 },
      { id: 'w5', kind: 'service', label: 'ws-5', col: 2, row: 1 },
      { id: 'w6', kind: 'service', label: 'ws-6', col: 2, row: 2 },
      { id: 'db', kind: 'datastore', label: 'PostgreSQL', sub: 'session + resync', col: 3, row: 1 },
    ],
    edges: [
      { id: 'x3', from: 'cl', to: 'w3', kind: 'sync', label: 'was here' },
      { id: 'x1', from: 'cl', to: 'w1', kind: 'sync', label: 'reconnect' },
      { id: 'x2', from: 'cl', to: 'w2', kind: 'sync', label: 'reconnect' },
      { id: 'q4', from: 'w4', to: 'db', kind: 'sync' },
      { id: 'q5', from: 'w5', to: 'db', kind: 'sync', label: 'resync' },
      { id: 'q6', from: 'w6', to: 'db', kind: 'sync' },
    ],
    steps: [
      {
        caption: 'A deploy restarts ws-3. Its 40,000 connections close at the same moment.',
        active: ['w3', 'x3'],
        failed: ['w3'],
      },
      {
        caption: 'The clients reconnect at once with no delay: 40,000 handshakes in about 5 s, spread over the other nodes.',
        active: ['cl', 'w1', 'w2', 'x1', 'x2'],
        packet: 'x1',
      },
      {
        caption: 'Each reconnect does a session lookup and a resync query. Database load jumps from about 40 to 16,000 queries per second.',
        active: ['w4', 'w5', 'w6', 'db', 'q4', 'q5', 'q6'],
        failed: ['db'],
        packet: 'q5',
      },
      {
        caption: 'Queries time out, the handshakes fail, and the clients retry. A second wave arrives on top of the first.',
        active: ['cl', 'x1', 'x2', 'db'],
        failed: ['x1', 'x2'],
      },
      {
        caption: 'With full jitter, a drain over minutes, and a resume buffer, the same reconnects spread over 60 s and read memory, not the database.',
        active: ['cl', 'w1', 'w2', 'w4', 'w5', 'w6'],
      },
    ],
  },
  {
    id: 'd08-5-conn-budget',
    title: 'Four limits set the connections per node',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'n', kind: 'service', label: 'ws node', sub: '16 GB, 4 vCPU', col: 1, row: 1 },
      { id: 'fd', kind: 'note', label: 'fd limit', sub: 'LimitNOFILE', col: 0, row: 0 },
      { id: 'me', kind: 'note', label: 'memory', sub: '~50 KB per conn', col: 2, row: 0 },
      { id: 'cp', kind: 'note', label: 'CPU', sub: 'fan-out + pings', col: 0, row: 2 },
      { id: 'hr', kind: 'note', label: 'headroom', sub: 'one failed peer', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'n', to: 'fd', kind: 'link' },
      { id: 'e2', from: 'n', to: 'me', kind: 'link' },
      { id: 'e3', from: 'n', to: 'cp', kind: 'link' },
      { id: 'e4', from: 'n', to: 'hr', kind: 'link' },
    ],
  },
];

export const lesson: Lesson = {
  id: '08.5',
  title: 'Long-lived connections: SSE and WebSocket on the server',
  minutes: 25,
  objectives: [
    'Find the fan-out and reconnect-storm defects in a WebSocket design, and estimate connections per node.',
    'Select SSE or WebSocket for three push features, and state the reconnect and resume behavior that each gives.',
    'Predict the reconnect rate and the database load when one node with 40,000 connections stops.',
  ],
  pretest: [
    {
      id: '08.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A WebSocket service keeps a process-local map of user id to socket. It runs on 6 nodes behind a balancer. The orders service sends each push to one node, picked by the balancer. What share of pushes reach the user?',
      options: [
        {
          id: 'a',
          text: 'About 1 in 6, and the other pushes are dropped with no error.',
          correct: true,
          why: 'The push lands on a random node. Only the node that holds the user\'s socket finds it in its map. The other 5 nodes find nothing and drop the push silently.',
        },
        {
          id: 'b',
          text: 'All of them, because the balancer sends the push to the node of the user.',
          correct: false,
          why: 'The balancer does not know which node holds the socket of a user. It balances the push like any other request.',
        },
        {
          id: 'c',
          text: 'None, because the map is empty on all nodes.',
          correct: false,
          why: 'Each node fills its own map with its own connections. One node in 6 has the socket.',
        },
        {
          id: 'd',
          text: 'All of them, after a short delay, because the nodes share the map.',
          correct: false,
          why: 'A process-local map is not shared. Nothing copies it between nodes.',
        },
      ],
      explanation:
        'With 1 node, the design works in every test. With 2 or more, it needs a backplane or a connection registry.',
    },
    {
      id: '08.5.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A client loses its connection and reconnects 10 s later. Which protocol gives a resume of missed events with no extra application protocol?',
      options: [
        {
          id: 'a',
          text: 'SSE: the client sends `Last-Event-ID`, and the server resumes after that id.',
          correct: true,
          why: 'Reconnect and `Last-Event-ID` are part of the SSE standard. The server must still keep recent events to resume from.',
        },
        {
          id: 'b',
          text: 'WebSocket: the protocol replays frames that the client missed.',
          correct: false,
          why: 'WebSocket has no replay and no reconnect. The application must build both.',
        },
        {
          id: 'c',
          text: 'Both: TCP keeps the missed bytes for the new connection.',
          correct: false,
          why: 'A new connection is a new TCP stream. Bytes of the old stream are gone.',
        },
        {
          id: 'd',
          text: 'Neither: a resume always needs a full fetch from the database.',
          correct: false,
          why: 'A short buffer of recent events in memory or Redis can serve most resumes. A full database fetch is the cause of many reconnect storms.',
        },
      ],
      explanation: 'SSE has reconnect and resume in the standard. WebSocket gives a two-way channel, and the application owns reconnect and resume.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A live order-status service holds 240,000 WebSocket connections on 6 nodes. A deploy restarts one node at a time, so each restart drops 40,000 connections. Clients reconnect at once with no delay.',
    },
    {
      kind: 'p',
      text: 'Each reconnect does a session lookup and a "fetch missed events" query. Database CPU goes to 100%, reconnects time out, and clients retry again. The deploy stops at node 2, and the status pages of all customers show stale data for 20 minutes.',
    },
  ],
  segments: [
    {
      id: '08.5.s1',
      heading: 'SSE and WebSocket on the server',
      blocks: [
        {
          kind: 'p',
          text: '{{term:server-sent-events}} is one HTTP response that stays open, from server to client only. Each event can carry an `id:`. On reconnect the client sends {{term:last-event-id}}, and a `retry:` field sets its delay. On HTTP/2, an SSE response is one stream of a shared connection.',
        },
        {
          kind: 'p',
          text: 'A {{term:websocket}} starts with a {{term:websocket-upgrade}} and a `101` reply. Then both sides send frames, including ping and pong frames. It has no built-in reconnect or resume.',
        },
        { kind: 'diagram', diagramId: 'd08-5-sse-vs-ws', caption: 'Step through both protocols on one balancer.' },
        {
          kind: 'p',
          text: 'Both hold one socket and one {{term:file-descriptor}} per connection, as lesson 02.1 shows. A balancer {{term:idle-timeout}} closes quiet connections, so send a {{term:heartbeat}} below the timer. A proxy that buffers responses holds SSE events, so turn off buffering for the event route.',
        },
        {
          kind: 'table',
          head: ['Platform', 'Timer that closes the connection'],
          rows: [
            ['ALB', 'Idle timeout: default 60 s, maximum 4,000 s'],
            ['API Gateway WebSocket APIs', '10 min idle, 2 h maximum connection time'],
            ['Cloud Run', 'The request timeout, maximum 60 min'],
            ['GCP Application Load Balancer', 'Backend service timeout = maximum WebSocket lifetime (default 30 s)'],
          ],
        },
      ],
    },
    {
      id: '08.5.s2',
      heading: 'Fan-out across nodes',
      blocks: [
        {
          kind: 'p',
          text: 'Each connection stays on one node. A message for user U must reach the node that holds the connection of U. A local in-memory map of users to sockets works with 1 node, and it drops messages silently with 2 or more.',
        },
        { kind: 'diagram', diagramId: 'd08-5-fanout-backplane', caption: 'Step through one message from the publisher to the right node.' },
        {
          kind: 'p',
          text: 'Use a {{term:pubsub-backplane}}, such as Redis Pub/Sub, or a connection registry with direct routing. Redis Pub/Sub delivers at most once: a node that is disconnected misses messages. So clients resume from the last event id.',
        },
        {
          kind: 'p',
          text: '{{term:message-fan-out|Fan-out}} work = published messages per second × subscribers per message. A tenant channel with 5,000 listeners turns 20 events per second into 100,000 sends per second.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A subscribe message names a channel, such as `tenant:42:orders`. Check that the caller may read that channel on every subscribe. If the server trusts the channel name, any client can read any tenant\'s events.',
        },
      ],
    },
    {
      id: '08.5.s3',
      heading: 'Reconnect storms',
      blocks: [
        {
          kind: 'p',
          text: 'A node stop, a deploy, or a balancer change makes all its clients reconnect within seconds: a {{term:reconnect-storm}}. Each reconnect costs a TCP and TLS handshake, which the 03.8 card puts at 2 round trips. It also costs an auth lookup and a resync query.',
        },
        { kind: 'diagram', diagramId: 'd08-5-reconnect-storm', caption: 'Step through one node restart, the storm, and the controlled version.' },
        {
          kind: 'list',
          items: [
            'Client backoff with full {{term:retry-jitter|jitter}} and a random first delay, as lesson 05.7 shows.',
            'A server drain that closes connections over minutes with {{term:close-code}} `1012` (service restart).',
            'Resume from a short buffer of recent events, not a full database fetch.',
            'An admission cap on new connections per second per node. Reject the extra ones with `1013` (try again later).',
          ],
        },
        {
          kind: 'ask',
          question: 'After the storm, the 5 old nodes hold 48,000 connections each and the restarted node holds almost none. Why, and what fixes it?',
          answer:
            'Connections stay where they land, as with gRPC in lesson 08.1. The restarted node gets only new connections. A maximum connection age with jitter, for example 1 h ± 10 min, moves connections over time.',
        },
      ],
    },
    {
      id: '08.5.s4',
      heading: 'Connections per node',
      blocks: [
        {
          kind: 'p',
          text: 'Four limits set the target per node. Measure each one under load, because the values depend on the library, TLS, and message rate.',
        },
        { kind: 'diagram', diagramId: 'd08-5-conn-budget', caption: 'The lowest limit, minus headroom, is the target.' },
        {
          kind: 'table',
          head: ['Limit', 'Typical value', 'How to check'],
          rows: [
            ['Open files of the process', 'Set `LimitNOFILE` to 1,048,576', '`cat /proc/<pid>/limits`'],
            ['Memory per connection', '20–100 KB for an idle TLS connection: app buffers plus kernel socket buffers', 'RSS divided by connections, under load'],
            ['CPU', 'Heartbeats, TLS, and fan-out sends', 'CPU at the target message rate'],
            ['Headroom', 'Room to take the connections of one failed peer', 'Target × N ÷ (N − 1) stays below the lowest limit'],
          ],
        },
        {
          kind: 'p',
          text: 'A self-run proxy that opens many connections to one backend IP and port has another limit: {{term:ephemeral-port|ephemeral ports}} per source IP, as lesson 03.4 shows. The Linux default range 32768–60999 gives about 28,000 connections to one destination.',
        },
      ],
    },
  ],
  worked: {
    title: 'Node count for 300,000 connections',
    problem: [
      {
        kind: 'p',
        text: 'Estimate the node count for 300,000 concurrent WebSocket connections. The service must survive the loss of one node. Each node has 4 GB of memory for connections. A load test measured 50 KB per idle TLS connection and 2 messages per connection per second.',
      },
    ],
    steps: [
      {
        text: 'Memory: 4 GB ÷ 50 KB = 80,000 connections per node by memory.',
        fade: 0,
      },
      {
        text: 'Check the other limits. `LimitNOFILE` is 1,048,576, so it is not the limit. CPU at 80,000 × 2 = 160,000 sends per second needs a load test.',
        fade: 0,
      },
      {
        text: 'Set the per-node target to 50,000, below the memory limit of 80,000. The gap covers bursts above 2 messages per second and buffer growth that the load test did not show.',
        fade: 1,
      },
      { text: 'Nodes at full target: 300,000 ÷ 50,000 = 6 nodes.', fade: 0 },
      {
        text: 'Add one node for the loss of a node: 7 nodes hold about 43,000 each. After one loss, 6 nodes hold 50,000 each, which is the target.',
        fade: 2,
      },
      {
        text: 'Check the reconnect load: 43,000 clients reconnect after a loss. With full jitter over 60 s, that is about 720 handshakes per second, spread over 6 nodes.',
        fade: 0,
      },
    ],
    result:
      '7 nodes with a target of 50,000 connections each. The memory limit is 80,000, so even the post-failure load has 37% headroom by memory.',
  },
  failureModes: [
    {
      title: 'Reconnect storm',
      symptom: 'After a node restart, clients cannot connect for minutes, and the database slows for all users.',
      signals:
        'The new-connection rate goes from about 20 per second to 40,000 in 5 s. Clients report close code `1006` and handshake timeouts. Database QPS jumps from about 40 to more than 10,000, mostly session and resync queries.',
      fix: 'Add jittered client backoff, a gradual drain with `1012`, a resume buffer, and an admission cap per node.',
    },
    {
      title: 'Connections close every 60 s',
      symptom: 'Clients reconnect every minute, even with no failure on the server.',
      signals:
        'Clients log close code `1006` at an interval of 60 s that matches the ALB idle timeout. Connections with steady traffic stay open; only quiet ones close.',
      fix: 'Send a heartbeat every 20–30 s, or increase the idle timeout. Keep the heartbeat below every timer on the path.',
    },
    {
      title: 'A slow consumer exhausts memory',
      symptom: 'One node stops, and its 40,000 clients start a reconnect storm.',
      signals:
        'One client stops reading. The send buffer of that connection grows. Node RSS increases until the OOM killer of lesson 02.5 stops the process.',
      fix: 'Bound the send buffer per connection. When a {{term:slow-consumer}} passes the bound, drop messages for it or close it.',
    },
  ],
  drill: {
    id: '08.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['a', 'b'],
    prompt:
      'An agent wrote the design note and the server for live order status. The service runs on 6 nodes. Mark the lines that block approval.',
    artifact: {
      title: 'push/DESIGN.md and push/server.ts',
      language: 'ts',
      lines: [
        '// ## Design note: live order status (agent draft)',
        '// - 6 nodes behind an ALB (idle timeout 60 s). Each client holds one WebSocket.',
        '// - The server sends a ping every 25 s; clients answer with pong.',
        '// - On close, the client reconnects at once, then every 1 s until it succeeds.',
        '// - On connect, the server sends all events of the last 24 h, so the client state is complete.',
        '',
        "import { WebSocketServer, type WebSocket } from 'ws';",
        "import { verifyToken } from './auth';",
        "import { subscriptions, parseMessage } from './subscriptions';",
        "import { db } from './db';",
        '',
        'const sockets = new Map<string, WebSocket>(); // userId -> socket',
        'const wss = new WebSocketServer({ port: 8080, maxPayload: 64 * 1024 });',
        '',
        "wss.on('connection', async (ws, req) => {",
        '  const session = await verifyToken(req.headers.authorization);',
        "  if (!session) return ws.close(1008, 'unauthorized');",
        '  sockets.set(session.userId, ws);',
        '',
        '  const missed = await db.query(',
        "    \"SELECT * FROM order_events WHERE tenant_id = $1 AND created_at > now() - interval '24 hours' ORDER BY id\",",
        '    [session.tenantId],',
        '  );',
        '  for (const e of missed.rows) ws.send(JSON.stringify(e));',
        '',
        '  const timer = setInterval(() => ws.ping(), 25_000);',
        "  ws.on('close', () => { clearInterval(timer); sockets.delete(session.userId); });",
        '',
        "  ws.on('message', (raw) => {",
        '    const msg = parseMessage(raw); // returns null for invalid JSON',
        "    if (msg?.type === 'subscribe') {",
        '      // channel format: tenant:<tenantId>:orders',
        '      subscriptions.add(msg.channel, session.userId);',
        '    }',
        '  });',
        '});',
        '',
        '// The orders service calls this through POST /internal/push on any node (via the ALB).',
        'export function pushToUser(userId: string, event: OrderEvent) {',
        '  sockets.get(userId)?.send(JSON.stringify(event));',
        '}',
      ],
    },
    defects: [
      {
        lines: [12, 18, 38, 40],
        title: 'A process-local socket map with no backplane on 6 nodes',
        why: 'The ALB sends each push to any node, and only one node in 6 holds the socket. On the other 5, `sockets.get` returns nothing and the push is dropped with no error. About 5 of 6 status updates never arrive.',
        fix: 'Publish each event to a backplane, such as Redis Pub/Sub with a channel per user or tenant. Every node then delivers to its own sockets. Or keep a registry of user to node and route the push to that node.',
      },
      {
        lines: [4, 5, 21],
        title: 'Reconnects with no jitter, each with a 24-hour database fetch',
        why: 'After a node restart, 40,000 clients reconnect in the same second and retry every 1 s together. Each reconnect reads all tenant events of 24 h from PostgreSQL. The database saturates, reconnects time out, and the retries form more waves.',
        fix: 'Clients use exponential backoff with full jitter and a random first delay. Clients send their last event id, and the server resumes from a short recent-events buffer. Drain nodes with `1012` over minutes.',
      },
      {
        lines: [32, 33],
        title: 'A subscribe to any tenant channel is accepted',
        why: 'The server adds the subscription for whatever channel the client names. A client of tenant 7 can send `tenant:42:orders` and receive the order events of tenant 42.',
        fix: 'Parse the channel, and accept it only if its tenant id equals `session.tenantId` and the user may read it. Close with `1008` otherwise.',
      },
    ],
    decoys: [
      {
        lines: [3, 26],
        why: 'A ping every 25 s keeps the connection below the 60 s ALB idle timeout. This is correct.',
      },
      {
        lines: [17],
        why: 'Close code `1008` (policy violation) for a failed authentication is correct, and the check runs before any data is sent.',
      },
    ],
    explanation:
      'Each defect passes a test on one node with one tenant. The socket map fails only with several nodes. The storm appears only when a node restarts under full load. The tenant leak needs a client that sends a channel name it should not know.',
  },
  retrieval: [
    {
      id: '08.5.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A WebSocket node has 16 GB of memory. The process and the OS use 4 GB. A load test measures 60 KB per idle TLS connection. The team keeps 30% headroom to take the connections of a failed peer. What is the per-node connection target?',
      unit: 'connections',
      answer: 140000,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Memory for connections: 16 GB − 4 GB = 12 GB.',
        'Connections by memory: 12 GB ÷ 60 KB = 200,000.',
        'Keep 30% headroom: 200,000 × 0.7 = 140,000.',
        'Check the file limit: 140,000 is far below a `LimitNOFILE` of 1,048,576, so memory sets the limit.',
      ],
      explanation:
        'Take the lowest of the fd, memory, and CPU limits, then subtract headroom for a failed peer. Measure the memory per connection, because TLS and library buffers change it.',
    },
    {
      id: '08.5.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'A node with 40,000 connections stops. Each reconnect runs 1 session lookup and 1 resync query. Clients reconnect within 5 s with no jitter. About how many database queries per second does the reconnect wave cause?',
      options: [
        {
          id: 'a',
          text: 'About 16,000 per second for 5 s.',
          correct: true,
          why: '40,000 reconnects × 2 queries = 80,000 queries in 5 s, so about 16,000 per second. Timeouts then add a second wave.',
        },
        {
          id: 'b',
          text: 'About 1,300 per second.',
          correct: false,
          why: 'This is the rate with full jitter over 60 s: 80,000 ÷ 60. Without jitter, the same work arrives in 5 s.',
        },
        {
          id: 'c',
          text: 'About 8,000 per second.',
          correct: false,
          why: 'This counts only one query per reconnect. Each reconnect runs two.',
        },
        {
          id: 'd',
          text: 'About 40 per second, the same as normal.',
          correct: false,
          why: 'Normal load has about 20 reconnects per second. A node stop moves 40,000 reconnects into a few seconds.',
        },
      ],
      explanation:
        'Reconnect load = connections on the node × queries per reconnect ÷ the time window. Jitter widens the window, and a resume buffer removes the resync query from the database.',
    },
    {
      id: '08.5.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Select the protocol for three features. (1) Order status updates to customers, server to client only. (2) A courier app that sends its location every 2 s and receives job offers. (3) A price ticker to 50,000 listeners behind an HTTP/2 balancer. Write your reason.',
      options: [
        {
          id: 'a',
          text: '(1) SSE, (2) WebSocket, (3) SSE.',
          correct: true,
          why: 'Features 1 and 3 send in one direction, so SSE gives standard reconnect and `Last-Event-ID` resume, and it runs as HTTP/2 streams. Feature 2 sends both ways at a steady rate, so WebSocket fits.',
        },
        {
          id: 'b',
          text: 'WebSocket for all three, so the team runs one protocol.',
          correct: false,
          why: 'This works, but the team must build reconnect and resume for features 1 and 3, which SSE gives in the standard.',
        },
        {
          id: 'c',
          text: '(1) WebSocket, (2) SSE, (3) WebSocket.',
          correct: false,
          why: 'SSE cannot carry the location updates from the courier app to the server. The client would need a separate request for each update.',
        },
        {
          id: 'd',
          text: 'Polling every 2 s for all three.',
          correct: false,
          why: '50,000 listeners polling every 2 s make 25,000 requests per second, mostly with no new data. Push is cheaper here.',
        },
      ],
      explanation:
        'Use SSE for one-way push, because reconnect and resume come with it. Use WebSocket when the client also sends often. In both cases, the server owns the resume buffer.',
    },
    {
      id: '08.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A push node sends 50 messages per second to each connection. One client on a slow mobile link reads 5 per second. The server has no bound on the send buffer per connection. What happens over the next hours?',
      options: [
        {
          id: 'a',
          text: 'The send buffer of that connection grows without a limit, node memory rises, and the OOM killer can stop the node with all its connections.',
          correct: true,
          why: 'The server queues 45 messages per second that the client never reads. One stopped node then starts a reconnect storm for every client on it.',
        },
        {
          id: 'b',
          text: 'TCP flow control slows the sender, so memory stays flat.',
          correct: false,
          why: 'TCP stops the kernel from sending, but the application keeps writing into its own buffer. The buffer in user space grows.',
        },
        {
          id: 'c',
          text: 'The server drops the extra messages on its own.',
          correct: false,
          why: 'Libraries such as `ws` queue writes and report `bufferedAmount`. They do not drop unless your code does.',
        },
        {
          id: 'd',
          text: 'The balancer closes the slow connection.',
          correct: false,
          why: 'The connection is not idle, so the idle timer never fires. The balancer has no view of the server buffer.',
        },
      ],
      explanation:
        'Check the buffered amount per connection. Above a bound, drop messages for that client, or close it with a code that tells it to resume.',
    },
    {
      id: '08.5.r5',
      type: 'match',
      exercise: 'recall',
      proofs: ['a'],
      prompt: 'Match each WebSocket close code to its meaning.',
      pairs: [
        { id: 'a', left: '`1000`', right: 'Normal closure' },
        { id: 'b', left: '`1006`', right: 'Abnormal closure: no close frame arrived, for example after a timeout or a reset' },
        { id: 'c', left: '`1008`', right: 'Policy violation, such as failed authentication' },
        { id: 'd', left: '`1012`', right: 'Service restart: reconnect later' },
        { id: 'e', left: '`1013`', right: 'Try again later, for example when the node is at its admission cap' },
      ],
      explanation:
        'Clients can read the code to pick a delay. `1006` is never sent on the wire. The client library reports it when the connection ends with no close frame.',
    },
  ],
  checklist: [
    'A message reaches a user on any node, through a backplane or a registry, and the design states the loss rule.',
    'Clients reconnect with backoff, full jitter, and a random first delay, and resume from an event id, not a full database fetch.',
    'A heartbeat runs below every idle timer on the path, and each send buffer has a bound.',
    'The per-node target comes from the fd, memory, and CPU limits, with headroom for one failed node.',
    'Every subscribe checks that the caller may read that channel.',
  ],
  glossary: [
    'server-sent-events',
    'last-event-id',
    'websocket',
    'websocket-upgrade',
    'heartbeat',
    'message-fan-out',
    'pubsub-backplane',
    'reconnect-storm',
    'close-code',
    'slow-consumer',
  ],
};
