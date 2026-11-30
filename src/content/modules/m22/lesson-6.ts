import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'configmap',
    term: 'ConfigMap',
    definition:
      'A namespace object that holds non-secret config as key-value pairs or files. A Pod reads it as env vars or as a mounted volume.',
  },
  {
    id: 'k8s-secret',
    term: 'Secret (Kubernetes)',
    definition:
      'A namespace object for secret values. The values are base64 strings, not encrypted. RBAC on `get` Secrets and on Pod creation decides who can read them.',
  },
  {
    id: 'base64-encoding',
    term: 'base64 encoding',
    definition:
      'A reversible text form of bytes. Anyone can decode it with no key, for example with `base64 -d`. It is not encryption and gives no protection.',
  },
  {
    id: 'etcd-encryption',
    term: 'Encryption of Kubernetes API data at rest',
    definition:
      'The API server encrypts objects such as Secrets before it writes them to etcd. EKS does this with KMS envelope encryption on current versions. It protects disks and backups, not RBAC readers.',
    aws: 'EKS default envelope encryption, or a customer managed KMS key',
    gcp: 'GKE application-layer secrets encryption',
    azure: 'AKS KMS etcd encryption',
  },
  {
    id: 'subpath-mount',
    term: 'subPath mount',
    definition:
      'A volume mount of one file or folder from a volume. A ConfigMap or Secret mounted with `subPath` never gets updates in a running Pod.',
  },
  {
    id: 'external-secrets-operator',
    term: 'External Secrets Operator (ESO)',
    definition:
      'A controller that copies secrets from an external store, such as AWS Secrets Manager, into Kubernetes Secrets on a refresh interval.',
  },
  {
    id: 'externalsecret',
    term: 'ExternalSecret',
    definition:
      'An ESO object that names the external secret, the target Kubernetes Secret, and the `refreshInterval`. ESO uses a SecretStore with its own cloud identity to read the store.',
  },
  {
    id: 'secret-refresh-interval',
    term: 'Refresh interval (secret sync)',
    definition:
      'How often a secret sync reads the external store again. The ESO default is 1 hour. A rotated value can be up to one interval old in the cluster.',
  },
  {
    id: 'secrets-store-csi-driver',
    term: 'Secrets Store CSI Driver',
    definition:
      'A CSI driver that mounts secrets from an external store into the Pod as files when the Pod starts, with the identity of the Pod. If the secret is missing, the Pod does not start.',
    aws: 'AWS Secrets and Configuration Provider (ASCP)',
    gcp: 'Secret Manager add-on for GKE',
    azure: 'Azure Key Vault provider for the Secrets Store CSI Driver',
  },
  {
    id: 'k8s-service-account',
    term: 'Service account (Kubernetes)',
    definition:
      'A namespace identity for Pods. Each Pod runs as one service account and gets a short-lived token for it. Pod identity features map it to a cloud role.',
  },
  {
    id: 'eks-pod-identity',
    term: 'EKS Pod Identity',
    definition:
      'An EKS feature that maps one namespace and service account to one IAM role through an association. A node agent gives the Pod temporary credentials for that role.',
    aws: 'EKS Pod Identity (association + eks-pod-identity-agent add-on)',
    gcp: 'Workload Identity Federation for GKE',
    azure: 'Microsoft Entra Workload ID',
  },
  {
    id: 'irsa',
    term: 'IAM Roles for Service Accounts (IRSA)',
    definition:
      'An EKS method in which the Pod sends its service account token to STS `AssumeRoleWithWebIdentity`. The role trust policy must check the `aud` and `sub` claims of the token.',
  },
  {
    id: 'cluster-oidc-provider',
    term: 'Cluster OIDC provider',
    definition:
      'An IAM identity provider that trusts the token issuer of one EKS cluster. IRSA roles name it in their trust policy. Every service account token of the cluster comes from it.',
  },
  {
    id: 'ec2-instance-profile',
    term: 'Instance profile',
    definition:
      'The container for the IAM role of an EC2 instance. Code on the instance gets the role credentials from the metadata service. On an EKS node, this is the node role.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd22-6-secret-readers',
    title: 'Who can read a Kubernetes Secret',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'git', kind: 'external', label: 'Git history', sub: 'forever', col: 0, row: 0 },
      { id: 'rbac', kind: 'client', label: 'RBAC get', sub: 'on Secrets', col: 2, row: 0 },
      { id: 'sec', kind: 'datastore', label: 'Secret', sub: 'base64 only', col: 1, row: 1 },
      { id: 'pc', kind: 'client', label: 'Pod create', sub: 'mounts any Secret', col: 0, row: 2 },
      { id: 'bk', kind: 'datastore', label: 'etcd backup', sub: 'encrypted by KMS', col: 2, row: 2 },
    ],
    edges: [
      { id: 'r1', from: 'sec', to: 'git', kind: 'link', label: 'committed' },
      { id: 'r2', from: 'sec', to: 'rbac', kind: 'link', label: 'read' },
      { id: 'r3', from: 'sec', to: 'pc', kind: 'link', label: 'mount' },
      { id: 'r4', from: 'sec', to: 'bk', kind: 'link', label: 'snapshot' },
    ],
    failures: ['r1'],
  },
  {
    id: 'd22-6-secret-paths',
    title: 'When a changed Secret reaches the app',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'sec', kind: 'datastore', label: 'Secret', sub: 'updated 10:00', col: 0, row: 1 },
      { id: 'c1', kind: 'process', label: 'env var', sub: 'at restart only', col: 2, row: 0 },
      { id: 'c2', kind: 'process', label: 'volume file', sub: 'about 1–2 min', col: 2, row: 1 },
      { id: 'c3', kind: 'process', label: 'subPath file', sub: 'never', col: 2, row: 2 },
    ],
    edges: [
      { id: 'p1', from: 'sec', to: 'c1', kind: 'async', label: 'at start' },
      { id: 'p2', from: 'sec', to: 'c2', kind: 'async', label: 'kubelet sync' },
      { id: 'p3', from: 'sec', to: 'c3', kind: 'async', label: 'no update' },
    ],
    failures: ['p3'],
  },
  {
    id: 'd22-6-external-secrets',
    title: 'Two ways to bring a secret from Secrets Manager',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sm', kind: 'external', label: 'Secrets Manager', sub: 'source of truth', col: 0, row: 0 },
      { id: 'eso', kind: 'service', label: 'ESO', sub: 'own IAM role', col: 1, row: 0 },
      { id: 'ks', kind: 'datastore', label: 'K8s Secret', sub: 'copy', col: 2, row: 0 },
      { id: 'p1', kind: 'process', label: 'Pod', sub: 'env or volume', col: 3, row: 0 },
      { id: 'csi', kind: 'process', label: 'CSI driver', sub: 'Pod identity', col: 1, row: 1 },
      { id: 'p2', kind: 'process', label: 'Pod', sub: 'file in tmpfs', col: 3, row: 1 },
    ],
    edges: [
      { id: 'x1', from: 'eso', to: 'sm', kind: 'sync', label: 'refresh 1h' },
      { id: 'x2', from: 'eso', to: 'ks', kind: 'sync', label: 'write' },
      { id: 'x3', from: 'ks', to: 'p1', kind: 'async', label: 'kubelet' },
      { id: 'x4', from: 'csi', to: 'sm', kind: 'sync', label: 'on mount' },
      { id: 'x5', from: 'csi', to: 'p2', kind: 'sync', label: 'mount file' },
    ],
  },
  {
    id: 'd22-6-pod-identity',
    title: 'Pod credentials: Pod Identity, IRSA, or the node role',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'pod', kind: 'process', label: 'billing-worker', sub: 'SA billing-worker', col: 0, row: 0 },
      { id: 'agent', kind: 'process', label: 'PI agent', sub: '169.254.170.23', col: 1, row: 0 },
      { id: 'auth', kind: 'external', label: 'EKS Auth API', col: 2, row: 0 },
      { id: 'role', kind: 'note', label: 'IAM role', sub: 'billing-worker', col: 3, row: 0 },
      { id: 'sts', kind: 'external', label: 'STS', sub: 'web identity', col: 2, row: 1 },
      { id: 'other', kind: 'process', label: 'other Pod', sub: 'no identity', col: 0, row: 2 },
      { id: 'imds', kind: 'external', label: 'IMDS', sub: 'hop limit 1', col: 1, row: 2 },
      { id: 'node', kind: 'note', label: 'node role', sub: 'wide rights', col: 2, row: 2 },
    ],
    edges: [
      { id: 'i1', from: 'pod', to: 'agent', kind: 'sync', label: 'get creds' },
      { id: 'i2', from: 'agent', to: 'auth', kind: 'sync', label: 'assume' },
      { id: 'i3', from: 'auth', to: 'role', kind: 'link' },
      { id: 'i4', from: 'pod', to: 'sts', kind: 'sync', label: 'SA token' },
      { id: 'i5', from: 'sts', to: 'role', kind: 'link' },
      { id: 'i6', from: 'other', to: 'imds', kind: 'sync', label: 'get creds' },
      { id: 'i7', from: 'imds', to: 'node', kind: 'link' },
    ],
    steps: [
      {
        caption: 'EKS Pod Identity: the AWS SDK in the Pod asks the node agent for credentials and sends its service account token.',
        active: ['pod', 'agent', 'i1'],
        packet: 'i1',
      },
      {
        caption: 'The agent calls the EKS Auth API. The association for `billing/billing-worker` names the role, and the Pod gets temporary credentials for it.',
        active: ['agent', 'auth', 'role', 'i2', 'i3'],
        packet: 'i2',
      },
      {
        caption: 'IRSA: the SDK sends the token to STS `AssumeRoleWithWebIdentity`. The trust policy must check `aud` and `sub`, or any service account of the cluster can assume the role.',
        active: ['pod', 'sts', 'role', 'i4', 'i5'],
        packet: 'i4',
      },
      {
        caption: 'A Pod with no pod identity falls back to the metadata service and gets the node role. IMDSv2 required plus a hop limit of 1 blocks this path.',
        active: ['other', 'imds', 'node', 'i6', 'i7'],
        failed: ['i6'],
        packet: 'i6',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '22.6',
  title: 'Config, secrets, and pod identity',
  minutes: 23,
  objectives: [
    'Find a plain-text secret and a workload that uses the node role, and select an external secret sync and a per-workload identity.',
    'Predict how long a rotated secret takes to reach a running Pod for an env var, a volume mount, and an external sync.',
    'Find an IRSA trust policy that lets any service account in the cluster assume the role.',
  ],
  pretest: [
    {
      id: '22.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'An agent commits a Kubernetes `Secret` manifest with the production database password to Git. The pull request says "the value is encoded, so it is safe". Is it?',
      options: [
        {
          id: 'a',
          text: 'No. base64 is an encoding. Anyone with read access to the repository can decode the password.',
          correct: true,
          why: '`base64 -d` reverses it with no key. The password is now in the Git history of every clone.',
        },
        {
          id: 'b',
          text: 'Yes, because EKS encrypts Secrets in etcd.',
          correct: false,
          why: 'Encryption in etcd protects the copy in the cluster. The copy in Git is a separate, plain copy.',
        },
        {
          id: 'c',
          text: 'Yes, if the repository is private.',
          correct: false,
          why: 'Every developer, CI system, and fork with read access gets the password. A private repository is a wide audience.',
        },
      ],
      explanation: 'A secret value in Git is a leak. Rotate it, and move the source of truth to a secret store.',
    },
    {
      id: '22.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Pod reads `DB_PASSWORD` as an env var from a Secret. At 10:00 an operator updates the Secret. When does the running app see the new value?',
      options: [
        {
          id: 'a',
          text: 'Only after the container restarts.',
          correct: true,
          why: 'Env vars are set once, when the container starts. Nothing changes them in a running process.',
        },
        {
          id: 'b',
          text: 'Within about one minute, at the next kubelet sync.',
          correct: false,
          why: 'That is the behavior of a volume-mounted Secret, not of an env var.',
        },
        {
          id: 'c',
          text: 'At once, because the API server pushes the change.',
          correct: false,
          why: 'The API server does not push values into running processes.',
        },
      ],
      explanation: 'The delivery path decides the delay. Plan the rotation from the slowest path in use.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent adds a `Secret` manifest with the production database password to the Git repository of `billing-worker`. The values are base64. The pull request says "the secret is encoded".',
    },
    {
      kind: 'p',
      text: 'The same Pod uploads invoices to S3 with no pod identity. It gets credentials from the node role through the metadata service. That node role can also read every bucket of the account, so every Pod on those nodes can too.',
    },
  ],
  segments: [
    {
      id: '22.6.s1',
      heading: 'ConfigMap and Secret',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:configmap|ConfigMap}} holds non-secret config. A {{term:k8s-secret|Secret}} holds secret values in {{term:base64-encoding|base64}}, which is an encoding, not encryption. Anyone with `get` on Secrets in the namespace can read it. Anyone who can create a Pod there can mount it (22.8).',
        },
        { kind: 'diagram', diagramId: 'd22-6-secret-readers', caption: 'Every edge is a path to the value.' },
        {
          kind: 'p',
          text: 'EKS applies {{term:etcd-encryption|encryption at rest}} to Kubernetes API data with KMS on current versions. It protects disks and backups. It does not stop a reader with RBAC rights, and it does nothing for a copy in Git.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A Secret value in Git is a leak, even after a later commit deletes it. Treat it as exposed: start a rotation (14.7), and remove the manifest from the repository.',
        },
      ],
    },
    {
      id: '22.6.s2',
      heading: 'How a value reaches the app',
      blocks: [
        {
          kind: 'p',
          text: 'An env var from a Secret is fixed at container start. A volume-mounted Secret or ConfigMap updates in the running Pod after a delay, often about 1–2 minutes. A {{term:subpath-mount|subPath mount}} never updates. The app must also read the file again to use the new value.',
        },
        { kind: 'diagram', diagramId: 'd22-6-secret-paths', caption: 'Three delivery paths, three delays.' },
        {
          kind: 'ask',
          question: 'The rotation runbook changes the database password and then updates the Secret. The app reads the password from an env var. What happens?',
          answer:
            'New connections from running Pods fail with the old password until each Pod restarts. Change the order: deliver the new value, restart or reload the Pods, check, and only then revoke the old password.',
        },
      ],
    },
    {
      id: '22.6.s3',
      heading: 'External secret sync',
      blocks: [
        {
          kind: 'p',
          text: 'Keep the source of truth in AWS Secrets Manager. The {{term:external-secrets-operator|External Secrets Operator}} copies it into a Kubernetes Secret, as an {{term:externalsecret|ExternalSecret}} says. Its {{term:secret-refresh-interval|refresh interval}} defaults to 1 hour.',
        },
        {
          kind: 'p',
          text: 'The {{term:secrets-store-csi-driver|Secrets Store CSI Driver}} mounts the secret into the Pod as a file and needs no Kubernetes Secret. But a missing secret blocks the Pod start. The rotation delay is the provider rotation, plus the sync interval, plus the delivery path.',
        },
        { kind: 'diagram', diagramId: 'd22-6-external-secrets', caption: 'Operator sync on top, CSI mount below.' },
        {
          kind: 'table',
          head: ['', 'ESO sync', 'CSI mount'],
          rows: [
            ['Copy in etcd', 'Yes, a normal Secret', 'No (unless sync to a Secret is turned on)'],
            ['Cloud identity', 'One role for the operator or each SecretStore', 'The identity of each Pod'],
            ['Store outage at Pod start', 'Pod starts with the last synced copy', 'Pod stays in ContainerCreating'],
            ['Works with env vars', 'Yes', 'Only through the optional Secret sync'],
          ],
        },
      ],
    },
    {
      id: '22.6.s4',
      heading: 'Pod identity, not the node role',
      blocks: [
        {
          kind: 'p',
          text: 'Without a pod identity, the AWS SDK in a Pod finds the node {{term:ec2-instance-profile|instance profile}} through the metadata service (20.1). Then every Pod on the node has the permissions of the node. Each workload needs its own {{term:k8s-service-account|service account}} mapped to its own role.',
        },
        {
          kind: 'p',
          text: '{{term:eks-pod-identity|EKS Pod Identity}} maps one service account to one IAM role through an association. {{term:irsa|IRSA}} uses the {{term:cluster-oidc-provider|cluster OIDC provider}} and a role trust policy. That trust policy needs a `sub` condition for one `system:serviceaccount:<namespace>:<name>`, or any service account can assume the role (16.4).',
        },
        { kind: 'diagram', diagramId: 'd22-6-pod-identity', caption: 'Step through the three credential paths.' },
        {
          kind: 'artifact',
          artifact: {
            title: 'IRSA trust policy condition for one service account',
            language: 'json',
            lines: [
              '"Condition": {',
              '  "StringEquals": {',
              '    "oidc.eks.us-east-1.amazonaws.com/id/5E1D4A7C9B2F3E8D0A6C1B7F4E9D2A3C:aud": "sts.amazonaws.com",',
              '    "oidc.eks.us-east-1.amazonaws.com/id/5E1D4A7C9B2F3E8D0A6C1B7F4E9D2A3C:sub": "system:serviceaccount:billing:billing-worker"',
              '  }',
              '}',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The node launch template sets the metadata hop limit to 1, but IMDSv1 is still allowed. Is the node role blocked from Pods?',
          answer:
            'No. The {{term:metadata-hop-limit|hop limit}} affects only the {{term:imdsv2|IMDSv2}} token response. An IMDSv1 GET from a Pod still works. Require IMDSv2 and set the hop limit to 1 together.',
        },
      ],
    },
  ],
  worked: {
    title: 'Move billing-worker to Secrets Manager and its own role',
    problem: [
      {
        kind: 'p',
        text: '`billing-worker` reads its database password from a Secret in Git and writes to S3 with the node role. Plan the move, and predict the rotation delay at the end.',
      },
    ],
    steps: [
      {
        text: 'Treat the committed password as leaked. Start a dual-credential rotation (14.7): make a second database user with a new password.',
        fade: 0,
      },
      {
        text: 'Store the new credential in Secrets Manager as `prod/billing/db`, and delete the Secret manifest from the repository.',
        fade: 0,
      },
      {
        text: 'Add an ExternalSecret with `refreshInterval: 15m`, and mount the target Secret as a volume. The app reads the file again on each authentication error.',
        fade: 0,
      },
      {
        text: 'Make an IAM role for `billing-worker` with only `s3:PutObject` on `invoices/*`. The SecretStore of the namespace uses its own read-only role for `prod/billing/*`.',
        fade: 1,
      },
      {
        text: 'Add a Pod Identity association for namespace `billing` and service account `billing-worker` to that role.',
        fade: 1,
      },
      {
        text: 'Require IMDSv2 with a hop limit of 1 on the nodes, and remove the S3 rights from the node role.',
        fade: 0,
      },
      {
        text: 'Predict the rotation delay: provider rotation, plus up to 15 minutes of sync, plus about 1–2 minutes of kubelet sync, plus the next file read. Revoke the old user only after that.',
        fade: 2,
      },
    ],
    result:
      'The password lives in one store, the Pod has its own narrow role, and the node role no longer reaches S3. The rotation plan names its delay, so nobody revokes the old credential too early.',
  },
  failureModes: [
    {
      title: 'The app uses the old password after rotation',
      symptom: 'Database connections fail after a planned password rotation, although the Secret has the new value.',
      signals:
        'App logs show `password authentication failed for user "billing"` right after the old credential was revoked. `kubectl get secret` shows the new value. The Pods have not restarted since before the rotation.',
      fix: 'Deliver the value as a volume and read it again, or restart the Pods before you revoke the old credential.',
    },
    {
      title: 'The Pod has the wrong permissions',
      symptom: 'An audit finds S3 writes from an identity that no workload owns, or a workload breaks after a node role change.',
      signals:
        'CloudTrail shows `s3:PutObject` by `assumed-role/eks-node-role/i-0abc12de34f567890`, not by a workload role. After the node role loses its S3 rights, the worker logs `AccessDenied`.',
      fix: 'Add a pod identity for each workload. Then reduce the node role, and block Pod access to the metadata service.',
    },
    {
      title: 'Pods do not start after a secret change',
      symptom: 'A deploy stalls, and new Pods never start.',
      signals:
        'Pods stay in `ContainerCreating`. Events show `MountVolume.SetUp failed for volume "secrets-store-inline" : rpc error: code = Unknown desc = failed to mount secrets store objects for pod billing/billing-worker-6f9c7d8b5-2kx7p` with `ResourceNotFoundException` from the CSI driver.',
      fix: 'Create the secret in the store before the deploy, and check the name in the SecretProviderClass. Alert on sync and mount errors.',
    },
  ],
  drill: {
    id: '22.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent prepared the config, the identity, and the rotation runbook for `billing-worker`. Mark the lines with defects.',
    artifact: {
      title: 'billing-worker: manifests, IRSA trust policy, and runbook (agent output)',
      language: 'text',
      lines: [
        '# k8s/billing-worker.yaml',
        'apiVersion: v1',
        'kind: ConfigMap',
        'metadata: { name: billing-config, namespace: billing }',
        'data:',
        '  DB_HOST: billing-db.cluster-c7x2k9p4m1.us-east-1.rds.amazonaws.com',
        '  DB_NAME: billing',
        '---',
        'apiVersion: v1',
        'kind: Secret',
        'metadata: { name: billing-db, namespace: billing }',
        'type: Opaque',
        'data:',
        '  DB_PASSWORD: cHJvZC1iaWxsaW5nLVM3dW5rUTJ4Vzk=   # base64, so the value is not in plain text',
        '---',
        'apiVersion: v1',
        'kind: ServiceAccount',
        'metadata:',
        '  name: billing-worker',
        '  namespace: billing',
        '  annotations: { eks.amazonaws.com/role-arn: "arn:aws:iam::123456789012:role/billing-worker" }',
        '---',
        '# billing-worker Deployment, container section',
        '        envFrom: [{ configMapRef: { name: billing-config } }]',
        '        env:',
        '          - name: DB_PASSWORD',
        '            valueFrom: { secretKeyRef: { name: billing-db, key: DB_PASSWORD } }',
        '',
        '# iam/billing-worker-trust.json',
        '{',
        '  "Version": "2012-10-17",',
        '  "Statement": [{',
        '    "Effect": "Allow",',
        '    "Principal": { "Federated": "arn:aws:iam::123456789012:oidc-provider/oidc.eks.us-east-1.amazonaws.com/id/5E1D4A7C9B2F3E8D0A6C1B7F4E9D2A3C" },',
        '    "Action": "sts:AssumeRoleWithWebIdentity",',
        '    "Condition": {',
        '      "StringEquals": {',
        '        "oidc.eks.us-east-1.amazonaws.com/id/5E1D4A7C9B2F3E8D0A6C1B7F4E9D2A3C:aud": "sts.amazonaws.com"',
        '      }',
        '    }',
        '  }]',
        '}',
        '',
        '# runbooks/rotate-billing-db.md',
        '1. Generate a new password and `kubectl apply` the updated Secret billing-db.',
        '2. Run `ALTER ROLE billing PASSWORD \'<new>\'` on the database.',
        '3. Done: the workers use the new Secret value.',
      ],
    },
    defects: [
      {
        lines: [10, 14],
        title: 'Security: the production password is committed to Git',
        why: 'base64 is not encryption. Everyone with read access to the repository, its forks, and the CI logs can decode the password, and it stays in the Git history.',
        fix: 'Remove the Secret from Git, rotate the password, and store it in Secrets Manager. Deliver it with an ExternalSecret or the CSI driver.',
      },
      {
        lines: [37, 38],
        title: 'Security: the trust policy has no sub condition',
        why: 'The condition checks only the audience. Any Pod can get a token with `aud: sts.amazonaws.com` for its own service account through a projected token volume. With no `sub` check, a Pod in any namespace can assume the billing role.',
        fix: 'Add `"...:sub": "system:serviceaccount:billing:billing-worker"` to `StringEquals`. Or move to EKS Pod Identity with one association.',
      },
      {
        lines: [26, 27, 46, 47],
        title: 'Env var delivery with an instant revoke',
        why: 'The password is an env var, so running Pods keep the old value until they restart. Step 2 changes the only database password at once, so every new connection from a running worker fails.',
        fix: 'Mount the Secret as a volume and read it again on an auth error. Use two database users, and revoke the old one only after all Pods use the new one.',
      },
    ],
    decoys: [
      {
        lines: [6, 7],
        why: '`DB_HOST` and `DB_NAME` are not secrets. A ConfigMap is the right place for them.',
      },
    ],
    explanation:
      'Two defects are security exposures: a readable password in Git and a role that any Pod can assume. The third is an outage that the runbook causes at each rotation. Review the secret path from the store to the process, and the identity from the token to the trust policy.',
  },
  retrieval: [
    {
      id: '22.6.r1',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        '`ledger-api` reads a database credential and an API key from Secrets Manager. The team wants rotation without restarts. A Secrets Manager outage at Pod start must not stop a scale-out. Which sync method do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'External Secrets Operator with `refreshInterval: 5m`, the Secret mounted as a volume, and an app that reads the file again on an auth error.',
          correct: true,
          why: 'Pods start from the synced copy, so a store outage does not block a scale-out. The volume delivers rotations in minutes. The cost is a copy in etcd, which RBAC must protect.',
        },
        {
          id: 'b',
          text: 'Secrets Store CSI Driver with no Kubernetes Secret.',
          correct: false,
          why: 'This keeps the value out of etcd. But a store outage at Pod start leaves new Pods in ContainerCreating, which breaks the scale-out rule.',
        },
        {
          id: 'c',
          text: 'External Secrets Operator with the default interval and env vars.',
          correct: false,
          why: 'Env vars need a restart, and the default interval is 1 hour. Both break the rotation rule.',
        },
        {
          id: 'd',
          text: 'The app calls Secrets Manager on every request.',
          correct: false,
          why: 'Each request then depends on the store and pays its latency and API cost. A store outage stops all traffic, not only Pod starts.',
        },
      ],
      explanation:
        'The ESO copy trades an extra copy in etcd for start-time independence from the store. The CSI mount trades start-time dependence for no copy. State which risk the service can accept.',
    },
    {
      id: '22.6.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Secrets Manager rotates a password at 10:00. ESO last synced at 09:50 with `refreshInterval: 1h`. The Secret is mounted as a volume, and the app reads the file on each new connection. When does the app first use the new password, at the latest?',
      options: [
        {
          id: 'a',
          text: 'About 10:52: the next sync at 10:50, plus about 1–2 minutes for the kubelet to update the file.',
          correct: true,
          why: 'The sync interval adds up to 50 minutes here, and the volume adds the kubelet delay. The app reads the file for each new connection, so it adds almost nothing.',
        },
        {
          id: 'b',
          text: 'About 10:01, after the kubelet sync.',
          correct: false,
          why: 'The kubelet can deliver only what is in the Kubernetes Secret. The Secret still has the old value until the next ESO sync.',
        },
        {
          id: 'c',
          text: 'Never, until the Pod restarts.',
          correct: false,
          why: 'That is true for env vars and `subPath` mounts. A normal volume mount updates in place.',
        },
        {
          id: 'd',
          text: 'At 11:00, one full interval after the rotation.',
          correct: false,
          why: 'The interval counts from the last sync, at 09:50, not from the rotation.',
        },
      ],
      explanation: 'Rotation delay = time to the next sync + delivery path + the next read. The old credential must stay valid for at least that long.',
    },
    {
      id: '22.6.r3',
      type: 'defect',
      exercise: 'review',
      proofs: ['b'],
      prompt:
        'Review the Terraform for the `billing-worker` identity. The worker reads its database password through the CSI driver with its own identity. Mark the defects, or approve the change if it has none.',
      artifact: {
        title: 'infra/billing-worker-identity.tf (agent output, AWS provider 5.x)',
        language: 'hcl',
        lines: [
          'resource "aws_eks_addon" "pod_identity" {',
          '  cluster_name = aws_eks_cluster.main.name',
          '  addon_name   = "eks-pod-identity-agent"',
          '}',
          '',
          'resource "aws_iam_role" "billing_worker" {',
          '  name = "billing-worker"',
          '  assume_role_policy = jsonencode({',
          '    Version = "2012-10-17"',
          '    Statement = [{',
          '      Effect    = "Allow"',
          '      Principal = { Service = "pods.eks.amazonaws.com" }',
          '      Action    = ["sts:AssumeRole", "sts:TagSession"]',
          '    }]',
          '  })',
          '}',
          '',
          'resource "aws_iam_role_policy" "billing_worker" {',
          '  role = aws_iam_role.billing_worker.id',
          '  policy = jsonencode({',
          '    Version = "2012-10-17"',
          '    Statement = [',
          '      { Effect = "Allow", Action = "s3:PutObject", Resource = "arn:aws:s3:::acme-invoices-prod/invoices/*" },',
          '      { Effect = "Allow", Action = "secretsmanager:GetSecretValue", Resource = "arn:aws:secretsmanager:us-east-1:123456789012:secret:prod/billing/db-Ab3xYz" }',
          '    ]',
          '  })',
          '}',
          '',
          'resource "aws_eks_pod_identity_association" "billing_worker" {',
          '  cluster_name    = aws_eks_cluster.main.name',
          '  namespace       = "billing"',
          '  service_account = "billing-worker"',
          '  role_arn        = aws_iam_role.billing_worker.arn',
          '}',
        ],
      },
      defects: [],
      decoys: [
        {
          lines: [12],
          why: 'A Pod Identity role trusts the service `pods.eks.amazonaws.com` with no `sub` condition. The association on lines 29–34 limits it to one namespace and service account, and creating an association needs `iam:PassRole`.',
        },
        {
          lines: [13],
          why: '`sts:TagSession` is required: Pod Identity adds session tags such as the namespace and the service account.',
        },
      ],
      explanation:
        'Approve. The role has two narrow statements, the association maps exactly one service account, and the agent add-on is installed. The service principal and `sts:TagSession` look wide, but they are the documented Pod Identity pattern.',
    },
    {
      id: '22.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A Pod has no Pod Identity association and no IRSA annotation. Its node requires IMDSv2 with a hop limit of 2. The node role has `s3:*` on all buckets. What can code in the Pod do?',
      options: [
        {
          id: 'a',
          text: 'Get the node role credentials from IMDS and use `s3:*` on every bucket.',
          correct: true,
          why: 'A hop limit of 2 lets the IMDSv2 token response cross the extra hop into the Pod network namespace. The SDK falls back to the node role.',
        },
        {
          id: 'b',
          text: 'Nothing. A Pod with no identity gets no AWS credentials.',
          correct: false,
          why: 'The SDK credential chain ends at the metadata service. Only a hop limit of 1 or a network block stops it.',
        },
        {
          id: 'c',
          text: 'Use only read actions, because IMDSv2 is required.',
          correct: false,
          why: 'IMDSv2 changes how credentials are fetched, not what the role allows.',
        },
      ],
      explanation:
        'Each workload needs its own identity. Close the node path too: require IMDSv2, set the hop limit to 1, and give the node role only what the node needs.',
    },
    {
      id: '22.6.r5',
      type: 'order',
      exercise: 'order',
      proofs: ['e', 'c'],
      prompt: 'A database password of `billing-worker` leaked through Git. Put the safe rotation steps in order.',
      items: [
        { id: 'a', text: 'Create a second database user with a new password, and store it in Secrets Manager.' },
        { id: 'b', text: 'Let the sync and the volume deliver the new value to the running Pods.' },
        { id: 'c', text: 'Confirm that all Pods connect with the new user, from the database session list.' },
        { id: 'd', text: 'Revoke the leaked user.' },
        { id: 'e', text: 'Record the exposure window, and add a secret scan to CI so that the next commit of a secret fails.' },
      ],
      explanation:
        'Deliver and confirm before you revoke, or the rotation causes an outage. The prevention step comes after the exposure ends.',
    },
    {
      id: '22.6.r6',
      type: 'choice',
      exercise: 'recall',
      multiple: true,
      proofs: ['b'],
      prompt: 'Which statements about a Kubernetes Secret on EKS are correct? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'Its values are base64 strings, which anyone can decode with no key.',
          correct: true,
          why: 'base64 is an encoding. It gives no protection to a reader of the object or of a copy in Git.',
        },
        {
          id: 'b',
          text: 'A user who can create Pods in the namespace can read it, with no `get` rule on Secrets.',
          correct: true,
          why: 'The new Pod mounts the Secret, and the kubelet delivers the value. RBAC never sees a Secret read from that user.',
        },
        {
          id: 'c',
          text: 'Encryption at rest with KMS stops a user with `get` on Secrets from reading the value.',
          correct: false,
          why: 'The API server decrypts the value for every allowed reader. Encryption at rest protects disks and backups, not RBAC readers.',
        },
        {
          id: 'd',
          text: 'A Secret mounted with `subPath` gets new values in the running Pod after the kubelet sync.',
          correct: false,
          why: 'A `subPath` mount never updates. Only a normal volume mount does.',
        },
        {
          id: 'e',
          text: 'An env var from a Secret changes in the running process after the Secret changes.',
          correct: false,
          why: 'An env var is fixed when the container starts. The process sees a new value only after a restart.',
        },
      ],
      explanation: 'Review who can read each Secret, and how a new value reaches each running Pod. Encoding and encryption at rest answer neither question.',
    },
  ],
  checklist: [
    'No Secret value is in Git, also not as base64 or in a Helm values file.',
    'Each workload that calls a cloud API has its own pod identity with least privilege.',
    'Each IRSA trust policy restricts `sub` to one service account.',
    'Pods cannot reach the node instance profile: IMDSv2 required, hop limit 1, and a narrow node role.',
    'The rotation plan says how the new value reaches running Pods, and when the old value is revoked.',
  ],
  glossary: [
    'configmap',
    'k8s-secret',
    'base64-encoding',
    'etcd-encryption',
    'subpath-mount',
    'external-secrets-operator',
    'externalsecret',
    'secret-refresh-interval',
    'secrets-store-csi-driver',
    'k8s-service-account',
    'eks-pod-identity',
    'irsa',
    'cluster-oidc-provider',
    'ec2-instance-profile',
  ],
};
