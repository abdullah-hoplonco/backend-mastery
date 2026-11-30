import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'compliance-scope',
    term: 'Compliance scope',
    definition:
      'The set of systems, people, and processes that a rule or an audit covers. A larger scope means more controls, more evidence, and a higher audit cost.',
  },
  {
    id: 'gdpr',
    term: 'GDPR',
    definition:
      'The EU General Data Protection Regulation (EU 2016/679). It applies to personal data of people in the EU and EEA when you are established there or offer them goods or services.',
  },
  {
    id: 'data-controller',
    term: 'Controller (GDPR)',
    definition: 'The organization that decides why and how personal data is processed. It carries the main duties to the person.',
  },
  {
    id: 'data-processor',
    term: 'Processor (GDPR)',
    definition:
      'An organization that processes personal data for a controller and on its instructions, such as a cloud provider, an email vendor, or an analytics vendor.',
  },
  {
    id: 'data-processing-agreement',
    term: 'Data processing agreement (DPA)',
    definition:
      'The contract between a controller and a processor that GDPR Article 28 requires. It states the purpose, the security measures, sub-processors, and deletion at the end.',
  },
  {
    id: 'international-transfer',
    term: 'International transfer (GDPR)',
    definition:
      'Personal data that goes to a country outside the EEA. It needs a legal mechanism, such as an adequacy decision or Standard Contractual Clauses.',
  },
  {
    id: 'standard-contractual-clauses',
    term: 'Standard Contractual Clauses (SCC)',
    definition:
      'Contract terms from the European Commission that a sender and a receiver sign to make a transfer outside the EEA lawful. They need a transfer risk assessment.',
  },
  {
    id: 'eu-us-dpf',
    term: 'EU–US Data Privacy Framework',
    definition:
      'An adequacy decision from July 2023. Transfers to a US company that is certified under the framework need no extra mechanism. Check the certification of each vendor.',
  },
  {
    id: 'soc-2',
    term: 'SOC 2',
    definition:
      'An attestation report by an independent auditor on the controls of a service organization, against the AICPA Trust Services Criteria. Customers ask for it in sales deals.',
  },
  {
    id: 'trust-services-criteria',
    term: 'Trust Services Criteria',
    definition:
      'The AICPA criteria for SOC 2: Security (always required), plus Availability, Confidentiality, Processing Integrity, and Privacy when the company selects them.',
  },
  {
    id: 'soc2-type-1',
    term: 'Type I report (SOC 2)',
    definition: 'A SOC 2 report that tests the design of the controls at one date. It does not show that the controls worked over time.',
  },
  {
    id: 'soc2-type-2',
    term: 'Type II report (SOC 2)',
    definition:
      'A SOC 2 report that tests that the controls operated over a period, often 6 to 12 months. The auditor samples evidence from the whole period.',
  },
  {
    id: 'control-exception',
    term: 'Control exception',
    definition:
      'A case in the audit sample where a control did not operate, such as a production change with no approved review. It appears in the SOC 2 report.',
  },
  {
    id: 'pci-dss',
    term: 'PCI DSS',
    definition:
      'The Payment Card Industry Data Security Standard (v4.0.1). Card brands enforce it through contracts. It applies to systems that store, process, or transmit card data.',
  },
  {
    id: 'primary-account-number',
    term: 'Primary account number (PAN)',
    definition: 'The card number. A system that stores, processes, or transmits it is in PCI DSS scope.',
  },
  {
    id: 'sensitive-authentication-data',
    term: 'Sensitive authentication data (SAD)',
    definition:
      'Full track data, the card verification code, and the PIN or PIN block. PCI DSS forbids storing it after authorization, also in encrypted form.',
  },
  {
    id: 'cardholder-data-environment',
    term: 'Cardholder data environment (CDE)',
    definition:
      'The people, processes, and systems that store, process, or transmit cardholder data or sensitive authentication data.',
  },
  {
    id: 'connected-to-system',
    term: 'Connected-to system (PCI)',
    definition:
      'A system that connects to the CDE or can change its security, such as a log store, an identity provider, CI, or a jump host. It is in PCI DSS scope.',
  },
  {
    id: 'self-assessment-questionnaire',
    term: 'Self-assessment questionnaire (SAQ)',
    definition:
      'A PCI DSS form for merchants that may assess themselves. SAQ A is the smallest. It fits merchants that send all card entry to a PCI-compliant provider.',
  },
  {
    id: 'qualified-security-assessor',
    term: 'Qualified security assessor (QSA)',
    definition: 'An assessor certified by the PCI Security Standards Council. A QSA tests and confirms PCI DSS compliance for larger merchants and providers.',
  },
  {
    id: 'scope-reduction',
    term: 'Scope reduction',
    definition:
      'A design change that moves systems out of a compliance scope, such as provider-hosted payment fields, tokens, segmentation, or collecting less personal data.',
  },
  {
    id: 'aws-artifact',
    term: 'AWS Artifact',
    definition:
      'The AWS portal for the compliance reports of AWS, such as its SOC 2 and PCI DSS reports. They cover only the AWS part of shared responsibility.',
    aws: 'AWS Artifact',
    gcp: 'Compliance Reports Manager',
    azure: 'Service Trust Portal',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd30-scope-overview',
    title: 'One system, three scopes',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'api', kind: 'service', label: 'shop-api', col: 0, row: 0 },
      { id: 'db', kind: 'datastore', label: 'orders DB', sub: 'emails, addresses', col: 1, row: 0 },
      { id: 'logs', kind: 'datastore', label: 'CloudWatch Logs', sub: 'request bodies', col: 2, row: 0 },
      { id: 'an', kind: 'external', label: 'Analytics vendor', sub: 'US', col: 3, row: 0 },
      { id: 'ci', kind: 'process', label: 'CI/CD', col: 0, row: 1 },
      { id: 'idp', kind: 'service', label: 'IdP (SSO)', col: 1, row: 1 },
      { id: 'bast', kind: 'service', label: 'Bastion host', col: 2, row: 1 },
      { id: 'psp', kind: 'external', label: 'Payment provider', col: 3, row: 1 },
    ],
    edges: [
      { id: 'o1', from: 'api', to: 'db', kind: 'sync' },
      { id: 'o2', from: 'api', to: 'logs', kind: 'async' },
      { id: 'o3', from: 'api', to: 'an', kind: 'async', label: 'events + email' },
      { id: 'o4', from: 'ci', to: 'api', kind: 'sync', label: 'deploy' },
      { id: 'o5', from: 'api', to: 'psp', kind: 'sync', label: 'PAN' },
      { id: 'o6', from: 'bast', to: 'db', kind: 'link' },
    ],
    steps: [
      {
        caption: 'GDPR scope: every system that processes personal data of EU users, also the US analytics vendor.',
        active: ['api', 'db', 'logs', 'an', 'o1', 'o2', 'o3'],
      },
      {
        caption:
          'PCI DSS scope: `shop-api` and the logs see the card number. The orders DB, CI, the identity provider, and the bastion connect to them or can change their security, so they are in scope too.',
        active: ['api', 'logs', 'db', 'ci', 'idp', 'bast', 'o1', 'o2', 'o4', 'o5', 'o6'],
      },
      {
        caption: 'SOC 2 scope: the system description that the company writes. Here: production, the pipeline that deploys to it, the identity provider, and the people with access.',
        active: ['api', 'db', 'logs', 'ci', 'idp', 'bast'],
      },
    ],
  },
  {
    id: 'd30-gdpr-flows',
    title: 'Personal data flows and the paper each one needs',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'u', kind: 'client', label: 'EU user', col: 0, row: 0 },
      { id: 'api', kind: 'service', label: 'shop-api', sub: 'eu-west-1', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'orders DB', sub: 'eu-west-1', col: 2, row: 0 },
      { id: 'an', kind: 'external', label: 'Analytics vendor', sub: 'US: DPF or SCC', col: 3, row: 0 },
      { id: 'mail', kind: 'external', label: 'Email vendor', sub: 'EU: DPA', col: 2, row: 1 },
      { id: 'err', kind: 'external', label: 'Error tracker', sub: 'US: no DPA', col: 3, row: 1 },
    ],
    edges: [
      { id: 'g1', from: 'u', to: 'api', kind: 'sync' },
      { id: 'g2', from: 'api', to: 'db', kind: 'sync' },
      { id: 'g3', from: 'api', to: 'an', kind: 'async', label: 'pseudonym ID' },
      { id: 'g4', from: 'api', to: 'mail', kind: 'sync', label: 'email' },
      { id: 'g5', from: 'api', to: 'err', kind: 'async', label: 'request body' },
    ],
    failures: ['g5'],
  },
  {
    id: 'd30-soc2-boundary',
    title: 'The SOC 2 system boundary and a path that crosses it',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'prod', kind: 'service', label: 'Prod account', col: 0, row: 0 },
      { id: 'cicd', kind: 'process', label: 'Prod pipeline', sub: 'reviewed PRs', col: 1, row: 0 },
      { id: 'idp', kind: 'service', label: 'IdP (SSO)', col: 0, row: 1 },
      { id: 'dev', kind: 'service', label: 'Dev account', sub: 'dev pipeline', col: 2, row: 0 },
      { id: 'sbx', kind: 'service', label: 'Sandbox', col: 2, row: 1 },
    ],
    edges: [
      { id: 'b1', from: 'cicd', to: 'prod', kind: 'sync', label: 'deploy' },
      { id: 'b2', from: 'idp', to: 'prod', kind: 'sync', label: 'SSO' },
      { id: 'b3', from: 'dev', to: 'prod', kind: 'sync', label: 'AssumeRole' },
    ],
    groups: [{ id: 'g-in', label: 'SOC 2 system', col: 0, row: 0, w: 2, h: 2 }],
    steps: [
      {
        caption: 'The system description lists the production account, its pipeline, and the identity provider. The auditor samples evidence from them.',
        active: ['prod', 'cicd', 'idp', 'b1', 'b2', 'g-in'],
      },
      {
        caption: 'If the production deploy role trusts the dev pipeline, an unreviewed change reaches production. The scope claim is false, and each such deploy is a control exception.',
        active: ['dev', 'prod', 'b3'],
        failed: ['b3'],
        packet: 'b3',
      },
    ],
  },
  {
    id: 'd30-pci-cde',
    title: 'Two checkout designs and their CDE',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'c2', kind: 'client', label: 'Card entry', sub: 'design B', col: 0, row: 0 },
      { id: 'pf', kind: 'external', label: 'Provider field', sub: 'hosted by PSP', col: 1, row: 0 },
      { id: 'psp', kind: 'external', label: 'Payment provider', col: 2, row: 0 },
      { id: 'apib', kind: 'service', label: 'shop-api', sub: 'token, last 4', col: 3, row: 0 },
      { id: 'c1', kind: 'client', label: 'Card entry', sub: 'design A', col: 0, row: 1 },
      { id: 'apia', kind: 'service', label: 'shop-api', sub: 'sees the PAN', col: 1, row: 1 },
      { id: 'logs', kind: 'datastore', label: 'Logs', sub: 'PAN in bodies', col: 2, row: 1 },
    ],
    edges: [
      { id: 'p1', from: 'c2', to: 'pf', kind: 'sync', label: 'PAN' },
      { id: 'p2', from: 'pf', to: 'psp', kind: 'sync' },
      { id: 'p3', from: 'psp', to: 'apib', kind: 'reply', label: 'token' },
      { id: 'p4', from: 'c1', to: 'apia', kind: 'sync', label: 'PAN' },
      { id: 'p5', from: 'apia', to: 'logs', kind: 'async' },
      { id: 'p6', from: 'apia', to: 'psp', kind: 'sync', label: 'forward PAN' },
    ],
    groups: [{ id: 'g-cde', label: 'CDE (design A)', col: 1, row: 1, w: 2, h: 1 }],
    steps: [
      {
        caption: 'Design A: the card number goes through `shop-api` to the provider. `shop-api` and every log that captures bodies are in the CDE.',
        active: ['c1', 'apia', 'logs', 'psp', 'p4', 'p5', 'p6', 'g-cde'],
        failed: ['p5'],
        packet: 'p4',
      },
      {
        caption: 'Design B: the provider hosts the card fields. The PAN goes straight to the provider, and `shop-api` gets only a token and the last four digits.',
        active: ['c2', 'pf', 'psp', 'apib', 'p1', 'p2', 'p3'],
        packet: 'p3',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '30.7',
  title: 'Compliance basics: GDPR, SOC 2, PCI DSS',
  minutes: 25,
  objectives: [
    'Identify the design choices that put a system in GDPR, SOC 2, or PCI DSS scope, and select a change that decreases each scope.',
    'Classify system components as in the PCI DSS cardholder data environment, connected to it, or out of scope.',
    'Name the engineering evidence that a SOC 2 Type II audit samples, and find a change path that produces no evidence.',
  ],
  pretest: [
    {
      id: '30.7.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A checkout posts card numbers to `shop-api`, which forwards them to the payment provider. A logging middleware writes every request body to CloudWatch Logs. Which systems are in PCI DSS scope?',
      options: [
        {
          id: 'a',
          text: '`shop-api`, the log store, and the systems that can change their security, such as CI and the identity provider.',
          correct: true,
          why: 'Both `shop-api` and the logs transmit or store the card number, so they are in the CDE. Systems connected to them, or able to change them, are in scope too.',
        },
        {
          id: 'b',
          text: 'Only the payment provider, because it processes the payment.',
          correct: false,
          why: 'Any system that stores, processes, or transmits the PAN is in scope. Forwarding is transmitting.',
        },
        {
          id: 'c',
          text: 'Only `shop-api`, because logs are not part of the payment flow.',
          correct: false,
          why: 'A log store that receives request bodies stores the PAN. It joins the CDE, with all its readers.',
        },
        {
          id: 'd',
          text: 'Nothing, because TLS encrypts the card number in transit.',
          correct: false,
          why: 'TLS protects the network hop. The service still sees the plaintext PAN after TLS ends, so it transmits card data.',
        },
      ],
      explanation:
        'Scope follows the data. One logging middleware can put the whole log platform, and everyone who reads it, into the CDE.',
    },
    {
      id: '30.7.p2',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A sales deal needs a SOC 2 Type II report. What does a Type II report show that a Type I report does not?',
      options: [
        {
          id: 'a',
          text: 'That the controls operated over a period, often 6 to 12 months, based on sampled evidence.',
          correct: true,
          why: 'Type II tests operation over time. The auditor samples changes, access reviews, and incidents from the whole period.',
        },
        {
          id: 'b',
          text: 'That the company passed a government certification.',
          correct: false,
          why: 'SOC 2 is an attestation report by an independent auditor. No government issues it.',
        },
        {
          id: 'c',
          text: 'That the system has no vulnerabilities.',
          correct: false,
          why: 'SOC 2 checks controls, such as reviews and access management. It does not prove the absence of defects.',
        },
        {
          id: 'd',
          text: 'That the cloud provider is secure.',
          correct: false,
          why: 'The provider has its own reports, for example in AWS Artifact. Your report covers your controls.',
        },
      ],
      explanation:
        'For Type II, every control must leave evidence for every change in the period. Manual controls with no record become exceptions.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: '`shop-api` is a startup service. A sales deal needs a SOC 2 Type II report, and 30% of users are in the EU.',
    },
    {
      kind: 'p',
      text: 'The agent-built checkout posts card numbers to `shop-api`, which forwards them to the payment provider. The request-logging middleware writes request bodies to CloudWatch Logs.',
    },
    {
      kind: 'p',
      text: 'An assessor counts 14 systems in PCI DSS scope, including the log store, CI, and a bastion host. A US analytics vendor gets every event, with emails. You must cut the scope with design changes, and confirm the legal points with counsel.',
    },
  ],
  segments: [
    {
      id: '30.7.s1',
      heading: 'Scope is a design property',
      blocks: [
        {
          kind: 'p',
          text: '{{term:gdpr|GDPR}} is a law. {{term:pci-dss|PCI DSS}} is an industry standard that card brands enforce through contracts. {{term:soc-2|SOC 2}} is an attestation report by an auditor.',
        },
        {
          kind: 'p',
          text: '{{term:compliance-scope|Scope}} is the set of systems that a rule covers. It drives the audit cost and the engineering limits. The lead finds the triggers early, keeps the evidence automatic, and asks counsel for legal decisions.',
        },
        { kind: 'diagram', diagramId: 'd30-scope-overview', caption: 'Step through the scope of each regime on the same system.' },
      ],
    },
    {
      id: '30.7.s2',
      heading: 'GDPR triggers and levers',
      blocks: [
        {
          kind: 'p',
          text: 'GDPR applies when you process personal data in the context of an establishment in the EU or EEA. It also applies when you offer goods or services to people there, or monitor their behavior there.',
        },
        {
          kind: 'list',
          items: [
            'A lawful basis and a stated purpose for each use.',
            'Minimization, and data-subject rights: access, and erasure within one month (lesson 30.6).',
            'A {{term:data-processing-agreement}} with each {{term:data-processor|processor}}. Your company is the {{term:data-controller|controller}}.',
            'For an {{term:international-transfer}}: an adequacy decision such as the {{term:eu-us-dpf}}, or {{term:standard-contractual-clauses}}.',
            'Breach notice to the supervisory authority within 72 hours.',
          ],
        },
        { kind: 'diagram', diagramId: 'd30-gdpr-flows', caption: 'Each vendor flow needs a DPA, and a transfer mechanism when it leaves the EEA.' },
        {
          kind: 'p',
          text: 'Levers: collect less, pseudonymize (still in scope), anonymize (out of scope, but hard to prove), and choose vendors and Regions with care.',
        },
      ],
    },
    {
      id: '30.7.s3',
      heading: 'SOC 2',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:trust-services-criteria}}: Security is required, and Availability, Confidentiality, Processing Integrity, and Privacy are optional. A {{term:soc2-type-1}} tests the control design at one date. A {{term:soc2-type-2}} tests that the controls operated over a period.',
        },
        {
          kind: 'p',
          text: 'The scope is the system description that the company writes. It usually holds the production accounts, the pipeline that deploys to them, the identity provider, and the people with access.',
        },
        { kind: 'diagram', diagramId: 'd30-soc2-boundary', caption: 'Step through the boundary and a path that breaks it.' },
        {
          kind: 'p',
          text: 'Engineers produce the evidence: access reviews, reviewed changes before deploy, deploy records, alerts and incident records, and restore tests. A change path with no review is a {{term:control-exception}}.',
        },
        {
          kind: 'ask',
          question: 'An agent merges its own pull requests with an admin bypass. Why does this matter for SOC 2?',
          answer:
            'The change-management control says every production change has an approved review. Each bypass merge is a sampled change with no approval, so the auditor reports an exception.',
        },
      ],
    },
    {
      id: '30.7.s4',
      heading: 'PCI DSS v4.0.1',
      blocks: [
        {
          kind: 'p',
          text: 'PCI DSS applies to systems that store, process, or transmit the {{term:primary-account-number}} or {{term:sensitive-authentication-data}}. The {{term:cardholder-data-environment}} is those systems. SAD is never stored after authorization.',
        },
        {
          kind: 'p',
          text: 'A {{term:connected-to-system}} is also in scope: a log store, an identity provider, CI, or a jump host. A {{term:qualified-security-assessor}} checks large merchants. Smaller merchants fill a {{term:self-assessment-questionnaire}}.',
        },
        { kind: 'diagram', diagramId: 'd30-pci-cde', caption: 'Step through two designs. Only design A puts shop-api in the CDE.' },
        {
          kind: 'list',
          items: [
            '{{term:scope-reduction|Scope reduction}}: provider-hosted payment fields, so your servers never receive the PAN. This can qualify for SAQ A when you meet its eligibility rules.',
            'Provider tokens: store the token and the last four digits only.',
            'Network segmentation between the CDE and the rest.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'One log line with a request body puts the log store, and everyone who can read it, in the CDE. Card numbers in logs can also be a reportable incident.',
        },
        {
          kind: 'p',
          text: '{{term:aws-artifact|AWS Artifact}} gives the PCI and SOC 2 reports of AWS. They cover only the AWS part of shared responsibility, not your system.',
        },
      ],
    },
  ],
  worked: {
    title: 'Decrease the three scopes of shop-api',
    problem: [
      {
        kind: 'p',
        text: 'Use the scenario. Produce one change per regime that decreases its scope, and list the evidence that each control produces.',
      },
    ],
    steps: [
      { text: 'List the components and the data each one receives: card numbers, emails, events, deploy rights.', fade: 0 },
      {
        text: 'PCI: `shop-api` receives the PAN, so the CDE holds `shop-api` and the log store. CI, the bastion, and the identity provider are connected-to systems.',
        fade: 1,
      },
      {
        text: 'Change: provider-hosted fields and a token, and stop body logging. `shop-api` leaves the CDE, and the scope drops to the provider integration.',
        fade: 0,
      },
      {
        text: 'GDPR: the US analytics vendor gets emails. Send a pseudonymous ID and fewer fields. Confirm the DPA and the transfer mechanism with counsel.',
        fade: 1,
      },
      {
        text: 'SOC 2: put only the production account, its pipeline, and the identity provider in the system description. Require a reviewed pull request with no admin bypass, also for agents.',
        fade: 2,
      },
      {
        text: 'List the evidence that each control produces with no manual step: merge records with approvals, deploy logs, quarterly access review exports, and restore test reports.',
        fade: 0,
      },
    ],
    result:
      'The PCI scope drops from 14 systems to the provider integration. The analytics flow carries no direct identifiers. Every production change leaves a review record.',
  },
  failureModes: [
    {
      title: 'Card numbers in logs',
      symptom: 'The log platform holds card numbers and joins the CDE.',
      signals:
        'A CloudWatch Logs data protection policy with the `CreditCardNumber` identifier reports findings in the `LogEventsWithFindings` metric. A search for 16-digit Luhn-valid numbers matches 3,400 lines.',
      fix: 'Stop body logging. Mask at ingest. Delete the affected log streams. Treat it as a possible incident with PCI duties.',
    },
    {
      title: 'A SOC 2 control exception',
      symptom: 'The auditor reports exceptions in change management.',
      signals:
        'The sample shows 4 production deploys with no approved pull request: an agent merged with an admin bypass. CloudTrail shows `AuthorizeSecurityGroupIngress` from the console in production by a human user.',
      fix: 'Use branch rulesets with no bypass for bots. Deploy only from the pipeline. Deny console writes in production, except a break-glass role with an alert.',
    },
    {
      title: 'An unplanned transfer',
      symptom: 'Personal data goes to a new US vendor with no contract.',
      signals:
        'Egress logs show a new US vendor, an error tracker or an LLM API, that receives request payloads with emails. The vendor list has no DPA for it.',
      fix: 'Add a vendor review before integration. Minimize the payload. Sign a DPA and choose a transfer mechanism. Update the record of processing.',
    },
  ],
  drill: {
    id: '30.7.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the "Checkout v2" design note with a compliance section, a component list, and the Terraform for the production deploy role. Review them together. Mark the lines with defects.',
    artifact: {
      title: 'docs/checkout-v2.md and infra/prod-deploy-role.tf',
      language: 'text',
      lines: [
        '## docs/checkout-v2.md',
        'Flow: the checkout form posts the card number, expiry, and CVC to POST /v2/checkout on shop-api.',
        'shop-api checks the Luhn digit before forwarding, to save provider fees on typos, then calls the provider API.',
        'shop-api stores the provider token and the last four digits (card_last4) for the order history page.',
        'shop-api stores nothing else about the card.',
        '',
        '### Components',
        '- shop-api (ECS, eu-west-1, prod account 111122223333)',
        '- orders DB (RDS PostgreSQL, eu-west-1)',
        '- errtrack SDK in shop-api: ingest https://o42.ingest.us.errtrack.io, sendDefaultPii: true, attach request body: on',
        '- deploy: GitHub Actions in acme/shop, OIDC to the prod deploy role',
        '',
        '### Compliance',
        '- PCI DSS: SAQ A, because the provider handles the card.',
        '- SOC 2 scope: production account only; all changes go through reviewed PRs in acme/shop.',
        '- GDPR: EU data stays in eu-west-1.',
        '',
        '# infra/prod-deploy-role.tf (account 111122223333)',
        'data "aws_iam_policy_document" "deploy_trust" {',
        '  statement {',
        '    actions = ["sts:AssumeRoleWithWebIdentity"]',
        '    principals {',
        '      type        = "Federated"',
        '      identifiers = [aws_iam_openid_connect_provider.github.arn]',
        '    }',
        '    condition {',
        '      test     = "StringEquals"',
        '      variable = "token.actions.githubusercontent.com:sub"',
        '      values   = ["repo:acme/shop:environment:production"]',
        '    }',
        '  }',
        '  statement {',
        '    actions = ["sts:AssumeRole"]',
        '    principals {',
        '      type        = "AWS"',
        '      identifiers = ["arn:aws:iam::444455556666:role/dev-pipeline"]',
        '    }',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [2, 3, 14],
        title: 'The PAN passes through shop-api, so SAQ A does not apply',
        why: 'The card number and the CVC reach `shop-api` for a Luhn check. The service transmits the PAN, so it, its logs, and its connected systems are in the CDE. The SAQ A claim on line 14 is false.',
        fix: 'Use provider-hosted fields, so the PAN goes straight to the provider. The provider checks the Luhn digit. `shop-api` receives only the token.',
      },
      {
        lines: [15, 36],
        title: 'SOC 2 "production only" is false: the prod deploy role trusts the dev pipeline',
        why: 'The second trust statement lets the `dev-pipeline` role in account 444455556666 assume the production deploy role. Changes from the dev account reach production with no reviewed PR, so the scope and the change control claims fail.',
        fix: 'Remove the `dev-pipeline` statement. Keep only the OIDC trust bound to `environment:production`. If a dev path is needed, put that account and pipeline in the system description with the same controls.',
      },
      {
        lines: [10, 16],
        title: 'GDPR claim "EU data stays in eu-west-1" is false: request bodies go to a US ingest',
        why: 'The error-tracker SDK sends full request bodies, with emails and addresses, to a US endpoint, with `sendDefaultPii: true`. That is an international transfer with no DPA or mechanism in the note. The bodies of `/v2/checkout` also hold card data today.',
        fix: 'Turn off PII and body capture, and scrub events before send. Use the EU region of the vendor, or sign a DPA with a transfer mechanism. Correct the claim in the note.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'Storing the provider token and the last four digits is permitted. The last four digits alone are not the PAN, and the token cannot be used outside the provider.',
      },
    ],
    explanation:
      'The compliance section is a list of claims. Each claim is false when you read the flow, the SDK settings, and the trust policy. A lead checks each claim against the artifact that can prove or break it.',
  },
  retrieval: [
    {
      id: '30.7.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd30-pci-cde',
      prompt: 'Design A is in use: `shop-api` receives the card number. Match each component to its PCI DSS scope.',
      pairs: [
        { id: 'a', left: '`shop-api` that forwards the PAN', right: 'CDE: transmits cardholder data' },
        { id: 'b', left: 'GitHub Actions pipeline that deploys `shop-api`', right: 'Connected-to: can change CDE security' },
        { id: 'c', left: 'Marketing site in a separate account with no network path to the CDE', right: 'Out of scope' },
        { id: 'd', left: 'The payment provider that receives the forwarded PAN', right: 'Provider scope: covered by its own PCI compliance' },
      ],
      explanation:
        'Systems that touch the PAN are in the CDE. Systems that can change their security are connected-to systems. Systems with no path and no data are out of scope.',
    },
    {
      id: '30.7.r2',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Design A is in use. Select every component that is in PCI DSS scope.',
      options: [
        { id: 'a', text: 'The CloudWatch log group that receives request bodies.', correct: true, why: 'It stores the PAN from the bodies, so it is in the CDE.' },
        { id: 'b', text: 'The identity provider used for console and SSH access to `shop-api`.', correct: true, why: 'It controls access to CDE systems, so it can change their security.' },
        { id: 'c', text: 'The bastion host used to reach the `shop-api` subnet.', correct: true, why: 'It connects to the CDE, so it is a connected-to system.' },
        {
          id: 'd',
          text: 'The orders database that stores the token and the last four digits only.',
          correct: true,
          why: 'It holds no cardholder data, but `shop-api` in the CDE connects to it. That makes it a connected-to system. With design B, it can leave the scope.',
        },
        {
          id: 'e',
          text: 'The HR system in another account with no network path to production.',
          correct: false,
          why: 'It has no card data and no connection to the CDE. Segmentation keeps it out.',
        },
        { id: 'f', text: 'The CI runner that builds and deploys `shop-api`.', correct: true, why: 'It changes the code that runs in the CDE, so it is a connected-to system.' },
      ],
      explanation:
        'PCI scope grows from every system that touches the PAN to every system that can change those systems. Removing the PAN from `shop-api` removes most of this list.',
    },
    {
      id: '30.7.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        '`shop-api` receives card numbers today, and the CDE has 14 systems. You have one quarter. Which change do you select to decrease the PCI DSS scope?',
      options: [
        {
          id: 'a',
          text: 'Provider-hosted payment fields and provider tokens, and remove body logging.',
          correct: true,
          why: 'Your servers stop receiving the PAN, so the CDE shrinks to the provider integration. The scope can drop to SAQ A when you meet its rules.',
        },
        {
          id: 'b',
          text: 'Encrypt the card numbers in the logs with KMS.',
          correct: false,
          why: 'Encrypted PAN is still cardholder data, and `shop-api` still transmits it. The scope stays, and you add key management duties.',
        },
        {
          id: 'c',
          text: 'Move `shop-api` and the logs to a separate VPC.',
          correct: false,
          why: 'Segmentation helps, but `shop-api`, its logs, CI, and the identity provider stay in scope because they still touch or control the PAN path.',
        },
        {
          id: 'd',
          text: 'Tokenize the card number in `shop-api` right after it arrives.',
          correct: false,
          why: '`shop-api` still receives and processes the PAN before it tokenizes it. It stays in the CDE.',
        },
      ],
      explanation:
        'The strongest scope lever is to never receive the data. Controls on data that you hold keep you in scope.',
    },
    {
      id: '30.7.r4',
      type: 'choice',
      exercise: 'review',
      proofs: ['b'],
      prompt: 'Review this branch ruleset export for the production repository before the SOC 2 Type II period starts. Which finding is correct?',
      artifact: {
        title: 'github ruleset "main-protection" (export)',
        language: 'json',
        lines: [
          '{',
          '  "name": "main-protection",',
          '  "target": "branch",',
          '  "enforcement": "active",',
          '  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"] } },',
          '  "rules": [',
          '    { "type": "pull_request", "parameters": { "required_approving_review_count": 1, "dismiss_stale_reviews_on_push": true } },',
          '    { "type": "required_status_checks", "parameters": { "required_status_checks": [{ "context": "ci/test" }] } }',
          '  ],',
          '  "bypass_actors": [',
          '    { "actor_type": "Integration", "actor_id": 918273, "bypass_mode": "always" }',
          '  ]',
          '}',
        ],
      },
      options: [
        {
          id: 'a',
          text: 'Line 11 lets the agent app bypass the review rule at any time. Its merges produce no approval record, so each one is a control exception.',
          correct: true,
          why: 'The change control needs an approved review for every change. A bypass for the agent creates changes with no evidence.',
        },
        {
          id: 'b',
          text: 'Line 7 needs two approvals to pass SOC 2.',
          correct: false,
          why: 'SOC 2 does not set a number of approvers. One independent approval with a record meets a typical change control.',
        },
        {
          id: 'c',
          text: 'Line 4 should be "evaluate" during the audit period.',
          correct: false,
          why: '"evaluate" only reports and does not enforce. That removes the control.',
        },
        {
          id: 'd',
          text: 'The ruleset is correct, because the agent is not a person.',
          correct: false,
          why: 'Auditors sample changes, not authors. A change by an agent with no review is still an unreviewed change.',
        },
      ],
      explanation:
        'SOC 2 evidence comes from the systems that enforce the control. Read the bypass list as carefully as the rules.',
    },
    {
      id: '30.7.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b', 'c'],
      prompt: 'A team wants to send EU user emails to a US analytics vendor. Which set of steps fits GDPR?',
      options: [
        {
          id: 'a',
          text: 'Send a pseudonymous ID instead of the email if possible, sign a DPA, and use a transfer mechanism: DPF certification of the vendor or SCCs. Confirm with counsel.',
          correct: true,
          why: 'Minimization reduces the risk, the DPA covers the processor duties, and the mechanism makes the transfer lawful. Pseudonymous data is still in scope.',
        },
        {
          id: 'b',
          text: 'Hash the emails with SHA-256, so GDPR no longer applies.',
          correct: false,
          why: 'A plain hash of an email is reversible with a list of known emails. It is still personal data.',
        },
        {
          id: 'c',
          text: 'Nothing, because the vendor encrypts data at rest.',
          correct: false,
          why: 'Encryption at rest does not replace a DPA or a transfer mechanism.',
        },
        {
          id: 'd',
          text: 'Ask the vendor to store the data in eu-west-1, and skip the DPA.',
          correct: false,
          why: 'Location helps with transfers, but a processor always needs a DPA under Article 28.',
        },
      ],
      explanation: 'Each vendor that receives personal data needs a DPA. Each flow out of the EEA needs a transfer mechanism. Collect less first.',
    },
  ],
  checklist: [
    'Does any service, log, queue, or trace receive a full card number?',
    'Does each vendor that receives personal data have a DPA and a transfer mechanism?',
    'Does the design state which accounts and pipelines are in the SOC 2 system description?',
    'Can any change reach production without a review and a record, including changes by agents?',
    'Does the design name the evidence each control produces, and is it automatic?',
  ],
  glossary: [
    'compliance-scope',
    'gdpr',
    'data-controller',
    'data-processor',
    'data-processing-agreement',
    'international-transfer',
    'standard-contractual-clauses',
    'eu-us-dpf',
    'soc-2',
    'trust-services-criteria',
    'soc2-type-1',
    'soc2-type-2',
    'control-exception',
    'pci-dss',
    'primary-account-number',
    'sensitive-authentication-data',
    'cardholder-data-environment',
    'connected-to-system',
    'self-assessment-questionnaire',
    'qualified-security-assessor',
    'scope-reduction',
    'aws-artifact',
  ],
};
