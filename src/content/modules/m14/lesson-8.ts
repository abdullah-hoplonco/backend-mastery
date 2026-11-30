import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'pepper',
    term: 'Pepper',
    definition:
      'A secret value, the same for all passwords, kept outside the database, such as in a secret store or an HSM. It is added through an HMAC or encryption step, in addition to the per-password salt.',
  },
  {
    id: 'argon2id',
    term: 'Argon2id',
    definition:
      'A memory-hard password hashing function, winner of the Password Hashing Competition (RFC 9106). OWASP minimum: 19 MiB memory, 2 iterations, parallelism 1.',
  },
  {
    id: 'scrypt',
    term: 'scrypt',
    definition: 'A memory-hard password hashing function (RFC 7914). OWASP minimum: N=2^17, r=8, p=1, which uses 128 MiB per hash.',
  },
  {
    id: 'bcrypt',
    term: 'bcrypt',
    definition:
      'A slow password hashing function from 1999 with a cost factor, where each step doubles the work. It is not memory-hard, and it uses only the first 72 bytes of input. OWASP minimum: cost 10.',
  },
  {
    id: 'pbkdf2',
    term: 'PBKDF2',
    definition:
      'A password hashing function that repeats an HMAC many times. It is not memory-hard, so GPUs attack it well. Use it when FIPS 140 validation is required, with HMAC-SHA256 and 600,000 iterations.',
  },
  {
    id: 'work-factor',
    term: 'Work factor',
    definition:
      'The parameters that set the cost of one password hash, such as the bcrypt cost or the Argon2id memory and iterations. The hash string stores them, so a service can raise them later.',
  },
  {
    id: 'memory-hard-function',
    term: 'Memory-hard function',
    definition:
      'A hash function that needs a set amount of memory for each computation. GPUs and ASICs have little memory per core, so it limits how many guesses they run in parallel.',
  },
  {
    id: 'credential-stuffing',
    term: 'Credential stuffing',
    definition:
      'An attack that tries username and password pairs leaked from other services against your login. It works because users reuse passwords.',
  },
  {
    id: 'breached-password-check',
    term: 'Breached-password check',
    definition:
      'A check at signup and password change that rejects passwords found in known breach lists. An example is the k-anonymity range API of Have I Been Pwned.',
  },
  {
    id: 'mfa',
    term: 'MFA (multi-factor authentication)',
    definition:
      'Login with two or more different kinds of factor, such as a password plus a one-time code or a security key. A stolen password alone is then not enough.',
    aws: 'Cognito MFA (TOTP, SMS, email)',
  },
  {
    id: 'passkey',
    term: 'Passkey (WebAuthn)',
    definition:
      'A login credential based on a key pair on the user device. The server stores only the public key, and the signature is bound to the site origin, so it resists phishing.',
    aws: 'Cognito passkey sign-in',
  },
  {
    id: 'user-enumeration',
    term: 'User enumeration',
    definition:
      'Learning which accounts exist from different responses, status codes, or response times of login, signup, or password reset.',
  },
  {
    id: 'password-reset-token',
    term: 'Password reset token',
    definition:
      'A random, single-use, short-lived value sent to the user email for a reset. The server stores only its hash, so a database leak does not give working tokens.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd14-8-verify-flow',
    title: 'Verify, then rehash old parameters',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'Client', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'auth service', sub: 'argon2.verify', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'users', sub: 'password_hash', col: 2, row: 0 },
      { id: 'ph', kind: 'note', label: 'PHC string', sub: 'm=19456,t=2,p=1', col: 2, row: 1 },
    ],
    edges: [
      { id: 'v1', from: 'cl', to: 'svc', kind: 'sync', label: 'POST /login' },
      { id: 'v2', from: 'svc', to: 'db', kind: 'sync', label: 'SELECT hash' },
      { id: 'v3', from: 'db', to: 'ph', kind: 'link' },
      { id: 'v4', from: 'db', to: 'svc', kind: 'reply', label: 'hash + params', labelSide: 'b' },
    ],
    steps: [
      { caption: 'The client sends the email and the password over TLS. A rate limit by account and by IP runs first.', active: ['cl', 'svc', 'v1'], packet: 'v1' },
      { caption: 'The service loads the stored hash string. It holds the algorithm, the parameters, the salt, and the hash.', active: ['svc', 'db', 'v2', 'v3', 'ph'], packet: 'v2' },
      { caption: 'The library verify function hashes the password with the stored parameters and salt, and compares in constant time.', active: ['svc', 'v4'], packet: 'v4' },
      { caption: 'If the stored parameters are older than the current policy, the service hashes the password again and stores the new string. Only a login can do this, because only then the password is known.', active: ['svc', 'db', 'v2'], packet: 'v2' },
    ],
  },
  {
    id: 'd14-8-login-capacity',
    title: 'Password hashing runs on the thread pool',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'lb', kind: 'balancer', label: 'Gateway + WAF', sub: 'rate limit first', col: 0, row: 0 },
      { id: 'el', kind: 'process', label: 'Event loop', col: 1, row: 0 },
      { id: 'tp', kind: 'process', label: 'libuv pool', sub: '4 threads', col: 2, row: 0 },
      { id: 'db', kind: 'datastore', label: 'users', col: 3, row: 0 },
      { id: 'n1', kind: 'note', label: 'fs, dns.lookup', sub: 'same queue', col: 1, row: 1 },
      { id: 'n2', kind: 'note', label: '4 thr ÷ 25 ms', sub: '= 160 hashes/s', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'lb', to: 'el', kind: 'sync', label: 'POST /login' },
      { id: 'c2', from: 'el', to: 'tp', kind: 'async', label: 'hash task' },
      { id: 'c3', from: 'el', to: 'db', kind: 'sync', label: 'SELECT' },
      { id: 'c4', from: 'n1', to: 'tp', kind: 'async', label: 'other tasks' },
      { id: 'c5', from: 'tp', to: 'n2', kind: 'link' },
    ],
    groups: [{ id: 'g', label: 'auth process', col: 1, row: 0, w: 2, h: 2 }],
    steps: [
      { caption: 'Login requests reach the event loop. The loop does not hash: it sends the task to the libuv thread pool.', active: ['lb', 'el', 'tp', 'c1', 'c2'], packet: 'c2' },
      { caption: 'Four threads at 25 ms per hash give at most 160 hashes per second per process. More logins wait in the pool queue.', active: ['tp', 'n2', 'c5'] },
      { caption: 'File reads and `dns.lookup` use the same queue. At login peaks they wait behind the hashes, so other endpoints slow down too.', active: ['n1', 'tp', 'c4'], failed: ['c4'] },
    ],
  },
  {
    id: 'd14-8-reset-flow',
    title: 'A safe password reset',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'usr', kind: 'client', label: 'User', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'auth service', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'reset_tokens', sub: 'hash, expires_at', col: 2, row: 0 },
      { id: 'em', kind: 'external', label: 'Email sender', col: 1, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'usr', to: 'svc', kind: 'sync', label: 'POST /reset' },
      { id: 'r2', from: 'svc', to: 'db', kind: 'sync', label: 'SHA-256(token)' },
      { id: 'r3', from: 'svc', to: 'em', kind: 'async', label: 'link + token' },
      { id: 'r4', from: 'em', to: 'usr', kind: 'async', label: 'email' },
    ],
    steps: [
      { caption: 'The user asks for a reset. The response is the same for known and unknown emails.', active: ['usr', 'svc', 'r1'], packet: 'r1' },
      { caption: 'The service makes 32 random bytes, stores only their SHA-256 hash with an expiry of 30 minutes, and keeps no plain copy.', active: ['svc', 'db', 'r2'], packet: 'r2' },
      { caption: 'The email carries the token in the link. Only the mailbox owner has it.', active: ['svc', 'em', 'usr', 'r3', 'r4'], packet: 'r4' },
      { caption: 'The user sends the token and a new password. The service finds the hash, sets the password, deletes the token, and ends all other sessions.', active: ['usr', 'svc', 'db', 'r1', 'r2'], packet: 'r1' },
      { caption: 'A second use of the same link finds no token and fails.', active: ['usr', 'svc', 'r1'], failed: ['r1'] },
    ],
  },
];

export const lesson: Lesson = {
  id: '14.8',
  title: 'Password storage and account protection',
  minutes: 24,
  objectives: [
    'Find password-storage defects. Select the hash algorithm and its parameters.',
    'Estimate the CPU and thread-pool capacity for login traffic with a slow password hash.',
    'Find account-protection gaps in login, signup, and password reset.',
  ],
  pretest: [
    {
      id: '14.8.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A dump of 2.1 million users leaks. The `password_hash` column is unsalted SHA-256. One GPU computes billions of SHA-256 hashes per second. What do attackers get in one day?',
      options: [
        {
          id: 'a',
          text: 'Most of the passwords that people chose themselves, because a fast hash lets them try billions of guesses per second.',
          correct: true,
          why: 'Human passwords come from a small space. At billions of guesses per second, wordlists and rules cover most of them in hours.',
        },
        {
          id: 'b',
          text: 'Nothing, because SHA-256 cannot be reversed.',
          correct: false,
          why: 'Nobody reverses the hash. The attacker hashes guesses and compares, and a fast hash makes guessing cheap.',
        },
        {
          id: 'c',
          text: 'Only the passwords shorter than 6 characters.',
          correct: false,
          why: 'Wordlists from earlier breaches contain long passwords too. Length alone does not protect a common password.',
        },
        {
          id: 'd',
          text: 'One password at a time, because each needs its own search.',
          correct: false,
          why: 'With no salt, one guess hash checks against all 2.1 million rows at once. Equal passwords also have equal hashes.',
        },
      ],
      explanation:
        'A password hash must be slow and salted. Then each guess costs real CPU and memory, and each user needs a separate search.',
    },
    {
      id: '14.8.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'Which choice is correct for a new service that stores passwords, with no FIPS requirement?',
      options: [
        {
          id: 'a',
          text: 'Argon2id with at least 19 MiB of memory, 2 iterations, and parallelism 1.',
          correct: true,
          why: 'This is the OWASP minimum. Argon2id is memory-hard, so GPU attacks cost much more per guess.',
        },
        {
          id: 'b',
          text: 'SHA-512 with a per-user salt.',
          correct: false,
          why: 'A salt stops shared tables, but SHA-512 is still fast. A GPU tries billions of guesses per second per user.',
        },
        {
          id: 'c',
          text: 'AES encryption of the password with a key from KMS.',
          correct: false,
          why: 'Encryption is reversible. Anybody with the key, or with decrypt rights, gets every password back.',
        },
        {
          id: 'd',
          text: 'bcrypt with cost 4 to keep the login fast.',
          correct: false,
          why: 'Cost 4 is 64 times cheaper than cost 10. It removes most of the protection that bcrypt gives.',
        },
      ],
      explanation: '{{term:password-hashing|Password hashing}} uses a slow function, not a fast hash and not encryption.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A database dump with 2.1 million rows leaks. The `password_hash` column is unsalted SHA-256. Attackers recover 60% of the passwords in one day on one GPU.',
    },
    {
      kind: 'p',
      text: 'The same users reuse these passwords on other services, and credential-stuffing logins start there. An agent now proposes a new password module. You must select the algorithm, size the login path, and review the code.',
    },
  ],
  segments: [
    {
      id: '14.8.s1',
      heading: 'Hash with a slow, salted function',
      blocks: [
        {
          kind: 'p',
          text: 'Store a password hash, never an encrypted or plain password (03.6). Use a slow function that is also a {{term:memory-hard-function|memory-hard function}} where possible. The library adds a unique {{term:salt|salt}} and stores the {{term:work-factor|work factor}} in the hash string.',
        },
        {
          kind: 'table',
          head: ['Algorithm', 'OWASP minimum', 'Memory-hard', 'Limits'],
          rows: [
            ['{{term:argon2id|Argon2id}}', 'm = 19 MiB, t = 2, p = 1', 'Yes', 'Memory per concurrent hash'],
            ['{{term:scrypt|scrypt}}', 'N = 2^17, r = 8, p = 1', 'Yes', '128 MiB per hash'],
            ['{{term:bcrypt|bcrypt}}', 'cost 10 or more', 'No', 'Uses the first 72 bytes only'],
            ['{{term:pbkdf2|PBKDF2}}-HMAC-SHA256', '600,000 iterations', 'No', 'Use when FIPS 140 is required'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:pepper|pepper}} is an optional extra secret outside the database. It helps only when the database leaks and the secret store does not.',
        },
      ],
    },
    {
      id: '14.8.s2',
      heading: 'Defects to find',
      blocks: [
        {
          kind: 'list',
          items: [
            'A fast hash, such as MD5, SHA-1, or SHA-256, even with a salt.',
            'No salt, or one global salt for all users.',
            'A string compare of hashes instead of the library verify function. Use the verify function, which is a {{term:constant-time-comparison|constant-time comparison}}.',
            'bcrypt with input longer than 72 bytes, such as email plus password. The end of the input is ignored.',
            'No rehash at login when the parameters increase.',
            'Passwords in request logs or error reports.',
          ],
        },
        { kind: 'diagram', diagramId: 'd14-8-verify-flow', caption: 'Step through a login with verify and rehash.' },
      ],
    },
    {
      id: '14.8.s3',
      heading: 'Capacity and the thread pool',
      blocks: [
        {
          kind: 'p',
          text: 'A slow hash costs CPU on purpose, so login is the most expensive endpoint. In Node.js, `bcrypt`, `argon2`, and `crypto.scrypt` run on the libuv {{term:thread-pool|thread pool}}, which has 4 threads by default (01.4).',
        },
        { kind: 'diagram', diagramId: 'd14-8-login-capacity', caption: 'Step through: the hash queue is shared with file and DNS work.' },
        {
          kind: 'p',
          text: 'The pool is shared with file I/O and `dns.lookup`, so login load also slows those. Run the {{term:rate-limit|rate limit}} before the hash, by account and by IP. Lesson 26.4 teaches rate-limit algorithms.',
        },
        {
          kind: 'ask',
          question: 'An attacker sends 5,000 login attempts per second, and each hash costs 25 ms of CPU. What happens without a rate limit before the hash?',
          answer:
            'The hashes need 5,000 × 0.025 = 125 CPU cores. The login service saturates, and real users cannot log in. The slow hash, which protects the stored passwords, becomes a denial-of-service lever.',
        },
      ],
    },
    {
      id: '14.8.s4',
      heading: 'Account protection',
      blocks: [
        {
          kind: 'list',
          items: [
            'NIST SP 800-63B-4 (2025): at least 15 characters for a password used alone, or 8 with MFA. Allow at least 64.',
            'No composition rules and no forced periodic change. Use a {{term:breached-password-check|breached-password check}} at signup and change.',
            'Offer {{term:mfa|MFA}}. A {{term:passkey|passkey}} resists phishing, because its signature is bound to the site.',
            'Give the same response for "unknown user" and "wrong password" at login, signup, and reset. Different responses cause {{term:user-enumeration|user enumeration}}.',
            'Prefer progressive delays to a hard lockout, because a lockout lets an attacker lock users out.',
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:password-reset-token|password reset token}} is random, single-use, and short-lived (15–60 minutes). The server stores it as a hash. After a reset, end all other sessions. {{term:credential-stuffing|Credential stuffing}} uses valid pairs, so limits by account and MFA matter more than password rules.',
        },
        { kind: 'diagram', diagramId: 'd14-8-reset-flow', caption: 'Step through a reset, and a second use of the same link.' },
      ],
    },
  ],
  worked: {
    title: 'Size the login path',
    problem: [
      {
        kind: 'p',
        text: 'Peak traffic is 200 logins per second. The service uses Argon2id at the OWASP minimum, measured at 25 ms of CPU per hash. Each Node.js process has the default 4 pool threads and 4 vCPUs. Size the path.',
      },
    ],
    steps: [
      { text: 'CPU: 200 × 0.025 s = 5 cores busy at peak.', fade: 0 },
      { text: 'Pool limit per process: 4 threads ÷ 0.025 s = 160 hashes per second.', fade: 1 },
      { text: 'Process count: at 50% pool use, each process takes 80 logins per second. 200 ÷ 80 = 2.5, so 3 processes. Two processes run at 63% and have no room for a spike.', fade: 0 },
      { text: 'Memory: 19 MiB × 4 concurrent hashes = 76 MiB per process, on top of the normal heap.', fade: 1 },
      { text: 'Attack cost: 5,000 attempts per second need 125 cores. So the rate limit must run before the hash.', fade: 2 },
      { text: 'Decision: Argon2id m = 19 MiB, t = 2, p = 1; 3 processes of 4 vCPUs; limits by account and by IP at the gateway.', fade: 0 },
    ],
    result:
      'Three processes carry the peak with room to spare. The rate limit, not the process count, protects the service from an attack.',
  },
  failureModes: [
    {
      title: 'Login saturates the thread pool',
      symptom: 'Logins become slow, and unrelated endpoints that read files or resolve host names also slow down.',
      signals:
        'Login p99 rises from 60 ms to 3 s. Event-loop lag stays normal, because the loop is not blocked. Spans for `dns.lookup` and file reads grow on the same pods.',
      fix: 'Add processes or a separate auth service. Raise `UV_THREADPOOL_SIZE` only with the CPU to match. Rate limit before the hash.',
    },
    {
      title: 'Credential stuffing',
      symptom: 'Many accounts are taken over with correct passwords.',
      signals:
        'Login attempts rise 50 times, failures are above 95%, many accounts per IP and many IPs per account, and a known-bad ASN list matches.',
      fix: 'Limit by account and by IP. Check passwords against breach lists. Ask for MFA on risky logins.',
    },
    {
      title: 'User enumeration',
      symptom: 'Attackers build a list of valid accounts before they attack.',
      signals:
        'The reset endpoint returns 404 for unknown emails and 200 for known ones. Or the login answers 30 ms faster for unknown users, because it skips the hash.',
      fix: 'Return the same response, and keep a similar response time, for example by verifying a dummy hash for unknown users.',
    },
  ],
  drill: {
    id: '14.8.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the signup, login, and password-reset handlers, with the table schema. Mark the defects.',
    artifact: {
      title: 'db/users.sql and auth/handlers.ts',
      language: 'ts',
      lines: [
        '-- db/users.sql',
        'CREATE TABLE users (',
        '  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  email citext UNIQUE NOT NULL,',
        '  password_hash text NOT NULL,',
        '  reset_token text',
        ');',
        '',
        '// auth/handlers.ts',
        "import { createHash } from 'node:crypto';",
        "import { db } from '../db';",
        "import { config } from '../config';",
        "import { sendResetEmail } from '../email';",
        "import { sessions } from '../sessions';",
        '',
        "const hash = (pw: string) => createHash('sha256').update(config.passwordSalt + pw).digest('hex');",
        "const badLength = (pw: string) => pw.length < 15 || pw.length > 128;",
        '',
        'export async function signup(req, res) {',
        '  const { email, password } = req.body;',
        "  if (badLength(password)) return res.status(400).json({ title: 'Use 15 to 128 characters' });",
        "  await db.query('INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING',",
        '    [email, hash(password)]);',
        "  res.status(202).json({ message: 'Check your email to continue.' });",
        '}',
        '',
        '// the gateway limits POST /login by account and by IP before this handler',
        'export async function login(req, res) {',
        '  const { email, password } = req.body;',
        "  const { rows } = await db.query('SELECT id, password_hash FROM users WHERE email = $1', [email]);",
        '  if (rows.length === 0 || rows[0].password_hash !== hash(password)) {',
        "    return res.status(401).json({ title: 'Invalid email or password' });",
        '  }',
        '  req.session.regenerate(() => { req.session.userId = rows[0].id; res.status(204).end(); });',
        '}',
        '',
        'export async function requestReset(req, res) {',
        '  const token = Date.now().toString(36);',
        "  const { rowCount } = await db.query('UPDATE users SET reset_token = $1 WHERE email = $2', [token, req.body.email]);",
        '  if (rowCount === 1) await sendResetEmail(req.body.email, token);',
        "  res.status(202).json({ message: 'If the account exists, we sent an email.' });",
        '}',
        '',
        'export async function resetPassword(req, res) {',
        '  const { token, password } = req.body;',
        "  if (badLength(password)) return res.status(400).json({ title: 'Use 15 to 128 characters' });",
        '  const { rows } = await db.query(',
        "    'UPDATE users SET password_hash = $1, reset_token = NULL WHERE reset_token = $2 RETURNING id',",
        '    [hash(password), token]);',
        "  if (rows.length === 0) return res.status(400).json({ title: 'Invalid or expired link' });",
        '  await sessions.deleteAllForUser(rows[0].id); // end other sessions after a reset',
        '  res.status(204).end();',
        '}',
      ],
    },
    defects: [
      {
        lines: [16],
        title: 'Fast hash with one global salt',
        why: 'SHA-256 is fast, so a GPU tries billions of guesses per second. One salt for all users means equal passwords have equal hashes, and one guess checks every row.',
        fix: 'Use Argon2id with m = 19 MiB, t = 2, p = 1 through a library that makes a salt per password. Rehash old SHA-256 rows at the next login, or wrap them in Argon2id at once.',
      },
      {
        lines: [31],
        title: 'Hashes compared with a string compare',
        why: '`!==` stops at the first different character, so timing can leak information, and it only works with this fast, parameter-free hash. The library verify function reads the stored parameters and compares in constant time.',
        fix: 'Use `await argon2.verify(rows[0].password_hash, password)`. For an unknown email, verify a dummy hash, so the response time is similar.',
      },
      {
        lines: [6, 38, 39, 48],
        title: 'The reset token is guessable, stored in plain text, and never expires',
        why: '`Date.now().toString(36)` is the time in base 36, so an attacker who knows when the reset was asked guesses it in a few thousand tries. The plain column gives working tokens to anybody who reads the database, and nothing ends the token.',
        fix: 'Use 32 bytes from `crypto.randomBytes`. Store `SHA-256(token)` with `expires_at` of 30 minutes, and check both in the UPDATE.',
      },
    ],
    decoys: [
      {
        lines: [32],
        why: 'One message for unknown user and wrong password is correct. It stops user enumeration through the login.',
      },
      {
        lines: [22, 24],
        why: '`ON CONFLICT DO NOTHING` plus the same 202 response hides whether the email exists. This is correct signup behavior.',
      },
      {
        lines: [41],
        why: 'The same response for known and unknown emails is correct for a reset request.',
      },
    ],
    explanation:
      'The response texts are well designed, which makes the file look safe. The defects sit in the hash function, the compare, and the token. Check how each secret value is made, stored, compared, and ended.',
  },
  retrieval: [
    {
      id: '14.8.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A new service runs in pods with 512 MiB of memory and 2 vCPUs. Peak is 50 logins per second. There is no FIPS requirement. Which password hash setting do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'Argon2id with m = 19 MiB, t = 2, p = 1.',
          correct: true,
          why: 'It meets the OWASP minimum and is memory-hard. Four concurrent hashes use 76 MiB, which fits in 512 MiB.',
        },
        {
          id: 'b',
          text: 'Argon2id with m = 1 GiB, for the strongest protection.',
          correct: false,
          why: 'One hash needs more memory than the pod has. Logins fail with out-of-memory kills, and each login attempt becomes a cheap attack on memory.',
        },
        {
          id: 'c',
          text: 'PBKDF2-HMAC-SHA256 with 10,000 iterations.',
          correct: false,
          why: 'This is 60 times below the OWASP minimum, and PBKDF2 is not memory-hard. Select PBKDF2 only for FIPS, with 600,000 iterations.',
        },
        {
          id: 'd',
          text: 'SHA-256 with a per-user salt and a pepper.',
          correct: false,
          why: 'Salt and pepper do not make a fast hash slow. If the pepper leaks with the database, guessing is as fast as before.',
        },
      ],
      explanation: 'Select the strongest parameters that fit the memory and the CPU at peak. Write the numbers into the decision, so a review can check them.',
    },
    {
      id: '14.8.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'c'],
      prompt:
        'Peak traffic is 600 logins per second. One password hash costs 30 ms of CPU. Estimate the CPU cores that the hashes use at peak.',
      unit: 'cores',
      answer: 18,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'CPU seconds per second: 600 × 0.030 s = 18.',
        'So 18 cores are busy with hashes at peak, before headroom.',
        'With a target of 50% use, plan for about 36 cores of auth capacity, and rate limit before the hash.',
      ],
      explanation: 'Login CPU = login rate × CPU per hash. Use it to size the auth fleet, and to show why the rate limit must run before the hash.',
    },
    {
      id: '14.8.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Node.js service hashes passwords with `argon2` at 25 ms per hash, with the default thread pool. A marketing email brings 400 logins per second to 2 processes. What do the metrics show?',
      options: [
        {
          id: 'a',
          text: 'Login p99 rises to seconds, and endpoints that read files or use `dns.lookup` also slow down. Event-loop lag stays normal.',
          correct: true,
          why: 'Two processes give at most 320 hashes per second, so tasks queue in the thread pool. Other pool users wait in the same queue, and the loop itself stays free.',
        },
        {
          id: 'b',
          text: 'Event-loop lag rises to seconds, and every endpoint slows by the same amount.',
          correct: false,
          why: 'The hash runs off the loop, on pool threads. Endpoints that do not use the pool stay fast.',
        },
        {
          id: 'c',
          text: 'The database CPU saturates.',
          correct: false,
          why: 'The database does one indexed read per login. The hash work is in the service.',
        },
        {
          id: 'd',
          text: 'Nothing changes, because the hash is asynchronous.',
          correct: false,
          why: 'Asynchronous means the loop does not wait. The work still needs pool threads and CPU, and those are full.',
        },
      ],
      explanation: 'Slow hashes saturate the thread pool before the loop. Watch pool queue time and the p99 of other pool users, not only event-loop lag.',
    },
    {
      id: '14.8.r4',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent changed the password module to bcrypt. Mark the defects.',
      artifact: {
        title: 'auth/passwords.ts',
        language: 'ts',
        lines: [
          "import bcrypt from 'bcrypt';",
          '',
          'const COST = 12;',
          '',
          'export async function hashPassword(email: string, password: string) {',
          '  // bind the hash to the account, so equal passwords differ between users',
          '  return bcrypt.hash(`${email.toLowerCase()}:${password}`, COST);',
          '}',
          '',
          'export async function verifyPassword(email: string, password: string, stored: string) {',
          '  return bcrypt.compare(`${email.toLowerCase()}:${password}`, stored);',
          '}',
        ],
      },
      defects: [
        {
          lines: [7, 11],
          title: 'The email uses part of the 72-byte bcrypt input',
          why: 'The bcrypt algorithm uses only the first 72 bytes, and most libraries drop the rest with no error. A 40-byte email leaves 31 bytes for the password, and a 70-byte email leaves 1. Two passwords that differ only after that point both pass. The per-hash salt already makes equal passwords differ.',
          fix: 'Hash the password alone. If you need longer input, use Argon2id, or pre-hash with HMAC-SHA256 and base64-encode it before bcrypt.',
        },
      ],
      decoys: [
        {
          lines: [3],
          why: 'Cost 12 is above the OWASP minimum of 10. Measure it on the production CPU, at about 250 ms per hash or less.',
        },
      ],
      explanation: 'Know the input limit of the hash function. Most bcrypt libraries truncate with no error, so no test with short values finds the defect. The `bcrypt.compare` call itself is correct: it reads the cost and the salt from the stored string. Only its input is wrong.',
    },
    {
      id: '14.8.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b', 'c'],
      prompt: 'Which password rules follow NIST SP 800-63B-4 for a password that is the only factor? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'At least 15 characters.',
          correct: true,
          why: 'The 2025 revision sets 15 characters for a password used alone, and 8 when it is part of MFA.',
        },
        {
          id: 'b',
          text: 'Allow at least 64 characters.',
          correct: true,
          why: 'Long passphrases must fit. A low maximum makes users pick weaker passwords.',
        },
        {
          id: 'c',
          text: 'Reject passwords found in breach lists.',
          correct: true,
          why: 'Breached passwords are the first guesses in credential stuffing and offline attacks.',
        },
        {
          id: 'd',
          text: 'Require an uppercase letter, a digit, and a symbol.',
          correct: false,
          why: 'NIST says not to use composition rules. Users meet them with predictable patterns such as `Password1!`.',
        },
        {
          id: 'e',
          text: 'Force a password change every 90 days.',
          correct: false,
          why: 'NIST says not to force periodic changes. Force a change only on evidence of compromise.',
        },
      ],
      explanation: 'Modern rules favor length, breach checks, and MFA over complexity and expiry.',
    },
  ],
  checklist: [
    'The hash is Argon2id, scrypt, bcrypt, or PBKDF2 with at least the OWASP parameters, and bcrypt input stays under 72 bytes.',
    'Login uses the library verify function and rehashes old parameters.',
    'A rate limit by account and by IP runs before the hash, and the login path is sized for peak hash CPU.',
    'Reset tokens are random, single-use, short-lived, and stored as a hash; a reset ends other sessions.',
    'Login, signup, and reset give the same response, with similar timing, for known and unknown users.',
  ],
  glossary: [
    'pepper',
    'argon2id',
    'scrypt',
    'bcrypt',
    'pbkdf2',
    'work-factor',
    'memory-hard-function',
    'credential-stuffing',
    'breached-password-check',
    'mfa',
    'passkey',
    'user-enumeration',
    'password-reset-token',
  ],
};
