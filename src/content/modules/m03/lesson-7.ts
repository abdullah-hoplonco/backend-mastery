import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-tls13-handshake',
    title: 'TLS 1.3 full handshake',
    cols: 3,
    rows: 4,
    nodes: [
      { id: 'c0', kind: 'client', label: 'Client', sub: 't=0, TCP is open', col: 0, row: 0 },
      { id: 's1', kind: 'service', label: 'Server', sub: 't=0.5 RTT', col: 2, row: 1 },
      { id: 'c2', kind: 'client', label: 'Client', sub: 't=1 RTT, has keys', col: 0, row: 2 },
      { id: 's3', kind: 'service', label: 'Server', sub: 't=1.5 RTT', col: 2, row: 3 },
    ],
    edges: [
      { id: 'ch', from: 'c0', to: 's1', kind: 'sync', label: 'ClientHello' },
      { id: 'sh', from: 's1', to: 'c2', kind: 'reply', label: 'SH,Cert,Fin' },
      { id: 'cf', from: 'c2', to: 's3', kind: 'sync', label: 'Fin + request' },
    ],
    groups: [
      { id: 'gcl', label: 'client', col: 0, row: 0, w: 1, h: 4 },
      { id: 'gsv', label: 'server :443', col: 2, row: 0, w: 1, h: 4 },
    ],
    steps: [
      {
        caption: 'The client sends ClientHello: supported versions, cipher suites, a key share, the server name (SNI) and the ALPN protocols, for example `h2`.',
        active: ['c0', 's1', 'ch'],
        packet: 'ch',
      },
      {
        caption: 'The server picks the parameters and sends ServerHello with its own key share. Both sides can now compute the handshake keys.',
        active: ['s1', 'sh'],
        packet: 'sh',
      },
      {
        caption: 'In the same flight, the server sends encrypted messages: EncryptedExtensions, Certificate, CertificateVerify and Finished.',
        active: ['s1', 'c2', 'sh'],
        packet: 'sh',
      },
      {
        caption: 'The client checks the certificate chain and the name. CertificateVerify is a signature with the certificate key, so it proves that the server holds that key.',
        active: ['c2'],
      },
      {
        caption: 'The client sends Finished and the first request in the same flight. TLS 1.3 costs one round trip after the TCP handshake.',
        active: ['c2', 's3', 'cf'],
        packet: 'cf',
      },
    ],
  },
  {
    id: 'd03-trust-chain',
    title: 'Certificate chain verification',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'leaf', kind: 'service', label: 'Leaf cert', sub: 'api.example.com', col: 0, row: 0 },
      { id: 'inter', kind: 'service', label: 'Intermediate CA', sub: 'issues leaf certs', col: 1, row: 0 },
      { id: 'root', kind: 'service', label: 'Root CA', sub: 'self-signed', col: 2, row: 0 },
      { id: 'srv', kind: 'service', label: 'Server', sub: 'sends leaf + int.', col: 0, row: 1 },
      { id: 'cl', kind: 'client', label: 'Client', sub: 'verifies chain', col: 2, row: 1 },
    ],
    edges: [
      { id: 'l-i', from: 'leaf', to: 'inter', kind: 'link', label: 'signed by' },
      { id: 'i-r', from: 'inter', to: 'root', kind: 'link', label: 'signed by' },
      { id: 'cert', from: 'srv', to: 'cl', kind: 'reply', label: 'Certificate' },
    ],
    groups: [
      { id: 'gsent', label: 'sent by server', col: 0, row: 0, w: 2, h: 1 },
      { id: 'gstore', label: 'client trust store', col: 2, row: 0, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The server sends its Certificate message: the leaf certificate and the intermediate certificate. It does not send the root.',
        active: ['srv', 'cl', 'cert', 'gsent'],
        packet: 'cert',
      },
      {
        caption: 'The client checks the signature on the leaf with the public key of the intermediate.',
        active: ['leaf', 'inter', 'l-i'],
      },
      {
        caption: 'The client checks the signature on the intermediate with the key of a root. That root must be in the trust store of the client.',
        active: ['inter', 'root', 'i-r', 'gstore'],
      },
      {
        caption: 'The client checks the validity dates of every certificate and the leaf SAN against the host name it asked for.',
        active: ['leaf', 'cl'],
      },
      {
        caption: 'Failure case: the server sends only the leaf. Most server-side clients do not fetch the missing intermediate, so the chain cannot be built.',
        active: ['leaf', 'cl'],
        failed: ['inter', 'l-i'],
      },
    ],
  },
  {
    id: 'd03-chain-quiz',
    title: 'Name the parts of a chain',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ca', kind: 'service', label: 'Cert A', sub: 'api.example.com', col: 0, row: 0 },
      { id: 'cb', kind: 'service', label: 'Cert B', sub: 'signs Cert A', col: 1, row: 0 },
      { id: 'cc', kind: 'service', label: 'Cert C', sub: 'signs itself', col: 2, row: 0 },
      { id: 'sd', kind: 'datastore', label: 'Store D', sub: 'on the client', col: 2, row: 1 },
    ],
    edges: [
      { id: 'qab', from: 'ca', to: 'cb', kind: 'link', label: 'signed by' },
      { id: 'qbc', from: 'cb', to: 'cc', kind: 'link', label: 'signed by' },
      { id: 'qcd', from: 'cc', to: 'sd', kind: 'link', label: 'kept in' },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'tls',
    term: 'TLS',
    definition:
      'Transport Layer Security. It encrypts a connection, protects it against changes, and proves the identity of the server, and optionally of the client. TLS 1.3 is the current version.',
  },
  {
    id: 'x509-certificate',
    term: 'X.509 certificate',
    definition:
      'A signed document that binds a public key to names. It holds the subject, the SAN list, the issuer, the validity dates and the signature of the issuer.',
    aws: 'AWS Certificate Manager (ACM)',
    gcp: 'Certificate Manager',
    azure: 'Key Vault certificates',
  },
  {
    id: 'certificate-authority',
    term: 'Certificate authority (CA)',
    definition:
      'An organization or system that signs certificates. Clients trust a certificate when a chain of signatures leads to a CA root in their trust store.',
    aws: 'AWS Private CA',
    gcp: 'Certificate Authority Service',
  },
  {
    id: 'certificate-chain',
    term: 'Certificate chain',
    definition:
      'The leaf certificate, one or more intermediate certificates, and a root. The server must send the leaf and the intermediates. The client must already have the root.',
  },
  {
    id: 'sni',
    term: 'SNI',
    definition:
      'Server Name Indication: the host name that the client puts in ClientHello. The server uses it to select the certificate when one address serves many names.',
  },
  {
    id: 'subject-alternative-name',
    term: 'Subject Alternative Name (SAN)',
    definition:
      'The list of DNS names and IP addresses that a certificate is valid for. Clients compare the requested host name with this list.',
  },
  {
    id: 'mtls',
    term: 'Mutual TLS (mTLS)',
    definition:
      'TLS in which the client also sends a certificate, and the server verifies it. Service meshes and internal APIs use it for service identity.',
  },
  {
    id: 'zero-rtt',
    term: '0-RTT early data',
    definition:
      'A TLS 1.3 option that sends request data in the first flight of a resumed connection. An attacker can replay this data, so accept it only for safe requests, such as GET.',
  },
];

export const lesson: Lesson = {
  id: '03.7',
  title: 'TLS: handshake, certificates, trust chains',
  minutes: 25,
  objectives: [
    'Order the TLS 1.3 handshake steps. Diagnose an expired or mismatched certificate.',
    'Identify a missing intermediate certificate from `openssl s_client` output.',
    'Find TLS client code that disables verification or keeps a rotated certificate in memory.',
  ],
  pretest: [
    {
      id: '03.7.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'How many round trips does a full TLS 1.3 handshake add after the TCP handshake?',
      options: [
        {
          id: 'a',
          text: 'One.',
          correct: true,
          why: 'The client sends ClientHello with a key share. The server answers with everything it needs in one flight.',
        },
        {
          id: 'b',
          text: 'Two.',
          correct: false,
          why: 'Two round trips is the full handshake of TLS 1.2. TLS 1.3 removed one.',
        },
        {
          id: 'c',
          text: 'Zero, because TLS 1.3 sends data with the first message.',
          correct: false,
          why: 'Only 0-RTT on a resumed connection sends data in the first flight. A full handshake always costs one round trip.',
        },
      ],
      explanation:
        'TLS 1.3 needs 1 RTT, TLS 1.2 needs 2 RTT. A new HTTPS connection with TLS 1.3 needs 2 RTT before the first request byte.',
    },
    {
      id: '03.7.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'The certificate of an internal service expires at 00:00 UTC. Callers use long-lived connection pools. What happens at 00:00?',
      options: [
        {
          id: 'a',
          text: 'Open connections continue to work. Every new handshake fails.',
          correct: true,
          why: 'The client checks the certificate only during the handshake. Failures grow as pools open new connections, for example after restarts.',
        },
        {
          id: 'b',
          text: 'All open connections close at once.',
          correct: false,
          why: 'TLS does not check the certificate again on an open connection. This is why expiry incidents often start slowly.',
        },
        {
          id: 'c',
          text: 'Nothing, because clients accept a short grace period.',
          correct: false,
          why: 'Standard clients have no grace period. An expired certificate fails verification at once.',
        },
      ],
      explanation:
        'Expiry breaks new handshakes. The incident grows with the rate of new connections, which can hide the cause in the first minutes.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'At 02:14 UTC, the nightly settlement job fails. Every call to the internal ledger service fails, but the ledger pods are healthy. The certificate lasts 90 days. The renewal job tried 30 days before expiry and failed, and nobody had an alert on it.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'settlement-job logs',
        language: 'log',
        lines: [
          '{"time":"2026-11-28T02:14:03.118Z","level":"error","msg":"ledger call failed",',
          ' "err":"certificate has expired","code":"CERT_HAS_EXPIRED","host":"ledger.internal.example.com"}',
        ],
      },
    },
    {
      kind: 'p',
      text: 'Public certificates are getting shorter. Since March 2026, the maximum lifetime is 200 days, and it falls to 47 days by 2029. Manual renewal does not scale. Every certificate needs automated renewal and an expiry alert.',
    },
  ],
  segments: [
    {
      id: '03.7.s1',
      heading: 'What TLS protects',
      blocks: [
        {
          kind: 'p',
          text: '{{term:tls}} gives three things: confidentiality, integrity and authentication of the server. With {{term:mtls}}, the server also authenticates the client. Use TLS 1.3 where possible. TLS 1.2 is still common. TLS 1.0 and 1.1 are deprecated (RFC 8996).',
        },
        {
          kind: 'table',
          head: ['Property', 'Protects against', 'Breaks when'],
          rows: [
            ['Confidentiality', 'Reading traffic on the path', 'Weak cipher, verification turned off'],
            ['Integrity', 'Changes to data in flight', 'Rarely, it is built in'],
            ['Server authentication', 'A host that pretends to be the server', 'Name check off, wrong trust store'],
            ['Client authentication (mTLS)', 'Unknown callers', 'Client certificate not rotated'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Encryption without verification protects nothing. If a client accepts any certificate, an attacker on the path can decrypt and change all traffic.',
        },
      ],
    },
    {
      id: '03.7.s2',
      heading: 'The TLS 1.3 handshake',
      blocks: [
        {
          kind: 'p',
          text: 'The client sends a key share in ClientHello. The server answers with its key share and its certificate in one flight. So a full handshake costs 1 RTT. TLS 1.2 needs 2 RTT.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-tls13-handshake',
          caption: 'After TCP (1 RTT) and TLS 1.3 (1 RTT), the request leaves at 2 RTT.',
        },
        {
          kind: 'p',
          text: 'A resumed session uses a pre-shared key from an earlier connection. It skips the certificate, but it still costs 1 RTT. With {{term:zero-rtt}}, the client sends the request in the first flight.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'An attacker can record and replay 0-RTT data. Accept early data only for safe, idempotent requests such as GET. Never accept it for payments or other state changes.',
        },
      ],
    },
    {
      id: '03.7.s3',
      heading: 'What is in a certificate',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:x509-certificate}} binds a public key to names. The client compares the host name with the {{term:subject-alternative-name}} (SAN) list. Modern clients use the SAN, and many ignore the old Common Name field.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'openssl x509 -in tls.crt -noout -subject -issuer -dates -ext subjectAltName',
            language: 'shell',
            lines: [
              'subject=CN = ledger.internal.example.com',
              'issuer=CN = Example Internal Issuing CA 2',
              'notBefore=Aug 30 02:14:00 2026 GMT',
              'notAfter=Nov 28 02:14:00 2026 GMT',
              'X509v3 Subject Alternative Name:',
              '    DNS:ledger.internal.example.com, DNS:ledger.ledger.svc.cluster.local',
            ],
          },
        },
        {
          kind: 'p',
          text: 'The server selects its certificate from the {{term:sni}} value in ClientHello. One address can serve many names. A client that sends no SNI, or the wrong name, can get the default certificate of the server.',
        },
      ],
    },
    {
      id: '03.7.s4',
      heading: 'Trust chains',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:certificate-authority}} signs certificates with a {{term:digital-signature}}. The {{term:certificate-chain}} goes from the leaf, through one or more intermediates, to a root. The server must send the leaf and every intermediate. The client must have the root in its trust store.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-trust-chain',
          caption: 'The client builds the chain from the certificates that the server sends and the roots it already has.',
        },
        {
          kind: 'ask',
          question: 'A call works with `curl` on a laptop but fails from a Node.js container. Why can two clients disagree on the same server?',
          answer:
            'They use different trust stores. Node.js uses its own bundled root list by default, not the system store. A container image can also lack the CA package or an internal root. Some clients cache intermediates from earlier connections, so a missing intermediate is hidden on one host.',
        },
      ],
    },
    {
      id: '03.7.s5',
      heading: 'Diagnose certificate errors',
      blocks: [
        {
          kind: 'table',
          head: ['Node.js code', 'OpenSSL verify error', 'Cause', 'Fix'],
          rows: [
            ['`CERT_HAS_EXPIRED`', '10, certificate has expired', 'notAfter is in the past', 'Renew, then find why renewal failed'],
            ['`UNABLE_TO_VERIFY_LEAF_SIGNATURE`', '21, unable to verify the first certificate', 'Server sends no intermediate', 'Serve the full chain'],
            ['`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`', '20, unable to get local issuer certificate', 'Root is not in the trust store', 'Add the internal root to the client'],
            ['`ERR_TLS_CERT_ALTNAME_INVALID`', '62, hostname mismatch', 'Name is not in the SAN list', 'Connect by a listed name, or add the SAN'],
            ['`SELF_SIGNED_CERT_IN_CHAIN`', '19, self-signed certificate in chain', 'Chain ends at an unknown root', 'Trust that root explicitly, if it is yours'],
          ],
        },
        {
          kind: 'p',
          text: 'Run `openssl s_client -connect host:443 -servername host -verify_hostname host` from the same network as the failing client. Read the certificate chain section and the final verify return code. Without `-servername`, a connection by IP sends no SNI, and the server can return a different certificate. Without `-verify_hostname`, `s_client` does not check the name.',
        },
      ],
    },
  ],
  worked: {
    title: 'Diagnose a partner certificate after renewal',
    problem: [
      {
        kind: 'p',
        text: 'After the partner renewed its certificate, calls from your Node.js service fail with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. The partner says that their certificate "works fine". You run this command from a pod:',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'openssl s_client -connect pay.partner.example:443 -servername pay.partner.example',
          language: 'shell',
          lines: [
            'CONNECTED(00000003)',
            'depth=0 CN = pay.partner.example',
            'verify error:num=20:unable to get local issuer certificate',
            'verify error:num=21:unable to verify the first certificate',
            '---',
            'Certificate chain',
            ' 0 s:CN = pay.partner.example',
            "   i:C = US, O = Let's Encrypt, CN = R11",
            '   v:NotBefore: Nov 20 14:32:11 2026 GMT; NotAfter: Feb 18 14:32:10 2027 GMT',
            '---',
            'Verify return code: 21 (unable to verify the first certificate)',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Read the dates: NotBefore is Nov 20, 2026 and NotAfter is Feb 18, 2027. The certificate is valid now, so expiry is not the cause.',
        fade: 0,
      },
      {
        text: 'Read the chain section: it lists only depth 0, the leaf. The server does not send the intermediate R11.',
        fade: 1,
      },
      {
        text: 'Connect the error to the cause: without R11, the client cannot link the leaf to the root ISRG Root X1. Error 21 confirms this.',
        fade: 1,
      },
      {
        text: 'Explain the partner view: some clients cache or fetch intermediates, so they do not see the problem. Node.js and OpenSSL do not fetch them.',
        fade: 2,
      },
      {
        text: 'Ask the partner to serve the full chain file, leaf plus intermediate. Do not turn off verification as a workaround.',
        fade: 0,
      },
    ],
    result:
      'The partner server sends an incomplete chain. The fix is on the partner side. A temporary workaround is to add the R11 intermediate to `NODE_EXTRA_CA_CERTS`, with a ticket to remove it.',
  },
  failureModes: [
    {
      title: 'Expired certificate',
      symptom: 'All new connections to one service fail at the same second. Pods are healthy, and open connections still work for a while.',
      signals:
        'Logs show `CERT_HAS_EXPIRED`. The blackbox exporter metric `probe_ssl_earliest_cert_expiry - time()` is below 0. cert-manager shows the Certificate as not Ready.',
      fix: 'Renew now. Then alert when the remaining lifetime is below one third, and alert on failed renewals, not only on expiry.',
    },
    {
      title: 'Missing intermediate certificate',
      symptom: 'After a renewal, some clients fail and others work. The certificate owner cannot reproduce the error.',
      signals:
        'Node.js shows `UNABLE_TO_VERIFY_LEAF_SIGNATURE`. `openssl s_client` lists only depth 0 in the certificate chain and returns verify code 21.',
      fix: 'Configure the server with the full chain file. Add a deploy check that runs `openssl s_client` and requires verify code 0.',
    },
    {
      title: 'Host name mismatch',
      symptom: 'Calls fail after a change from DNS names to IP addresses, or after a move behind a new load balancer.',
      signals:
        "Logs show `ERR_TLS_CERT_ALTNAME_INVALID: Hostname/IP does not match certificate's altnames: IP: 10.0.4.12 is not in the cert's list:`. The certificate has DNS names only, and no IP entries.",
      fix: 'Connect with a name that is in the SAN list, and set SNI to that name. Do not disable the name check.',
    },
  ],
  drill: {
    id: '03.7.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt:
      'An agent wrote an mTLS client for the ledger service. Ledger pods are reached by IP from the endpoints list. Checkout pods often run for 10 days without a restart. Mark the defects.',
    artifact: {
      title: 'src/clients/ledger.ts',
      language: 'ts',
      lines: [
        "import https from 'node:https';",
        "import fs from 'node:fs';",
        "import { request } from './http';",
        '',
        '// cert-manager rotates these files every 24 h (certificate lifetime: 72 h).',
        "const CERT_DIR = '/var/run/secrets/ledger-client';",
        '',
        'const agent = new https.Agent({',
        '  keepAlive: true,',
        '  ca: fs.readFileSync(`${CERT_DIR}/ca.crt`),',
        '  cert: fs.readFileSync(`${CERT_DIR}/tls.crt`),',
        '  key: fs.readFileSync(`${CERT_DIR}/tls.key`),',
        "  minVersion: 'TLSv1.2',",
        '  // Pods call the ledger by IP from the endpoints list, so skip the name check.',
        '  checkServerIdentity: () => undefined,',
        '});',
        '',
        'export async function postEntry(ip: string, entry: LedgerEntry): Promise<LedgerReceipt> {',
        '  return request(agent, {',
        '    host: ip,',
        '    port: 8443,',
        "    path: '/v1/entries',",
        "    method: 'POST',",
        '    body: JSON.stringify(entry),',
        '    timeoutMs: 2000,',
        '  });',
        '}',
      ],
    },
    defects: [
      {
        lines: [15],
        title: 'The server name check is turned off',
        why: 'The client accepts any certificate that the internal CA signed. Every workload with an internal certificate can then act as the ledger and read or change ledger entries.',
        fix: "Keep the default check. Set `servername: 'ledger.internal.example.com'` for SNI and for the name check, while you connect to the pod IP.",
      },
      {
        lines: [10, 11, 12],
        title: 'Certificates are read once and never reloaded',
        why: 'The files rotate every 24 h, but the agent keeps the first copy in memory. After 72 h, the pod presents an expired client certificate. The ledger rejects each new full handshake with TLS alert 45, `certificate expired`.',
        fix: 'Watch the files and create a new agent when they change, or read them per new connection. Alert on client certificate age.',
      },
    ],
    decoys: [
      {
        lines: [13],
        why: 'TLS 1.2 as the minimum is acceptable for internal traffic. TLS 1.3 is still negotiated when both sides support it.',
      },
      {
        lines: [9],
        why: 'Connection reuse is correct. Open connections keep working after rotation, because the certificate is checked only at the handshake.',
      },
    ],
    explanation:
      'Review TLS clients for two things: verification stays on, including the name, and rotated files reach the process. Long-lived processes find rotation bugs days after deploy.',
  },
  retrieval: [
    {
      id: '03.7.r1',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'Put the steps of a full TLS 1.3 handshake in order.',
      items: [
        { id: 'a', text: 'The client sends ClientHello with a key share, SNI and ALPN.' },
        { id: 'b', text: 'The server sends ServerHello with its key share.' },
        { id: 'c', text: 'The server sends encrypted EncryptedExtensions, Certificate, CertificateVerify and Finished.' },
        { id: 'd', text: 'The client verifies the certificate chain, the name and the signature.' },
        { id: 'e', text: 'The client sends Finished and the first application data.' },
      ],
      explanation:
        'The server sends steps b and c in one flight. The whole handshake is 1 RTT, and the request leaves with the client Finished.',
    },
    {
      id: '03.7.r2',
      proofs: ['a', 'b'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'After a partner renewed its certificate, your Node.js client fails with "unable to verify the first certificate", but the partner tool reports no problem. What is the most probable cause?',
      options: [
        {
          id: 'a',
          text: 'The partner server does not send the intermediate certificate.',
          correct: true,
          why: 'Error 21 means the client cannot link the leaf to a trusted root. Tools that fetch or cache intermediates hide this.',
        },
        {
          id: 'b',
          text: 'The certificate has expired.',
          correct: false,
          why: 'Expiry gives a different error, `certificate has expired`. The renewal was recent, so the dates are new.',
        },
        {
          id: 'c',
          text: 'Your client uses TLS 1.2 instead of TLS 1.3.',
          correct: false,
          why: 'The protocol version does not change chain verification. Both versions need a complete chain.',
        },
        {
          id: 'd',
          text: 'The host name is not in the SAN list.',
          correct: false,
          why: 'A name mismatch gives `ERR_TLS_CERT_ALTNAME_INVALID`. Chain building comes first and fails here.',
        },
      ],
      explanation:
        'A chain that works for some clients and fails for others usually lacks an intermediate. Check the chain section of `openssl s_client`.',
    },
    {
      id: '03.7.r3',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'The RTT is 30 ms. A client opens a new connection with TCP and a full TLS 1.3 handshake. After how many milliseconds does the first request byte leave the client?',
      unit: 'ms',
      answer: 60,
      tolerance: { kind: 'abs', value: 5 },
      steps: [
        'TCP handshake: 1 RTT = 30 ms.',
        'TLS 1.3 handshake: 1 RTT = 30 ms. The request goes with the client Finished.',
        'Total: 2 RTT = 60 ms. With TLS 1.2, it would be 3 RTT = 90 ms.',
      ],
      explanation:
        'Count 1 RTT for TCP and 1 RTT for TLS 1.3 before the request. The response arrives 1 RTT after that.',
    },
    {
      id: '03.7.r4',
      proofs: ['a'],
      type: 'match',
      exercise: 'label',
      diagramId: 'd03-chain-quiz',
      prompt: 'The diagram shows a certificate chain. Match each marked part to its role.',
      pairs: [
        { id: 'a', left: 'Cert A', right: 'Leaf certificate' },
        { id: 'b', left: 'Cert B', right: 'Intermediate certificate' },
        { id: 'c', left: 'Cert C', right: 'Root certificate' },
        { id: 'd', left: 'Store D', right: 'Client trust store' },
      ],
      explanation:
        'The leaf names the host. The intermediate signs the leaf. The root signs itself and lives in the trust store of the client. The server sends A and B. It does not need to send C.',
    },
    {
      id: '03.7.r5',
      proofs: ['c', 'a'],
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      prompt:
        'Your edge proxy supports TLS 1.3 0-RTT early data. Product wants it on all endpoints to save one round trip for mobile clients. What do you decide?',
      options: [
        {
          id: 'a',
          text: 'Accept early data only for safe, idempotent requests, such as GET on catalog endpoints. Reject it for all other requests.',
          correct: true,
          why: 'Reads gain one RTT, and a replayed read changes nothing. State changes stay on the full handshake, where replay is not possible.',
        },
        {
          id: 'b',
          text: 'Accept early data on all endpoints, because TLS encrypts it.',
          correct: false,
          why: 'Encryption does not stop replay. An attacker can resend a captured early-data payment request, and the server runs it twice.',
        },
        {
          id: 'c',
          text: 'Accept early data on all endpoints, and log the replays that you detect.',
          correct: false,
          why: 'Detection after the fact does not undo a duplicate payment. The proxy cannot reliably detect every replay across servers.',
        },
        {
          id: 'd',
          text: 'Never use 0-RTT, because it is insecure.',
          correct: false,
          why: 'This is safe, but it gives away a real gain for read paths. RFC 8446 allows 0-RTT when the application limits it to replay-safe requests.',
        },
      ],
      explanation:
        'The 0-RTT trade-off is latency against replay. Limit it to requests where a replay has no effect.',
    },
    {
      id: '03.7.r6',
      proofs: ['b'],
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which certificate field does a modern client compare with the host name it connects to?',
      options: [
        {
          id: 'a',
          text: 'The Subject Alternative Name (SAN) list.',
          correct: true,
          why: 'RFC 9525, which replaced RFC 6125, and current clients use the SAN. A certificate without the name in the SAN fails.',
        },
        {
          id: 'b',
          text: 'The Common Name (CN) in the subject.',
          correct: false,
          why: 'Many clients ignore the CN when a SAN exists, and some ignore it completely. A certificate with the name only in the CN fails on those clients.',
        },
        {
          id: 'c',
          text: 'The issuer name.',
          correct: false,
          why: 'The issuer names the CA that signed the certificate. It is used to build the chain, not to match the host.',
        },
      ],
      explanation: 'Put every name and IP that clients use in the SAN list. Check it when a service gets a new name.',
    },
  ],
  checklist: [
    'No client turns off certificate verification or the name check, in any environment that handles real data.',
    'Servers send the full chain, and a deploy check requires `openssl s_client` verify code 0.',
    'Every certificate has automated renewal, an alert on failed renewal, and an alert at one third of its lifetime.',
    'Long-lived processes reload rotated certificates and keys without a restart.',
    'Clients that connect by IP set SNI and the name check to a name in the SAN list.',
    '0-RTT early data is accepted only for safe methods, such as GET and HEAD.',
  ],
  glossary: [
    'tls',
    'x509-certificate',
    'certificate-authority',
    'certificate-chain',
    'sni',
    'subject-alternative-name',
    'mtls',
    'zero-rtt',
  ],
};
