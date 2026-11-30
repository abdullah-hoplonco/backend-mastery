import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'data-classification',
    term: 'Data classification',
    definition:
      'Giving each data field a class, such as public, internal, confidential, or restricted. The class decides who can read the field, where it can go, its protection, and its retention.',
    aws: 'Data catalog tags; Amazon Macie for discovery in S3',
    gcp: 'Dataplex tags; Sensitive Data Protection',
    azure: 'Microsoft Purview sensitivity labels',
  },
  {
    id: 'personal-data',
    term: 'Personal data',
    definition:
      'Any information about an identified or identifiable person (GDPR Article 4). Examples: a name, an email, an ID number, a location, or an online identifier.',
  },
  {
    id: 'field-level-encryption',
    term: 'Field-level encryption',
    definition:
      'The app encrypts one field before it writes the row, so the database, its replicas, its backups, and its copies hold only ciphertext. Only code with the key reads the value.',
  },
  {
    id: 'tokenization',
    term: 'Tokenization',
    definition:
      'Replacing a sensitive value with a random token that has no mathematical link to it. A token vault keeps the mapping, and only the vault can return the value.',
  },
  {
    id: 'token-vault',
    term: 'Token vault',
    definition:
      'The separate, restricted service that stores the mapping from tokens to real values. It is the only place where the real values exist, so it gets the strictest access controls.',
  },
  {
    id: 'pseudonymization',
    term: 'Pseudonymization',
    definition:
      'Replacing a direct identifier with another value, such as a token or a keyed hash. The data then needs extra information, kept apart, to identify a person. Under GDPR the result is still personal data.',
  },
  {
    id: 'keyed-hash-identifier',
    term: 'Keyed hash (HMAC) for identifiers',
    definition:
      'An HMAC of an identifier with a secret key. Equal inputs give equal outputs, so joins still work, but nobody can reverse it by enumeration without the key.',
  },
  {
    id: 'blind-index',
    term: 'Blind index',
    definition:
      'An extra column with a keyed hash of an encrypted field. It allows equality search on the field with no decryption. It cannot do range or prefix search.',
  },
  {
    id: 'data-minimization',
    term: 'Data minimization',
    definition:
      'Collecting and keeping only the fields that a stated purpose needs. A field that you do not collect cannot leak.',
  },
  {
    id: 'data-key-caching',
    term: 'Data-key caching',
    definition:
      'Keeping a plaintext data key in memory for a short time and reusing it for many records. It cuts KMS calls, but a key revocation waits until the cache entry expires.',
    aws: 'AWS Encryption SDK caching; AWS KMS Hierarchical keyring',
  },
  {
    id: 'amazon-macie',
    term: 'Amazon Macie',
    definition:
      'An AWS service that scans S3 objects for sensitive data, such as personal data and credentials, and reports findings. It does not scan databases or log groups.',
    aws: 'Amazon Macie',
    gcp: 'Sensitive Data Protection',
    azure: 'Microsoft Purview',
  },
  {
    id: 'synthetic-data',
    term: 'Synthetic data',
    definition:
      'Generated data with the same shape and statistics as production data, but with no real person in it. It is the safe default for non-production environments.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-data-classes',
    title: 'Four classes and where each one can go',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'c1', kind: 'note', label: 'Public', sub: 'price list, docs', col: 0, row: 0 },
      { id: 'd1', kind: 'note', label: 'Anywhere', col: 1, row: 0 },
      { id: 'c2', kind: 'note', label: 'Internal', sub: 'runbooks, metrics', col: 0, row: 1 },
      { id: 'd2', kind: 'note', label: 'Staff, vendors', sub: 'with contract', col: 1, row: 1 },
      { id: 'c3', kind: 'note', label: 'Confidential', sub: 'name, email', col: 0, row: 2 },
      { id: 'd3', kind: 'note', label: 'Prod; masked', sub: 'in staging, logs', col: 1, row: 2 },
      { id: 'c4', kind: 'note', label: 'Restricted', sub: 'national ID, bank', col: 0, row: 3 },
      { id: 'd4', kind: 'note', label: 'Staging: never', sub: 'logs: never', col: 1, row: 3 },
    ],
    edges: [
      { id: 'e1', from: 'c1', to: 'd1', kind: 'link' },
      { id: 'e2', from: 'c2', to: 'd2', kind: 'link' },
      { id: 'e3', from: 'c3', to: 'd3', kind: 'link' },
      { id: 'e4', from: 'c4', to: 'd4', kind: 'link' },
    ],
  },
  {
    id: 'd30-protection-layers',
    title: 'The first protection that stops each reader',
    cols: 2,
    rows: 5,
    nodes: [
      { id: 'r1', kind: 'note', label: 'Network reader', col: 0, row: 0 },
      { id: 'p1', kind: 'note', label: 'TLS', col: 1, row: 0 },
      { id: 'r2', kind: 'note', label: 'Backup thief', sub: 'snapshot copied', col: 0, row: 1 },
      { id: 'p2', kind: 'note', label: 'Storage enc.', sub: 'KMS key policy', col: 1, row: 1 },
      { id: 'r3', kind: 'note', label: 'SQL user', sub: 'replica, backup', col: 0, row: 2 },
      { id: 'p3', kind: 'note', label: 'Field encryption', col: 1, row: 2 },
      { id: 'r4', kind: 'note', label: 'Analyst, staging', col: 0, row: 3 },
      { id: 'p4', kind: 'note', label: 'Token or mask', col: 1, row: 3 },
      { id: 'r5', kind: 'note', label: 'App compromise', col: 0, row: 4 },
      { id: 'p5', kind: 'note', label: 'Not collected', col: 1, row: 4 },
    ],
    edges: [
      { id: 'l1', from: 'r1', to: 'p1', kind: 'link' },
      { id: 'l2', from: 'r2', to: 'p2', kind: 'link' },
      { id: 'l3', from: 'r3', to: 'p3', kind: 'link' },
      { id: 'l4', from: 'r4', to: 'p4', kind: 'link' },
      { id: 'l5', from: 'r5', to: 'p5', kind: 'link' },
    ],
  },
  {
    id: 'd30-hash-reverse',
    title: 'A plain hash of a low-entropy value is reversible',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'id', kind: 'note', label: 'national_id', sub: '~10^9 values', col: 0, row: 0 },
      { id: 'h', kind: 'process', label: 'SHA-256', sub: 'no key', col: 1, row: 0 },
      { id: 'hv', kind: 'note', label: 'Hash column', sub: 'in warehouse', col: 2, row: 0 },
      { id: 'atk', kind: 'external', label: 'Attacker GPU', sub: 'hashes all 10^9', col: 1, row: 1 },
      { id: 'm', kind: 'note', label: 'Every ID found', col: 2, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'id', to: 'h', kind: 'sync' },
      { id: 'x2', from: 'h', to: 'hv', kind: 'sync' },
      { id: 'x3', from: 'atk', to: 'm', kind: 'sync', label: 'lookup table' },
      { id: 'x4', from: 'hv', to: 'm', kind: 'link', label: 'join' },
    ],
    failures: ['m'],
    steps: [
      { caption: 'The export writes `sha256(national_id)` to the warehouse and calls it anonymized.', active: ['id', 'h', 'hv', 'x1', 'x2'], packet: 'x2' },
      {
        caption: 'An attacker with a copy hashes every possible ID. One modern GPU computes 10^9 SHA-256 hashes in less than a second.',
        active: ['atk', 'm', 'x3'],
        packet: 'x3',
      },
      {
        caption: 'A join of the two tables gives back every real ID. With an HMAC and a secret key, the attacker cannot build the table.',
        active: ['hv', 'm', 'x4'],
        failed: ['m'],
      },
    ],
  },
  {
    id: 'd30-field-encryption',
    title: 'Field encryption with envelope keys and a cache',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'kms', kind: 'service', label: 'KMS', sub: 'GenerateDataKey', col: 0, row: 0 },
      { id: 'app', kind: 'service', label: 'payroll-api', col: 1, row: 0 },
      { id: 'cache', kind: 'cache', label: 'Key cache', sub: 'TTL 300 s', col: 1, row: 1 },
      { id: 'col', kind: 'datastore', label: 'national_id_enc', sub: 'ciphertext', col: 2, row: 0 },
      { id: 'bi', kind: 'datastore', label: 'national_id_bidx', sub: 'HMAC, equality', col: 2, row: 1 },
    ],
    edges: [
      { id: 'k1', from: 'app', to: 'kms', kind: 'sync', label: 'per tenant' },
      { id: 'k2', from: 'app', to: 'cache', kind: 'link' },
      { id: 'k3', from: 'app', to: 'col', kind: 'sync', label: 'ciphertext' },
      { id: 'k4', from: 'app', to: 'bi', kind: 'sync', label: 'WHERE bidx =' },
    ],
    steps: [
      {
        caption: 'The app asks KMS for a data key per tenant. KMS returns the plaintext key and the key encrypted under the KMS key.',
        active: ['app', 'kms', 'k1'],
        packet: 'k1',
      },
      {
        caption: 'The app keeps the plaintext key in a cache for 300 s and encrypts each record with it. The encrypted data key is stored with the ciphertext.',
        active: ['app', 'cache', 'col', 'k2', 'k3'],
        packet: 'k3',
      },
      {
        caption: 'For lookups, the app computes an HMAC of the search value and queries the blind index. Range queries are not possible.',
        active: ['app', 'bi', 'k4'],
        packet: 'k4',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '30.5',
  title: 'Data protection',
  minutes: 23,
  objectives: [
    'Classify data fields. Select a protection for each class.',
    'Select field-level encryption, tokenization, keyed hashing, masking, or no collection for five fields, and give the trade-off in a decision note.',
    'Estimate the KMS request cost of per-record encryption, with and without data-key caching.',
  ],
  pretest: [
    {
      id: '30.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A PostgreSQL database on RDS has storage encryption with a KMS key. An analyst connects with a read-only role and runs `SELECT bank_account_number FROM employees`. What does the analyst see?',
      options: [
        {
          id: 'a',
          text: 'The plaintext bank account numbers.',
          correct: true,
          why: 'Storage encryption is transparent to every authorized database user. RDS decrypts the pages before the query engine reads them.',
        },
        {
          id: 'b',
          text: 'Ciphertext, because the column is encrypted with KMS.',
          correct: false,
          why: 'Storage encryption works on the disk volume, not on columns. The query engine always sees plaintext.',
        },
        {
          id: 'c',
          text: 'An error, because the role has no `kms:Decrypt` permission.',
          correct: false,
          why: 'The RDS service uses the key, not the database user. Database roles never need KMS permissions.',
        },
        {
          id: 'd',
          text: 'Masked values such as `****1234`.',
          correct: false,
          why: 'PostgreSQL does not mask columns by default. Masking needs a view, a policy, or an extension.',
        },
      ],
      explanation:
        'When a design says "encrypted", ask which reader it stops. Storage encryption stops a disk thief or a copied snapshot without key access. It does not stop a SQL user.',
    },
    {
      id: '30.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent stores `sha256(phone_number)` in the analytics warehouse and calls the column "anonymized". Phone numbers in one country have about 10^9 possible values. How long does an attacker need to reverse all of them?',
      options: [
        {
          id: 'a',
          text: 'Seconds to minutes on one GPU or laptop.',
          correct: true,
          why: 'The attacker hashes every possible number once and joins. 10^9 SHA-256 hashes take less than a second on one modern GPU.',
        },
        {
          id: 'b',
          text: 'Never, because SHA-256 is a one-way function.',
          correct: false,
          why: 'One-way means you cannot compute the input from the hash directly. With a small input space, you try every input.',
        },
        {
          id: 'c',
          text: 'Years, because SHA-256 has 2^256 outputs.',
          correct: false,
          why: 'The size of the output does not matter. The attacker only needs to try the 10^9 possible inputs.',
        },
        {
          id: 'd',
          text: 'It depends on the salt.',
          correct: false,
          why: 'The column has no salt. A per-row salt would also break joins, which is why the agent left it out.',
        },
      ],
      explanation: 'A hash of a low-entropy value is a lookup, not anonymization. Use an HMAC with a secret key, and treat the result as personal data.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`payroll-api` stores `name`, `email`, `bank_account_number`, `national_id`, `salary`, and `date_of_birth` for 180,000 employees of 400 client companies.',
    },
    {
      kind: 'p',
      text: 'An agent adds a nightly copy of the full table to the analytics warehouse. To "anonymize" it, the agent stores `sha256(national_id)`. A national ID has about 10^9 values, so a GPU reverses all of the hashes in seconds.',
    },
    {
      kind: 'p',
      text: 'Staging restores the production snapshot every week, and 120 engineers can read staging. The design note says "all data is encrypted". You must decide the protection for each field and write it down.',
    },
  ],
  segments: [
    {
      id: '30.5.s1',
      heading: 'Classify fields, not tables',
      blocks: [
        {
          kind: 'p',
          text: '{{term:data-classification|Classify}} each field into one of four classes: public, internal, confidential, and restricted. Confidential covers {{term:personal-data}} and customer content. Restricted covers credentials, government IDs, card numbers, bank accounts, health data, and precise location.',
        },
        { kind: 'diagram', diagramId: 'd30-data-classes', caption: 'The class decides where a field can go.' },
        {
          kind: 'p',
          text: 'The class decides who can read the field and where it can go: logs, analytics, non-production, and vendors. It also decides the protection and the retention. Put the class in the schema or a data catalog, so a tool can check a new export or a new log field.',
        },
        {
          kind: 'ask',
          question: 'Why classify fields and not tables?',
          answer:
            'One table mixes classes. `employees` holds a public job title, a confidential email, and a restricted bank account. A table-level class forces the strictest rule on every field, so teams ignore it.',
        },
      ],
    },
    {
      id: '30.5.s2',
      heading: 'Each protection stops a different reader',
      blocks: [
        {
          kind: 'p',
          text: 'TLS stops a network reader. Storage encryption (lesson 21.5) stops a lost disk or a snapshot copied to an account without key access. It does not stop the app role or a SQL user.',
        },
        {
          kind: 'table',
          head: ['Protection', 'Stops', 'Does not stop'],
          rows: [
            ['TLS', 'Network reader', 'Anyone at either end'],
            ['Storage encryption', 'Disk or snapshot thief without key access', 'SQL users, the app, replicas, exports'],
            ['{{term:field-level-encryption|Field-level encryption}}', 'SQL users, replicas, backups, analytics copies', 'The app and anyone with its key'],
            ['{{term:tokenization|Tokenization}}', 'Every system except the {{term:token-vault}}', 'The vault and its callers'],
            ['{{term:data-masking|Masking}}', 'Display and non-production readers', 'The system that holds the original'],
            ['{{term:data-minimization|Not collecting}}', 'Everyone', 'Nothing: the data does not exist'],
          ],
        },
        { kind: 'diagram', diagramId: 'd30-protection-layers', caption: 'Pick the protection by the reader you must stop.' },
      ],
    },
    {
      id: '30.5.s3',
      heading: 'A hash is not anonymization',
      blocks: [
        {
          kind: 'p',
          text: 'An attacker reverses a hash of a low-entropy value by enumeration. Low-entropy values include national IDs, phone numbers, dates of birth, and emails from a leaked list.',
        },
        { kind: 'diagram', diagramId: 'd30-hash-reverse', caption: 'Step through the reversal of a plain hash.' },
        {
          kind: 'p',
          text: 'Use a {{term:keyed-hash-identifier|keyed hash}}: an HMAC with a secret key in KMS or a secrets store (lesson 03.6), one key per purpose. Joins still work inside the purpose. The result is {{term:pseudonymization}}, so it is still personal data under GDPR (lesson 30.7).',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A column named `*_sha256` or `*_hash` in an analytics store is a data leak until proven otherwise. Test it: hash 1,000 known values and count the matches.',
        },
      ],
    },
    {
      id: '30.5.s4',
      heading: 'Field encryption in practice',
      blocks: [
        {
          kind: 'p',
          text: 'Use envelope encryption (lesson 21.5): a data key per tenant or per record, protected by a KMS key. KMS charges $0.03 per 10,000 symmetric requests. Requests also count against a shared per-account, per-Region quota, so a decrypt per record on the hot path can throttle.',
        },
        { kind: 'diagram', diagramId: 'd30-field-encryption', caption: 'Step through encrypt, cache, and search.' },
        {
          kind: 'p',
          text: '{{term:data-key-caching|A data-key cache}} cuts KMS calls. Examples are the AWS Encryption SDK caching materials manager and the AWS KMS Hierarchical keyring. The cache keeps a plaintext key in memory for its TTL, and a key revocation waits for the TTL.',
        },
        {
          kind: 'p',
          text: 'An encrypted field cannot be range-queried or sorted in SQL. A {{term:blind-index}} column with an HMAC gives equality search.',
        },
        {
          kind: 'ask',
          question: 'A team wants `WHERE salary BETWEEN 50000 AND 70000` on an encrypted salary column. What do you tell them?',
          answer:
            'Field encryption removes range queries. Either keep salary unencrypted with strict column grants, or store a coarse band column for the query. Do not build an order-preserving scheme, because it leaks the order.',
        },
      ],
    },
  ],
  worked: {
    title: 'Estimate the KMS cost of per-record decryption in payroll-api',
    problem: [
      {
        kind: 'p',
        text: 'Each record has encrypted fields. Today the code calls KMS `Decrypt` for each record read and `GenerateDataKey` for each record write. Estimate the monthly KMS cost, then the cost with a per-tenant data-key cache. Check the current KMS price page before you use these numbers.',
      },
    ],
    steps: [
      { text: 'Inputs: 600 reads/s and 50 writes/s, one KMS call per record, no cache. Use 2.59 million seconds per month.', fade: 0 },
      { text: 'Calls per month: 650/s × 2.59 M s ≈ 1.68 billion calls.', fade: 1 },
      { text: 'Cost at $0.03 per 10,000 requests: 1.68 billion ÷ 10,000 × $0.03 ≈ $5,050 per month.', fade: 1 },
      {
        text: 'Check the quota: 650/s is below the shared KMS request quota. But a 5× spike, plus other services in the same account, can cause `ThrottlingException` on the hot path.',
        fade: 0,
      },
      {
        text: 'With a cache: 400 tenants × 20 instances = 8,000 cached keys, each refreshed every 300 s. That is about 27 calls/s at most, ≈ 69 million per month, ≈ $210 per month.',
        fade: 0,
      },
      {
        text: 'Write the trade-off: about 96% less cost and less throttle risk. The price is a plaintext key in memory for 5 minutes and a 5-minute revocation delay.',
        fade: 2,
      },
    ],
    result:
      'About $5,050 per month with no cache, and about $210 per month with a 300-second per-tenant cache. The design note must state the rate, the cost, and the TTL.',
  },
  failureModes: [
    {
      title: 'Restricted data in a lower environment',
      symptom: 'Real national IDs and bank accounts sit in staging, which 120 engineers can read.',
      signals:
        'An {{term:amazon-macie|Amazon Macie}} finding `SensitiveData:S3Object/Personal` on the staging export bucket. A staging query `SELECT count(*) FROM employees WHERE national_id ~ \'^[0-9]{9}$\'` returns 180,000.',
      fix: 'Stop the snapshot restore. Use a masked or {{term:synthetic-data|synthetic data}} pipeline. Delete the copies. Check the access logs, because this can be a reportable exposure.',
    },
    {
      title: 'Reversible "anonymization"',
      symptom: 'The analytics copy identifies every employee.',
      signals:
        'The warehouse has a `national_id_sha256` column. A test hashes 1,000 known IDs and matches all 1,000.',
      fix: 'Use an HMAC with a secret key, or tokens. Restrict the column. Classify the dataset as personal data.',
    },
    {
      title: 'KMS throttling on the hot path',
      symptom: 'Read latency rises and some requests fail during a traffic peak.',
      signals:
        'App logs show `ThrottlingException: Rate exceeded` from `Decrypt`. The p99 latency rises with long KMS spans in traces. The KMS request-rate metric in Service Quotas is near the limit.',
      fix: 'Add a data-key cache with a short TTL. Use per-tenant data keys. Request a quota increase.',
    },
  ],
  drill: {
    id: '30.5.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent designed the analytics export and the staging refresh for `payroll-api`. Review the schema, the design note, and the Terraform together. Mark the lines with defects.',
    artifact: {
      title: 'db/schema.sql, docs/analytics-export.md, infra/staging-refresh.tf',
      language: 'text',
      lines: [
        '-- db/schema.sql (PostgreSQL 16 on RDS, storage encrypted with KMS key alias/payroll-rds)',
        'CREATE TABLE employees (',
        '  id                  uuid PRIMARY KEY,',
        '  client_id           uuid NOT NULL,',
        "  name                text NOT NULL,         -- class: confidential",
        "  email               text NOT NULL,         -- class: confidential; used for payslip emails",
        "  bank_account_number text NOT NULL,         -- class: restricted",
        "  national_id         text NOT NULL,         -- class: restricted",
        "  salary              numeric(12,2),         -- class: confidential",
        "  date_of_birth       date                   -- class: confidential",
        ');',
        'GRANT SELECT ON employees TO analytics_export;',
        '',
        '## docs/analytics-export.md',
        'Goal: nightly copy of employee data to the warehouse for headcount and pay-band reports.',
        'Columns exported: id, client_id, salary, date_of_birth, bank_account_number, national_id_hash.',
        'national_id_hash = encode(sha256(national_id::bytea), \'hex\') so analysts can join with HR data.',
        'Security: bank_account_number is encrypted (RDS KMS), so it is safe in the export.',
        'email is not exported.',
        '',
        '# infra/staging-refresh.tf (run weekly by the platform pipeline)',
        'data "aws_db_snapshot" "prod_latest" {',
        '  db_instance_identifier = "payroll-prod"',
        '  most_recent            = true',
        '}',
        'resource "aws_db_instance" "payroll_staging" {',
        '  identifier             = "payroll-staging"',
        '  snapshot_identifier    = data.aws_db_snapshot.prod_latest.id',
        '  instance_class         = "db.t4g.large"',
        '  vpc_security_group_ids = [aws_security_group.staging_db.id]',
        '  skip_final_snapshot    = true',
        '}',
        'resource "aws_security_group" "staging_db" {',
        '  name   = "payroll-staging-db"',
        '  vpc_id = var.staging_vpc_id',
        '  ingress {',
        '    from_port   = 5432',
        '    to_port     = 5432',
        '    protocol    = "tcp"',
        '    cidr_blocks = ["10.200.0.0/16"] # corporate VPN, all engineers',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [17],
        title: 'Unkeyed SHA-256 of a national ID is reversible',
        why: 'A national ID has about 10^9 values. Anyone with warehouse access hashes all of them and joins, so every row gets its real ID back. The note calls it safe, but it is a restricted field in a reversible form.',
        fix: 'Use an HMAC with a secret key from KMS or the secrets store, one key for this purpose. Classify the column as personal data and restrict its readers.',
      },
      {
        lines: [12, 16, 18],
        title: '"Encrypted" bank account numbers reach the warehouse in plaintext',
        why: 'RDS storage encryption is transparent to SQL users. The `analytics_export` role reads every column of `employees`, so the export carries plaintext bank account numbers. Pay-band reports do not need them.',
        fix: 'Remove `bank_account_number` from the export. Grant `analytics_export` a view with only the needed columns. Use field-level encryption or tokenization for the bank account in the primary database.',
      },
      {
        lines: [28, 40],
        title: 'Production snapshot restored to staging with no masking, open to all engineers',
        why: 'The weekly job restores the latest production snapshot as is. Restricted fields of 180,000 people land in staging, and the security group allows the VPN range of all 120 engineers.',
        fix: 'Restore into an isolated account, run a masking job, and copy only the masked result to staging. Better: generate synthetic data. Limit the staging database to the app subnets.',
      },
    ],
    decoys: [
      {
        lines: [6],
        why: '`email` is confidential. Plaintext in the primary database, with storage encryption and access control, is correct for this class, because the app sends payslip emails. It is not in the export.',
      },
    ],
    explanation:
      'The note uses the word "encrypted" without the reader it stops, and the Terraform copies the whole problem to staging. Check each claim against the grant and the infrastructure, not against the comment.',
  },
  retrieval: [
    {
      id: '30.5.r1',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Write the decision note for `payroll-api`. The analytics team needs pay-band reports and joins with HR data on the national ID. The app pays salaries to bank accounts and emails payslips. Which protection plan do you select?',
      options: [
        {
          id: 'a',
          text: 'Bank account: tokenization in a vault. National ID: field encryption plus an HMAC for joins. Date of birth: birth year in analytics. Salary: band only. Email: access control.',
          correct: true,
          why: 'Each field gets the protection that stops its likely reader and keeps the needed use. Analytics never sees a restricted value, and joins still work through the HMAC.',
        },
        {
          id: 'b',
          text: 'Field-level encryption for all six fields, and the warehouse gets the decrypted values through a service role.',
          correct: false,
          why: 'The warehouse then holds plaintext, so the encryption stops nobody there. It also costs KMS calls on every read and removes SQL search on all fields.',
        },
        {
          id: 'c',
          text: 'SHA-256 for every field in the export, and plaintext in the primary database.',
          correct: false,
          why: 'Plain hashes of IDs, dates, and bank numbers are reversible by enumeration. Bands and HMACs give the same analytics value with no reversal.',
        },
        {
          id: 'd',
          text: 'RDS storage encryption and the warehouse encryption at rest. No field changes.',
          correct: false,
          why: 'Storage encryption does not stop SQL users or analysts. Restricted values stay readable to everyone with a database grant.',
        },
      ],
      explanation:
        'A decision note names, for each field, the reader to stop, the use to keep, and the cost. Minimization (bands, birth year) is often cheaper and stronger than encryption.',
    },
    {
      id: '30.5.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A service calls KMS `Decrypt` once per record read, with no cache, at 1,200 reads per second all month. KMS costs $0.03 per 10,000 requests. Estimate the monthly KMS cost in dollars. Check the current price page in real work.',
      unit: '$/month',
      answer: 9330,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Seconds per month: about 2.59 million.',
        'Requests: 1,200 × 2.59 M ≈ 3.11 billion.',
        'Cost: 3.11 billion ÷ 10,000 × $0.03 ≈ $9,330 per month.',
        'A per-tenant data-key cache with a 5-minute TTL can reduce this by more than 90%.',
      ],
      explanation:
        'KMS cost scales with calls, not with data size. Per-record calls on a hot path cost thousands of dollars and risk throttling. Cache data keys and state the TTL.',
    },
    {
      id: '30.5.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd30-data-classes',
      prompt: 'Match each field to its data class.',
      pairs: [
        { id: 'a', left: '`national_id`', right: 'Restricted' },
        { id: 'b', left: '`email` of an employee', right: 'Confidential' },
        { id: 'c', left: 'Published price list of the payroll product', right: 'Public' },
        { id: 'd', left: 'Grafana dashboard of queue depth', right: 'Internal' },
      ],
      explanation:
        'Government IDs, bank data, credentials, and health data are restricted. Other personal data is confidential. Company-only operational data is internal.',
    },
    {
      id: '30.5.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service uses a data-key cache with a TTL of 300 s. At 10:00:00, security disables the KMS key after a suspected leak. When do all decrypts in the service stop?',
      options: [
        {
          id: 'a',
          text: 'By about 10:05, when the last cached data key expires.',
          correct: true,
          why: 'Cached plaintext keys keep working until their TTL ends. New `Decrypt` calls fail at once, but cached keys need no KMS call.',
        },
        {
          id: 'b',
          text: 'At 10:00:00 exactly.',
          correct: false,
          why: 'KMS stops new calls at once. The service still holds plaintext data keys in memory for up to 300 s.',
        },
        {
          id: 'c',
          text: 'Never, until the service restarts.',
          correct: false,
          why: 'The cache refreshes each key after its TTL. The refresh calls KMS and fails, so the cache empties within 300 s.',
        },
        {
          id: 'd',
          text: 'After the KMS key deletion waiting period of 7 to 30 days.',
          correct: false,
          why: 'Disabling a key blocks its use at once. The waiting period applies only to deletion.',
        },
      ],
      explanation: 'The cache TTL is also the revocation delay. Put both numbers in the design note.',
    },
    {
      id: '30.5.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Which statement about an HMAC of a phone number, with the key in KMS, is correct?',
      options: [
        {
          id: 'a',
          text: 'Nobody without the key can reverse it, joins still work, and it is still personal data under GDPR.',
          correct: true,
          why: 'The key stops enumeration. The same input gives the same output, so joins work. The key holder can re-identify, so it is pseudonymous data.',
        },
        {
          id: 'b',
          text: 'It is anonymous data, so GDPR does not apply.',
          correct: false,
          why: 'The key holder can link the value back to a person. Pseudonymized data stays personal data.',
        },
        {
          id: 'c',
          text: 'It is as weak as SHA-256, because HMAC uses SHA-256 inside.',
          correct: false,
          why: 'The attacker cannot compute HMAC values without the secret key, so a lookup table cannot be built.',
        },
        {
          id: 'd',
          text: 'One key for all purposes is best, so every dataset can join with every other.',
          correct: false,
          why: 'One key per purpose limits linking. A shared key lets any dataset join with any other, which increases the blast radius of a leak.',
        },
      ],
      explanation: 'An HMAC with a secret key gives safe joins. It does not remove the duty to protect the data.',
    },
  ],
  checklist: [
    'Does each field have a class in the schema or the catalog?',
    'Does each class have rules for logs, analytics, non-production, and vendors?',
    'When the design says "encrypted", does it say which reader the protection stops?',
    'Is a plain hash of a low-entropy value used as anonymization anywhere?',
    'Does the design state the KMS call rate, the monthly cost, and the cache TTL?',
  ],
  glossary: [
    'data-classification',
    'personal-data',
    'field-level-encryption',
    'tokenization',
    'token-vault',
    'pseudonymization',
    'keyed-hash-identifier',
    'blind-index',
    'data-minimization',
    'data-key-caching',
    'amazon-macie',
    'synthetic-data',
  ],
};
