import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'file-storage',
    term: 'File storage',
    definition:
      'A shared POSIX filesystem that many hosts mount over the network, usually with NFS. It gives directories, in-place writes, and file locks, but each operation costs a network round trip.',
    aws: 'Amazon EFS, Amazon FSx',
    gcp: 'Filestore',
    azure: 'Azure Files, Azure NetApp Files',
  },
  {
    id: 'object-storage',
    term: 'Object storage',
    definition:
      'A store that keeps whole objects by key through an HTTPS API. A write replaces the whole object. There is no in-place update, no directory, and no file lock.',
    aws: 'Amazon S3',
    gcp: 'Cloud Storage',
    azure: 'Azure Blob Storage',
  },
  {
    id: 'instance-store',
    term: 'Instance store',
    definition:
      'A disk that is physically attached to the host of a virtual machine, often fast NVMe. Its data survives a reboot, but a stop, a hibernate, or a terminate deletes it.',
    aws: 'EC2 instance store',
    gcp: 'Local SSD',
    azure: 'Temporary disk, local NVMe',
  },
  {
    id: 'ebs-volume',
    term: 'EBS volume',
    definition:
      'A network block device that one EC2 instance attaches in one availability zone. It survives an instance stop, but it is a zonal resource and needs snapshots for a second copy.',
    aws: 'Amazon EBS (gp3, gp2, io2)',
    gcp: 'Persistent Disk, Hyperdisk',
    azure: 'Managed Disks',
  },
  {
    id: 'efs-mount-target',
    term: 'EFS mount target',
    definition:
      'The network interface of an EFS file system in one subnet of one zone. Instances mount the file system through the mount target in their own zone.',
    aws: 'EFS mount target',
  },
  {
    id: 'ebs-multi-attach',
    term: 'EBS Multi-Attach',
    definition:
      'An io1 or io2 option that attaches one volume to up to 16 instances in the same zone. Each host must use a cluster-aware filesystem, or the hosts corrupt the data.',
    aws: 'EBS Multi-Attach',
  },
  {
    id: 'object-key',
    term: 'Object key',
    definition:
      'The full name of an object in a bucket, for example `uploads/2026/11/30/a1b2.jpg`. The slashes are part of the name. There are no real directories.',
  },
  {
    id: 's3-prefix',
    term: 'S3 prefix',
    definition:
      'The first part of an object key. S3 scales request capacity per prefix: at least 3,500 writes and 5,500 reads per second for each prefix.',
    aws: 'S3 prefix',
  },
  {
    id: 'strong-read-after-write',
    term: 'Strong read-after-write consistency',
    definition:
      'After a successful write, every later read and list returns the new data. S3, Cloud Storage, and Azure Blob Storage give this for single objects.',
  },
  {
    id: 'annual-failure-rate',
    term: 'Annual failure rate (AFR)',
    definition:
      'The share of volumes that fail in one year. EBS gp3 has an AFR of 0.1–0.2%, so in a fleet of 1,000 volumes about one or two fail each year.',
  },
  {
    id: 's3-slow-down',
    term: '`503 Slow Down`',
    definition:
      'The S3 response when the request rate on a prefix is above its current capacity. S3 adds capacity over minutes. The client must retry with backoff and jitter.',
    aws: 'S3 `503 Slow Down`',
    gcp: 'Cloud Storage `429` or `503`',
    azure: 'Blob Storage `503 Server Busy`',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd21-1-storage-models',
    title: 'Block, file, and object storage in one Region',
    cols: 4,
    rows: 3,
    groups: [
      { id: 'aza', label: 'AZ a', col: 0, row: 0, w: 2, h: 2 },
      { id: 'azb', label: 'AZ b', col: 2, row: 0, w: 2, h: 2 },
      { id: 'reg', label: 'Region us-east-1', col: 0, row: 0, w: 4, h: 3 },
    ],
    nodes: [
      { id: 'i1', kind: 'service', label: 'EC2 web-1', sub: 'AZ a', col: 0, row: 0 },
      { id: 'ebs', kind: 'datastore', label: 'EBS volume', sub: 'gp3, AZ a only', col: 0, row: 1 },
      { id: 'mta', kind: 'process', label: 'mount target', sub: 'AZ a', col: 1, row: 1 },
      { id: 'i2', kind: 'service', label: 'EC2 web-2', sub: 'AZ b', col: 2, row: 0 },
      { id: 'mtb', kind: 'process', label: 'mount target', sub: 'AZ b', col: 2, row: 1 },
      { id: 'efs', kind: 'datastore', label: 'EFS file system', sub: 'multi-AZ copies', col: 1, row: 2 },
      { id: 's3', kind: 'datastore', label: 'S3 bucket', sub: 'regional', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'i1', to: 'ebs', kind: 'sync', label: 'block I/O' },
      { id: 'e2', from: 'i1', to: 'mta', kind: 'sync', label: 'NFS' },
      { id: 'e3', from: 'i2', to: 'mtb', kind: 'sync', label: 'NFS' },
      { id: 'e4', from: 'mta', to: 'efs', kind: 'link' },
      { id: 'e5', from: 'mtb', to: 'efs', kind: 'link' },
      { id: 'e6', from: 'i2', to: 's3', kind: 'sync', label: 'HTTPS PUT/GET' },
    ],
    steps: [
      {
        caption: 'Block: web-1 reads and writes raw blocks on its own EBS volume. Only this one instance, in this one zone, can use the volume.',
        active: ['i1', 'ebs', 'e1', 'aza'],
        packet: 'e1',
      },
      {
        caption: 'File: web-1 and web-2 mount the same EFS file system through the mount target in their own zone. Both see the same files.',
        active: ['i1', 'i2', 'mta', 'mtb', 'efs', 'e2', 'e3', 'e4', 'e5'],
        packet: 'e3',
      },
      {
        caption: 'Object: web-2 sends whole objects to S3 by key over HTTPS. Any host with permission can read them from any zone.',
        active: ['i2', 's3', 'e6', 'reg'],
        packet: 'e6',
      },
      {
        caption: 'AZ a fails. Web-1 and its EBS volume cannot be used until the zone recovers. EFS and S3 keep copies in other zones, so web-2 still reads the files and objects.',
        active: ['i2', 'mtb', 'efs', 's3', 'e3', 'e6'],
        failed: ['i1', 'ebs', 'mta'],
      },
    ],
  },
  {
    id: 'd21-1-asg-uploads',
    title: 'Uploads on the volume of each instance',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'alb', kind: 'balancer', label: 'ALB', sub: 'round robin', col: 1, row: 0 },
      { id: 'w1', kind: 'service', label: 'web-1', col: 0, row: 1 },
      { id: 'w2', kind: 'service', label: 'web-2', col: 1, row: 1 },
      { id: 'w3', kind: 'service', label: 'web-3', col: 2, row: 1 },
      { id: 'v1', kind: 'datastore', label: 'EBS web-1', sub: '/var/uploads', col: 0, row: 2 },
      { id: 'v2', kind: 'datastore', label: 'EBS web-2', sub: '/var/uploads', col: 1, row: 2 },
      { id: 'v3', kind: 'datastore', label: 'EBS web-3', sub: '/var/uploads', col: 2, row: 2 },
    ],
    edges: [
      { id: 'a1', from: 'alb', to: 'w1', kind: 'sync', label: 'POST image' },
      { id: 'a2', from: 'alb', to: 'w2', kind: 'sync', label: 'GET image' },
      { id: 'a3', from: 'alb', to: 'w3', kind: 'sync' },
      { id: 'l1', from: 'w1', to: 'v1', kind: 'link' },
      { id: 'l2', from: 'w2', to: 'v2', kind: 'link' },
      { id: 'l3', from: 'w3', to: 'v3', kind: 'link' },
    ],
    steps: [
      {
        caption: 'The ALB sends the upload to web-1. The file goes to the volume of web-1 only.',
        active: ['alb', 'w1', 'v1', 'a1', 'l1'],
        packet: 'a1',
      },
      {
        caption: 'The next read of the same image goes to web-2. Its volume does not have the file, so it returns `404`. About 2 of 3 reads fail.',
        active: ['alb', 'w2', 'v2', 'a2'],
        packet: 'a2',
        failed: ['a2'],
      },
      {
        caption: 'A scale-in event terminates web-3. Its volume has `DeleteOnTermination` set to true, so EC2 deletes the volume and the images on it.',
        active: ['w3', 'v3'],
        failed: ['w3', 'v3'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '21.1',
  title: 'Block, file, and object storage',
  minutes: 20,
  objectives: [
    'Select a storage type for four workloads.',
    'Predict what happens to the data on each storage type when an instance stops, an instance is replaced, or a zone fails.',
    'Estimate the monthly cost of 1 TB on EBS gp3, EFS Standard, and S3 Standard, and name the access charges that change the total.',
  ],
  pretest: [
    {
      id: '21.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A worker writes its job results to an NVMe instance store volume. An engineer stops the instance for a resize and starts it again. What happens to the results?',
      options: [
        {
          id: 'a',
          text: 'They are gone. A stop releases the host, and the instance store data goes with it.',
          correct: true,
          why: 'Instance store disks belong to the physical host. After a stop, the instance starts on a different host with empty disks. Only a reboot keeps the data.',
        },
        {
          id: 'b',
          text: 'They are still there, because the instance keeps its ID.',
          correct: false,
          why: 'The instance ID stays, but the host changes. The instance ID does not carry the local disks.',
        },
        {
          id: 'c',
          text: 'They are still there, because AWS takes an automatic snapshot before the stop.',
          correct: false,
          why: 'No service takes snapshots of instance store. Snapshots exist only for EBS volumes, and only when you schedule them.',
        },
        {
          id: 'd',
          text: 'They are in a read-only state until the instance comes back.',
          correct: false,
          why: 'There is no read-only state for instance store. The data is deleted, not frozen.',
        },
      ],
      explanation:
        'Instance store is the fastest disk you can get, but its data lives only as long as the instance stays on that host. Use it only for data that you can make again.',
    },
    {
      id: '21.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Host A sends `PUT invoices/42.pdf` to S3 and gets `200 OK`. One millisecond later, host B sends `GET invoices/42.pdf`. What does host B get?',
      options: [
        {
          id: 'a',
          text: 'The new object.',
          correct: true,
          why: 'S3 gives strong read-after-write consistency for PUT, GET, and LIST. After a successful write, every later read returns the new data.',
        },
        {
          id: 'b',
          text: 'Maybe `404` or the old version, because S3 is eventually consistent.',
          correct: false,
          why: 'This was true before December 2020. Many old articles and agent outputs still say it, but S3 is now strongly consistent.',
        },
        {
          id: 'c',
          text: 'The new object, but only if both hosts are in the same zone.',
          correct: false,
          why: 'S3 is a regional service. The zone of the caller does not change what it reads.',
        },
      ],
      explanation:
        'Do not add sleeps or retries "for S3 consistency" in new code. Check the consistency claims of an agent against the current documentation.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent moves the image-upload service from one EC2 instance to an Auto Scaling group of three instances behind an ALB. Each instance writes uploads to `/var/uploads` on its own EBS gp3 volume.',
    },
    {
      kind: 'p',
      text: 'After the change, about 2 of 3 reads of a new image return `404`. On Sunday a scale-in event terminates one instance, and 4,200 user images are gone. You must select the right storage for each part of the service and explain the loss to the team.',
    },
  ],
  segments: [
    {
      id: '21.1.s1',
      heading: 'Three access models',
      blocks: [
        {
          kind: 'p',
          text: '{{term:block-storage|Block storage}} gives raw blocks to one host, and the host puts a filesystem on them. {{term:file-storage|File storage}} gives one shared POSIX filesystem over NFS to many hosts. {{term:object-storage|Object storage}} keeps whole objects by key through an HTTPS API.',
        },
        {
          kind: 'p',
          text: 'The access model decides who can use the data at the same time. An {{term:ebs-volume|EBS volume}} serves one instance. An EFS file system serves thousands of clients through an {{term:efs-mount-target|EFS mount target}} in each zone. An S3 bucket serves any client with permission, from any zone.',
        },
        { kind: 'diagram', diagramId: 'd21-1-storage-models', caption: 'Step through the three access models and an AZ failure.' },
        {
          kind: 'ask',
          question: 'Why can two EC2 instances not share one gp3 volume with a normal ext4 filesystem?',
          answer:
            'A gp3 volume attaches to one instance only. Only io1 and io2 support {{term:ebs-multi-attach|Multi-Attach}}, in one zone. Even then, ext4 keeps cache and metadata in each host, so two writers corrupt the filesystem. Shared access needs file storage or a cluster-aware filesystem.',
        },
      ],
    },
    {
      id: '21.1.s2',
      heading: 'Scope and lifetime of the data',
      blocks: [
        {
          kind: 'p',
          text: 'Each type has a different scope and lifetime. {{term:instance-store|Instance store}} data survives a reboot, but a stop or a terminate deletes it. An EBS volume is a {{term:zonal-resource|zonal resource}}: it survives an instance stop, but not the loss of its zone.',
        },
        {
          kind: 'table',
          head: ['Type', 'Scope', 'Survives stop', 'Survives instance replace', 'Survives AZ loss'],
          rows: [
            ['Instance store', 'One host', 'No', 'No', 'No'],
            ['EBS gp3', 'One AZ', 'Yes', 'Only if you re-attach it', 'No, unless a snapshot exists'],
            ['EFS Standard', 'Region (several AZs)', 'Yes', 'Yes', 'Yes'],
            ['EFS One Zone', 'One AZ', 'Yes', 'Yes', 'No'],
            ['S3 Standard', 'Region (3+ AZs)', 'Yes', 'Yes', 'Yes'],
          ],
        },
        {
          kind: 'p',
          text: 'EBS gp3 has an {{term:annual-failure-rate|annual failure rate}} of 0.1–0.2%. io2 is designed for 99.999% durability. S3 is designed for 99.999999999% (11 nines) of durability, because it keeps copies in several zones.',
        },
        { kind: 'diagram', diagramId: 'd21-1-asg-uploads', caption: 'The scenario: state on the volume of each instance.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'The root volume of an instance has `DeleteOnTermination` set to true by default. If uploads are on a volume with this setting, a scale-in event deletes them. If the setting is false, the volume stays, but no instance serves its files. Keep instances in an Auto Scaling group stateless.',
        },
      ],
    },
    {
      id: '21.1.s3',
      heading: 'Semantics that change a design',
      blocks: [
        {
          kind: 'p',
          text: 'S3 gives {{term:strong-read-after-write|strong read-after-write consistency}} for PUT, GET, and LIST. But S3 Standard has no append and no partial update. A change rewrites the whole object.',
        },
        {
          kind: 'table',
          head: ['Operation', 'EBS (block)', 'EFS (file)', 'S3 Standard (object)'],
          rows: [
            ['Random 8 KB write', 'Yes, about 1 ms', 'Yes, several ms', 'No: rewrite the whole object'],
            ['Append', 'Yes', 'Yes', 'No'],
            ['Atomic rename', 'Yes (one host)', 'Yes', 'No: copy, then delete'],
            ['File lock', 'Yes (one host)', 'Yes (NFSv4 locks)', 'No'],
            ['List many items', 'Yes (one host)', 'Slow for large directories', 'Yes, 1,000 keys per page'],
          ],
        },
        {
          kind: 'p',
          text: 'A database needs block storage: it writes random pages and calls `fsync` on each commit. On EFS, each commit waits for an NFS round trip to several zones. An {{term:object-key|object key}} looks like a path, but a "rename" of a prefix copies every object.',
        },
        {
          kind: 'ask',
          question: 'An agent uses `CopyObject` and `DeleteObject` to "rename" a 40,000-object prefix during a release. What can go wrong?',
          answer:
            'The rename is 80,000 separate requests, not one atomic step. A crash in the middle leaves some objects in the old prefix and some in the new one. Readers see a mix of both. Design the keys so that a release never renames them.',
        },
      ],
    },
    {
      id: '21.1.s4',
      heading: 'Latency, throughput, and cost',
      blocks: [
        {
          kind: 'p',
          text: 'EBS gp3 gives single-digit-millisecond {{term:latency}}, and io2 Block Express gives sub-millisecond latency. S3 Standard has a first-byte latency of about 100–200 ms. S3 scales per {{term:s3-prefix|prefix}}: at least 3,500 writes and 5,500 reads per second.',
        },
        {
          kind: 'p',
          text: 'Above that rate, S3 returns {{term:s3-slow-down|`503 Slow Down`}} while it adds capacity. The fix is keys that spread over several prefixes, and retries with {{term:exponential-backoff|backoff}} and {{term:jitter}}.',
        },
        {
          kind: 'table',
          head: ['Type', 'Typical latency', 'Billed on', 'us-east-1 price per GB-month'],
          rows: [
            ['EBS gp3', '1–5 ms', 'Provisioned size', '$0.08 (plus IOPS and MB/s above the baseline)'],
            ['EFS Standard', 'Several ms', 'Bytes stored', '$0.30 (Elastic throughput: plus $0.03/GB read, $0.06/GB written)'],
            ['S3 Standard', '100–200 ms first byte', 'Bytes stored', '$0.023 (plus requests and data transfer out)'],
            ['Instance store', 'Under 0.1 ms', 'In the instance price', 'No separate charge'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Prices are AWS `us-east-1` list prices at the time of writing. Check the current price page before you put a number in a decision. The estimates ignore the free tier.',
        },
        {
          kind: 'ask',
          question: 'A 1 TB gp3 volume is 10% full. A 1 TB EFS file system is also 10% full. Which one costs more per month?',
          answer:
            'EBS bills the provisioned size: 1,000 GB × $0.08 = $80. EFS bills the bytes stored: 100 GB × $0.30 = $30. Use the billed unit in each cost line, not the size of the data.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select the storage for four workloads of a media service',
    problem: [
      {
        kind: 'p',
        text: 'A media service has four workloads. First, the PostgreSQL data directory on one EC2 instance. Second, 2 TB of user uploads. Third, a legacy CMS that needs one shared directory on six hosts. Fourth, scratch files for video transcoding.',
      },
    ],
    steps: [
      {
        text: 'List the access pattern of each workload: random or sequential, one writer or shared, update in place or whole object.',
        fade: 0,
      },
      {
        text: 'PostgreSQL → EBS gp3. It needs random block I/O from one writer and a fast `fsync`. Add snapshots for a second copy.',
        fade: 0,
      },
      {
        text: 'Uploads → S3 Standard. Many writers create whole objects, any instance must read them, and S3 keeps them in several zones.',
        fade: 0,
      },
      {
        text: 'CMS shared directory → EFS Standard. Six hosts need one POSIX directory with locks, and the CMS cannot use an object API.',
        fade: 1,
      },
      {
        text: 'Transcoding scratch → instance store NVMe. The source video is in S3 and the output can be made again, so data loss costs only a retry.',
        fade: 0,
      },
      {
        text: 'Cost of 1 TB per month: S3 Standard about $23, EBS gp3 $80 for the provisioned size, EFS Standard $300 plus the throughput charges.',
        fade: 1,
      },
      {
        text: 'Write the decision with one rejected option and its reason. Example: "Uploads on EFS rejected: 13x the storage price of S3, and no need for POSIX semantics."',
        fade: 2,
      },
    ],
    result:
      'Each workload gets the access model that its I/O pattern needs. Only the database volume is zonal, and the design gives it snapshots. The scratch data on instance store is safe to lose.',
  },
  failureModes: [
    {
      title: 'State on an instance volume',
      symptom: 'New objects are missing on most reads. Files disappear after a scale-in or an instance replacement.',
      signals:
        'The `404` rate on new objects is about (N−1)/N of reads for N instances. The Auto Scaling activity history shows `Terminating` at the time the files disappear.',
      fix: 'Write user data to S3, or to a shared store. Keep the instances in an Auto Scaling group stateless.',
    },
    {
      title: 'An EBS volume with no copy',
      symptom: 'A volume fails or its zone has an outage, and the data on it cannot be read.',
      signals:
        'The EBS volume status check shows `impaired`, or the AWS Health Dashboard shows an event in the zone. `describe-snapshots` for the volume returns nothing.',
      fix: 'Schedule snapshots with AWS Backup or Data Lifecycle Manager (lesson 21.4). Or use a store that keeps data in several zones.',
    },
    {
      title: 'One hot S3 prefix',
      symptom: 'Uploads fail at peak, while the S3 bucket has no capacity setting to change.',
      signals:
        '`503 Slow Down` errors start at about 3,500 PUT requests per second. All keys are under one prefix, such as `uploads/2026-11-30/`.',
      fix: 'Spread the keys over several prefixes, for example with a hash before the date. Retry with exponential backoff and jitter.',
    },
  ],
  drill: {
    id: '21.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c', 'a'],
    prompt:
      'An agent wrote the storage plan for the media service. The service runs on an Auto Scaling group of four instances behind an ALB. Review the plan. Mark each line that loses data or uses the wrong storage type.',
    artifact: {
      title: 'docs/media-storage-plan.md (agent design note)',
      language: 'markdown',
      lines: [
        '# Media service storage plan',
        '',
        'Compute: Auto Scaling group `media-web`, 4 to 12 instances (m7g.large), behind an ALB.',
        '',
        '| Workload | Storage | Reason |',
        '|---|---|---|',
        '| User uploads (2 TB, growing 150 GB/month) | gp3 volume on each instance, mounted at /var/uploads | Lowest latency for image reads |',
        '| PostgreSQL 16 data directory (400 GB) | EFS Standard, mounted at /var/lib/postgresql | Multi-AZ durability out of the box |',
        '| Transcoding scratch (up to 300 GB per job) | Instance store NVMe (m7gd instances for workers) | Source video stays in S3; output is reproducible |',
        '| Thumbnails | S3 Standard, keys `thumbs/<sha256-prefix>/<id>.webp` | Spread over many prefixes |',
        '',
        '## Backups',
        '',
        'EFS keeps data in three AZs, so the database needs no snapshots.',
        'Uploads are on gp3, which is SSD storage, so they are durable.',
        '',
        '## Cost (us-east-1, per month)',
        '',
        '- Uploads: 4 x 1 TB gp3 = $320',
        '- Database: 400 GB on EFS = $120',
      ],
    },
    defects: [
      {
        lines: [7],
        title: 'Uploads on the volume of each instance behind a load balancer',
        why: 'Each upload lands on one instance only, so reads on the other instances return `404`. A scale-in can delete the volume and its images. The data is also not in a second zone.',
        fix: 'Store uploads in S3 Standard and keep the instances stateless. Serve reads through a CDN if latency matters.',
      },
      {
        lines: [8],
        title: 'PostgreSQL data directory on EFS',
        why: 'PostgreSQL needs random block I/O and a fast `fsync` on each commit. On EFS each commit waits for an NFS write to several zones, so commit latency rises by several milliseconds. NFS locking and caching add corruption risk.',
        fix: 'Use EBS gp3 or io2 for the data directory, or a managed database (lesson 21.3). Get zone redundancy from replication, not from the filesystem.',
      },
      {
        lines: [14, 15],
        title: 'The backup plan rests on the two wrong choices',
        why: 'Copies in three zones protect against a zone loss, not against a bad `DELETE`, corruption, or a deleted file system. "SSD" says nothing about durability: a gp3 volume has an AFR of 0.1–0.2% and lives in one zone.',
        fix: 'State the loss bound for each failure type. Schedule snapshots of the database volume and versioning on the uploads bucket (lessons 21.2 and 21.4).',
      },
    ],
    decoys: [
      {
        lines: [9],
        why: 'Instance store is correct here. The source video stays in S3, and a lost scratch file costs only a retry of the job. The `d` in `m7gd` means the instance type has local NVMe.',
      },
      {
        lines: [10],
        why: 'A hash prefix spreads the keys over many S3 prefixes, so the request rate per prefix stays below the scaling limit. This is a correct key design.',
      },
    ],
    explanation:
      'The three defects interact. The plan puts shared data on per-instance volumes and puts the database on a shared filesystem. Then it uses those two choices to skip backups. Check each storage choice against the access pattern first, then check that each copy protects against a named failure.',
  },
  retrieval: [
    {
      id: '21.1.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'Eight build agents in two zones share a 200 GB cache directory. The build tool reads and writes files in place and uses file locks. Which storage do you select?',
      options: [
        {
          id: 'a',
          text: 'EFS Standard, mounted on each agent.',
          correct: true,
          why: 'The tool needs a shared POSIX directory with locks on many hosts in two zones. This is the use case of file storage. The higher price per GB is acceptable for 200 GB.',
        },
        {
          id: 'b',
          text: 'One io2 volume with Multi-Attach.',
          correct: false,
          why: 'Multi-Attach works only in one zone, and the build tool does not use a cluster-aware filesystem. Two hosts that write ext4 on one volume corrupt it.',
        },
        {
          id: 'c',
          text: 'S3 Standard, mounted with a FUSE filesystem driver.',
          correct: false,
          why: 'A FUSE mount does not give file locks or in-place writes. Each change rewrites a whole object. The tool breaks or becomes very slow.',
        },
        {
          id: 'd',
          text: 'A gp3 volume on each agent, synced every 5 minutes.',
          correct: false,
          why: 'Each agent sees a different copy, and a sync job adds conflicts and up to 5 minutes of stale data. This is the per-instance state problem in another form.',
        },
      ],
      explanation:
        'Select the access model from the I/O pattern: shared, in-place, and locked means file storage. Price comes second when the data set is small.',
    },
    {
      id: '21.1.r2',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'An agent puts 2 TB of user uploads on EFS Standard. How many dollars per month does the team save on storage if it moves the same data to S3 Standard? Use $0.30 and $0.023 per GB-month, and 1 TB = 1,000 GB.',
      unit: '$ per month',
      answer: 554,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'EFS Standard: 2,000 GB × $0.30 = $600 per month.',
        'S3 Standard: 2,000 GB × $0.023 = $46 per month.',
        'Saving: $600 − $46 = $554 per month, before request and throughput charges.',
      ],
      explanation:
        'File storage costs about 13 times more per GB than object storage. Use it only when the workload needs POSIX semantics. Check the current price page before a decision.',
    },
    {
      id: '21.1.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['c', 'a'],
      diagramId: 'd21-1-storage-models',
      prompt: 'Match each workload to the storage type that fits its access pattern.',
      pairs: [
        { id: 'a', left: 'Random 8 KB writes and `fsync` from one database host', right: 'Block storage (EBS)' },
        { id: 'b', left: 'One shared directory with file locks on six hosts', right: 'File storage (EFS)' },
        { id: 'c', left: 'Write-once user photos that any instance reads', right: 'Object storage (S3)' },
        { id: 'd', left: 'Scratch files that a job can make again', right: 'Instance store' },
      ],
      explanation:
        'One writer with random I/O needs block storage. Shared in-place access needs file storage. Whole objects read from anywhere fit object storage. Data that you can make again can use the fastest local disk.',
    },
    {
      id: '21.1.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A service writes 6,000 objects per second to S3. Every key starts with `events/2026-11-30/`. What do you expect at peak?',
      options: [
        {
          id: 'a',
          text: 'Some writes get `503 Slow Down` until S3 adds capacity, and the SDK retries them.',
          correct: true,
          why: 'One prefix supports at least 3,500 writes per second. Above that, S3 throttles while it scales. Retries with backoff and jitter hide some of it, but latency rises.',
        },
        {
          id: 'b',
          text: 'All writes succeed, because S3 has no request limits.',
          correct: false,
          why: 'S3 has no bucket-level limit, but each prefix has a request rate. A design that puts all writes under one prefix meets it.',
        },
        {
          id: 'c',
          text: 'Writes succeed, but reads of new objects return `404` for a few seconds.',
          correct: false,
          why: 'S3 is strongly consistent for reads after writes. A throttled write fails with `503`, not a later `404`.',
        },
        {
          id: 'd',
          text: 'S3 rejects the writes with `429 Too Many Requests` until the next day.',
          correct: false,
          why: 'S3 uses `503 Slow Down`, not `429`, and it adds capacity over minutes. There is no daily quota on requests.',
        },
      ],
      explanation:
        'Put a high-cardinality part, such as a short hash, before the date in the key. Then the load spreads over many prefixes from the start.',
    },
    {
      id: '21.1.r5',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['a'],
      prompt:
        'Zone `use1-az2` has a full outage. Which data can a service in another zone still read? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Objects in an S3 Standard bucket.',
          correct: true,
          why: 'S3 Standard keeps copies in at least three zones, so one zone loss does not stop reads.',
        },
        {
          id: 'b',
          text: 'Files on an EFS Standard file system, through the mount target in the other zone.',
          correct: true,
          why: 'EFS Standard keeps the data in several zones. Clients in the healthy zone use their own mount target.',
        },
        {
          id: 'c',
          text: 'An EBS volume in `use1-az2`.',
          correct: false,
          why: 'An EBS volume is zonal. You can restore its last snapshot in another zone, but you lose the writes after the snapshot.',
        },
        {
          id: 'd',
          text: 'An EFS One Zone file system in `use1-az2`.',
          correct: false,
          why: 'EFS One Zone keeps data in one zone only. It is cheaper, and it fails with its zone.',
        },
        {
          id: 'e',
          text: 'The instance store of an instance in `use1-az2`.',
          correct: false,
          why: 'Instance store belongs to one host. It is never readable from another host or zone.',
        },
      ],
      explanation:
        'For each store, ask where its copies live. Regional stores survive a zone loss. Zonal stores need a copy, such as a snapshot or a replica, in another zone.',
    },
  ],
  checklist: [
    'Each workload uses the access model that its I/O pattern needs. Block fits one writer with random I/O. File fits shared POSIX access. Object fits whole objects.',
    'No user data lives on an instance store or on the volume of one instance in an Auto Scaling group.',
    'Each zonal volume has scheduled snapshots, and the design states its loss bound.',
    'The key design spreads high request rates over several S3 prefixes.',
    'Each cost line uses the billed unit: the provisioned size for EBS, the bytes stored for EFS and S3, plus the access charges.',
  ],
  glossary: [
    'file-storage',
    'object-storage',
    'instance-store',
    'ebs-volume',
    'efs-mount-target',
    'ebs-multi-attach',
    'object-key',
    's3-prefix',
    'strong-read-after-write',
    'annual-failure-rate',
    's3-slow-down',
  ],
};
