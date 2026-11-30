import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'ssrf',
    term: 'Server-side request forgery (SSRF)',
    definition:
      'An attack in which a user supplies a URL and your server fetches it. The request leaves from inside your network, so it can reach addresses that the user cannot reach.',
  },
  {
    id: 'instance-metadata-service',
    term: 'Instance metadata service',
    definition:
      'An HTTP service at a link-local address on each cloud VM. It returns instance data and the temporary credentials of the instance role.',
    aws: 'EC2 Instance Metadata Service (IMDS), 169.254.169.254',
    gcp: 'Compute Engine metadata server (needs Metadata-Flavor: Google)',
    azure: 'Azure Instance Metadata Service (needs Metadata: true)',
  },
  {
    id: 'imdsv2',
    term: 'IMDSv2',
    definition:
      'The session mode of the EC2 metadata service. A client first gets a token with a `PUT` request, then sends the token in a header on each `GET`.',
    aws: 'EC2 metadata_options http_tokens = "required"',
  },
  {
    id: 'metadata-hop-limit',
    term: 'Metadata hop limit',
    definition:
      'The IP TTL of the IMDSv2 token reply. With a value of 1, the reply cannot pass one more network hop, such as a container bridge.',
    aws: 'EC2 metadata_options http_put_response_hop_limit',
  },
  {
    id: 'dns-rebinding',
    term: 'DNS rebinding',
    definition:
      'An attack in which a name the attacker controls resolves to a public IP at check time and to an internal IP at fetch time. A TTL of 0 forces a new lookup for each resolution.',
  },
  {
    id: 'link-local-address',
    term: 'Link-local address',
    definition:
      'An address in `169.254.0.0/16` (IPv4) or `fe80::/10` (IPv6) that is valid only on the local network segment. Cloud metadata services use one.',
  },
  {
    id: 'egress-proxy',
    term: 'Egress proxy',
    definition:
      'A proxy that all outbound fetches of user-supplied URLs must pass through. It runs in a network zone with no route to internal ranges, and it checks each destination IP.',
    aws: 'AWS Network Firewall, or a self-run proxy such as Smokescreen',
    gcp: 'Cloud NGFW, Secure Web Proxy',
    azure: 'Azure Firewall',
  },
  {
    id: 'url-allow-list',
    term: 'URL allow-list',
    definition:
      'A rule that names what a fetcher may reach, such as the `https` scheme, port 443, and public unicast addresses. Anything not on the list is denied.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd08-4-ssrf-path',
    title: 'What a URL fetcher can reach from inside',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'at', kind: 'client', label: 'attacker', sub: 'sets the URL', col: 0, row: 1 },
      { id: 'fe', kind: 'service', label: 'URL fetcher', sub: 'test delivery', col: 1, row: 1 },
      { id: 'md', kind: 'service', label: 'IMDS', sub: '169.254.169.254', col: 2, row: 0 },
      { id: 'ad', kind: 'service', label: 'admin API', sub: '10.0.3.17:8080', col: 2, row: 2 },
      { id: 'lo', kind: 'process', label: 'Envoy admin', sub: '127.0.0.1:15000', col: 1, row: 2 },
      { id: 'ex', kind: 'external', label: 'customer URL', sub: 'public internet', col: 3, row: 1 },
    ],
    edges: [
      { id: 'u', from: 'at', to: 'fe', kind: 'sync', label: 'URL' },
      { id: 'm', from: 'fe', to: 'md', kind: 'sync', label: 'GET creds' },
      { id: 'a', from: 'fe', to: 'ad', kind: 'sync', label: 'no auth' },
      { id: 'l', from: 'fe', to: 'lo', kind: 'sync', label: 'loopback' },
      { id: 'x', from: 'fe', to: 'ex', kind: 'sync', label: 'intended' },
    ],
    groups: [{ id: 'vpc', label: 'VPC', col: 1, row: 0, w: 2, h: 3 }],
    failures: ['m', 'a', 'l'],
  },
  {
    id: 'd08-4-dns-rebind',
    title: 'DNS rebinding defeats a check before the fetch',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'f', kind: 'service', label: 'fetcher', col: 0, row: 0 },
      { id: 'd', kind: 'external', label: 'attacker DNS', sub: 'TTL 0', col: 2, row: 0 },
      { id: 'i', kind: 'service', label: 'internal admin', sub: '127.0.0.1:8080', col: 0, row: 1 },
    ],
    edges: [
      { id: 'q', from: 'f', to: 'd', kind: 'sync', label: 'resolve' },
      { id: 'r', from: 'd', to: 'f', kind: 'reply', label: 'A record', labelSide: 'b' },
      { id: 'g', from: 'f', to: 'i', kind: 'sync', label: 'GET /admin' },
      { id: 'b', from: 'i', to: 'f', kind: 'reply', label: 'secrets', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The check resolves `rebind.attacker.example`. The DNS server answers `203.0.113.9`, a public address, with TTL 0.',
        active: ['f', 'd', 'q', 'r'],
        packet: 'r',
      },
      {
        caption: 'The check sees a public IP and passes the URL to the HTTP client.',
        active: ['f'],
      },
      {
        caption: 'The HTTP client resolves the name again. TTL 0 means no cache, and this time the answer is `127.0.0.1`.',
        active: ['f', 'd', 'q', 'r'],
        failed: ['r'],
        packet: 'q',
      },
      {
        caption: 'The client connects to the loopback service, and the reply goes back to the attacker.',
        active: ['f', 'i', 'g', 'b'],
        failed: ['i'],
        packet: 'b',
      },
    ],
  },
  {
    id: 'd08-4-egress-proxy',
    title: 'Fetches leave through an isolated egress proxy',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'fe', kind: 'service', label: 'URL fetcher', col: 0, row: 0 },
      { id: 'in', kind: 'service', label: 'internal API', sub: '10.0.3.17', col: 1, row: 0 },
      { id: 'px', kind: 'process', label: 'egress proxy', sub: 'checks dest IP', col: 1, row: 2 },
      { id: 'ex', kind: 'external', label: 'customer URL', sub: 'public IP', col: 3, row: 2 },
    ],
    edges: [
      { id: 'c', from: 'fe', to: 'px', kind: 'sync', label: 'CONNECT' },
      { id: 'o', from: 'px', to: 'ex', kind: 'sync', label: 'HTTPS :443' },
      { id: 'n', from: 'px', to: 'in', kind: 'sync', label: 'no route' },
    ],
    groups: [
      { id: 'app', label: 'app subnet', col: 0, row: 0, w: 2, h: 1 },
      { id: 'pz', label: 'proxy subnet', col: 1, row: 2, w: 1, h: 1 },
    ],
    steps: [
      {
        caption: 'The fetcher has no direct route to the internet. It sends every fetch to the egress proxy with HTTP `CONNECT`.',
        active: ['fe', 'px', 'c'],
        packet: 'c',
      },
      {
        caption: 'The proxy resolves the name, checks every address, and connects only to public unicast IPs on allowed ports.',
        active: ['px', 'ex', 'o'],
        packet: 'o',
      },
      {
        caption: 'A URL that resolves to `10.0.3.17` fails. The proxy denies it, and the proxy subnet has no route to internal ranges.',
        active: ['px', 'in', 'n'],
        failed: ['n'],
      },
    ],
  },
  {
    id: 'd08-4-imdsv2',
    title: 'IMDSv2 needs a token that a GET-only SSRF cannot get',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'ap', kind: 'process', label: 'app (AWS SDK)', sub: 'on the instance', col: 0, row: 0 },
      { id: 'ft', kind: 'process', label: 'URL fetcher', sub: 'attacker URL', col: 0, row: 1 },
      { id: 'md', kind: 'service', label: 'IMDS', sub: '169.254.169.254', col: 2, row: 0 },
    ],
    edges: [
      { id: 'p', from: 'ap', to: 'md', kind: 'sync', label: 'PUT token' },
      { id: 't', from: 'md', to: 'ap', kind: 'reply', label: 'token, TTL 1', labelSide: 'b' },
      { id: 's', from: 'ft', to: 'md', kind: 'sync', label: 'GET, no token' },
    ],
    steps: [
      {
        caption: 'The SDK sends `PUT /latest/api/token` with the `X-aws-ec2-metadata-token-ttl-seconds` header.',
        active: ['ap', 'md', 'p'],
        packet: 'p',
      },
      {
        caption: 'IMDS returns a token. The IP TTL of the reply is the hop limit, so the reply cannot pass more network hops.',
        active: ['md', 'ap', 't'],
        packet: 't',
      },
      {
        caption: 'The SDK sends `GET` for the role credentials with the `X-aws-ec2-metadata-token` header.',
        active: ['ap', 'md'],
      },
      {
        caption: 'An SSRF that follows a redirect sends a plain `GET` with no token. IMDS answers `401`, and no credentials leave.',
        active: ['ft', 'md', 's'],
        failed: ['s'],
        packet: 's',
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '08.4',
  title: 'Outbound calls to user-supplied URLs: SSRF',
  minutes: 23,
  objectives: [
    'Find a callback fetcher that can reach the metadata service or internal addresses, and select an allow-list, an egress proxy, and IMDSv2.',
    'Predict which inputs defeat a hostname string blocklist: a redirect, DNS rebinding, a decimal IP, and an IPv4-mapped IPv6 address.',
    'Find a Terraform `metadata_options` block that permits IMDSv1, and state the hop-limit trade-off for containers.',
  ],
  pretest: [
    {
      id: '08.4.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A fetcher blocks the hostnames `localhost` and `169.254.169.254`. A user submits `https://hooks.attacker.example/x`, which answers `302` with `Location: http://169.254.169.254/latest/meta-data/`. The HTTP client uses its default settings. What happens?',
      options: [
        {
          id: 'a',
          text: 'The client follows the redirect and fetches the metadata path, because the check ran only on the first URL.',
          correct: true,
          why: 'Node `fetch` and axios follow redirects by default. The blocklist never sees the second URL.',
        },
        {
          id: 'b',
          text: 'The client refuses, because it does not follow a redirect from `https` to `http`.',
          correct: false,
          why: 'Node `fetch` and many other server-side HTTP clients follow a redirect from `https` to `http` by default.',
        },
        {
          id: 'c',
          text: 'The blocklist runs again on the redirect target and stops it.',
          correct: false,
          why: 'The check is a function that the code calls once, before the fetch. The HTTP client does not know about it.',
        },
        {
          id: 'd',
          text: 'Nothing, because the metadata service accepts requests only from the AWS SDK.',
          correct: false,
          why: 'IMDSv1 answers any plain `GET` from the instance. It cannot tell the SDK from a fetcher.',
        },
      ],
      explanation:
        'A check on the input URL does not cover the URLs that the client fetches later. Check the IP at connect time, at every hop.',
    },
    {
      id: '08.4.p2',
      type: 'choice',
      exercise: 'recall',
      prompt:
        'An EC2 instance runs with `http_tokens = "required"`. A fetcher on it can send only `GET` requests with no custom headers. Can an SSRF through this fetcher read the role credentials?',
      options: [
        {
          id: 'a',
          text: 'No. IMDSv2 needs a token from a `PUT` request, and the fetcher cannot send one.',
          correct: true,
          why: 'Without the token header, IMDS answers `401` to the credentials path.',
        },
        {
          id: 'b',
          text: 'Yes. IMDSv2 changes only the path of the credentials.',
          correct: false,
          why: 'The paths are the same. The difference is the session token that each `GET` must carry.',
        },
        {
          id: 'c',
          text: 'Yes, if the fetcher adds `X-Forwarded-For`.',
          correct: false,
          why: 'IMDS rejects token requests that carry `X-Forwarded-For`. The header makes the request fail, not succeed.',
        },
        {
          id: 'd',
          text: 'No, because IMDSv2 blocks all requests from application code.',
          correct: false,
          why: 'The AWS SDK in the application uses IMDSv2 normally. Only requests without a token fail.',
        },
      ],
      explanation:
        'IMDSv2 is a strong second layer against simple SSRF. It does not stop an SSRF that controls the method and headers, so the fetcher still needs its own checks.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A customer sets a webhook URL to `http://169.254.169.254/latest/meta-data/iam/security-credentials/worker-role`. The "test delivery" feature fetches it and saves the response body in a delivery log that the customer can read.',
    },
    {
      kind: 'p',
      text: 'The log now holds temporary AWS credentials of the worker role. One hour later, GuardDuty reports `UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS`. The role can read the invoices bucket.',
    },
  ],
  segments: [
    {
      id: '08.4.s1',
      heading: 'What SSRF reaches',
      blocks: [
        {
          kind: 'p',
          text: '{{term:ssrf}} makes your server send a request from inside your network. The request crosses the {{term:trust-boundary}} of lesson 05.4 in the wrong direction. It can reach addresses that no user can reach from the internet.',
        },
        { kind: 'diagram', diagramId: 'd08-4-ssrf-path', caption: 'One fetcher, four targets. The feature needs only one of them.' },
        {
          kind: 'list',
          items: [
            'The {{term:instance-metadata-service}} at `169.254.169.254`, a {{term:link-local-address}}, and `fd00:ec2::254` on IPv6.',
            'Container credential endpoints, such as `169.254.170.2` for ECS tasks.',
            'Loopback: `127.0.0.0/8` and `::1`, where admin ports of sidecars listen.',
            '{{term:private-address-range|Private ranges}} from lesson 03.1, and internal services with no authentication.',
          ],
        },
        {
          kind: 'p',
          text: 'Features at risk: webhooks, "import from URL", link previews, image and PDF fetchers, and OIDC discovery URLs. Any code path that fetches a URL from a user is an SSRF surface.',
        },
      ],
    },
    {
      id: '08.4.s2',
      heading: 'Why string checks fail',
      blocks: [
        {
          kind: 'p',
          text: 'A hostname check runs before DNS resolution. The fetch resolves the name again. With {{term:dns-rebinding}} and a {{term:dns-ttl|TTL}} of 0, the first answer is public and the second is `127.0.0.1`.',
        },
        { kind: 'diagram', diagramId: 'd08-4-dns-rebind', caption: 'Step through two resolutions of one name.' },
        {
          kind: 'table',
          head: ['Input', 'Why a string check misses it'],
          rows: [
            ['A public URL that answers `302` to an internal URL', 'The client follows the redirect after the check'],
            ['A name that resolves to `10.0.3.17`', 'The string has no IP in it'],
            ['`http://2852039166/` or `http://0xA9FEA9FE/`', 'Decimal and hex forms of `169.254.169.254`'],
            ['`http://[::ffff:169.254.169.254]/`', 'IPv4-mapped IPv6 form of the same address'],
            ['`http://127.1/` or `http://172.20.0.5/`', 'Short forms and ranges that a prefix list forgets'],
          ],
        },
        {
          kind: 'p',
          text: 'Some URL parsers turn the decimal form into dotted form, and some do not. Do not depend on the parser. Check the IP that the socket connects to, at every hop.',
        },
        {
          kind: 'ask',
          question: 'The team adds a check that resolves the name and rejects private IPs, then calls `fetch(url)`. Is DNS rebinding closed?',
          answer:
            'No. The check and the fetch resolve the name separately, so the second answer can differ. Connect to the IP that the check approved, or run the check inside the connect step of the HTTP client.',
        },
      ],
    },
    {
      id: '08.4.s3',
      heading: 'Controls that work',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'A {{term:url-allow-list}}: only `https`, and only port 443 or a short port list.',
            'Resolve the name once. Check every resolved address against the deny ranges, or allow only public unicast. Connect to the checked IP.',
            'Turn off redirects, or check each hop again with a maximum of 3 hops.',
            'Send all fetches through an {{term:egress-proxy}} in a network zone with no route to internal ranges.',
            'Do not return the response body or detailed errors to the user. Cap the response size and time.',
          ],
        },
        { kind: 'diagram', diagramId: 'd08-4-egress-proxy', caption: 'The proxy checks the destination, and its subnet has no route inside.' },
        {
          kind: 'table',
          head: ['Deny range', 'What it is'],
          rows: [
            ['`0.0.0.0/8`, `127.0.0.0/8`, `::1/128`', 'This host and loopback'],
            ['`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`', 'Private ranges'],
            ['`169.254.0.0/16`, `fe80::/10`, `fd00:ec2::254`', 'Link-local, and the AWS IPv6 metadata address'],
            ['`100.64.0.0/10`', 'Shared address space (carrier-grade NAT), used inside some clouds'],
            ['`::ffff:0:0/96`', 'IPv4-mapped IPv6: check the embedded IPv4 address'],
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A fetcher that returns the response body to the user turns a blind SSRF into a data leak. The scenario leaked credentials this way. Return only a status such as "delivered" or "failed".',
        },
      ],
    },
    {
      id: '08.4.s4',
      heading: 'IMDSv2 as a second layer',
      blocks: [
        {
          kind: 'p',
          text: 'IMDSv1 returns credentials to a plain `GET`. {{term:imdsv2}} first needs a `PUT /latest/api/token` request, then a `GET` with the token header. It rejects token requests that carry {{term:x-forwarded-for}}, which many proxies add.',
        },
        { kind: 'diagram', diagramId: 'd08-4-imdsv2', caption: 'Step through the token flow and a blocked SSRF request.' },
        {
          kind: 'p',
          text: 'The {{term:metadata-hop-limit}} sets the IP TTL of the token reply. A value of 1 stops the reply at one more hop, such as a container bridge. A container on a bridge network then needs a value of 2, which AWS documents for this case.',
        },
        {
          kind: 'p',
          text: 'IMDSv2 blocks SSRF that can only send a `GET`, or that cannot set headers. It does not block SSRF that controls the method and headers, so the controls in the previous segment are still required.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'launch template (Terraform AWS provider 5.x)',
            language: 'hcl',
            lines: [
              'metadata_options {',
              '  http_endpoint               = "enabled"',
              '  http_tokens                 = "required"',
              '  http_put_response_hop_limit = 1',
              '}',
            ],
          },
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Set `http_tokens` and the hop limit explicitly. The defaults depend on the AMI and the account settings, so the same Terraform can give IMDSv1 in one account and IMDSv2 in another.',
        },
      ],
    },
  ],
  worked: {
    title: 'Make "fetch a remote image by URL" safe',
    problem: [
      {
        kind: 'p',
        text: 'Users can set a profile image by URL. A worker on EC2 fetches the image and stores it in S3. The worker runs in a container on a bridge network. Make the feature safe against SSRF.',
      },
    ],
    steps: [
      {
        text: 'List every code path that fetches a user-supplied URL. Here: the image import and the webhook test delivery. Both must use one shared, checked client.',
        fade: 0,
      },
      { text: 'Allow only the `https` scheme and port 443. Reject user info in the URL, such as `user@host`.', fade: 0 },
      {
        text: 'Resolve the name once. Check every A and AAAA answer against the deny ranges. Connect to the checked IP, and send the original name for TLS SNI and the `Host` header.',
        fade: 1,
      },
      { text: 'Turn off automatic redirects. Follow at most 3 hops by hand, and repeat the checks at each hop.', fade: 0 },
      {
        text: 'Send the fetch through the egress proxy. Cap the size at 5 MB and the time at 10 s. Accept only image content types, and show the user only "imported" or "failed".',
        fade: 0,
      },
      {
        text: 'Write the `metadata_options` block of the launch template: `http_endpoint = "enabled"`, `http_tokens = "required"`, and `http_put_response_hop_limit = 2`. The value 2 is needed for the bridge network.',
        fade: 2,
      },
    ],
    result:
      'Four layers stop the attack: the scheme and port allow-list, the IP check at connect time on every hop, the egress proxy, and IMDSv2. No single bypass reaches the credentials.',
  },
  failureModes: [
    {
      title: 'Credentials leave through the fetcher',
      symptom: 'The instance role is used to read data from an IP address outside AWS.',
      signals:
        'CloudTrail shows the role session of the instance used from an IP outside AWS. GuardDuty reports `UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS`.',
      fix: 'Require IMDSv2, add the IP checks, and revoke the active sessions of the role. Lesson 32.7 shows the full incident response.',
    },
    {
      title: 'Internal scan through the fetcher',
      symptom: 'An attacker maps internal hosts and ports through the "test delivery" button.',
      signals:
        'Fetcher logs show many URLs to `10.x` addresses on ports 22, 6379, and 9200. Errors such as `connect ECONNREFUSED 10.0.3.17:6379` reach the user and show which ports are open.',
      fix: 'Deny private ranges at connect time, route through the egress proxy, and return one generic error to the user.',
    },
    {
      title: 'Valid endpoints break after the fix',
      symptom: 'Some customers report that test deliveries fail after the SSRF fix.',
      signals:
        'Customer endpoints that answer with a `301` to a new path now fail with `redirect not allowed`. The failure rate of test deliveries rises from 2% to 9%.',
      fix: 'Allow up to 3 redirects, and check the IP of each hop. Tell customers to register the final URL.',
    },
  ],
  drill: {
    id: '08.4.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'An agent wrote the "test delivery" fetcher for customer webhook URLs and the launch template of its workers. The workers run on EC2 in containers on a Docker bridge network. Mark the lines that block approval.',
    artifact: {
      title: 'integrations/test-delivery.ts and infra/integrations.tf',
      language: 'text',
      lines: [
        '// integrations/test-delivery.ts',
        "import { db } from './db';",
        '',
        "const BLOCKED_HOSTS = ['localhost', '127.0.0.1', '169.254.169.254', 'metadata.google.internal'];",
        "const BLOCKED_PREFIXES = ['10.', '192.168.', '172.16.'];",
        '',
        'function isAllowed(raw: string): boolean {',
        '  const url = new URL(raw);',
        "  if (url.protocol !== 'https:') return false;",
        '  const host = url.hostname;',
        '  if (BLOCKED_HOSTS.includes(host)) return false;',
        '  return !BLOCKED_PREFIXES.some((p) => host.startsWith(p));',
        '}',
        '',
        'export async function testDelivery(endpointId: string, rawUrl: string) {',
        "  if (!isAllowed(rawUrl)) throw new Error('URL not allowed');",
        '  const res = await fetch(rawUrl, {',
        "    method: 'POST',",
        "    headers: { 'content-type': 'application/json' },",
        "    body: JSON.stringify({ type: 'ping', id: crypto.randomUUID() }),",
        '    signal: AbortSignal.timeout(10_000),',
        '  });',
        '  const preview = (await res.text()).slice(0, 2_000);',
        '  await db.saveTestResult(endpointId, { status: res.status, body: preview }); // shown in the dashboard',
        '}',
        '',
        '# infra/integrations.tf',
        'resource "aws_launch_template" "integrations" {',
        '  name_prefix   = "integrations-"',
        '  image_id      = data.aws_ami.al2023.id',
        '  instance_type = "m7g.large"',
        '',
        '  iam_instance_profile {',
        '    name = aws_iam_instance_profile.integrations.name',
        '  }',
        '',
        '  metadata_options {',
        '    http_endpoint               = "enabled"',
        '    http_tokens                 = "optional"   # an old log shipper still uses IMDSv1',
        '    http_put_response_hop_limit = 2            # fetcher runs in a container on the bridge network',
        '  }',
        '}',
      ],
    },
    defects: [
      {
        lines: [4, 5, 11, 12, 17],
        title: 'A hostname string blocklist, with a client that follows redirects',
        why: 'The check reads the URL string once, not the IP that the socket uses at each hop. `fetch` follows redirects by default, and the `https` check does not run on the redirect target. A public `https` URL that answers `302` to `http://169.254.169.254/...` reaches the metadata service, and the client turns the `POST` into a `GET`. Names that resolve to private IPs, and ranges such as `172.20.0.5`, also pass the check.',
        fix: 'Resolve once, check every address against the deny ranges, and connect to the checked IP. Set `redirect: \'manual\'` and check each hop, at most 3. Route the fetch through the egress proxy.',
      },
      {
        lines: [23, 24],
        title: 'The response body goes back to the customer',
        why: 'The first 2,000 characters of any response are stored and shown in the dashboard. A redirect to the metadata credentials path returns the access key, secret, and session token in that body.',
        fix: 'Store only the status class and a generic result, such as "delivered" or "failed". Do not show bodies or connection errors from user-supplied URLs.',
      },
      {
        lines: [39],
        title: 'The launch template permits IMDSv1',
        why: 'With `http_tokens = "optional"`, a plain `GET` to the credentials path succeeds. Any SSRF that can send a `GET`, such as the redirect above, gets the role credentials.',
        fix: 'Set `http_tokens = "required"`. Move the old log shipper to an IMDSv2-capable version first, and use the `MetadataNoToken` CloudWatch metric to find other IMDSv1 callers.',
      },
    ],
    decoys: [
      {
        lines: [40],
        why: 'A hop limit of 2 is what AWS documents for containers on a bridge network. It permits the SDK in the container to get a token. It is acceptable when `http_tokens` is required.',
      },
      {
        lines: [9],
        why: 'Allowing only `https` is correct. It is not enough alone, because a redirect can still go to `http`.',
      },
    ],
    explanation:
      'The blocklist and the redirect make the request possible. The stored body carries the data out. IMDSv1 makes the credentials reachable with a `GET`. Fixing any one layer would have stopped this exact attack, so a reviewer must require all of them.',
  },
  retrieval: [
    {
      id: '08.4.r1',
      type: 'choice',
      exercise: 'predict',
      multiple: true,
      proofs: ['a', 'b'],
      prompt:
        'A fetcher rejects any URL that matches `/^https?:\\/\\/(localhost|127\\.|10\\.|169\\.254\\.)/` and then calls an HTTP client that follows redirects. Which inputs reach an internal address? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`http://2852039166/latest/meta-data/`',
          correct: true,
          why: 'This is `169.254.169.254` in decimal. The regular expression does not match it, and the client connects to the metadata address.',
        },
        {
          id: 'b',
          text: '`https://img.attacker.example/a.png`, which answers `302` to `http://10.0.3.17:8080/admin`.',
          correct: true,
          why: 'The check runs only on the first URL. The client follows the redirect to the private address.',
        },
        {
          id: 'c',
          text: '`http://loop.attacker.example/`, a name whose DNS A record is `127.0.0.1`.',
          correct: true,
          why: 'The string has no IP, so the pattern does not match. The client resolves the name at fetch time and connects to loopback. No rebinding is necessary, because nothing resolves the name before the fetch.',
        },
        {
          id: 'd',
          text: '`http://[::ffff:169.254.169.254]/`',
          correct: true,
          why: 'The IPv4-mapped IPv6 form does not match the pattern. A dual-stack socket connects to the IPv4 metadata address.',
        },
        {
          id: 'e',
          text: '`http://169.254.169.254/latest/meta-data/`',
          correct: false,
          why: 'The pattern matches this exact form and rejects it. Attackers use the other forms for this reason.',
        },
      ],
      explanation:
        'A string pattern sees text. The socket sees an IP after resolution and after redirects. Put the check where the socket connects.',
    },
    {
      id: '08.4.r2',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A team must ship SSRF controls for a link-preview feature on EC2. They have budget for one sprint. Which set do you select? Write your reason.',
      options: [
        {
          id: 'a',
          text: 'A shared fetch client with an allow-list and an IP check at connect time on every hop. Also an egress proxy with no route inside, and IMDSv2 required.',
          correct: true,
          why: 'Each layer covers a gap of the others. The client check stops most attacks, the proxy stops what a client bug misses, and IMDSv2 protects the credentials if both fail.',
        },
        {
          id: 'b',
          text: 'A larger hostname blocklist, with all private prefixes and the decimal forms.',
          correct: false,
          why: 'A string list cannot see DNS answers or redirects. Each new bypass needs a new entry, and the list is never complete.',
        },
        {
          id: 'c',
          text: 'IMDSv2 required, and nothing else.',
          correct: false,
          why: 'IMDSv2 protects only the metadata credentials. Internal admin APIs and loopback services stay reachable.',
        },
        {
          id: 'd',
          text: 'A WAF rule on the public API that blocks requests whose body contains `169.254`.',
          correct: false,
          why: 'The attacker can use a redirect or a DNS name, so the internal address never appears in the request body.',
        },
      ],
      explanation:
        'SSRF needs defense in depth: a checked client, a network control, and a credential control. The proxy also protects code paths that the team forgot to route through the client.',
    },
    {
      id: '08.4.r3',
      type: 'match',
      exercise: 'label',
      proofs: ['a'],
      diagramId: 'd08-4-ssrf-path',
      prompt: 'Match each target in the diagram to what an SSRF through the fetcher gets from it.',
      pairs: [
        { id: 'a', left: 'IMDS at `169.254.169.254`', right: 'Temporary credentials of the instance role' },
        { id: 'b', left: 'admin API at `10.0.3.17:8080`', right: 'Internal actions that need no authentication' },
        { id: 'c', left: 'Envoy admin at `127.0.0.1:15000`', right: 'Proxy config, and an endpoint that stops the proxy' },
        { id: 'd', left: 'customer URL on the internet', right: 'The only target that the feature needs' },
      ],
      explanation:
        'The fetcher has the network position of your server. Every service that trusts the network, not a credential, is a target.',
    },
    {
      id: '08.4.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team sets `http_tokens = "required"` and `http_put_response_hop_limit = 1` on the nodes of a container platform. Containers use a bridge network. What happens to the AWS SDK inside the containers?',
      options: [
        {
          id: 'a',
          text: 'It cannot get an IMDSv2 token, because the token reply cannot pass the extra hop of the bridge.',
          correct: true,
          why: 'The reply leaves IMDS with IP TTL 1, and the bridge hop decrements it to 0. The container gets no token and no instance credentials.',
        },
        {
          id: 'b',
          text: 'It works normally, because the hop limit applies only to IMDSv1.',
          correct: false,
          why: 'The hop limit applies to the IMDSv2 token reply. IMDSv1 has no token.',
        },
        {
          id: 'c',
          text: 'It falls back to IMDSv1 and gets the credentials.',
          correct: false,
          why: 'With `http_tokens = "required"`, IMDSv1 calls fail with `401`. The fallback fails too.',
        },
        {
          id: 'd',
          text: 'It gets the credentials of the container network instead.',
          correct: false,
          why: 'No such credentials exist. Containers that need AWS access should use a task or pod role, not the instance role.',
        },
      ],
      explanation:
        'A hop limit of 1 keeps the instance credentials away from containers. That is often good: give containers their own task or pod role. Use 2 only when a container must use the instance role.',
    },
    {
      id: '08.4.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['b'],
      prompt:
        'A security reviewer says: "IMDSv2 is required on all instances, so SSRF is solved for this service." Which statement is correct?',
      options: [
        {
          id: 'a',
          text: 'IMDSv2 stops SSRF that can only send a `GET` without custom headers. It does not protect internal services or loopback ports.',
          correct: true,
          why: 'IMDSv2 protects one target, the metadata credentials, against simple SSRF. The fetcher still needs IP checks and an egress control.',
        },
        {
          id: 'b',
          text: 'The reviewer is correct: IMDSv2 blocks all SSRF.',
          correct: false,
          why: 'An SSRF that reaches `10.0.3.17:8080` never touches IMDS. IMDSv2 does not change it.',
        },
        {
          id: 'c',
          text: 'IMDSv2 gives no protection, because an attacker can always send a `PUT`.',
          correct: false,
          why: 'Most SSRF bugs control only the URL, and a `302` redirect turns a `POST` into a `GET`. IMDSv2 stops those.',
        },
        {
          id: 'd',
          text: 'IMDSv2 is useful only on instances with no IAM role.',
          correct: false,
          why: 'It is most useful on instances with a role, because the role credentials are what the attacker wants.',
        },
      ],
      explanation:
        'Treat IMDSv2 as a second layer. The first layer is a fetch client that checks the connected IP, and the network layer is the egress proxy.',
    },
  ],
  checklist: [
    'Every user-supplied URL is fetched through one shared, checked client.',
    'The check runs on the resolved IP that the socket uses, at every redirect hop.',
    'The fetches leave through an egress proxy with no route to internal ranges.',
    'The launch template sets `http_tokens = "required"` and an explicit hop limit.',
    'The user sees no response body and no detailed connection error.',
  ],
  glossary: [
    'ssrf',
    'instance-metadata-service',
    'imdsv2',
    'metadata-hop-limit',
    'dns-rebinding',
    'link-local-address',
    'egress-proxy',
    'url-allow-list',
  ],
};
