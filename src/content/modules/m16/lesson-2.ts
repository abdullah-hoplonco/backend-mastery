import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'shared-responsibility-model',
    term: 'Shared responsibility model',
    definition:
      'The split of security and operations tasks between the cloud provider and the customer. The provider secures the cloud itself. The customer secures what it puts in the cloud. The line moves with the service type.',
    aws: 'AWS Shared Responsibility Model',
    gcp: 'Shared responsibility and shared fate',
    azure: 'Shared responsibility in the cloud',
  },
  {
    id: 'infrastructure-service',
    term: 'Infrastructure service',
    definition:
      'A service that gives the customer virtual machines, disks, and networks. The customer patches the guest OS, the runtime, and everything it installs.',
    aws: 'Amazon EC2',
    gcp: 'Compute Engine',
    azure: 'Azure Virtual Machines',
  },
  {
    id: 'managed-platform-service',
    term: 'Managed platform service',
    definition:
      'A service where the provider runs and patches the OS and the server software, such as a database engine. The customer still selects the version, the maintenance window, and all access and data settings.',
    aws: 'Amazon RDS, Amazon ElastiCache',
    gcp: 'Cloud SQL, Memorystore',
    azure: 'Azure Database for PostgreSQL, Azure Cache for Redis',
  },
  {
    id: 'abstracted-service',
    term: 'Abstracted service',
    definition:
      'A service with no server for the customer to see, such as object storage or a function service. The provider patches the OS and the managed runtime. The customer owns code, dependencies, permissions, and data settings.',
    aws: 'AWS Lambda, Amazon S3, Amazon DynamoDB',
    gcp: 'Cloud Run functions, Cloud Storage, Firestore',
    azure: 'Azure Functions, Blob Storage, Cosmos DB',
  },
  {
    id: 'maintenance-window',
    term: 'Maintenance window',
    definition:
      'A weekly time slot, selected by the customer, when a managed service applies patches and minor version upgrades. The change can cause a short restart or a failover.',
    aws: 'RDS preferred maintenance window',
    gcp: 'Cloud SQL maintenance window',
    azure: 'Scheduled maintenance window',
  },
  {
    id: 'runtime-deprecation',
    term: 'Runtime deprecation',
    definition:
      'The date after which the provider stops security patches for a managed language runtime. Later, the provider blocks new functions on it, and then updates. The customer must move to a newer runtime.',
    aws: 'Lambda runtime deprecation policy',
    gcp: 'Cloud Run functions runtime support schedule',
    azure: 'Azure Functions language support policy',
  },
  {
    id: 'extended-support',
    term: 'Extended Support',
    definition:
      'A paid service that keeps security fixes for a database major version after its standard support ends. AWS enrolls the instance automatically and charges per vCPU-hour unless the customer upgrades.',
    aws: 'Amazon RDS Extended Support',
    gcp: 'Cloud SQL extended support',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd16-2-responsibility-stack',
    title: 'Who owns each layer, for three service types',
    cols: 3,
    rows: 6,
    groups: [
      { id: 'gec2', label: 'EC2 (infrastructure)', col: 0, row: 0, w: 1, h: 6 },
      { id: 'grds', label: 'RDS (managed)', col: 1, row: 0, w: 1, h: 6 },
      { id: 'glam', label: 'Lambda zip (abstracted)', col: 2, row: 0, w: 1, h: 6 },
    ],
    nodes: [
      { id: 'e1', kind: 'service', label: 'Data and IAM', sub: 'customer', col: 0, row: 0 },
      { id: 'e2', kind: 'service', label: 'Code and deps', sub: 'customer', col: 0, row: 1 },
      { id: 'e3', kind: 'service', label: 'Runtime, DB', sub: 'customer', col: 0, row: 2 },
      { id: 'e4', kind: 'service', label: 'Guest OS', sub: 'customer', col: 0, row: 3 },
      { id: 'e5', kind: 'external', label: 'Hypervisor, HW', sub: 'provider', col: 0, row: 4 },
      { id: 'e6', kind: 'external', label: 'Facility', sub: 'provider', col: 0, row: 5 },
      { id: 'r1', kind: 'service', label: 'Data and IAM', sub: 'customer', col: 1, row: 0 },
      { id: 'r2', kind: 'service', label: 'Schema, network', sub: 'customer', col: 1, row: 1 },
      { id: 'r3', kind: 'process', label: 'DB engine', sub: 'shared', col: 1, row: 2 },
      { id: 'r4', kind: 'external', label: 'Guest OS', sub: 'provider', col: 1, row: 3 },
      { id: 'r5', kind: 'external', label: 'Hypervisor, HW', sub: 'provider', col: 1, row: 4 },
      { id: 'r6', kind: 'external', label: 'Facility', sub: 'provider', col: 1, row: 5 },
      { id: 'l1', kind: 'service', label: 'Data and IAM', sub: 'customer', col: 2, row: 0 },
      { id: 'l2', kind: 'service', label: 'Code and deps', sub: 'customer', col: 2, row: 1 },
      { id: 'l3', kind: 'process', label: 'Runtime', sub: 'shared', col: 2, row: 2 },
      { id: 'l4', kind: 'external', label: 'Guest OS', sub: 'provider', col: 2, row: 3 },
      { id: 'l5', kind: 'external', label: 'Hypervisor, HW', sub: 'provider', col: 2, row: 4 },
      { id: 'l6', kind: 'external', label: 'Facility', sub: 'provider', col: 2, row: 5 },
    ],
    edges: [],
    steps: [
      {
        caption: 'EC2: the provider owns only the hypervisor, the hardware, and the building. The customer patches the guest OS and everything above it.',
        active: ['gec2', 'e1', 'e2', 'e3', 'e4'],
      },
      {
        caption: 'RDS: the provider patches the OS and applies engine patches. The customer selects the major version and the window, so the engine layer is shared.',
        active: ['grds', 'r1', 'r2', 'r3'],
      },
      {
        caption: 'Lambda with a zip package: the provider patches the OS and the managed runtime. The customer must move off a runtime before its deprecation.',
        active: ['glam', 'l1', 'l2', 'l3'],
      },
      {
        caption: 'In all three columns, the top layer is the customer: data settings, identities, and access policies.',
        active: ['e1', 'r1', 'l1'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '16.2',
  title: 'Shared responsibility',
  minutes: 18,
  objectives: [
    'Classify ten security tasks as provider or customer tasks for three service types.',
    'Find a design claim that gives the provider a task that the customer owns.',
    'State the customer settings that a managed service still needs: access, network exposure, encryption, backup retention, and version.',
  ],
  pretest: [
    {
      id: '16.2.p1',
      type: 'choice',
      exercise: 'recall',
      prompt: 'A team creates an RDS for PostgreSQL instance. Who decides if the data is encrypted at rest?',
      options: [
        {
          id: 'a',
          text: 'The customer, at create time.',
          correct: true,
          why: 'RDS encryption at rest is a create-time setting. An unencrypted instance cannot be encrypted in place.',
        },
        {
          id: 'b',
          text: 'AWS, because RDS is a managed service.',
          correct: false,
          why: 'Managed means AWS runs the OS and the engine. Data settings, such as encryption, stay with the customer.',
        },
        {
          id: 'c',
          text: 'The customer, at any time with one setting change.',
          correct: false,
          why: 'This is the belief that causes the scenario in this lesson. The change needs a snapshot, an encrypted copy, a restore, and a cutover.',
        },
      ],
      explanation: 'A managed service moves the operations work to the provider. It does not move the data and access decisions.',
    },
    {
      id: '16.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Lambda function is deployed as a container image built from a base image. A new OpenSSL vulnerability is published. When does the function get the patched library?',
      options: [
        {
          id: 'a',
          text: 'When the team rebuilds the image from a patched base image and deploys it.',
          correct: true,
          why: 'For a container image, the libraries are part of the customer artifact. AWS updates its base images, but a function changes only when the customer rebuilds and redeploys.',
        },
        {
          id: 'b',
          text: 'Automatically, because Lambda is serverless.',
          correct: false,
          why: 'This is true for the managed runtime of a zip-packaged function. It is false for a container image, which the customer owns.',
        },
        {
          id: 'c',
          text: 'At the next cold start.',
          correct: false,
          why: 'A cold start loads the same image digest. It does not pull a new base image.',
        },
      ],
      explanation: 'The package format moves the line. Zip with a managed runtime: provider patches. Container image: customer rebuilds.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent writes in a design note: "RDS is fully managed, so AWS handles security, encryption, and backups". The team created the orders database with encryption at rest off. Six months later, an audit requires encryption.',
    },
    {
      kind: 'p',
      text: 'The team cannot turn encryption on in place. The fix needs a snapshot, an encrypted copy of the snapshot, a restore to a new instance, and a cutover. The plan has a 20-minute write freeze on the order service.',
    },
  ],
  segments: [
    {
      id: '16.2.s1',
      heading: 'The line between provider and customer',
      blocks: [
        {
          kind: 'p',
          text: 'In the {{term:shared-responsibility-model|shared responsibility model}}, the provider secures the cloud itself. This means buildings, hardware, the hypervisor, and the managed software that it runs. The customer secures what it puts in the cloud: data, identities, access policies, network exposure, and its code.',
        },
        {
          kind: 'p',
          text: 'The line moves with the service type. The more the provider runs, the fewer layers the customer patches. The top layer never moves: the customer always owns data settings and access.',
        },
        { kind: 'diagram', diagramId: 'd16-2-responsibility-stack', caption: 'Dashed boxes are provider layers. Thin boxes are shared layers.' },
      ],
    },
    {
      id: '16.2.s2',
      heading: 'Three service types',
      blocks: [
        {
          kind: 'list',
          items: [
            '{{term:infrastructure-service|Infrastructure service}} (EC2): the customer patches the guest OS, the language runtime, and any database it installs.',
            '{{term:managed-platform-service|Managed platform service}} (RDS): the provider patches the OS and applies engine minor versions in the {{term:maintenance-window|maintenance window}}. The customer selects the major version and the window.',
            '{{term:abstracted-service|Abstracted service}} (Lambda with a zip package, S3, DynamoDB): the provider patches the OS and the managed runtime. The customer owns code, dependencies, permissions, and data settings.',
          ],
        },
        {
          kind: 'table',
          head: ['Task', 'EC2', 'RDS', 'Lambda (zip)'],
          rows: [
            ['1 Physical security', 'Provider', 'Provider', 'Provider'],
            ['2 Hypervisor', 'Provider', 'Provider', 'Provider'],
            ['3 Guest OS patch', 'Customer', 'Provider', 'Provider'],
            ['4 Database engine patch', 'Customer (self-installed)', 'Shared: provider applies, customer sets window and major version', 'Not applicable'],
            ['5 Runtime patch', 'Customer', 'Not applicable', 'Shared: provider patches, customer upgrades before deprecation'],
            ['6 Code and dependencies', 'Customer', 'Customer (schema, extensions)', 'Customer'],
            ['7 IAM permissions', 'Customer', 'Customer', 'Customer'],
            ['8 Network exposure', 'Customer', 'Customer', 'Customer'],
            ['9 Encryption setting', 'Customer', 'Customer (at create)', 'Customer'],
            ['10 Backup retention', 'Customer', 'Customer', 'Customer (data stores it writes to)'],
          ],
        },
        {
          kind: 'ask',
          question: 'Rows 7 to 10 say "Customer" in every column. Why does the service type not change them?',
          answer:
            'These rows are decisions about your data and your users, not operations work. The provider cannot know who may read your data, which network may reach it, or how long you must keep backups. Only the customer has that information.',
        },
      ],
    },
    {
      id: '16.2.s3',
      heading: 'Shared tasks and the edge cases',
      blocks: [
        {
          kind: 'table',
          head: ['Case', 'What the customer must do', 'What happens if nobody does it'],
          rows: [
            ['Lambda function from a container image', 'Rebuild from a patched base image and redeploy', 'Old libraries stay in production with known vulnerabilities'],
            ['Deprecated Lambda runtime, for example `nodejs18.x`', 'Move to a supported runtime, for example `nodejs22.x`', 'No more security patches; later AWS blocks create, then update'],
            ['RDS major version past standard support', 'Upgrade the major version', 'Automatic enrollment in paid Extended Support'],
            ['RDS minor version', 'Keep auto minor version upgrade on, or plan the upgrades', 'Known engine bugs stay until a forced upgrade'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:runtime-deprecation|runtime deprecation}} follows the {{term:runtime-end-of-life|end of life}} of the language version. It does not stop running functions. It stops the patches. {{term:extended-support|Extended Support}} keeps an old database version patched, but it adds a bill line per vCPU-hour that grows with the instance size.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A shared task with no named owner becomes nobody’s task. The first signal is often a security finding or a new bill line, months after the deadline.',
        },
      ],
    },
    {
      id: '16.2.s4',
      heading: 'Defaults that the customer can still change',
      blocks: [
        {
          kind: 'p',
          text: 'Providers now set safer defaults. The customer can still change most of them, so a review checks the setting, not the default.',
        },
        {
          kind: 'table',
          head: ['Setting', 'Default', 'Who can change it', 'Review check'],
          rows: [
            ['S3 object encryption', 'SSE-S3 on every new object', 'Customer selects the key type (SSE-S3 or SSE-KMS); it cannot turn encryption off', 'Is a KMS key needed to control who can decrypt?'],
            ['S3 Block Public Access', 'On for new buckets', 'Customer can turn it off', 'Is it off on any bucket, and why?'],
            ['RDS encryption at rest', 'Selected at create time', 'Only at create time', 'Is it on for every instance?'],
            ['RDS public accessibility', 'Set at create', 'Customer can change it', 'Is any database publicly accessible?'],
            ['Network rules on a managed endpoint', 'Set by the customer', 'Customer', 'Is port 5432 or 6379 open to `0.0.0.0/0`?'],
          ],
        },
        {
          kind: 'ask',
          question: 'A managed database has a public endpoint, and its network rule allows port 5432 from any address. Is it protected because AWS manages it?',
          answer:
            'No. AWS patches the engine, but the exposure is a customer setting. Anyone on the internet can try passwords against it. The fix is no public access, a network rule that allows only the application, and a strong credential.',
        },
      ],
    },
  ],
  worked: {
    title: 'Build the ownership table for an orders service',
    problem: [
      {
        kind: 'p',
        text: 'The orders service uses EC2 for the API, RDS for PostgreSQL for the data, and a Lambda function from a container image for PDF rendering. Build the ownership table that the design note needs.',
      },
    ],
    steps: [
      {
        text: 'List the ten tasks: physical security, hypervisor, guest OS, engine patch, runtime patch, code, IAM permissions, network exposure, encryption, and backup retention.',
        fade: 0,
      },
      {
        text: 'Mark the provider tasks. All three services: physical security and hypervisor. RDS and Lambda: guest OS patch. RDS: engine minor patches in the window.',
        fade: 0,
      },
      {
        text: 'Mark the customer tasks. EC2: guest OS, runtime, and code. Lambda image: every library in the image. All three: IAM, network exposure, encryption, and backup retention.',
        fade: 1,
      },
      {
        text: 'Mark the shared tasks and the customer part. RDS: the window and the major version. Lambda image: an {{term:image-rebuild-cadence|image rebuild cadence}}, because the image does not get patches by itself.',
        fade: 1,
      },
      {
        text: 'Add an owner team and a check for each customer task. For example: platform team, Patch Manager baseline, weekly; data team, major upgrade before end of standard support.',
        fade: 2,
      },
    ],
    result:
      'The table has no task with the owner "AWS" for the container image libraries or the encryption setting. Every customer task has a team and a check.',
  },
  failureModes: [
    {
      title: 'Unpatched guest OS',
      symptom: 'Vulnerability scans show old, known findings on the API instances.',
      signals:
        'Scanner findings older than 90 days on EC2 instances. The AMI creation date is two years old. No patch baseline is attached to the instances.',
      fix: 'Build AMIs in a pipeline on a schedule, or use a patch service such as Systems Manager Patch Manager. Give the task a named owner team.',
    },
    {
      title: 'Managed database exposed',
      symptom: 'The database log fills with failed logins from unknown addresses.',
      signals:
        'RDS PostgreSQL log: `2026-11-30 03:12:44 UTC:203.0.113.45(51234):postgres@postgres:[31877]:FATAL:  password authentication failed for user "postgres"`, many times per minute from public addresses.',
      fix: 'Set the instance to not publicly accessible. Remove the open network rule. Rotate the credential with {{term:dual-credential-rotation|dual-credential rotation}} (14.7).',
    },
    {
      title: 'Version support ends with no owner',
      symptom: 'A cost line appears, or functions run on a runtime with no patches.',
      signals:
        'A new bill line for RDS Extended Support. A Health Dashboard notice that `nodejs18.x` is deprecated for 12 functions.',
      fix: 'Name an owner, and keep a calendar of major version and runtime support end dates. Plan each upgrade before its deadline.',
    },
  ],
  drill: {
    id: '16.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the security ownership section of a design note. Mark each line that gives a task to the wrong owner or plans a wrong action.',
    artifact: {
      title: 'docs/orders-design.md, section 7 (agent output)',
      language: 'markdown',
      lines: [
        '## 7. Security ownership',
        'Services: orders-api (EC2, Amazon Linux 2023), orders-db (RDS for PostgreSQL 16),',
        'pdf-render (Lambda, container image in ECR), email-worker (Lambda, nodejs22.x, zip).',
        '',
        '| Task | Owner | Note |',
        '|---|---|---|',
        '| Physical security, hypervisor | AWS | All services |',
        '| Guest OS patches, orders-api | Platform team | Patch Manager baseline, weekly window |',
        '| PostgreSQL minor version patches | AWS | Auto minor version upgrade on, window Sun 03:00 UTC |',
        '| PostgreSQL major version upgrade | Data team | Plan 16 -> 17 before end of standard support |',
        '| OS and runtime patches, email-worker | AWS | Managed runtime nodejs22.x |',
        '| OS and library patches, pdf-render | AWS | Lambda patches the image |',
        '| Encryption at rest, orders-db | Data team | Off for now; turn it on later if audit asks |',
        '| IAM roles and policies | Platform team | Least privilege review per release |',
        '| Network exposure, orders-db | Platform team | Not publicly accessible; port 5432 from orders-api only |',
        '| Backup retention, orders-db | Data team | Automated backups 7 days, point-in-time recovery on |',
      ],
    },
    defects: [
      {
        lines: [12],
        title: 'The container image is a customer task',
        why: 'A Lambda function from a container image runs the libraries inside the image. AWS does not patch them in a deployed function. Without a rebuild schedule, known vulnerabilities stay in production.',
        fix: 'Owner: the team of pdf-render. Rebuild from the latest base image on a schedule and after each critical advisory, then redeploy.',
      },
      {
        lines: [13],
        title: 'Encryption at rest cannot be turned on later',
        why: 'RDS encryption is a create-time choice. "Later" means a snapshot, an encrypted copy, a restore, and a cutover with a write freeze.',
        fix: 'Create orders-db with encryption at rest on, with a KMS key that the data team controls.',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: 'For a zip package with a managed runtime, AWS patches the OS and the runtime. This line is correct. The team must still move off `nodejs22.x` before its deprecation.',
      },
      {
        lines: [9],
        why: 'With auto minor version upgrade on, RDS applies minor versions in the selected window. AWS does the work, and the customer chose the setting and the window.',
      },
    ],
    explanation:
      'The two defects come from one belief: "managed means the provider does it". A container image is customer code, and encryption at rest is a create-time customer setting. The other rows name the correct owner and a check.',
  },
  retrieval: [
    {
      id: '16.2.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['b'],
      diagramId: 'd16-2-responsibility-stack',
      prompt: 'Look at the RDS column. Match each layer to the correct ownership statement.',
      pairs: [
        { id: 'a', left: 'Guest OS', right: 'The provider patches it; the customer cannot log in to it' },
        { id: 'b', left: 'DB engine', right: 'The provider applies patches; the customer selects the major version and the window' },
        { id: 'c', left: 'Schema, network', right: 'The customer designs the tables and sets who can reach the endpoint' },
        { id: 'd', left: 'Data and IAM', right: 'The customer sets encryption, backup retention, and access' },
        { id: 'e', left: 'Facility', right: 'The provider controls the buildings and physical access' },
      ],
      explanation:
        'A managed platform moves the OS and engine operations to the provider. Everything that is a decision about data, access, and exposure stays with the customer.',
    },
    {
      id: '16.2.r2',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      multiple: true,
      prompt: 'A team stores orders in DynamoDB. Which tasks are still customer tasks? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'IAM policies that control which roles can read the table.',
          correct: true,
          why: 'Access is always a customer task, for every service type.',
        },
        {
          id: 'b',
          text: 'Point-in-time recovery and backup settings.',
          correct: true,
          why: 'Point-in-time recovery is off by default on a new table. The customer must turn it on.',
        },
        {
          id: 'c',
          text: 'The choice of encryption key type (AWS owned key or a customer managed KMS key).',
          correct: true,
          why: 'DynamoDB always encrypts at rest, but the customer selects the key type, which decides who can control decryption.',
        },
        {
          id: 'd',
          text: 'OS patches on the storage nodes.',
          correct: false,
          why: 'DynamoDB is an abstracted service. The customer has no servers to patch.',
        },
        {
          id: 'e',
          text: 'Replication of data across zones in the region.',
          correct: false,
          why: 'DynamoDB replicates every table across zones in the region with no customer setting.',
        },
      ],
      explanation: 'With an abstracted service, the customer owns access, data protection settings, and the choice of keys.',
    },
    {
      id: '16.2.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['c', 'e'],
      prompt: 'An RDS for PostgreSQL instance has encryption at rest off. Put the steps to move to an encrypted instance in order.',
      items: [
        { id: 'a', text: 'Take a manual snapshot of the unencrypted instance.' },
        { id: 'b', text: 'Copy the snapshot with encryption on and a KMS key.' },
        { id: 'c', text: 'Restore a new instance from the encrypted snapshot.' },
        { id: 'd', text: 'Stop writes, and apply the changes made since the snapshot.' },
        { id: 'e', text: 'Switch the application to the new endpoint, and then allow writes.' },
      ],
      explanation:
        'Encryption cannot be added in place, so the data moves to a new instance. Writes after the snapshot must be stopped or replicated, which is the cause of the write freeze.',
    },
    {
      id: '16.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'd'],
      prompt:
        'An RDS for PostgreSQL 12 instance reaches the end of standard support. Nobody upgrades it. What happens?',
      options: [
        {
          id: 'a',
          text: 'RDS enrolls it in Extended Support. It keeps running, and a new charge per vCPU-hour appears on the bill.',
          correct: true,
          why: 'Enrollment is automatic. The instance gets security fixes, and the cost grows with the instance size.',
        },
        {
          id: 'b',
          text: 'RDS stops the instance on the end date.',
          correct: false,
          why: 'RDS does not stop the instance. The risk is cost and, at the end of Extended Support, a forced upgrade.',
        },
        {
          id: 'c',
          text: 'RDS upgrades it to the next major version in the next maintenance window.',
          correct: false,
          why: 'A major upgrade can break the application, so RDS does not do it at the end of standard support. It does it only at the end of Extended Support.',
        },
      ],
      explanation:
        'The cost of an old major version is a signal. Plan the major upgrade before the standard support end date, with an owner.',
    },
    {
      id: '16.2.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      prompt:
        'An agent writes: "S3 is secure by default, so the export bucket needs no review." The bucket stores customer exports. Which review finding is correct?',
      options: [
        {
          id: 'a',
          text: 'Check that Block Public Access is still on and that the bucket policy grants no public read, because the customer can turn the defaults off.',
          correct: true,
          why: 'New buckets block public access by default, but any admin can turn it off. The review checks the current setting.',
        },
        {
          id: 'b',
          text: 'Turn on encryption, because S3 does not encrypt new objects by default.',
          correct: false,
          why: 'S3 encrypts every new object with SSE-S3 by default. The real question is the key type, not encryption on or off.',
        },
        {
          id: 'c',
          text: 'No finding: AWS owns bucket security for S3.',
          correct: false,
          why: 'Bucket access and exposure are customer tasks in every service type.',
        },
      ],
      explanation: 'A safe default is a starting point. The review checks the setting that is in place now.',
    },
  ],
  checklist: [
    'Every customer task in the design has a named owner team and a check.',
    'Encryption at rest is on at create time for every data store, with the key type stated.',
    'No managed endpoint is public, or the design says why and limits the network rule.',
    'A container-image function has a rebuild schedule from a patched base image.',
    'The plan names the next runtime and database major version end of support, with an owner.',
  ],
  glossary: [
    'shared-responsibility-model',
    'infrastructure-service',
    'managed-platform-service',
    'abstracted-service',
    'maintenance-window',
    'runtime-deprecation',
    'extended-support',
  ],
};
