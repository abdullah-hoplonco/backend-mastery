import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-6-hmac-verify',
    title: 'Webhook check with an HMAC',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'prov', kind: 'external', label: 'Payment provider', sub: 'holds the secret', col: 0, row: 0 },
      { id: 'att', kind: 'external', label: 'Attacker', sub: 'no secret', col: 0, row: 1 },
      { id: 'wh', kind: 'service', label: 'Webhook handler', sub: 'recomputes MAC', col: 1, row: 0 },
      { id: 'sec', kind: 'datastore', label: 'Secrets Manager', sub: 'same secret', col: 2, row: 0 },
    ],
    edges: [
      { id: 'ev', from: 'prov', to: 'wh', kind: 'sync', label: 'POST + MAC' },
      { id: 'fake', from: 'att', to: 'wh', kind: 'sync', label: 'forged body', labelSide: 'b' },
      { id: 'key', from: 'sec', to: 'wh', kind: 'link', label: 'secret' },
    ],
    steps: [
      {
        caption: 'The provider computes HMAC-SHA256 with the shared secret over the timestamp and the raw body. It sends the MAC in a header.',
        active: ['prov', 'wh', 'ev'],
        packet: 'ev',
      },
      {
        caption: 'The handler loads the same secret and computes the MAC again over the exact bytes it received.',
        active: ['wh', 'sec', 'key'],
      },
      {
        caption: 'The handler compares the two MACs in constant time. It also rejects a timestamp older than 5 minutes, which stops a replay.',
        active: ['wh'],
      },
      {
        caption: 'An attacker changes the amount in a captured event. Without the secret, the attacker cannot compute a valid MAC, so the handler rejects it.',
        active: ['att', 'wh', 'fake'],
        failed: ['fake'],
        packet: 'fake',
      },
    ],
  },
  {
    id: 'd03-6-sign-verify',
    title: 'One signer, many verifiers',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'auth', kind: 'service', label: 'Auth service', sub: 'private key (KMS)', col: 0, row: 1 },
      { id: 'cl', kind: 'client', label: 'Client', sub: 'carries token', col: 1, row: 1 },
      { id: 'ord', kind: 'service', label: 'Orders API', sub: 'public key only', col: 2, row: 0 },
      { id: 'bil', kind: 'service', label: 'Billing API', sub: 'public key only', col: 2, row: 1 },
      { id: 'srch', kind: 'service', label: 'Search API', sub: 'public key only', col: 2, row: 2 },
    ],
    edges: [
      { id: 'tok', from: 'auth', to: 'cl', kind: 'reply', label: 'signed token' },
      { id: 'c1', from: 'cl', to: 'ord', kind: 'sync', label: 'token' },
      { id: 'c2', from: 'cl', to: 'bil', kind: 'sync', label: 'token' },
      { id: 'c3', from: 'cl', to: 'srch', kind: 'sync', label: 'token', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The auth service signs each token with its private key, for example ES256 in AWS KMS. Only this service can sign.',
        active: ['auth', 'cl', 'tok'],
        packet: 'tok',
      },
      {
        caption: 'The client sends the token to each API. Each API verifies the signature with the public key from the JWKS endpoint.',
        active: ['cl', 'ord', 'bil', 'srch', 'c1', 'c2', 'c3'],
        packet: 'c2',
      },
      {
        caption: 'An attacker breaks into the search API and steals its key material. A public key cannot create a signature, so the attacker cannot mint tokens.',
        active: ['srch'],
        failed: ['srch'],
      },
      {
        caption: 'With a shared HMAC secret (HS256), every API could create tokens. The breach of search would give tokens that billing accepts.',
        active: ['srch', 'bil', 'c2', 'c3'],
        failed: ['srch', 'bil'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'cryptographic-hash',
    term: 'Cryptographic hash',
    definition:
      'A function that maps any input to a fixed-size digest, for example 256 bits for SHA-256. In practice, nobody can find the input from the digest, or two inputs with the same digest. It has no key.',
  },
  {
    id: 'hmac',
    term: 'HMAC',
    definition:
      'A message authentication code built from a hash and a shared secret key, for example HMAC-SHA256. Only holders of the key can compute a valid code, so it proves origin and integrity.',
    aws: 'AWS KMS HMAC keys (GenerateMac, VerifyMac)',
    gcp: 'Cloud KMS MAC signing keys',
  },
  {
    id: 'digital-signature',
    term: 'Digital signature',
    definition:
      'A value that only the holder of a private key can create, and that anyone with the public key can verify. Examples: Ed25519, ECDSA P-256 (ES256), RSA-PSS.',
    aws: 'AWS KMS asymmetric keys (Sign, Verify)',
    gcp: 'Cloud KMS asymmetric signing',
    azure: 'Azure Key Vault keys (sign, verify)',
  },
  {
    id: 'symmetric-encryption',
    term: 'Symmetric encryption',
    definition:
      'Encryption in which the same secret key encrypts and decrypts. It hides content from anyone without the key. AES-256 is the standard choice.',
    aws: 'AWS KMS (Encrypt, GenerateDataKey)',
    gcp: 'Cloud KMS',
    azure: 'Azure Key Vault',
  },
  {
    id: 'aead',
    term: 'AEAD',
    definition:
      'Authenticated encryption with associated data, for example AES-256-GCM or ChaCha20-Poly1305. It encrypts and also detects any change to the ciphertext. Each message needs a unique nonce.',
  },
  {
    id: 'nonce',
    term: 'Nonce',
    definition:
      'A number used once with a given key. AES-GCM uses a 96-bit nonce. If one nonce repeats under the same key, an attacker can recover plaintext relations and forge messages.',
  },
  {
    id: 'password-hashing',
    term: 'Password hashing (KDF)',
    definition:
      'A slow key derivation function for passwords, such as Argon2id, scrypt or bcrypt. Argon2id and scrypt are also memory-hard. Each guess costs the attacker milliseconds instead of nanoseconds.',
  },
  {
    id: 'salt',
    term: 'Salt',
    definition:
      'A unique random value, usually 16 bytes, stored next to each password hash. It makes equal passwords produce different hashes and stops precomputed tables.',
  },
  {
    id: 'constant-time-comparison',
    term: 'Constant-time comparison',
    definition:
      'A comparison that takes the same time whether the first byte or the last byte differs. It stops an attacker from guessing a secret value one byte at a time from response times.',
  },
];

export const lesson: Lesson = {
  id: '03.6',
  title: 'Cryptography building blocks for reviewers',
  minutes: 25,
  objectives: [
    'Select a hash, MAC, signature, or encryption for five server tasks, and find one misuse in agent code.',
    'Explain why passwords need a slow, salted key derivation function and not a fast hash.',
    'Identify a non-constant-time comparison, nonce reuse, or a key in code from an artifact.',
  ],
  pretest: [
    {
      id: '03.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A webhook handler accepts an event when `sha256(body)` equals the value in the `X-Body-Hash` header. What can an attacker do?',
      options: [
        {
          id: 'a',
          text: 'Send any body with its own SHA-256 value. The handler accepts it.',
          correct: true,
          why: 'A hash has no key. Anybody can compute it, so it proves nothing about the sender.',
        },
        {
          id: 'b',
          text: 'Nothing, because SHA-256 cannot be reversed.',
          correct: false,
          why: 'The attacker does not need to reverse anything. The attacker writes a new body and computes its hash.',
        },
        {
          id: 'c',
          text: 'Only replay old events, not create new ones.',
          correct: false,
          why: 'The attacker can do both. Creating a new event is the larger risk, for example an order marked paid with no payment.',
        },
      ],
      explanation:
        'A hash checks integrity only when the digest comes from a trusted place. To prove who sent a message, you need a key: a MAC or a signature.',
    },
    {
      id: '03.6.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt: 'Which method do you select to store user passwords?',
      options: [
        {
          id: 'a',
          text: 'Argon2id with a unique salt per user.',
          correct: true,
          why: 'Argon2id is slow and memory-hard by design. A stolen table costs the attacker years of GPU time instead of minutes.',
        },
        {
          id: 'b',
          text: 'SHA-512 with a unique salt per user.',
          correct: false,
          why: 'The salt stops precomputed tables, but SHA-512 is fast. One GPU tests billions of guesses per second against each row.',
        },
        {
          id: 'c',
          text: 'AES-256-GCM with a key in AWS KMS.',
          correct: false,
          why: 'Encryption is reversible. Anybody who can use the key, such as the application role or an insider, can read every password.',
        },
        {
          id: 'd',
          text: 'HMAC-SHA256 with a server secret.',
          correct: false,
          why: 'HMAC is also fast. If the secret leaks with the database, the attacker guesses at full GPU speed.',
        },
      ],
      explanation:
        'Passwords need a function that is slow on purpose. Server code verifies one password per login, so the cost is small for you and large for an attacker.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A support ticket says that three orders show as paid, but the payment provider has no record of them. The orders service marks an order paid when a webhook arrives.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'orders service log',
        language: 'log',
        lines: [
          '{"time":"2026-11-30T03:12:44.510Z","level":"info","msg":"webhook accepted","event":"evt_9QmZ2","order":"ord_7781","amount":0.01,"check":"sha256(body) ok"}',
          '{"time":"2026-11-30T03:12:51.102Z","level":"info","msg":"order paid","order":"ord_7781","source_ip":"185.220.101.47"}',
        ],
      },
    },
    {
      kind: 'p',
      text: 'The agent that wrote the handler checked a plain SHA-256 of the body. Anybody can compute that value. Each crypto tool answers one question, and the reviewer must check that the code uses the right tool.',
    },
  ],
  segments: [
    {
      id: '03.6.s1',
      heading: 'Five tools, five questions',
      blocks: [
        {
          kind: 'p',
          text: 'You do not need to design cryptography. You need to know which tool answers which question, and how agents misuse each tool. Never accept custom algorithms or modes in agent code.',
        },
        {
          kind: 'table',
          head: ['Tool', 'Question it answers', 'Key', 'Typical server task'],
          rows: [
            ['Hash (SHA-256)', 'Did these bytes change?', 'None', 'Compare a file with a trusted digest, cache keys'],
            ['MAC (HMAC-SHA256)', 'Did a holder of the shared key send these bytes?', 'One shared secret', 'Webhooks, signed internal requests'],
            ['Signature (Ed25519, ES256)', 'Did the private key holder send this?', 'Private signs, public verifies', 'Tokens that many services check, release files'],
            ['Encryption (AES-256-GCM)', 'Can only key holders read this?', 'One secret key, in KMS', 'Sensitive fields at rest, backups'],
            ['Password KDF (Argon2id)', 'Is this the password, at a high cost per guess?', 'None, a salt per user', 'User passwords'],
          ],
        },
        {
          kind: 'ask',
          question: 'An agent encodes a session value with Base64 "so that clients cannot read it". What does Base64 protect?',
          answer:
            'Nothing. Base64 is an encoding, not encryption. Anybody can decode it and change it. To hide the value, use encryption. To stop changes, use a MAC or an AEAD mode.',
        },
      ],
    },
    {
      id: '03.6.s2',
      heading: 'Hashes and MACs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:cryptographic-hash}} maps any input to a fixed digest. SHA-256 and SHA-3 are current. MD5 and SHA-1 are broken for collisions, so never use them for security. A hash has no key, so it proves integrity only against a digest from a trusted source.',
        },
        {
          kind: 'p',
          text: 'An {{term:hmac}} mixes a secret key into the hash. Only key holders can compute it, so it proves origin and integrity. AWS Signature Version 4 and most webhook schemes use HMAC-SHA256.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-6-hmac-verify',
          caption: 'The MAC covers the timestamp and the raw body. The comparison runs in constant time.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Compare a MAC with a {{term:constant-time-comparison}}, such as `crypto.timingSafeEqual` in Node.js. A normal `===` stops at the first different byte. An attacker can then learn the correct value from response times.',
        },
        {
          kind: 'p',
          text: 'Compute the MAC over the raw body bytes. A JSON parser and `JSON.stringify` can change spaces, escape sequences or number format. Then valid events fail the check.',
        },
      ],
    },
    {
      id: '03.6.s3',
      heading: 'Signatures: one signer, many verifiers',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:digital-signature}} uses a key pair. The private key signs, and the public key verifies. A verifier cannot create a signature. So signatures fit a design where one service issues and many services check.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-6-sign-verify',
          caption: 'With signatures, a breached verifier cannot mint tokens. With a shared HMAC secret, every verifier can.',
        },
        {
          kind: 'list',
          items: [
            'Good choices: Ed25519, ECDSA P-256 (`ES256`), RSA-PSS or RS256 with 2048-bit keys or more.',
            'Keep the private key in a KMS or HSM. The service calls `Sign` and never sees the key.',
            'Verifiers fix the expected algorithm. They never trust the `alg` field of the token alone.',
            'TLS uses a signature too: the server signs the handshake to prove that it holds the certificate key.',
          ],
        },
      ],
    },
    {
      id: '03.6.s4',
      heading: 'Encryption: AEAD, keys and nonces',
      blocks: [
        {
          kind: 'p',
          text: '{{term:symmetric-encryption}} hides content from anybody without the key. Use an {{term:aead}} mode: AES-256-GCM or ChaCha20-Poly1305. AEAD also detects changes. Plain AES-CBC or AES-CTR without a MAC lets an attacker change the plaintext.',
        },
        {
          kind: 'table',
          head: ['Misuse in agent code', 'Effect', 'Fix'],
          rows: [
            ['AES-ECB mode', 'Equal blocks give equal ciphertext, so patterns leak', 'Use AES-256-GCM'],
            ['Fixed or counter-reset nonce with GCM', 'Plaintext relations leak, and forgery becomes possible', 'Random 96-bit nonce per message, new key before 2^32 messages'],
            ['Key in source code or in the image', 'Every copy of the code can decrypt', 'Key in KMS; data keys from `GenerateDataKey`'],
            ['Encryption with no authentication', 'Bit flips change values, for example a user ID', 'Use AEAD, or encrypt and then add a MAC'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:nonce}} must never repeat under the same key. Store the nonce and the auth tag next to the ciphertext. They are not secret.',
        },
        {
          kind: 'ask',
          question: 'Why is encryption alone not enough for a cookie that holds `user_id=42`?',
          answer:
            'Without authentication, an attacker can flip bits in the ciphertext. In CTR mode, a flipped bit flips the same plaintext bit, so `42` can become another user ID. An AEAD mode rejects the changed cookie.',
        },
      ],
    },
    {
      id: '03.6.s5',
      heading: 'Passwords need a slow, salted KDF',
      blocks: [
        {
          kind: 'p',
          text: 'Attackers who steal a user table guess passwords offline. A fast hash helps them. One modern GPU computes about 20 billion SHA-256 hashes per second. Use {{term:password-hashing}} that is slow on purpose: Argon2id, scrypt, or bcrypt.',
        },
        {
          kind: 'table',
          head: ['Method', 'Guesses per second on one GPU', 'All 8-character lowercase and digit passwords'],
          rows: [
            ['SHA-256, one round', 'about 2 × 10^10', 'about 2.5 minutes'],
            ['bcrypt, cost 10', 'about 6,000', 'about 15 years'],
            ['Argon2id, 19 MiB, t=2', 'low; memory limits GPU parallelism', 'longer than bcrypt in practice'],
          ],
        },
        {
          kind: 'p',
          text: 'Each password gets a unique random {{term:salt}} of 16 bytes. The salt stops precomputed tables and makes equal passwords look different. The stored string carries the algorithm and parameters, for example `$argon2id$v=19$m=19456,t=2,p=1$...`.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A slow hash costs your servers CPU too. At 40 ms per hash, one core verifies about 25 logins per second. Run it off the event loop, and rate-limit login attempts.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select a tool for five server tasks',
    problem: [
      {
        kind: 'p',
        text: 'An agent proposes "SHA-256 everywhere, because it is fast and standard". Review the choice for each of these tasks:',
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          'Store user passwords for login.',
          'Accept webhooks from a payment provider that shares a secret with you.',
          'Issue access tokens that 30 internal services verify.',
          'Store customer tax IDs, so that a database dump shows nothing readable.',
          'Check a 40 GB backup copy against a digest kept in a separate account.',
        ],
      },
    ],
    steps: [
      {
        text: 'Ask three questions for each task. Must the content stay secret? Who creates the value, and who checks it? Is the input a password?',
        fade: 0,
      },
      {
        text: 'Passwords: select Argon2id with a unique salt. SHA-256 lets one GPU test billions of guesses per second.',
        fade: 1,
      },
      {
        text: 'Webhooks: select HMAC-SHA256 over the timestamp and the raw body, with a constant-time comparison. A plain hash proves nothing.',
        fade: 1,
      },
      {
        text: 'Tokens for 30 verifiers: select a signature, for example ES256. With HMAC, all 30 services could create tokens.',
        fade: 2,
      },
      {
        text: 'Tax IDs: select AES-256-GCM with a key in KMS and a unique nonce per value. A hash cannot be read back when the business needs the value.',
        fade: 2,
      },
      {
        text: 'Backup check: accept SHA-256. The digest sits in a separate account, so an attacker cannot change both.',
        fade: 0,
      },
    ],
    result:
      'SHA-256 fits only the backup check. The other four tasks need Argon2id, HMAC-SHA256, a signature, and AES-256-GCM. Write the selected tool and its key location in the design note.',
  },
  failureModes: [
    {
      title: 'Fast password hashes after a database leak',
      symptom: 'Days after a backup leaks, many accounts are taken over. Most of the victims had short passwords.',
      signals:
        'The `password_hash` column holds 64 hex characters with no `$argon2id$` or `$2b$` prefix. Auth logs show a spike of successful logins from new networks, each with one attempt per account.',
      fix: 'Wrap every old hash now: store Argon2id(old SHA-256 value). Replace it with a plain Argon2id hash at the next login. Force a reset for exposed accounts.',
    },
    {
      title: 'Forged or replayed webhooks',
      symptom: 'Orders show as paid, but the provider has no record of the payment.',
      signals:
        'Handler logs show `webhook accepted` for event IDs that the provider API returns as unknown. Some event IDs appear twice, hours apart, from IP addresses outside the provider ranges.',
      fix: 'Check an HMAC over the timestamp and the raw body. Reject timestamps older than 5 minutes. Store each event ID with a unique constraint and ignore duplicates.',
    },
    {
      title: 'Login saturates CPU after a move to Argon2id',
      symptom: 'Login p99 rises to several seconds at the morning peak. Other endpoints on the same pods also slow down.',
      signals:
        'Pod CPU is at its limit. Traces show `argon2.hash` spans of 40 ms that wait in a queue. The event-loop lag metric rises when the code uses a synchronous hash call.',
      fix: 'Size capacity: logins per second ≤ cores ÷ hash time. Use the asynchronous API, keep the OWASP minimum parameters, and rate-limit logins per account and per IP.',
    },
  ],
  drill: {
    id: '03.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'An agent wrote the payment webhook handler and the password module. Look at the crypto choices and how the code uses them. Mark the defects.',
    artifact: {
      title: 'src/webhooks/payments.ts and src/auth/passwords.ts',
      language: 'ts',
      lines: [
        '// src/webhooks/payments.ts (agent output)',
        "import crypto from 'node:crypto';",
        "import express from 'express';",
        "import { markOrderPaidOnce } from '../orders';",
        '',
        'const SECRET = process.env.PAYMENTS_WEBHOOK_SECRET!; // injected from AWS Secrets Manager',
        'const TOLERANCE_S = 300;',
        'export const router = express.Router();',
        '',
        "router.post('/webhooks/payments', express.json(), async (req, res) => {",
        "  const header = req.get('Payments-Signature') ?? ''; // \"t=1764460800,v1=5f2b...\"",
        "  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=')));",
        '  const t = Number(parts.t);',
        '  if (!Number.isFinite(t) || Math.abs(Date.now() / 1000 - t) > TOLERANCE_S) {',
        "    return res.status(400).send('stale');",
        '  }',
        '  const signed = `${t}.${JSON.stringify(req.body)}`;',
        "  const expected = crypto.createHmac('sha256', SECRET).update(signed).digest('hex');",
        '  if (expected !== parts.v1) {',
        "    return res.status(401).send('bad signature');",
        '  }',
        '  // One DB transaction: insert the event id (unique constraint), then mark the order paid.',
        '  const applied = await markOrderPaidOnce(req.body.id, req.body.data.orderId, req.body.data.amount);',
        "  if (!applied) req.log.info({ event: req.body.id }, 'duplicate webhook ignored');",
        '  res.sendStatus(200);',
        '});',
        '',
        '// src/auth/passwords.ts (agent output, imports as above)',
        'const PEPPER = process.env.PASSWORD_PEPPER!;',
        '',
        '// Fast and FIPS-approved: SHA-256 with a per-user salt and a pepper.',
        'export function hashPassword(password: string): string {',
        "  const salt = crypto.randomBytes(16).toString('hex');",
        "  const hash = crypto.createHash('sha256').update(salt + password + PEPPER).digest('hex');",
        '  return `${salt}:${hash}`;',
        '}',
      ],
    },
    defects: [
      {
        lines: [19],
        title: 'The MAC comparison is not constant-time',
        why: 'The `!==` comparison stops at the first different character. An attacker who sends many requests can measure the time and learn the expected MAC step by step. Then the attacker can mark any order as paid.',
        fix: "Decode both values to buffers, check that the lengths are equal, then use `crypto.timingSafeEqual(a, b)`.",
      },
      {
        lines: [10, 17],
        title: 'The MAC is computed over re-serialized JSON, not the raw body',
        why: 'The provider signs its exact bytes. `JSON.stringify` of the parsed body can differ in spaces, escape sequences or number format. Valid events then fail with 401, and paid orders stay unpaid.',
        fix: "Use `express.raw({ type: 'application/json' })` on this route. Compute the MAC over the raw buffer, and parse JSON only after the check passes.",
      },
      {
        lines: [34],
        title: 'Passwords use a fast hash',
        why: 'SHA-256 runs about 20 billion times per second on one GPU. The salt stops precomputed tables, but not guessing. If the pepper leaks with the database, short passwords fall in minutes.',
        fix: 'Use Argon2id, for example `argon2.hash(password, { type: argon2.argon2id })`, which stores its own salt and parameters. Keep the pepper as an extra layer if wanted.',
      },
    ],
    decoys: [
      {
        lines: [14],
        why: 'The absolute difference with a 300 s tolerance is the usual replay window. It also rejects a timestamp that is too far in the future.',
      },
      {
        lines: [22, 23],
        why: 'One transaction stores the event ID under a unique constraint and marks the order paid. Providers retry webhooks, so a retry becomes a no-op. A crash between the two writes cannot lose the event.',
      },
      {
        lines: [33],
        why: 'Sixteen random bytes from `crypto.randomBytes` is a correct salt. The defect is the fast hash on the next line, not the salt.',
      },
    ],
    explanation:
      'Each crypto tool can be right and still fail in use. Check the tool for the task, then check the bytes it covers, the comparison, and the cost per guess.',
  },
  retrieval: [
    {
      id: '03.6.r1',
      type: 'match',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Match each server task to the crypto tool that fits it.',
      pairs: [
        { id: 'a', left: 'Store user passwords for login', right: 'Argon2id with a unique salt' },
        { id: 'b', left: 'Accept webhooks from one provider that shares a secret', right: 'HMAC-SHA256' },
        { id: 'c', left: 'Issue tokens that 30 services verify', right: 'Signature, for example ES256' },
        { id: 'd', left: 'Keep tax IDs unreadable in a database dump', right: 'AES-256-GCM with a KMS key' },
        { id: 'e', left: 'Check a file against a digest from a trusted source', right: 'SHA-256 hash' },
      ],
      explanation:
        'Ask who creates the value, who checks it, and whether the content must stay secret. Passwords are a separate case: they need a slow function.',
    },
    {
      id: '03.6.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'An attacker has one GPU that computes 20 billion SHA-256 hashes per second. How many seconds does it take to try every 8-character password of lowercase letters and digits against one salted SHA-256 hash?',
      unit: 's',
      answer: 141,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Count the passwords: 36 characters, 8 positions: 36^8 ≈ 2.8 × 10^12.',
        'Divide by the rate: 2.8 × 10^12 / 2 × 10^10 ≈ 141 s.',
        'With bcrypt at cost 10, about 6,000 guesses per second, the same search takes about 15 years.',
      ],
      explanation:
        'A salt does not slow down guessing against one row. Only a slow function raises the cost of each guess.',
    },
    {
      id: '03.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'An agent signs access tokens with HS256 and one shared secret. All 30 internal services hold the secret to verify tokens. Which design do you select?',
      options: [
        {
          id: 'a',
          text: 'Sign with ES256 in the auth service. Verifiers get only the public keys from a JWKS endpoint.',
          correct: true,
          why: 'Only the auth service can create tokens. A breach of one verifier exposes a public key, which cannot sign.',
        },
        {
          id: 'b',
          text: 'Keep HS256 and rotate the shared secret every week.',
          correct: false,
          why: 'Rotation limits the time of a leak, but every service can still mint tokens for any user during that week.',
        },
        {
          id: 'c',
          text: 'Keep HS256 and store the secret in Secrets Manager.',
          correct: false,
          why: 'Better storage does not change the design. All 30 services still read the secret, so each one can create tokens.',
        },
        {
          id: 'd',
          text: 'Encrypt the tokens with AES-256-GCM and give the key to all services.',
          correct: false,
          why: 'Every key holder can still create valid tokens. Encryption hides the claims, but it does not limit who can issue.',
        },
      ],
      explanation:
        'When one party issues and many verify, use a signature. A shared secret gives the power to issue to every verifier.',
    },
    {
      id: '03.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'An agent encrypts customer tax IDs with AES-256-GCM. It uses one key and a fixed nonce of 12 zero bytes for every row. What can an attacker with a database dump do?',
      options: [
        {
          id: 'a',
          text: 'Combine ciphertexts to learn relations between tax IDs, and forge new ciphertexts that pass the check.',
          correct: true,
          why: 'With a repeated nonce, the XOR of two ciphertexts equals the XOR of their plaintexts. The repeat also exposes the authentication key, so forgery becomes possible.',
        },
        {
          id: 'b',
          text: 'Nothing, because AES-256 is strong.',
          correct: false,
          why: 'The cipher is strong, but GCM is safe only with a unique nonce per message. The misuse breaks the mode, not the cipher.',
        },
        {
          id: 'c',
          text: 'Only see which rows have equal tax IDs.',
          correct: false,
          why: 'Equal values do show, but the damage is larger. Nonce reuse leaks plaintext relations and allows forgery.',
        },
        {
          id: 'd',
          text: 'Decrypt the rows only if the attacker also has the key.',
          correct: false,
          why: 'Known structure, such as a fixed format of tax IDs, plus the XOR relations can reveal values without the key.',
        },
      ],
      explanation:
        'Check nonce generation in every review of AES-GCM code. Use a random 96-bit nonce for each message, and store it next to the ciphertext.',
    },
    {
      id: '03.6.r5',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'One Argon2id password hash takes 40 ms of CPU. A login pod has 2 vCPU and does nothing else. About how many logins per second can the pod verify at most?',
      unit: 'logins/s',
      answer: 50,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'One vCPU computes 1 / 0.04 s = 25 hashes per second.',
        'Two vCPU compute 2 × 25 = 50 hashes per second.',
        'Real capacity is lower, because the pod also parses requests and runs other code.',
      ],
      explanation:
        'Slow password hashing is a capacity item. Size the login service from the hash time, and rate-limit attempts so that an attack cannot use all CPU.',
    },
    {
      id: '03.6.r6',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Why must a webhook handler compare the received MAC with `crypto.timingSafeEqual` and not with `===`?',
      options: [
        {
          id: 'a',
          text: '`===` stops at the first different byte, so response times reveal how much of a guess is correct.',
          correct: true,
          why: 'With many requests, an attacker can find the valid MAC one byte at a time. A constant-time comparison removes this signal.',
        },
        {
          id: 'b',
          text: '`===` gives wrong results for hex strings.',
          correct: false,
          why: 'The result is correct. The problem is the time it takes, not the answer.',
        },
        {
          id: 'c',
          text: '`timingSafeEqual` is faster for long values.',
          correct: false,
          why: 'It is not faster. It always reads every byte, so it takes the same time for every input of that length.',
        },
        {
          id: 'd',
          text: '`timingSafeEqual` also checks the timestamp of the webhook.',
          correct: false,
          why: 'It compares two buffers only. The replay check on the timestamp is separate code.',
        },
      ],
      explanation:
        'Any secret value that a request can guess, such as a MAC, an API key or a reset token, needs a constant-time comparison.',
    },
  ],
  checklist: [
    'Passwords use Argon2id, scrypt or bcrypt with a unique salt. The stored value shows the algorithm and parameters.',
    'Webhook and request MACs cover the raw bytes and a timestamp. A replay window and an event-ID check exist.',
    'MACs, API keys and tokens are compared with a constant-time function after a length check.',
    'Values that one service issues and many services verify use a signature. Verifiers hold public keys only.',
    'Encryption uses AES-256-GCM or ChaCha20-Poly1305 with a unique nonce. The key comes from KMS, not from code.',
    'No MD5 or SHA-1 for security, no custom crypto, and no Base64 that claims to protect data.',
  ],
  glossary: [
    'cryptographic-hash',
    'hmac',
    'digital-signature',
    'symmetric-encryption',
    'aead',
    'nonce',
    'password-hashing',
    'salt',
    'constant-time-comparison',
  ],
};
