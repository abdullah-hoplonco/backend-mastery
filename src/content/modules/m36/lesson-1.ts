import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'absence-review',
    term: 'Absence review',
    definition:
      'A design review that looks for the parts a document does not contain, such as failure behavior, rollout, or cost. It gives each checklist item a finding or "no finding" with evidence.',
  },
  {
    id: 'presence-pass',
    term: 'Presence pass',
    definition:
      'The first review pass. You map each checklist item to a doc section and mark it present, weak, or missing. You do this before you read any line in detail.',
  },
  {
    id: 'content-pass',
    term: 'Content pass',
    definition:
      'The second review pass. You read the sections that exist and check each claim for a number, a mechanism, and a matching config line.',
  },
  {
    id: 'required-design-section',
    term: 'Required section (design doc)',
    definition:
      'A section that every design doc must have at Level 4: data, failure, security, scale, cost, operations, alternatives considered, and rollout with rollback.',
  },
  {
    id: 'hidden-absence-phrase',
    term: 'Hidden-absence phrase',
    definition:
      'A phrase that fills a section with words but no number and no mechanism. Examples: "standard retries", "highly available", "cost is minimal", "we will monitor it".',
  },
  {
    id: 'claim-without-mechanism',
    term: 'Claim without mechanism',
    definition:
      'A statement that a system has a property, such as "scalable" or "secure", with no number, no mechanism, and no evidence source. A reviewer treats it as missing.',
  },
  {
    id: 'author-question',
    term: 'Author question',
    definition:
      'A review comment that asks for a detail the author can answer in one line. It is not a finding, and it does not block approval unless the answer shows a defect.',
  },
  {
    id: 'explicit-non-goal',
    term: 'Explicit non-goal',
    definition:
      'A design doc statement that rejects a requirement with a reason and an owner. Example: "no multi-Region; RTO 8 hours accepted by the billing lead". It gets "no finding".',
  },
  {
    id: 'doc-config-contradiction',
    term: 'Doc–config contradiction',
    definition:
      'A design doc claim that a config or code line contradicts, such as "links expire in 24 hours" next to a 7-day expiry in code. It is a defect, because the config is what runs.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd36-two-pass',
    title: 'Two passes: presence, then content',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'doc', kind: 'note', label: 'Design doc', sub: '950 words', col: 0, row: 0 },
      { id: 'pres', kind: 'process', label: 'Presence pass', sub: '8 items mapped', col: 1, row: 0 },
      { id: 'cont', kind: 'process', label: 'Content pass', sub: 'present sections', col: 2, row: 0 },
      { id: 'find', kind: 'note', label: 'Findings', sub: 'with severity', col: 3, row: 0 },
      { id: 'mFail', kind: 'note', label: 'Failure: none', sub: 'missing', col: 0, row: 1 },
      { id: 'mRoll', kind: 'note', label: 'Rollout: none', sub: 'missing', col: 1, row: 1 },
      { id: 'mOps', kind: 'note', label: 'Operations: none', sub: 'missing', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'doc', to: 'pres', kind: 'sync', label: 'map sections' },
      { id: 'e2', from: 'pres', to: 'cont', kind: 'sync', label: 'present only' },
      { id: 'e3', from: 'cont', to: 'find', kind: 'sync', label: 'claims' },
      { id: 'e4', from: 'pres', to: 'mFail', kind: 'link' },
      { id: 'e5', from: 'pres', to: 'mRoll', kind: 'link' },
      { id: 'e6', from: 'pres', to: 'mOps', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The design doc arrives. Do not read it line by line yet.',
        active: ['doc'],
      },
      {
        caption: 'The presence pass maps each of the eight checklist items to a section. Three items have no section at all.',
        active: ['pres', 'mFail', 'mRoll', 'mOps', 'e4', 'e5', 'e6'],
        failed: ['mFail', 'mRoll', 'mOps'],
        packet: 'e1',
      },
      {
        caption: 'The content pass reads only the sections that exist. It checks each claim for a number, a mechanism, and a config line.',
        active: ['cont', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The finding list has both kinds: the missing items from the first pass and the wrong claims from the second pass.',
        active: ['find', 'e3'],
        packet: 'e3',
      },
    ],
  },
  {
    id: 'd36-claim-trace',
    title: 'Trace each claim to a config line',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'claim', kind: 'note', label: 'Doc claim', sub: 'links expire 24 h', col: 0, row: 0 },
      { id: 'code', kind: 'service', label: 'Export worker', sub: 'expiresIn: 604800', col: 2, row: 0 },
      { id: 'claim2', kind: 'note', label: 'Doc claim', sub: 'ZIP deleted 1 day', col: 0, row: 1 },
      { id: 'tf', kind: 'datastore', label: 'S3 lifecycle', sub: 'days = 1', col: 2, row: 1 },
    ],
    edges: [
      { id: 'c1', from: 'claim', to: 'code', kind: 'link', label: 'contradicts' },
      { id: 'c2', from: 'claim2', to: 'tf', kind: 'link', label: 'matches' },
    ],
    failures: ['c1'],
    steps: [
      {
        caption: 'Take a claim about data life: download links expire in 24 hours. Find the line that sets the expiry.',
        active: ['claim', 'code', 'c1'],
        failed: ['c1'],
      },
      {
        caption: 'The presign call uses 604,800 seconds, which is 7 days. The code runs, not the doc, so this is a defect.',
        active: ['code'],
        failed: ['code'],
      },
      {
        caption: 'The second claim, ZIP objects deleted after 1 day, matches the lifecycle rule. Record "no finding" with the line number.',
        active: ['claim2', 'tf', 'c2'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '36.1',
  title: 'The architecture review checklist: find what a design doc does not say',
  minutes: 23,
  objectives: [
    'Apply the architecture checklist to an agent design doc, and find the missing alternatives, failure modes, rollout, operations, and cost parts.',
    'Find a doc claim that a config line contradicts, and report it as a defect, not as a question.',
    'Separate a missing part (a finding), an open question to the author, and an explicit non-goal (no finding).',
  ],
  pretest: [
    {
      id: '36.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Three reviewers approve a design doc with 14 comments. All 14 comments are on sentences that are in the doc. What does this review prove about the parts that the doc does not contain?',
      options: [
        {
          id: 'a',
          text: 'Nothing. No comment checks a missing part, so the review has no evidence about absent failure, rollout, or cost sections.',
          correct: true,
          why: 'A line comment needs a line. A missing section has no line, so a line-only review cannot see it. Only a pass over a checklist finds it.',
        },
        {
          id: 'b',
          text: 'The missing parts are not important, because three reviewers did not ask for them.',
          correct: false,
          why: 'Silence is not approval. Reviewers comment on what they read, and nobody reads text that does not exist.',
        },
        {
          id: 'c',
          text: 'The doc is complete, because 14 comments is a thorough review.',
          correct: false,
          why: 'The number of comments measures attention to present text. It says nothing about coverage of the checklist items.',
        },
        {
          id: 'd',
          text: 'The missing parts are in the code, so a design review does not need them.',
          correct: false,
          why: 'Code shows what runs, not the intended behavior or the reason. A design without failure behavior lets each author pick a different behavior.',
        },
      ],
      explanation:
        'A line-by-line review finds wrong statements. It cannot find missing statements. Run a pass over the checklist first, so that each absent part becomes a finding.',
    },
    {
      id: '36.1.p2',
      type: 'choice',
      exercise: 'tradeoff',
      prompt:
        'A design doc says: "Non-goal: multi-Region. RTO of 8 hours is acceptable for exports. Owner: billing lead, approved 2026-10-02." What is your review result for multi-Region?',
      options: [
        {
          id: 'a',
          text: 'No finding. It is an explicit non-goal with a reason, a number, and an owner.',
          correct: true,
          why: 'The doc decides the item and names who accepts the risk. A reviewer can disagree with the business owner, but it is not a design defect.',
        },
        {
          id: 'b',
          text: 'Blocker: every production system needs a second Region.',
          correct: false,
          why: 'This applies a rule without context. A second Region costs money and complexity, and an 8-hour RTO for a non-critical export is a valid choice.',
        },
        {
          id: 'c',
          text: 'Question to the author: "Did you consider multi-Region?"',
          correct: false,
          why: 'The doc already answers this. A question that the doc answers adds noise and delays the review.',
        },
        {
          id: 'd',
          text: 'Minor finding: the doc does not describe the Region failover.',
          correct: false,
          why: 'The doc rejects failover on purpose. You cannot ask for a description of something the doc decided not to build.',
        },
      ],
      explanation:
        'An absent part is a finding only if the doc does not decide it. A stated non-goal with a reason and an owner is a decision, so it gets "no finding".',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent writes a 950-word design doc for `invoice-export`. Tenants ask for one ZIP file with up to 5,000 invoice PDFs. The doc has clear API, data model, and implementation sections.',
    },
    {
      kind: 'p',
      text: 'The doc has 0 sentences about the case where the PDF renderer is down. The cost section says "minimal". Three reviewers approve it with 14 line comments, and all 14 are on text that is present.',
    },
    {
      kind: 'p',
      text: 'Two weeks after launch, the renderer fails for 20 minutes. Tenants download ZIP files with 1,200 of 5,000 PDFs and no error. The postmortem says: "The design did not define behavior when the renderer is down."',
    },
  ],
  segments: [
    {
      id: '36.1.s1',
      heading: 'Two passes: presence, then content',
      blocks: [
        {
          kind: 'p',
          text: 'A doc can be correct line by line and still be unsafe, because of what it does not say. An {{term:absence-review}} finds those parts. It has two passes in a fixed order.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'The {{term:presence-pass}}: map each checklist item to a doc section. Mark it present, weak, or missing. Do not read details yet.',
            'The {{term:content-pass}}: read the sections that exist. Check each claim for a number, a mechanism, and a config line.',
          ],
        },
        { kind: 'diagram', diagramId: 'd36-two-pass', caption: 'Step through the two passes. The missing items become findings before the content pass starts.' },
        {
          kind: 'ask',
          question: 'Why must the presence pass come before the content pass?',
          answer:
            'Detailed reading pulls your attention to the text that exists. After 20 minutes of line comments, you feel that the review is done. A short presence pass first makes each absent item a finding while your attention is still on the whole doc.',
        },
      ],
    },
    {
      id: '36.1.s2',
      heading: 'The Level 4 checklist',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:architecture-checklist}} from lesson 05.9 has six items: data, failure, security, scale, cost, and operations. At Level 4 you add two more: alternatives considered, and rollout with rollback. Each {{term:required-design-section}} has one question and the evidence that answers it.',
        },
        {
          kind: 'table',
          head: ['Item', 'Question', 'Required evidence'],
          rows: [
            ['Data', 'What is stored, for how long, and who owns it?', 'Schema, retention, owner, deletion path'],
            ['Failure', 'What happens when each dependency is slow or down?', 'Behavior per dependency, timeouts, partial results'],
            ['Security', 'Who can read and change what, and where is untrusted input?', 'Auth model, trust boundaries, expiry of access'],
            ['Scale', 'At what load does it saturate, and which resource limits it?', 'Numbers: peak rate, concurrency, limit'],
            ['Cost', 'What does it cost per month at the expected volume?', 'Unit counts × prices, per line'],
            ['Operations', 'How do we know it is broken, and who acts?', 'SLO, alert, runbook, owner'],
            ['Alternatives', 'Which other options did the author reject, and why?', 'Two or more options with a reason'],
            ['Rollout', 'In which order does it ship, and how do we undo it?', 'Order, flag or canary, rollback path'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Lesson 33.4 checks a built service before launch. This lesson checks the design before code exists. The cost of a missing part is lowest here.',
        },
      ],
    },
    {
      id: '36.1.s3',
      heading: 'Phrases that hide an absence',
      blocks: [
        {
          kind: 'p',
          text: 'Agent docs rarely leave a section empty. More often, a {{term:hidden-absence-phrase}} fills it with words but no number and no mechanism. Treat such a section as missing in the presence pass.',
        },
        {
          kind: 'table',
          head: ['Phrase', 'Missing number or mechanism', 'Question to the author'],
          rows: [
            ['"Standard retries"', 'Attempts, backoff, retry layers, idempotency', 'How many attempts across all layers, with which backoff?'],
            ['"Highly available"', 'Zones, failover mechanism, RTO, RPO', 'What fails over, how fast, and what data is lost?'],
            ['"Cost is minimal"', 'Unit counts and prices per line', 'How many units per month, at what price?'],
            ['"We will monitor it"', 'SLI, threshold, alert route, owner', 'Which alert pages whom, at what value?'],
            ['"Scalable"', 'Saturation point and the limiting resource', 'At what rate does it stop scaling, and why?'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:claim-without-mechanism}} is the same problem in one sentence. Ask for three things: the number, the mechanism, and the source of the evidence, as lesson 35.6 teaches.',
        },
        {
          kind: 'ask',
          question: 'An agent doc says "The renderer is highly available". What do you ask, and when is the answer enough?',
          answer:
            'Ask how many renderer instances run, in how many zones, and what the export does when all of them fail. The answer is enough when it gives numbers and a behavior. Example: "6 tasks in 3 zones; when all fail, the job stops and the tenant sees an error".',
        },
      ],
    },
    {
      id: '36.1.s4',
      heading: 'Trace each claim to a config line',
      blocks: [
        {
          kind: 'p',
          text: 'The config and the code are what runs. So a doc claim that a config line contradicts is a {{term:doc-config-contradiction}}, and it is a defect, not a question. Its severity depends on what the claim protects.',
        },
        { kind: 'diagram', diagramId: 'd36-claim-trace', caption: 'Each claim about data life gets a line number: a contradiction or "no finding".' },
        {
          kind: 'p',
          text: 'Trace these claims first, because agents often get them wrong: expiry of access, data retention, who can read data, and numeric limits. Report each one with both line numbers, the doc line and the config line.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A presigned S3 URL is a bearer credential. Anyone with the link can download the object until it expires. A 7-day link in place of a 24-hour link is a security defect, not a style issue.',
        },
      ],
    },
    {
      id: '36.1.s5',
      heading: 'Finding, question, or non-goal',
      blocks: [
        {
          kind: 'p',
          text: 'Each gap in a doc gets one of three results. The rule depends on what the gap can break and on what the doc already decided.',
        },
        {
          kind: 'table',
          head: ['Result', 'Rule', 'Example'],
          rows: [
            ['Finding (with severity)', 'Behavior is missing, and the gap can break data, money, security, or the request path', 'No behavior when the renderer fails mid-export'],
            ['{{term:author-question}}', 'A detail the author can answer in one line; the answer does not change the design', 'Which PDF library version is pinned?'],
            ['No finding ({{term:explicit-non-goal}})', 'The doc rejects the item with a reason and an owner', 'No multi-Region; RTO 8 h accepted by the billing lead'],
          ],
        },
        {
          kind: 'ask',
          question: 'The doc says "Non-goal: multi-Region" with no reason and no owner. Is that still "no finding"?',
          answer:
            'No. A non-goal without a reason and an owner is a hidden absence. Raise a minor finding: "State the accepted RTO and the person who accepts it." Without an owner, nobody accepted the risk.',
        },
      ],
    },
  ],
  worked: {
    title: 'Absence review of a nightly rate-sync job',
    problem: [
      {
        kind: 'p',
        text: 'An agent writes a 450-word doc for `fx-rate-sync`. A nightly job pulls exchange rates from a vendor API into PostgreSQL. Pricing code reads the rates for every order. Run the presence pass and the content pass, then decide.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'docs/design/fx-rate-sync.md (section headings and key lines)',
          language: 'markdown',
          lines: [
            '# fx-rate-sync',
            '## Context: pricing needs daily rates for 170 currencies.',
            '## Design: a cron job at 02:00 UTC calls GET /v2/rates and upserts table fx_rates (one row per currency).',
            '## Security: the vendor API key comes from AWS Secrets Manager (secret fx/vendor-key).',
            '## Scale: 170 rows per run.',
            '## Cost: minimal.',
            '## Pricing change: pricing reads fx_rates in place of the hard-coded table.',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'Presence pass: map the sections to the eight items. Data, security, scale, and cost have a section. Alternatives, failure, rollout, and operations have none.',
        fade: 0,
      },
      {
        text: 'Failure: the doc does not say what pricing uses when the vendor is down or returns bad data. This is a blocker, because stale or empty rates give wrong prices on real orders.',
        fade: 0,
      },
      {
        text: 'Security: the key comes from Secrets Manager. Scale: 170 rows, one per currency. Both get "no finding" with the line as evidence.',
        fade: 0,
      },
      {
        text: 'Cost: "minimal" is a hidden-absence phrase, but the vendor charges per call. One call per night is small, so this is minor. Ask: "How many calls per day, and what is the price per call?"',
        fade: 1,
      },
      {
        text: 'Rollout: the change adds a new table and a new reader in pricing, with no flag and no rollback path. This is major: a bad rate goes live for all orders at once.',
        fade: 1,
      },
      {
        text: 'Operations and decision: no alert when the newest rate is older than 26 hours, and no owner. This is major. The decision is "change", with the failure behavior as the blocker.',
        fade: 2,
      },
    ],
    result:
      'Findings: one blocker (failure behavior), two major (rollout, operations), one minor (cost), and two "no finding" items with evidence. Alternatives are missing too; ask for one rejected option. Decision: change.',
  },
  failureModes: [
    {
      title: 'Line-only review',
      symptom: 'A design passes review, and the first incident shows a behavior that the doc never defined.',
      signals:
        'Every review comment anchors on an existing line. No comment says "missing". The postmortem lists "the design did not define behavior when the renderer is down" as a contributing factor.',
      fix: 'Run the presence pass first. Each checklist item gets a finding or "no finding" with evidence. Keep the eight-item table in the review template.',
    },
    {
      title: 'An adjective accepted as evidence',
      symptom: 'The doc says "scalable" with no number. Under load, export latency grows without limit.',
      signals:
        'The renderer pool saturates at 40 concurrent jobs. Export p99 reaches 14 minutes. The doc has no saturation number, so nobody knew the limit before launch.',
      fix: 'Ask for the number, the mechanism, and the evidence source for each adjective. A claim without a number is a missing section.',
    },
    {
      title: 'Doc and config disagree',
      symptom: 'Tenants can download exports days after the doc says they expire.',
      signals:
        'The doc says "exports expire after 24 hours". The S3 lifecycle rule says `expiration { days = 30 }`, and the presign call uses `expiresIn: 604800` (7 days). The access log shows downloads 5 days after creation.',
      fix: 'Trace each claim about data life, access, and limits to its config line. Report a contradiction as a defect with both line numbers.',
    },
  ],
  drill: {
    id: '36.1.d',
    type: 'defect',
    exercise: 'review',
    proofs: ['b', 'c'],
    prompt:
      'Review the agent design doc for `invoice-export` with its worker and Terraform excerpts. Run the presence pass first. Mark each line where a required part is missing or weak, and each contradicted claim.',
    artifact: {
      title: 'invoice-export: design doc + export-worker/handler.ts + infra/exports.tf',
      language: 'markdown',
      lines: [
        '# Design: invoice-export (v1)',
        'Author: agent, 2026-11-24. Status: ready for review.',
        '',
        '## Context',
        'Tenants ask for one ZIP file with all invoice PDFs for a period.',
        'Largest tenant: 5,000 invoices per month. Expected volume: 30,000 exports per day.',
        '',
        '## Alternatives considered',
        'We use one AWS Lambda invocation per export. It scales to zero and needs no servers.',
        '',
        '## API',
        'POST /v2/exports {"from":"2026-10-01","to":"2026-10-31"} -> 202 Accepted + Location',
        'GET  /v2/exports/{id} -> {"status":"queued|running|done","downloadUrl":"..."}',
        '',
        '## Data model',
        'Table export_jobs (id uuid, tenant_id, status, from_date, to_date, object_key, created_at).',
        'Index (tenant_id, created_at DESC) for the export list.',
        '',
        '## Implementation',
        'The Lambda reads the invoice ids for the tenant and period, calls pdf-renderer for each id,',
        'streams each PDF into a ZIP, and uploads the ZIP to the new bucket invoice-exports-prod.',
        'Renderer calls use standard retries.',
        '',
        '## Security',
        'Exports are private. The bucket blocks public access and uses SSE-KMS.',
        'Download links expire in 24 hours. ZIP objects are deleted after 1 day.',
        'Only the tenant that created the job can read it (tenant_id check in GET).',
        '',
        '## Scale',
        '30,000 exports/day, average 200 invoices each. Renderer p50 is 80 ms, so an average export takes 16 s.',
        'Lambda reserved concurrency is 40, equal to the renderer pool size (40 workers).',
        '',
        '## Rollout',
        'Deploy the v2 API, the Lambda, and the new bucket in the next release.',
        '',
        '## Operations',
        'We will monitor it with the standard dashboards.',
        '',
        '## Cost',
        'Cost is minimal: Lambda and S3 are pay-per-use.',
        '',
        '## Non-goals',
        'Non-goal: multi-Region. RTO of 8 hours is acceptable for exports.',
        'Owner: billing lead, approved 2026-10-02.',
        '',
        '```ts',
        '// export-worker/handler.ts (excerpt)',
        "import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';",
        "import { Upload } from '@aws-sdk/lib-storage';",
        "import { getSignedUrl } from '@aws-sdk/s3-request-presigner';",
        "import archiver from 'archiver';",
        "import { PassThrough } from 'node:stream';",
        "import { db, renderer } from './deps';",
        '',
        'const s3 = new S3Client({});',
        "const BUCKET = 'invoice-exports-prod';",
        '',
        'export async function handler(job: { id: string; tenantId: string; from: string; to: string }) {',
        '  const ids = await db.invoiceIds(job.tenantId, job.from, job.to);',
        "  const zip = archiver('zip');",
        '  const body = new PassThrough();',
        '  zip.pipe(body);',
        '  const key = `exports/${job.tenantId}/${job.id}.zip`;',
        '  const upload = new Upload({ client: s3, params: { Bucket: BUCKET, Key: key, Body: body } });',
        '  const done = upload.done();',
        '  for (const id of ids) {',
        '    const pdf = await renderer.render(id, { retries: 3, timeoutMs: 10_000 });',
        '    zip.append(pdf, { name: `${id}.pdf` });',
        '  }',
        '  await zip.finalize();',
        '  await done;',
        '  const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), {',
        '    expiresIn: 604800, // 7 days',
        '  });',
        '  await db.markDone(job.id, key, url);',
        '}',
        '```',
        '',
        '```hcl',
        '# infra/exports.tf (excerpt)',
        'resource "aws_s3_bucket" "exports" {',
        '  bucket = "invoice-exports-prod"',
        '}',
        '',
        'resource "aws_s3_bucket_public_access_block" "exports" {',
        '  bucket                  = aws_s3_bucket.exports.id',
        '  block_public_acls       = true',
        '  block_public_policy     = true',
        '  ignore_public_acls      = true',
        '  restrict_public_buckets = true',
        '}',
        '',
        'resource "aws_s3_bucket_lifecycle_configuration" "exports" {',
        '  bucket = aws_s3_bucket.exports.id',
        '  rule {',
        '    id     = "expire-zips"',
        '    status = "Enabled"',
        '    filter { prefix = "exports/" }',
        '    expiration { days = 1 }',
        '  }',
        '}',
        '```',
      ],
    },
    defects: [
      {
        lines: [9],
        title: 'Alternatives: one option only, with no rejected option',
        why: 'The section names one design and its benefits. It shows no other option, such as a container worker or a queue with batch rendering, and no reason to reject it. The reviewer cannot judge the choice.',
        fix: 'Add at least two options, for example Lambda per export and an ECS worker on a queue. Give the reason for the choice: run time, cost, and the renderer limit.',
      },
      {
        lines: [22, 67],
        title: 'Failure: no behavior when the renderer fails mid-export',
        why: '"Standard retries" hides the absence. The doc does not say what happens when the renderer times out after 2,000 of 5,000 PDFs. With 3 retries of 10 s, a slow renderer can also push a large export past the 15-minute Lambda limit. A partial ZIP can reach the tenant with no error.',
        fix: 'Define the behavior: fail the job and delete the partial object, or mark missing invoices in a manifest. State the timeout budget per export against the Lambda limit, and make retries resume from a checkpoint.',
      },
      {
        lines: [34],
        title: 'Rollout: new API version and new bucket with no order and no rollback',
        why: 'Everything ships in one release. The doc has no flag, no canary, and no order between the bucket, the worker, and the API. If the worker fails at scale, nobody knows how to turn off v2 safely.',
        fix: 'Ship the bucket and the worker first, then the API behind a per-tenant flag. Roll back by turning off the flag. State what happens to queued jobs on rollback.',
      },
      {
        lines: [37],
        title: 'Operations: no SLO, no alert, no runbook, no owner',
        why: '"We will monitor it" names no signal and no person. Silent partial exports or a growing backlog would not page anybody.',
        fix: 'Add an SLO, such as 99% of exports done within 10 minutes. Add an alert on failed jobs and on queue age, a runbook, and an owning team.',
      },
      {
        lines: [40],
        title: 'Cost: "minimal" with no unit counts',
        why: 'At 30,000 exports of about 200 invoices, the system makes about 6 million renders per day, plus Lambda run time, S3 writes, and download transfer. None of these is counted, so nobody can check the bill.',
        fix: 'List each line with units per month and a given price: renders, Lambda GB-seconds, S3 PUT requests and storage, and data transfer out for downloads.',
      },
      {
        lines: [26, 73],
        title: 'Security: links last 7 days, not 24 hours',
        why: 'The doc promises a 24-hour expiry, but the presign call uses 604,800 seconds. A presigned URL is a bearer credential. Now only the lifecycle rule limits a leaked link, and S3 runs lifecycle expiry asynchronously, so the object can stay readable after 24 hours. If someone changes the lifecycle rule later, links work for 7 days.',
        fix: 'Set `expiresIn: 86400` or less, and create the link at download time after the tenant check, not once at job end. Store the object key, not the URL.',
      },
    ],
    decoys: [
      {
        lines: [43, 44],
        why: 'This is an explicit non-goal: it states the decision, a number (RTO 8 hours), a reason, and an owner with a date. It gets "no finding".',
      },
    ],
    explanation:
      'Five defects are absences hidden behind phrases, and one is a doc–config contradiction. Do not use the lifetime of the signing credentials or of the object as the expiry control. Set the expiry on the link itself. The scale section is good: it gives numbers and matches the concurrency to the renderer pool. The non-goal is a decision, not a gap. Decision: change, with the failure behavior and the link expiry as blockers.',
  },
  retrieval: [
    {
      id: '36.1.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd36-two-pass',
      prompt: 'In a presence pass, match each sentence from an agent design doc to the checklist item that it fails to cover.',
      pairs: [
        { id: 'a', left: '"Renderer calls use standard retries."', right: 'Failure behavior' },
        { id: 'b', left: '"We will monitor it with the standard dashboards."', right: 'Operations' },
        { id: 'c', left: '"Cost is minimal: everything is pay-per-use."', right: 'Cost' },
        { id: 'd', left: '"Deploy the API and the bucket in the next release."', right: 'Rollout and rollback' },
        { id: 'e', left: '"We use one Lambda invocation per export."', right: 'Alternatives considered' },
      ],
      explanation:
        'Each sentence fills a section with words but gives no number or mechanism. The presence pass marks each of these items as weak, which counts as missing.',
    },
    {
      id: '36.1.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c', 'b'],
      prompt:
        'A design doc for a ZIP export does not say what happens when the PDF renderer fails halfway through an export. How do you report it?',
      options: [
        {
          id: 'a',
          text: 'As a finding with high severity: missing failure behavior on a path that delivers data to tenants.',
          correct: true,
          why: 'The gap can deliver an incomplete export with no error. That is wrong data, so it needs a defined behavior before approval.',
        },
        {
          id: 'b',
          text: 'As a question to the author: "What happens when the renderer fails?"',
          correct: false,
          why: 'A question suits a one-line detail that does not change the design. The answer here changes the job design, the API status values, and the cleanup. A question also lets the doc pass without the fix.',
        },
        {
          id: 'c',
          text: 'As no finding, because the code will handle errors.',
          correct: false,
          why: 'Without a defined behavior, each author picks one. The scenario shows the result: partial ZIP files with no error.',
        },
        {
          id: 'd',
          text: 'As a nit, because renderer failures are rare.',
          correct: false,
          why: 'Rare failures still happen in production. The severity depends on the impact when it happens, which here is wrong data for tenants.',
        },
      ],
      explanation:
        'Missing behavior that can break data, money, security, or the request path is a finding. A question is for details that do not change the design.',
    },
    {
      id: '36.1.r3',
      type: 'defect',
      exercise: 'defect',
      proofs: ['b'],
      prompt: 'An agent wrote a doc section and the Terraform for audit logs. Mark the lines that contradict each other or break a stated requirement.',
      artifact: {
        title: 'audit design note + infra/audit.tf',
        language: 'hcl',
        lines: [
          '# Design note: audit events go to CloudWatch Logs group /prod/audit.',
          '# Retention: 400 days (SOC 2 evidence window, owner: security lead).',
          '# Encryption: customer managed KMS key alias/audit-logs.',
          '',
          'resource "aws_kms_key" "audit" {',
          '  description         = "audit log encryption"',
          '  enable_key_rotation = true',
          '}',
          '',
          'resource "aws_cloudwatch_log_group" "audit" {',
          '  name              = "/prod/audit"',
          '  retention_in_days = 90',
          '  kms_key_id        = aws_kms_key.audit.arn',
          '}',
        ],
      },
      defects: [
        {
          lines: [2, 12],
          title: 'Retention is 90 days, not 400 days',
          why: 'The note promises 400 days for audit evidence, but the log group deletes events after 90 days. An auditor asks for events from month 6, and they are gone.',
          fix: 'Set `retention_in_days = 400`, which is an allowed CloudWatch value, and add a policy test that checks the value.',
        },
      ],
      decoys: [
        {
          lines: [13],
          why: 'Using the key ARN as `kms_key_id` is correct. The key policy must also allow the CloudWatch Logs service principal to use the key, which this excerpt does not show.',
        },
      ],
      explanation:
        'A retention claim is a claim about data life. Trace it to the config line. A contradiction is a defect, and here it breaks a compliance requirement.',
    },
    {
      id: '36.1.r4',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      proofs: ['b'],
      prompt: 'Select every sentence that is a claim without mechanism and must count as missing in a presence pass.',
      options: [
        {
          id: 'a',
          text: '"The service is highly available."',
          correct: true,
          why: 'It gives no zones, no failover mechanism, and no RTO or RPO.',
        },
        {
          id: 'b',
          text: '"Workers retry 3 times with exponential backoff from 200 ms, max 5 s, and the queue does not redeliver."',
          correct: false,
          why: 'It gives the attempts, the backoff, and the retry layers. It has a mechanism and numbers.',
        },
        {
          id: 'c',
          text: '"The design is scalable."',
          correct: true,
          why: 'It names no saturation point and no limiting resource.',
        },
        {
          id: 'd',
          text: '"An alert pages the payments on-call when p99 is above 800 ms for 10 minutes."',
          correct: false,
          why: 'It names the signal, the threshold, the duration, and the person who acts.',
        },
        {
          id: 'e',
          text: '"We will monitor errors closely."',
          correct: true,
          why: 'It names no signal, threshold, route, or owner.',
        },
      ],
      explanation:
        'A real answer has a number and a mechanism. An adjective or a promise is not evidence, so the section counts as missing.',
    },
    {
      id: '36.1.r5',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the steps of an absence review of a design doc in order.',
      items: [
        { id: 'a', text: 'Map each of the eight checklist items to a doc section, and mark it present, weak, or missing.' },
        { id: 'b', text: 'Record each missing or weak item as a finding with a severity.' },
        { id: 'c', text: 'Read the present sections, and check each claim for a number and a mechanism.' },
        { id: 'd', text: 'Trace each claim about expiry, retention, access, and limits to its config line.' },
        { id: 'e', text: 'Classify each remaining gap as a finding, a question, or a non-goal.' },
        { id: 'f', text: 'Write the decision: approve, change, or reject, with the blockers listed.' },
      ],
      explanation:
        'The presence pass comes first, so absent items become findings before detail reading. Claims and config come next. The decision comes last and lists the blockers.',
    },
  ],
  checklist: [
    'Did you run the presence pass before you read any line in detail?',
    'Does each of the eight items have a finding or "no finding" with evidence?',
    'Does each adjective claim have a number and a mechanism?',
    'Did you trace each claim about expiry, retention, access, and limits to a config line?',
    'Is each non-goal stated with a reason and an owner?',
  ],
  glossary: [
    'absence-review',
    'presence-pass',
    'content-pass',
    'required-design-section',
    'hidden-absence-phrase',
    'claim-without-mechanism',
    'author-question',
    'explicit-non-goal',
    'doc-config-contradiction',
  ],
};
