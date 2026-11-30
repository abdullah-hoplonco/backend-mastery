import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'block-public-access',
    term: 'S3 Block Public Access',
    definition:
      'Four settings at the account and the bucket level that block public ACLs and public bucket policies. New buckets have all four on by default. A team can turn them off.',
    aws: 'S3 Block Public Access',
    gcp: 'Public access prevention',
    azure: '"Allow Blob anonymous access" account setting',
  },
  {
    id: 's3-object-ownership',
    term: 'S3 Object Ownership',
    definition:
      'A bucket setting that decides who owns uploaded objects. `BucketOwnerEnforced`, the default for new buckets, turns off ACLs, so only policies control access.',
    aws: 'S3 Object Ownership',
    gcp: 'Uniform bucket-level access',
  },
  {
    id: 'bucket-policy',
    term: 'Bucket policy',
    definition:
      'The resource-based policy of one S3 bucket. It can allow or deny principals in any account, and principal `*` means everyone, including anonymous callers.',
    aws: 'S3 bucket policy',
    gcp: 'Bucket IAM policy',
    azure: 'Container access policy, Azure RBAC',
  },
  {
    id: 's3-public-policy',
    term: 'Public (S3 policy)',
    definition:
      'S3 calls a policy public when it allows principal `*` with no fixed-value condition on a trusted key, such as `aws:SourceVpce` or `aws:PrincipalOrgID`. A condition on a header that the client sets does not count.',
  },
  {
    id: 'presigned-url',
    term: 'Presigned URL',
    definition:
      'A URL that carries a SigV4 signature for one operation on one object. Anyone who has the URL can do that operation until the expiry, with the permissions of the signer.',
    aws: 'S3 presigned URL (max 7 days)',
    gcp: 'V4 signed URL (max 7 days)',
    azure: 'SAS token',
  },
  {
    id: 's3-signature-age',
    term: '`s3:signatureAge`',
    definition:
      'A bucket-policy condition key with the age of the request signature in milliseconds. A deny on large values limits how long any presigned URL works.',
  },
  {
    id: 'presigned-post',
    term: 'Presigned POST',
    definition:
      'A signed HTTP POST upload to S3 with a policy document. The policy can set conditions, such as a `content-length-range` and a key prefix, that a presigned PUT cannot set.',
  },
  {
    id: 'lifecycle-rule',
    term: 'Lifecycle rule',
    definition:
      'A bucket rule that moves objects to another storage class or deletes them after a number of days. S3 runs it in the background, usually within a day or two of the due date.',
    aws: 'S3 Lifecycle',
    gcp: 'Object Lifecycle Management',
    azure: 'Blob lifecycle management',
  },
  {
    id: 'storage-class',
    term: 'Storage class',
    definition:
      'The price and access tier of an object, such as S3 Standard, Standard-IA, or Glacier Instant Retrieval. Cheaper storage classes charge more per read and have minimum durations.',
    aws: 'S3 storage classes',
    gcp: 'Standard, Nearline, Coldline, Archive',
    azure: 'Hot, cool, cold, archive tiers',
  },
  {
    id: 'minimum-storage-duration',
    term: 'Minimum storage duration',
    definition:
      'The shortest time that a storage class bills for each object. An object deleted or moved earlier is billed for the rest of the period. S3 Standard-IA: 30 days, Glacier Instant Retrieval: 90 days.',
  },
  {
    id: 'transition-request',
    term: 'Transition request',
    definition:
      'The request that a lifecycle rule makes to move one object to another storage class. S3 charges it per 1,000 objects, so many small objects make transitions expensive.',
  },
  {
    id: 'object-versioning',
    term: 'Versioning (object storage)',
    definition:
      'A bucket setting that keeps every version of an object. An overwrite or a delete keeps the old data as a noncurrent version, which you pay for until a rule removes it.',
    aws: 'S3 Versioning',
    gcp: 'Object Versioning',
    azure: 'Blob versioning',
  },
  {
    id: 'delete-marker',
    term: 'Delete marker',
    definition:
      'A placeholder that a delete adds in a versioned bucket. It hides the object from normal reads. The older versions stay and still cost storage.',
  },
  {
    id: 'noncurrent-version',
    term: 'Noncurrent version',
    definition:
      'An older version of an object in a versioned bucket, after an overwrite or a delete. A `NoncurrentVersionExpiration` rule deletes it after a set number of days.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-2-s3-access-path',
    title: 'The checks on one S3 GetObject request',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'curl client', sub: 'anonymous', col: 0, row: 0 },
      { id: 's3', kind: 'service', label: 'S3', sub: 'GetObject', col: 1, row: 0 },
      { id: 'bpa', kind: 'note', label: 'BPA check', sub: 'account + bucket', col: 2, row: 0 },
      { id: 'own', kind: 'note', label: 'Object Ownership', sub: 'ACLs off?', col: 3, row: 0 },
      { id: 'res', kind: 'note', label: 'Decision', sub: 'a deny wins', col: 0, row: 1 },
      { id: 'kms', kind: 'note', label: 'KMS key policy', sub: 'SSE-KMS only', col: 1, row: 1 },
      { id: 'idp', kind: 'note', label: 'Identity policy', sub: '+ SCP and RCP', col: 2, row: 1 },
      { id: 'bp', kind: 'note', label: 'Bucket policy', sub: 'principal, cond.', col: 3, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'cl', to: 's3', kind: 'sync', label: 'GET + Referer' },
      { id: 'c1', from: 's3', to: 'bpa', kind: 'link' },
      { id: 'c2', from: 'bpa', to: 'own', kind: 'link' },
      { id: 'c3', from: 'own', to: 'bp', kind: 'link' },
      { id: 'c4', from: 'bp', to: 'idp', kind: 'link' },
      { id: 'c5', from: 'idp', to: 'kms', kind: 'link' },
      { id: 'c6', from: 'kms', to: 'res', kind: 'link' },
    ],
    steps: [
      {
        caption: 'An anonymous client sends `GET` for an invoice. It sets the `Referer` header to the app domain. Nothing checks that value.',
        active: ['cl', 's3', 'q'],
        packet: 'q',
      },
      {
        caption: 'With `RestrictPublicBuckets` on, S3 refuses anonymous access to a bucket with a public policy. The request fails here with `403`.',
        active: ['s3', 'bpa', 'c1'],
        failed: ['bpa'],
      },
      {
        caption: 'With all four settings off, the request continues. `BucketOwnerEnforced` turns off ACLs, so only policies decide.',
        active: ['bpa', 'own', 'c2'],
      },
      {
        caption: 'The bucket policy allows principal `*` when `aws:Referer` matches. The client set that header, so the condition matches.',
        active: ['own', 'bp', 'c3'],
      },
      {
        caption: 'An anonymous caller has no identity policy, and the objects use SSE-S3, so no key policy applies. No statement denies, so S3 returns the invoice.',
        active: ['bp', 'idp', 'kms', 'res', 'c4', 'c5', 'c6'],
      },
    ],
  },
  {
    id: 'd21-2-presign-flow',
    title: 'Presigned download of an invoice',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'cl', kind: 'client', label: 'customer app', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'invoice API', sub: 'ECS task role', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'billing DB', sub: 'invoice owner', col: 2, row: 0 },
      { id: 's3', kind: 'datastore', label: 'S3 invoices', sub: 'private bucket', col: 1, row: 1 },
    ],
    edges: [
      { id: 'r1', from: 'cl', to: 'api', kind: 'sync', label: 'GET /inv/42' },
      { id: 'r2', from: 'api', to: 'db', kind: 'sync', label: 'owner check' },
      { id: 'r3', from: 'api', to: 'cl', kind: 'reply', label: 'signed URL', labelSide: 'b' },
      { id: 'r4', from: 'cl', to: 's3', kind: 'sync', label: 'GET + sig' },
      { id: 'r5', from: 's3', to: 'cl', kind: 'reply', label: 'PDF or 403', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The customer asks the API for invoice 42 with its session token.',
        active: ['cl', 'api', 'r1'],
        packet: 'r1',
      },
      {
        caption: 'The API checks that invoice 42 belongs to this customer. This is the object-level check from lesson 14.5.',
        active: ['api', 'db', 'r2'],
        packet: 'r2',
      },
      {
        caption: 'The API signs a `GET` URL locally with its role credentials. Signing makes no call to S3. The URL expires in 5 minutes.',
        active: ['api', 'cl', 'r3'],
        packet: 'r3',
      },
      {
        caption: 'The client sends the `GET` to S3 with the signature in the query string.',
        active: ['cl', 's3', 'r4'],
        packet: 'r4',
      },
      {
        caption: 'S3 checks the signature, the expiry, the session of the signer, and the permissions of the signer now. If one check fails, S3 rejects the request.',
        active: ['s3', 'cl', 'r5'],
        packet: 'r5',
      },
    ],
  },
  {
    id: 'd21-2-lifecycle',
    title: 'Lifecycle of an invoice object',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'st', kind: 'datastore', label: 'S3 Standard', sub: 'day 0–30', col: 0, row: 0 },
      { id: 'ia', kind: 'datastore', label: 'Standard-IA', sub: 'day 30–90', col: 1, row: 0 },
      { id: 'gir', kind: 'datastore', label: 'Glacier IR', sub: 'day 90 to year 7', col: 2, row: 0 },
      { id: 'ex', kind: 'note', label: 'expire', sub: 'delete marker', col: 3, row: 0 },
      { id: 'nc', kind: 'datastore', label: 'noncurrent', sub: 'old versions', col: 0, row: 1 },
      { id: 'ncx', kind: 'note', label: 'delete', sub: '30 days later', col: 1, row: 1 },
      { id: 'mpu', kind: 'datastore', label: 'upload parts', sub: 'incomplete MPU', col: 2, row: 1 },
      { id: 'mpx', kind: 'note', label: 'abort', sub: '7 days later', col: 3, row: 1 },
    ],
    edges: [
      { id: 't1', from: 'st', to: 'ia', kind: 'async', label: 'day 30' },
      { id: 't2', from: 'ia', to: 'gir', kind: 'async', label: 'day 90' },
      { id: 't3', from: 'gir', to: 'ex', kind: 'async', label: 'year 7' },
      { id: 't4', from: 'nc', to: 'ncx', kind: 'async', label: 'noncurrent 30d' },
      { id: 't5', from: 'mpu', to: 'mpx', kind: 'async', label: 'initiated 7d' },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.2',
  title: 'Object storage: lifecycle, access, presigned URLs',
  minutes: 25,
  objectives: [
    "Find a public bucket, a bucket policy with principal '*' and a weak condition, or a long-lived presigned URL.",
    'Predict who can read an object from Block Public Access, Object Ownership, the bucket policy, and the identity policy.',
    'Select lifecycle rules for a versioned bucket, and state the minimum-duration and transition charges.',
  ],
  pretest: [
    {
      id: '21.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A bucket policy allows principal `*` to call `s3:GetObject` when `aws:Referer` is `https://app.example.com/*`. All Block Public Access settings are off. Who can download the objects?',
      options: [
        {
          id: 'a',
          text: 'Anybody on the internet who sends that `Referer` header.',
          correct: true,
          why: 'The client sets the `Referer` header. `curl -H "Referer: https://app.example.com/x"` matches the condition, so the policy is public.',
        },
        {
          id: 'b',
          text: 'Only users who come from the app.',
          correct: false,
          why: 'This is the intent of the agent, but S3 cannot know where a request comes from. It only sees the header value, which any client can set.',
        },
        {
          id: 'c',
          text: 'Nobody, because principal `*` does not include anonymous callers.',
          correct: false,
          why: 'Principal `*` includes everyone, also unsigned anonymous requests. That is why S3 treats it as public unless a trusted condition limits it.',
        },
      ],
      explanation:
        'A condition protects only if the caller cannot choose its value. Headers such as `Referer` and `User-Agent` are under the control of the client.',
    },
    {
      id: '21.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service signs a presigned `GET` URL with `expiresIn: 86400` (24 hours). It signs with role session credentials that expire 1 hour after the signing. When does the URL stop working?',
      options: [
        {
          id: 'a',
          text: 'After about 1 hour, when the role session ends.',
          correct: true,
          why: 'The URL includes the session token. S3 rejects the request with `ExpiredToken` when the session ends, even if the URL expiry is later.',
        },
        {
          id: 'b',
          text: 'After 24 hours, as the URL says.',
          correct: false,
          why: 'The URL expiry is an upper limit. The life of the signing credentials is a second limit, and the shorter one wins.',
        },
        {
          id: 'c',
          text: 'Never, because the signature is already valid.',
          correct: false,
          why: 'S3 checks the signature, the expiry, and the credentials at use time. A presigned URL is not a permanent token.',
        },
      ],
      explanation:
        'Never promise a URL lifetime longer than the session of the signer. Make a new short URL on each request instead.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An invoice bucket has a policy statement: `Allow`, principal `*`, `s3:GetObject`, with the condition `aws:Referer` equal to `https://app.example.com/*`. The agent turned off Block Public Access, because the policy did not save with it on.',
    },
    {
      kind: 'p',
      text: 'A researcher sends `curl` requests with a forged `Referer` header and downloads 80,000 invoices. CloudTrail data events show `GetObject` calls with `"accountId": "anonymous"`. You must close the bucket, keep the downloads working for customers, and set the retention rules.',
    },
  ],
  segments: [
    {
      id: '21.2.s1',
      heading: 'The checks on one object request',
      blocks: [
        {
          kind: 'p',
          text: 'S3 checks {{term:block-public-access|Block Public Access}} at the account and the bucket first. Next, {{term:s3-object-ownership|Object Ownership}} decides if ACLs count. `BucketOwnerEnforced`, the default for new buckets, turns ACLs off.',
        },
        {
          kind: 'p',
          text: 'Then S3 evaluates the {{term:bucket-policy|bucket policy}}, the {{term:identity-based-policy|identity policy}}, any SCP or {{term:resource-control-policy|RCP}}, and the KMS key policy for SSE-KMS objects (lesson 21.5). An {{term:explicit-deny|explicit deny}} anywhere ends the decision.',
        },
        { kind: 'diagram', diagramId: 'd21-2-s3-access-path', caption: 'Step through the scenario request, with and without Block Public Access.' },
        {
          kind: 'ask',
          question: 'The agent said that the policy "did not save with Block Public Access on". What was S3 telling the agent?',
          answer:
            'With `BlockPublicPolicy` on, S3 rejects any `PutBucketPolicy` call with a public policy. The error was a correct block, not a bug. The fix was to change the policy, not to turn off the guard.',
        },
      ],
    },
    {
      id: '21.2.s2',
      heading: "Principal '*' and the meaning of public",
      blocks: [
        {
          kind: 'p',
          text: 'S3 calls a policy {{term:s3-public-policy|public}} when it allows principal `*` with no fixed-value condition on a trusted {{term:condition-key|condition key}}. A trusted key has a value that AWS sets, not the caller.',
        },
        {
          kind: 'table',
          head: ['Condition key', 'Who sets the value', 'Non-public', 'Verdict'],
          rows: [
            ['`aws:SourceVpce`, `aws:SourceVpc`', 'AWS network path', 'Yes', 'Safe: only traffic through your endpoint or VPC'],
            ['`aws:PrincipalOrgID`, `aws:PrincipalAccount`', 'AWS, from the signed identity', 'Yes', 'Safe: only callers from your organization or account'],
            ['`aws:SourceArn`, `aws:SourceAccount`', 'AWS, for service principals', 'Yes', 'Safe: stops the confused deputy'],
            ['`aws:SourceIp` with a narrow range', 'Network address', 'Yes', 'Weak if the range includes shared NAT addresses'],
            ['`aws:Referer`, `aws:UserAgent`', 'The client, as a header', 'No', 'No protection: any client can send any value'],
          ],
        },
        {
          kind: 'p',
          text: 'A `Deny` with principal `*` is safe. A common example denies every request when `aws:SecureTransport` is false, so plain HTTP never works. IAM Access Analyzer reports public and cross-account access to a bucket.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Do not turn off Block Public Access to make a policy apply. Turn it on at the account level. Then a public policy cannot reach any bucket in the account, also by mistake.',
        },
        {
          kind: 'ask',
          question: 'Why did the invoices leak, while a bucket with SSE-KMS would not have leaked to anonymous callers?',
          answer:
            'S3 needs a SigV4-signed request to use a KMS key. An anonymous request is not signed, so S3 cannot decrypt an SSE-KMS object for it. The invoices used SSE-S3, which needs no caller permission on a key.',
        },
      ],
    },
    {
      id: '21.2.s3',
      heading: 'Presigned URLs',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:presigned-url|presigned URL}} carries a {{term:sigv4|SigV4}} signature made with the credentials of one principal. Anyone who has the URL can do that one operation until it expires. The maximum expiry is 7 days.',
        },
        {
          kind: 'p',
          text: 'S3 checks the permissions of the signer at use time. A URL signed with role session credentials stops working when the session ends. To revoke one URL early, remove the permission of the signer or revoke its sessions.',
        },
        { kind: 'diagram', diagramId: 'd21-2-presign-flow', caption: 'Step through a presigned download with an ownership check.' },
        {
          kind: 'list',
          items: [
            'Check object ownership before you sign. The URL gives access to the key, not to a user.',
            'Keep the expiry to minutes. Make a new URL on each request.',
            'Limit the age of all signatures with a bucket-policy deny on {{term:s3-signature-age|`s3:signatureAge`}}.',
            'For uploads with a size limit, use a {{term:presigned-post|presigned POST}} with `content-length-range`. A presigned PUT can only fix one exact `Content-Length`.',
          ],
        },
        {
          kind: 'ask',
          question: 'A support engineer pastes a 7-day presigned URL into a public ticket. How do you stop it before it expires?',
          answer:
            'You cannot delete a URL. A 7-day URL works only if an IAM user signed it with a long-term access key, because role sessions end sooner. Deactivate that access key, or remove the `s3:GetObject` permission of the user. Both stop all URLs from that signer, so short expiries are a better first control.',
        },
      ],
    },
    {
      id: '21.2.s4',
      heading: 'Lifecycle rules and their charges',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:lifecycle-rule|lifecycle rule}} moves objects to a cheaper {{term:storage-class|storage class}} or deletes them. Each cheaper class has a {{term:minimum-storage-duration|minimum storage duration}}. Each move is a {{term:transition-request|transition request}}, charged per 1,000 objects.',
        },
        {
          kind: 'table',
          head: ['Storage class', 'us-east-1 price per GB-month', 'Minimum duration', 'Other charges'],
          rows: [
            ['S3 Standard', '$0.023', 'None', 'Requests'],
            ['Standard-IA', '$0.0125', '30 days', '$0.01 per GB read; bills at least 128 KB per object'],
            ['Glacier Instant Retrieval', '$0.004', '90 days', '$0.03 per GB read; at least 128 KB per object'],
            ['Glacier Deep Archive', '$0.00099', '180 days', 'A standard restore takes up to 12 hours'],
          ],
        },
        {
          kind: 'p',
          text: 'By default, lifecycle rules do not move objects under 128 KB, because the small-object charge would cancel the saving. With {{term:object-versioning|versioning}} on, an expiration adds a {{term:delete-marker|delete marker}}. The {{term:noncurrent-version|noncurrent versions}} stay until a `NoncurrentVersionExpiration` rule removes them.',
        },
        { kind: 'diagram', diagramId: 'd21-2-lifecycle', caption: 'Rules for current versions, noncurrent versions, and incomplete uploads.' },
        {
          kind: 'ask',
          question: 'A versioned bucket has one rule: expire objects after 30 days. Why does the bill grow every month?',
          answer:
            'In a versioned bucket, the expiration only adds a delete marker. The data stays as a noncurrent version, and S3 bills it. Add `NoncurrentVersionExpiration` and a rule that removes expired delete markers. Add `AbortIncompleteMultipartUpload` for {{term:multipart-upload|multipart upload}} parts too.',
        },
      ],
    },
  ],
  worked: {
    title: 'Close the invoice bucket and set its retention',
    problem: [
      {
        kind: 'p',
        text: 'Fix the scenario bucket so that only the owner of an invoice can download it. Then set its lifecycle for a 7-year retention. The bucket holds 5 TB, and invoices older than 90 days are rarely read.',
      },
    ],
    steps: [
      {
        text: 'Check Block Public Access at the account and the bucket. Turn all four settings on at both levels.',
        fade: 0,
      },
      {
        text: 'List each statement with principal `*` and classify its condition key. `aws:Referer` is client-set, so that statement is public. The TLS-only `Deny` is safe.',
        fade: 1,
      },
      {
        text: 'Remove the `aws:Referer` statement. Keep the `Deny` for `aws:SecureTransport` false.',
        fade: 0,
      },
      {
        text: 'Change the download path: the API checks that the caller owns the invoice. Then it signs a `GET` URL that expires in 5 minutes.',
        fade: 0,
      },
      {
        text: 'Sign with the service role. Confirm that its session lives longer than the URL. A 5-minute URL from a 1-hour session is safe.',
        fade: 1,
      },
      {
        text: 'Lifecycle: Standard-IA at day 30, Glacier Instant Retrieval at day 90, expire at 7 years. Expire noncurrent versions after 30 days. Abort incomplete uploads after 7 days.',
        fade: 2,
      },
      {
        text: 'Estimate the saving: 5 TB in Standard costs 5,000 × $0.023 = $115 per month. With 4.5 TB in Glacier IR ($18) and 0.5 TB in Standard ($11.50), it costs about $30.',
        fade: 2,
      },
    ],
    result:
      'The bucket is private, each download needs an ownership check, and each URL works for 5 minutes. Storage costs about a quarter of the old bill. Reads of old invoices now cost $0.03 per GB, which is small for rare reads.',
  },
  failureModes: [
    {
      title: 'Public by a weak condition',
      symptom: 'Private objects are downloaded by unknown clients. No credentials leaked.',
      signals:
        'IAM Access Analyzer has a finding of public access on the bucket. CloudTrail data events show `GetObject` from many source addresses with `"accountId": "anonymous"`.',
      fix: 'Turn Block Public Access on and remove the statement. Serve objects through presigned URLs, or through a CDN with origin access control (lesson 05.2).',
    },
    {
      title: 'A presigned URL fails before its expiry',
      symptom: 'Customers report broken download links that the email says are valid for 24 hours.',
      signals:
        'Clients get `400 Bad Request` with `<Code>ExpiredToken</Code>` about one hour after the URL was made. The signer uses role session credentials.',
      fix: 'Keep URLs short and make a new one on each request. Do not promise an expiry longer than the session of the signer.',
    },
    {
      title: 'Storage that grows after deletes',
      symptom: 'The team deletes old objects, but the storage bill keeps growing.',
      signals:
        'S3 Storage Lens shows noncurrent version bytes growing each month, while the current object count is flat. Many delete markers exist.',
      fix: 'Add a `NoncurrentVersionExpiration` rule and a rule that removes expired delete markers.',
    },
  ],
  drill: {
    id: '21.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent wrote the storage and download code for invoices. Customers must download only their own invoices. Review it. Mark each line that exposes invoices or breaks the download contract.',
    artifact: {
      title: 'invoices/storage.tf and invoices/download.ts (agent output)',
      language: 'hcl',
      lines: [
        'resource "aws_s3_bucket" "invoices" {',
        '  bucket = "acme-prod-invoices"',
        '}',
        '',
        '# The bucket policy did not apply while public access was blocked.',
        'resource "aws_s3_bucket_public_access_block" "invoices" {',
        '  bucket                  = aws_s3_bucket.invoices.id',
        '  block_public_acls       = false',
        '  block_public_policy     = false',
        '  ignore_public_acls      = false',
        '  restrict_public_buckets = false',
        '}',
        '',
        'resource "aws_s3_bucket_policy" "invoices" {',
        '  bucket = aws_s3_bucket.invoices.id',
        '  policy = jsonencode({',
        '    Version = "2012-10-17"',
        '    Statement = [',
        '      {',
        '        Sid       = "DenyInsecureTransport"',
        '        Effect    = "Deny"',
        '        Principal = "*"',
        '        Action    = "s3:*"',
        '        Resource  = [aws_s3_bucket.invoices.arn, "${aws_s3_bucket.invoices.arn}/*"]',
        '        Condition = { Bool = { "aws:SecureTransport" = "false" } }',
        '      },',
        '      {',
        '        Sid       = "AppReadsInvoices"',
        '        Effect    = "Allow"',
        '        Principal = "*"',
        '        Action    = "s3:GetObject"',
        '        Resource  = "${aws_s3_bucket.invoices.arn}/*"',
        '        Condition = { StringLike = { "aws:Referer" = "https://app.example.com/*" } }',
        '      },',
        '    ]',
        '  })',
        '}',
        '',
        'resource "aws_s3_bucket_lifecycle_configuration" "invoices" {',
        '  bucket = aws_s3_bucket.invoices.id',
        '  rule {',
        '    id     = "tiering"',
        '    status = "Enabled"',
        '    filter {}',
        '    transition {',
        '      days          = 30',
        '      storage_class = "STANDARD_IA"',
        '    }',
        '  }',
        '}',
        '',
        '# ---- invoices/download.ts ----',
        "// GET /invoices/:invoiceId/download (route requires a logged-in customer)",
        'export async function downloadInvoice(req: Request, res: Response) {',
        '  const { invoiceId } = req.params;',
        '  const command = new GetObjectCommand({',
        "    Bucket: 'acme-prod-invoices',",
        '    Key: `invoices/${invoiceId}.pdf`,',
        '  });',
        '  // 7 days, so the link in the invoice email keeps working',
        '  const url = await getSignedUrl(s3, command, { expiresIn: 604800 });',
        '  res.json({ url });',
        '}',
      ],
    },
    defects: [
      {
        lines: [8, 9, 10, 11],
        title: 'Block Public Access is off for the bucket',
        why: 'With `block_public_policy` and `restrict_public_buckets` off, S3 accepts and applies a public bucket policy. This turns the weak statement below into an open read for anyone.',
        fix: 'Set all four settings to `true`, here and at the account level with `aws_s3_account_public_access_block`.',
      },
      {
        lines: [30, 33],
        title: "Allow to principal '*' with a client-set condition",
        why: 'The client sets the `Referer` header, so any `curl` call can match the condition. The statement makes every invoice public.',
        fix: 'Remove the statement. Customers get access through short presigned URLs from the API, and the API role gets `s3:GetObject` in its identity policy.',
      },
      {
        lines: [55, 58, 61],
        title: 'The handler signs any invoice for 7 days with no ownership check',
        why: 'Any logged-in customer can change `invoiceId` and get a URL for another customer (an object-level authorization defect). The URL then works for anyone who has it. The 7-day expiry is also false: the task role session ends after some hours.',
        fix: 'Load the invoice, check that its customer ID matches the caller, and return `404` if not. Sign with `expiresIn: 300`. The email links to the API, not to S3.',
      },
    ],
    decoys: [
      {
        lines: [21, 22, 25],
        why: 'A `Deny` with principal `*` when `aws:SecureTransport` is false is correct. It blocks plain HTTP for every caller and does not make the bucket public.',
      },
      {
        lines: [46, 47],
        why: 'A transition to `STANDARD_IA` at 30 days is valid. 30 days is the shortest age that S3 allows for this transition, and invoices are rarely read after a month.',
      },
    ],
    explanation:
      'The defects interact. The Referer statement alone would be blocked by Block Public Access. Block Public Access off alone would expose nothing. Together they make the bucket public. The handler adds a second path to read any invoice, even after the bucket is fixed.',
  },
  retrieval: [
    {
      id: '21.2.r1',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'An agent wrote a bucket policy for the reports bucket in account 111122223333. Requirement: only roles of this account with `s3:GetObject` in their IAM policy can read reports, and only through the VPC endpoint `vpce-0a1b2c3d4e5f60789`. Review it. Mark the defects, or approve it.',
      artifact: {
        title: 'reports-bucket-policy.json (agent output)',
        language: 'json',
        lines: [
          '{',
          '  "Version": "2012-10-17",',
          '  "Statement": [',
          '    {',
          '      "Sid": "DenyPlainHttp",',
          '      "Effect": "Deny",',
          '      "Principal": "*",',
          '      "Action": "s3:*",',
          '      "Resource": ["arn:aws:s3:::acme-reports", "arn:aws:s3:::acme-reports/*"],',
          '      "Condition": { "Bool": { "aws:SecureTransport": "false" } }',
          '    },',
          '    {',
          '      "Sid": "DenyReadsOutsideReportingVpce",',
          '      "Effect": "Deny",',
          '      "Principal": "*",',
          '      "Action": "s3:GetObject",',
          '      "Resource": "arn:aws:s3:::acme-reports/*",',
          '      "Condition": { "StringNotEquals": { "aws:SourceVpce": "vpce-0a1b2c3d4e5f60789" } }',
          '    }',
          '  ]',
          '}',
        ],
      },
      defects: [],
      explanation:
        'Approve. Lines 7 and 15 have principal `*`, which looks public, but both statements are `Deny`. A deny never grants access, so the policy is not public. Line 18 denies every read that does not come through the endpoint, and AWS sets `aws:SourceVpce` from the network path. The policy has no `Allow`, so a caller also needs `s3:GetObject` in its own IAM policy. A stolen role session cannot read reports from the internet.',
    },
    {
      id: '21.2.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'A log bucket holds 8 TB in S3 Standard. 7 TB of it is older than 90 days and is almost never read. A lifecycle rule moves that 7 TB to Glacier Instant Retrieval. How many dollars per month does the storage cost after the move? Use $0.023 and $0.004 per GB-month, and 1 TB = 1,000 GB.',
      unit: '$ per month',
      answer: 51,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Before: 8,000 GB × $0.023 = $184 per month.',
        'After: 1,000 GB in Standard × $0.023 = $23.',
        '7,000 GB in Glacier IR × $0.004 = $28.',
        'Total after: $23 + $28 = $51 per month. The one-time transition charge depends on the object count, not the size.',
      ],
      explanation:
        'Lifecycle saves most on large, old, rarely read objects. Check the object count first: millions of small objects make the transition requests and the 128 KB minimum cost more than the saving.',
    },
    {
      id: '21.2.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Users upload profile videos directly to S3. The limit is 50 MB per file, and each key must be under `uploads/<userId>/`. Which upload method do you select?',
      options: [
        {
          id: 'a',
          text: 'A presigned POST with `content-length-range` 1 to 52,428,800 and a `starts-with` condition on the key.',
          correct: true,
          why: 'The POST policy enforces a size range and a key prefix at S3. A client cannot upload a 5 GB file or write into the prefix of another user.',
        },
        {
          id: 'b',
          text: 'A presigned PUT with a 15-minute expiry.',
          correct: false,
          why: 'A presigned PUT cannot set a size range. Without a signed `Content-Length`, a client can upload any size up to 5 GB with that URL.',
        },
        {
          id: 'c',
          text: 'A bucket policy that allows `s3:PutObject` to principal `*` under `uploads/`.',
          correct: false,
          why: 'This makes the prefix writable by everyone on the internet. Anyone can fill the bucket or replace the files of other users.',
        },
        {
          id: 'd',
          text: 'Send the file through the API service, which checks the size and then writes to S3.',
          correct: false,
          why: 'This works and is safe, but every byte passes through the service. It costs service bandwidth and memory for a check that S3 can do.',
        },
      ],
      explanation:
        'Put the limit where the data lands. A presigned POST lets S3 enforce size and key rules, so the service only signs the form.',
    },
    {
      id: '21.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A bucket policy allows principal `*` to read objects with no condition. At the account level, `RestrictPublicBuckets` is `true`. The bucket-level settings are all `false`. What does an anonymous `GET` get?',
      options: [
        {
          id: 'a',
          text: '`403 Access Denied`.',
          correct: true,
          why: 'S3 applies the most restrictive combination of the account and the bucket settings. `RestrictPublicBuckets` at the account blocks anonymous access to buckets with public policies.',
        },
        {
          id: 'b',
          text: 'The object, because the bucket settings override the account settings.',
          correct: false,
          why: 'Bucket settings cannot relax account settings. This is why the account level is the strong control.',
        },
        {
          id: 'c',
          text: 'The object, because Block Public Access affects only ACLs.',
          correct: false,
          why: 'Two of the four settings are about policies: `BlockPublicPolicy` and `RestrictPublicBuckets`.',
        },
      ],
      explanation:
        'Turn on all four settings at the account level. Then no bucket in the account can be public, whatever its own settings say.',
    },
    {
      id: '21.2.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e'],
      prompt:
        'A presigned `GET` URL with 6 days left leaks in a public chat. The IAM user `invoice-signer` signed it with a long-term access key. What stops it before it expires?',
      options: [
        {
          id: 'a',
          text: 'Deactivate the access key of `invoice-signer`, or remove `s3:GetObject` from the user.',
          correct: true,
          why: 'S3 checks the credentials and the permissions of the signer at use time. Without them, every URL from that signer fails. This also breaks valid URLs, so the service must sign new ones.',
        },
        {
          id: 'b',
          text: 'Delete the URL in the S3 console.',
          correct: false,
          why: 'A presigned URL is not stored anywhere. S3 has nothing to delete.',
        },
        {
          id: 'c',
          text: 'Turn on Block Public Access.',
          correct: false,
          why: 'A presigned request is signed by a principal of the account, so it is not public access. Block Public Access does not stop it.',
        },
        {
          id: 'd',
          text: 'Rotate the KMS key of the bucket.',
          correct: false,
          why: 'Rotation adds new key material, but old material still decrypts. The signer still has the key permissions, so the URL still works.',
        },
      ],
      explanation:
        'Revocation is coarse: it hits every URL of the signer. Short expiries and a dedicated signing role keep the blast radius small.',
    },
    {
      id: '21.2.r6',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'A bucket holds 60 million thumbnails of 40 KB each. An agent adds a rule that moves all objects to Standard-IA at day 30 "to cut cost". What happens?',
      options: [
        {
          id: 'a',
          text: 'By default, the rule does not move objects under 128 KB, so almost nothing changes.',
          correct: true,
          why: 'Since 2024, lifecycle skips objects under 128 KB by default. If someone forces the move, each object bills as 128 KB, and the transitions cost about $600.',
        },
        {
          id: 'b',
          text: 'Storage cost falls by about half.',
          correct: false,
          why: 'Standard-IA bills at least 128 KB per object. A 40 KB object would cost more in Standard-IA than in Standard.',
        },
        {
          id: 'c',
          text: 'The thumbnails become slow to read.',
          correct: false,
          why: 'Standard-IA has the same latency as Standard. It costs more per read, but it is not slower.',
        },
      ],
      explanation:
        'Lifecycle saves money on large objects. For many small objects, compute the transition charge and the minimum object size before you add a rule.',
    },
  ],
  checklist: [
    'All four Block Public Access settings are on, at the account and the bucket.',
    "Each `Allow` with principal '*' has a fixed-value condition on a trusted key, never `aws:Referer` or `aws:UserAgent`.",
    'The service checks object ownership before it signs a URL.',
    'The presigned URL expiry is minutes, not days, and shorter than the session of the signer.',
    'A versioned bucket has rules for noncurrent versions, expired delete markers, and incomplete multipart uploads.',
  ],
  glossary: [
    'block-public-access',
    's3-object-ownership',
    'bucket-policy',
    's3-public-policy',
    'presigned-url',
    's3-signature-age',
    'presigned-post',
    'lifecycle-rule',
    'storage-class',
    'minimum-storage-duration',
    'transition-request',
    'object-versioning',
    'delete-marker',
    'noncurrent-version',
  ],
};
