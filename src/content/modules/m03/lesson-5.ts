import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const diagrams: Diagram[] = [
  {
    id: 'd03-dns-resolution',
    title: 'Recursive resolution and caching',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'app', kind: 'process', label: 'App', sub: 'getaddrinfo()', col: 0, row: 1 },
      { id: 'res', kind: 'service', label: 'Resolver', sub: 'VPC .2 address', col: 1, row: 1 },
      { id: 'cache', kind: 'cache', label: 'Resolver cache', sub: 'entries with TTL', col: 1, row: 2 },
      { id: 'root', kind: 'external', label: 'Root servers', sub: 'zone "."', col: 2, row: 0 },
      { id: 'tld', kind: 'external', label: 'TLD servers', sub: 'zone "com."', col: 2, row: 1 },
      { id: 'auth', kind: 'external', label: 'Authoritative', sub: 'example.com zone', col: 2, row: 2 },
    ],
    edges: [
      { id: 'q1', from: 'app', to: 'res', kind: 'sync', label: 'query A' },
      { id: 'q2', from: 'res', to: 'root', kind: 'sync', label: 'where is com.' },
      { id: 'q3', from: 'res', to: 'tld', kind: 'sync', label: 'NS for zone' },
      { id: 'q4', from: 'res', to: 'auth', kind: 'sync', label: 'query A' },
      { id: 'lc', from: 'res', to: 'cache', kind: 'link', label: 'store, TTL' },
    ],
    steps: [
      {
        caption: 'The application asks the stub resolver for `api.example.com`. The stub sends one query to the recursive resolver in `/etc/resolv.conf`.',
        active: ['app', 'res', 'q1'],
        packet: 'q1',
      },
      {
        caption: 'The resolver has no cached answer. It asks a root server, which replies with the servers for `com.`.',
        active: ['res', 'root', 'q2'],
        packet: 'q2',
      },
      {
        caption: 'The resolver asks a `com.` server. It replies with the name servers of `example.com`, with their own TTL.',
        active: ['res', 'tld', 'q3'],
        packet: 'q3',
      },
      {
        caption: 'The resolver asks the authoritative server. It answers with the record and its TTL, for example 300 s.',
        active: ['res', 'auth', 'q4'],
        packet: 'q4',
      },
      {
        caption: 'The resolver stores the answer and counts the TTL down. During that time it answers from the cache and never asks the authoritative server.',
        active: ['res', 'cache', 'lc'],
      },
      {
        caption: 'If you change the record now, this resolver still returns the old answer until its TTL reaches 0.',
        active: ['cache', 'auth'],
        failed: ['lc'],
      },
    ],
  },
];

export const glossary: GlossaryTerm[] = [
  {
    id: 'dns',
    term: 'DNS',
    definition:
      'Domain Name System. A distributed, cached database that maps names, such as `api.example.com`, to records, such as IP addresses.',
    aws: 'Route 53',
    gcp: 'Cloud DNS',
    azure: 'Azure DNS',
  },
  {
    id: 'recursive-resolver',
    term: 'Recursive resolver',
    definition:
      'A DNS server that finds answers for clients. It follows referrals from the root to the authoritative server and caches each answer for its TTL.',
    aws: 'Route 53 Resolver (VPC base + 2)',
    gcp: 'Cloud DNS internal resolver (169.254.169.254)',
    azure: 'Azure-provided DNS (168.63.129.16)',
  },
  {
    id: 'authoritative-nameserver',
    term: 'Authoritative name server',
    definition:
      'The DNS server that holds the records of a zone and gives the final answer for them. Resolvers cache what it answers.',
    aws: 'Route 53 hosted zone',
    gcp: 'Cloud DNS managed zone',
    azure: 'Azure DNS zone',
  },
  {
    id: 'dns-ttl',
    term: 'TTL (DNS)',
    definition:
      'Time to live: the number of seconds a resolver may cache a record. It sets the worst-case time until a change reaches clients.',
  },
  {
    id: 'cname',
    term: 'CNAME record',
    definition:
      'A record that says a name is an alias of another name. The resolver then looks up the target name. A CNAME cannot exist at the zone apex.',
  },
  {
    id: 'alias-record',
    term: 'Alias record',
    definition:
      'A provider feature that answers with the addresses of another name, like a CNAME, but works at the zone apex.',
    aws: 'Route 53 alias record',
    azure: 'Azure DNS alias record set',
  },
  {
    id: 'negative-caching',
    term: 'Negative caching',
    definition:
      'Resolvers also cache "this name does not exist" (NXDOMAIN). The time is the smaller of the SOA record TTL and the SOA minimum field.',
  },
  {
    id: 'search-domain',
    term: 'Search domain',
    definition:
      'A suffix in `/etc/resolv.conf` that the stub resolver adds to short names. With `ndots:5` in Kubernetes, names with fewer than 5 dots try every suffix first.',
  },
];

export const lesson: Lesson = {
  id: '03.5',
  title: 'DNS: resolution, records, TTL, caching',
  minutes: 25,
  objectives: [
    'Predict how long a DNS change takes to reach clients, from the record TTLs.',
    'Order the steps of a recursive DNS resolution.',
    'Find a cutover plan that removes the old target before caches and connections move.',
  ],
  pretest: [
    {
      id: '03.5.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A record has a TTL of 3600 s. You change its value at 14:00. Until when can a resolver that follows the TTL still return the old value?',
      options: [
        {
          id: 'a',
          text: 'Until about 15:00.',
          correct: true,
          why: 'A resolver that cached the record a moment before 14:00 keeps it for the full TTL of 3600 s.',
        },
        {
          id: 'b',
          text: 'Until about 14:01, because DNS changes propagate in seconds.',
          correct: false,
          why: 'The authoritative server changes in seconds. Resolvers do not ask again until their cached copy expires.',
        },
        {
          id: 'c',
          text: 'Until about 16:00, because resolvers wait two TTLs.',
          correct: false,
          why: 'One TTL is the limit for a resolver that follows the rules. Other caches can add time, but not by a fixed factor of two.',
        },
      ],
      explanation:
        'DNS does not push changes. Each cache asks again only when its copy expires, so the worst case is the TTL that the caches already have.',
    },
    {
      id: '03.5.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A record has a TTL of 86400 s (one day). At 09:00 you change its value and its TTL to 60 s together. When do all resolvers see the new value?',
      options: [
        {
          id: 'a',
          text: 'Up to one day later.',
          correct: true,
          why: 'Resolvers that cached the record before 09:00 hold the old value and the old TTL. The new TTL helps only after they ask again.',
        },
        {
          id: 'b',
          text: 'Within 60 s, because the new TTL is 60 s.',
          correct: false,
          why: 'The new TTL travels with the new record. Caches that still hold the old record do not know about it yet.',
        },
        {
          id: 'c',
          text: 'Immediately, because a TTL change forces a refresh.',
          correct: false,
          why: 'DNS has no mechanism to force caches to refresh. Engineers who expect this delete old targets too early.',
        },
      ],
      explanation:
        'Lower the TTL at least one old TTL before the change. Then the change itself propagates within the new, short TTL.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A team moves `api.example.com` to a new load balancer. The record TTL is 3600 s. At 14:00 the agent-written runbook changes the record. At 14:15 it deletes the old load balancer.',
    },
    {
      kind: 'p',
      text: 'From 14:15, every partner call that still resolves to the old load balancer fails. At 14:20 that is about 68% of calls. The share falls slowly, and a tail remains after 15:00.',
    },
    {
      kind: 'metric',
      chart: {
        title: 'Calls by resolved load balancer, change at 14:00',
        unit: '%',
        x: ['14:00', '14:10', '14:20', '14:30', '14:40', '14:50', '15:00', '15:10'],
        series: [
          { label: 'old LB', points: [100, 84, 68, 51, 35, 18, 6, 4] },
          { label: 'new LB', points: [0, 16, 32, 49, 65, 82, 94, 96] },
        ],
      },
    },
  ],
  segments: [
    {
      id: '03.5.s1',
      heading: 'How a name becomes an address',
      blocks: [
        {
          kind: 'p',
          text: 'An application calls `getaddrinfo()`. The stub resolver in the C library sends a {{term:dns}} query to a {{term:recursive-resolver}}. On a cache miss, the resolver follows referrals from the root, to the top-level domain, to the {{term:authoritative-nameserver}} of the zone.',
        },
        {
          kind: 'diagram',
          diagramId: 'd03-dns-resolution',
          caption: 'Each answer has a TTL. The resolver keeps it for that time and does not ask again.',
        },
        {
          kind: 'p',
          text: 'In a VPC, the resolver is at the base address of the VPC plus 2, for example `10.0.0.2`. Resolution on a warm cache takes under 1 ms. A full cold resolution takes tens to hundreds of milliseconds.',
        },
      ],
    },
    {
      id: '03.5.s2',
      heading: 'Record types you review',
      blocks: [
        {
          kind: 'table',
          head: ['Type', 'Holds', 'Review point'],
          rows: [
            ['A / AAAA', 'IPv4 / IPv6 addresses', 'Load balancer addresses change; never copy them'],
            ['CNAME', 'Another name', 'Not allowed at the zone apex'],
            ['Alias (provider)', 'Addresses of a provider resource', 'Use it at the apex instead of a CNAME'],
            ['NS', 'Name servers of a zone', 'Delegation errors break the whole zone'],
            ['SOA', 'Zone data, negative TTL', 'Sets how long NXDOMAIN is cached'],
            ['TXT', 'Text, for example domain proofs', 'Large TXT sets make large answers'],
            ['SRV', 'Host and port of a service', 'Used by some service discovery'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:cname}} makes one name an alias of another. The resolver must then resolve the target name too, and each record in the chain has its own TTL. At the zone apex, use an {{term:alias-record}}, because DNS forbids a CNAME next to the SOA and NS records.',
        },
      ],
    },
    {
      id: '03.5.s3',
      heading: 'TTL and the layers of cache',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:dns-ttl}} tells a cache how long it may keep a record. `dig` shows the remaining TTL of the cached copy. Run it twice, and the number decreases.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'dig api.example.com (from a pod)',
            language: 'shell',
            lines: [
              ';; ANSWER SECTION:',
              'api.example.com.        287  IN  CNAME  checkout-alb-1234.eu-west-1.elb.amazonaws.com.',
              'checkout-alb-1234.eu-west-1.elb.amazonaws.com. 60 IN A 34.240.11.21',
              'checkout-alb-1234.eu-west-1.elb.amazonaws.com. 60 IN A 52.18.7.144',
              ';; Query time: 1 msec',
              ';; SERVER: 172.20.0.10#53(172.20.0.10) (UDP)',
            ],
          },
        },
        {
          kind: 'list',
          items: [
            'The recursive resolver caches for the TTL. Some resolvers set a minimum or maximum TTL of their own.',
            'A node-local cache, such as NodeLocal DNSCache in Kubernetes, adds another layer.',
            'Some runtimes cache too. The JVM keeps positive answers for 30 s by default. Node.js `dns.lookup()` has no cache.',
            'An open connection does not resolve again. It stays on the old address until it closes.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A DNS change does not move existing connections. Keep the old target running until its connection count is near zero, not only until the TTL expires.',
        },
      ],
    },
    {
      id: '03.5.s4',
      heading: 'Predict how long a change takes',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Find the TTL that caches hold now. That is the worst case for the change.',
            'To get a fast change, lower the TTL first. Then wait at least one old TTL.',
            'Make the change. Resolvers now update within the new TTL.',
            'Add client-side caches and the lifetime of open connections.',
            'Delete the old target only when its traffic is near zero.',
          ],
        },
        {
          kind: 'p',
          text: 'Expiry times of caches spread evenly over the TTL. So traffic to the old target falls in a near-straight line over one TTL, as the scenario chart shows. The tail after the TTL comes from open connections and caches that ignore the TTL.',
        },
        {
          kind: 'p',
          text: 'New names have a trap: {{term:negative-caching}}. If a client asks for a name before you create it, resolvers cache NXDOMAIN. In Route 53 the default SOA TTL is 900 s, so the name can look missing for up to 15 minutes.',
        },
        {
          kind: 'ask',
          question: 'Why not set every TTL to 5 s, so that changes are always fast?',
          answer:
            'Short TTLs move load to the resolvers and the authoritative servers, and every cache miss adds latency. An outage of the DNS provider then affects clients within seconds. Use short TTLs only around planned changes, or for records that fail over.',
        },
      ],
    },
    {
      id: '03.5.s5',
      heading: 'DNS inside Kubernetes and Node.js',
      blocks: [
        {
          kind: 'p',
          text: 'A pod has `options ndots:5` and several {{term:search-domain|search domains}} in `/etc/resolv.conf`. A name with fewer than 5 dots tries each search domain before the name itself. With 3 search domains, `api.stripe.com` makes up to 8 queries for A and AAAA together.',
        },
        {
          kind: 'p',
          text: 'Node.js `dns.lookup()` calls `getaddrinfo()` on the libuv thread pool, which has 4 threads by default. Slow DNS blocks these threads, and file and crypto work waits behind them. A lost DNS packet costs 5 s, the default timeout of the glibc stub resolver.',
        },
        {
          kind: 'list',
          items: [
            'Lower `ndots` in the pod `dnsConfig`, for example to 2.',
            'Or write external names with a final dot, for example `api.stripe.com.`. Test it first: some HTTP servers and certificate checks reject a name with a final dot.',
            'Use a node-local DNS cache on large clusters.',
            'Alert on DNS latency and on `SERVFAIL` and `NXDOMAIN` rates in CoreDNS.',
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Plan the DNS part of a load balancer cutover',
    problem: [
      {
        kind: 'p',
        text: '`api.example.com` is a CNAME to the old load balancer, with a TTL of 3600 s. The team wants to move to a new load balancer on Tuesday. It wants a rollback that works within about one minute.',
      },
    ],
    steps: [
      {
        text: 'Tuesday 10:00: lower the TTL of `api.example.com` to 60 s. Keep the target the same.',
        fade: 0,
      },
      {
        text: 'Wait one old TTL: caches can hold the 3600 s copy until 11:00. The earliest change time is 11:00.',
        fade: 1,
      },
      {
        text: '11:00: change the CNAME to the new load balancer. Resolvers that follow the TTL update by about 11:01.',
        fade: 1,
      },
      {
        text: 'Watch the old load balancer: request count and active connections. Open connections stay until clients close them, so the old target needs to stay up.',
        fade: 2,
      },
      {
        text: 'Rollback while the old target exists: point the CNAME back. Clients follow within about 60 s.',
        fade: 0,
      },
      {
        text: 'When old traffic is near zero for one day, delete the old load balancer. Then raise the TTL back to 3600 s.',
        fade: 0,
      },
    ],
    result:
      'Lower the TTL one old TTL before the change. Keep the old target until its traffic stops. Raise the TTL after the change is stable.',
  },
  failureModes: [
    {
      title: 'Old target removed before caches expire',
      symptom: 'After a DNS change, part of the clients fail for up to one old TTL. The share of failures falls slowly.',
      signals:
        'The old load balancer `RequestCount` is still above zero at deletion time. Client logs show `getaddrinfo ENOTFOUND` for the old load balancer name, or `connect ETIMEDOUT` to its old addresses. `dig` on different resolvers returns different answers.',
      fix: 'Restore the old target if possible. In future plans, lower the TTL early, and delete the old target only when its traffic and connections are near zero.',
    },
    {
      title: 'DNS timeouts add 5 s',
      symptom: 'A small share of requests take 5 s or 10 s longer. The dependency itself is fast.',
      signals:
        'The latency histogram has a peak at exactly 5 s. Logs show `getaddrinfo EAI_AGAIN`. CoreDNS shows high query rates, many of them NXDOMAIN answers for search-domain names.',
      fix: 'Decrease query volume: fully qualified names, lower `ndots`, and a node-local cache. Scale CoreDNS, and find packet loss to it.',
    },
    {
      title: 'Negative caching of a new name',
      symptom: 'A new service is deployed, but callers fail to find it for several minutes, and then it works without any change.',
      signals:
        'Logs show `getaddrinfo ENOTFOUND orders-v2.internal.example.com`. The record exists when you query the authoritative server directly.',
      fix: 'Create DNS records before any client looks them up. Know the negative TTL from the SOA record of the zone.',
    },
  ],
  drill: {
    id: '03.5.d',
    proofs: ['b', 'a'],
    type: 'defect',
    exercise: 'defect',
    prompt: 'An agent wrote a cutover runbook. Partners call `api.example.com` all day. Mark the defects.',
    artifact: {
      title: 'runbooks/alb-cutover.md',
      language: 'markdown',
      lines: [
        '## Runbook: move api.example.com to the new ALB',
        'Current: api.example.com CNAME old-alb-123.eu-west-1.elb.amazonaws.com, TTL 3600',
        '',
        '1. 09:00 Lower the TTL of api.example.com to 60 s.',
        '2. 09:05 Change the CNAME target to new-alb-456.eu-west-1.elb.amazonaws.com.',
        '3. 09:06 Run `dig +short api.example.com @ns-1234.awsdns-26.org` and confirm the new target.',
        '4. 09:10 Change example.com (zone apex) to a CNAME to new-alb-456.eu-west-1.elb.amazonaws.com.',
        '5. 09:15 Delete the old ALB. The TTL is 60 s, so all clients have moved.',
        '',
        'Rollback: point the CNAME back to the old ALB. Clients follow within 60 s.',
      ],
    },
    defects: [
      {
        lines: [5],
        title: 'The change comes 5 minutes after the TTL change, not one old TTL',
        why: 'Resolvers that cached the record before 09:00 hold it with a TTL of 3600 s, until about 10:00. The short TTL does not help them.',
        fix: 'Change the target at 10:00 or later, one full old TTL after the TTL change.',
      },
      {
        lines: [7],
        title: 'A CNAME at the zone apex',
        why: 'DNS forbids a CNAME at the apex, because the apex must hold SOA and NS records. Route 53 rejects the change, and a step of the runbook fails during the change window.',
        fix: 'Use a Route 53 alias A record (and AAAA) at the apex that points at the new ALB.',
      },
      {
        lines: [8, 10],
        title: 'The old ALB is deleted while clients still use it, and the rollback depends on it',
        why: 'Caches can return the old ALB name until about 10:00, and open connections stay on it longer. After 09:15 those requests fail. The rollback target no longer exists, so the 60 s rollback is false.',
        fix: 'Keep the old ALB until its request count and connections are near zero for one day. Delete it only after that, and update the rollback section.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'Lowering the TTL before the change is the correct first step. Only the wait after it is wrong.',
      },
      {
        lines: [6],
        why: 'A query to an authoritative name server of the zone is a valid check that the change is in the zone. It does not show what caches hold, so it is a first check only.',
      },
    ],
    explanation:
      'A cutover plan must respect the TTL that caches already hold, the rules for the apex, and open connections. Check each time in the plan against the old TTL.',
  },
  retrieval: [
    {
      id: '03.5.r1',
      proofs: ['a', 'd'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A record has a TTL of 900 s. You change its value at 10:00. All resolvers follow the TTL. How many minutes after 10:00 does every resolver return the new value?',
      unit: 'minutes',
      answer: 15,
      tolerance: { kind: 'abs', value: 1 },
      steps: [
        'The worst case is a resolver that cached the record a moment before 10:00.',
        'It keeps the copy for 900 s = 15 minutes.',
        'After that, every resolver has asked again and has the new value.',
      ],
      explanation:
        'The worst-case propagation time equals the TTL that caches already hold. Open connections and client caches can add more time.',
    },
    {
      id: '03.5.r2',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'On Monday at 09:00, you lower the TTL of a record from 86400 s to 300 s. How many hours after 09:00 is the earliest time to change the record and expect a 5-minute propagation?',
      unit: 'hours',
      answer: 24,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'Caches can hold the old copy with the old TTL of 86400 s.',
        '86400 s = 24 hours.',
        'After 24 hours, every cache has the 300 s TTL. A change then propagates within 5 minutes.',
      ],
      explanation: 'The wait after a TTL change is one old TTL. Plan TTL changes one day ahead when the old TTL is one day.',
    },
    {
      id: '03.5.r3',
      proofs: ['a'],
      type: 'order',
      exercise: 'order',
      prompt: 'A resolver has an empty cache. Put the steps of resolving `api.example.com` in order.',
      items: [
        { id: 'a', text: 'The application calls `getaddrinfo()`, and the stub resolver sends a query to the recursive resolver.' },
        { id: 'b', text: 'The resolver asks a root server and gets a referral to the `com.` servers.' },
        { id: 'c', text: 'The resolver asks a `com.` server and gets the name servers of `example.com`.' },
        { id: 'd', text: 'The resolver asks the authoritative server and gets the record with its TTL.' },
        { id: 'e', text: 'The resolver caches the answer and returns it to the stub resolver.' },
      ],
      explanation:
        'Each referral and each answer is cached with its own TTL. On a warm cache, the resolver answers at once and none of the middle steps happen.',
    },
    {
      id: '03.5.r4',
      proofs: ['a'],
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A service keeps a pool of open connections to `api.partner.example`. The partner changes the A record to a new address with a TTL of 60 s. What happens to the pool after two minutes?',
      options: [
        {
          id: 'a',
          text: 'The open connections still go to the old address. Only new connections use the new address.',
          correct: true,
          why: 'DNS is used only when a connection opens. An open TCP connection is bound to its five-tuple.',
        },
        {
          id: 'b',
          text: 'All connections move to the new address when the TTL expires.',
          correct: false,
          why: 'Nothing re-resolves an open connection. Engineers who expect this shut down old targets too early.',
        },
        {
          id: 'c',
          text: 'The connections fail at once, because the old record is gone.',
          correct: false,
          why: 'The connections fail only if the old host stops. The record change alone does not affect them.',
        },
      ],
      explanation:
        'For a fast move, the server side must close old connections, or the client pool must limit connection age. DNS alone does not move them.',
    },
    {
      id: '03.5.r5',
      proofs: ['d'],
      type: 'numeric',
      exercise: 'estimate',
      prompt:
        'A pod has `ndots:5` and 3 search domains. It resolves `api.stripe.com` (2 dots) and asks for A and AAAA records. Every search-domain name returns NXDOMAIN. How many queries does the pod send at most?',
      unit: 'queries',
      answer: 8,
      tolerance: { kind: 'abs', value: 0 },
      steps: [
        'The name has fewer than 5 dots, so the stub tries the 3 search domains first.',
        'Then it tries the name itself: 3 + 1 = 4 names.',
        'Each name needs an A and an AAAA query: 4 × 2 = 8 queries.',
      ],
      explanation:
        'Search domains multiply DNS load for external names. A final dot, for example `api.stripe.com.`, makes the stub send only the 2 queries for the real name.',
    },
    {
      id: '03.5.r6',
      proofs: ['c'],
      type: 'written',
      exercise: 'spec',
      prompt:
        'Write the DNS section of a spec for moving `api.example.com` (CNAME, TTL 3600 s) to a new load balancer. The spec must include timing, verification and rollback.',
      modelAnswer: [
        'Day 1, 10:00: lower the TTL of `api.example.com` to 60 s. Do not change the target.',
        'Day 1, 11:00 or later (one old TTL): change the CNAME to the new load balancer.',
        'Verify with queries to several resolvers, and watch request counts on both load balancers.',
        'Rollback: point the CNAME back. It works within about 60 s while the old load balancer exists.',
        'Delete the old load balancer when its requests and connections are near zero for 24 hours. Then restore the TTL to 3600 s.',
      ],
      rubric: [
        { id: 'r1', text: 'The TTL is lowered at least one old TTL (3600 s) before the change.' },
        { id: 'r2', text: 'The spec gives exact times or waits, not "after propagation".' },
        { id: 'r3', text: 'Verification uses traffic metrics on the old target, not only `dig`.' },
        { id: 'r4', text: 'The old target stays until its traffic and connections are near zero.' },
        { id: 'r5', text: 'The rollback is valid only while the old target exists, and the spec says so.' },
        { id: 'r6', text: 'The TTL returns to a normal value after the change is stable.' },
      ],
      passCount: 4,
      explanation:
        'A good DNS spec gives times derived from the TTLs and checks traffic, not only records. It keeps the rollback path alive until the old target is unused.',
    },
  ],
  checklist: [
    'Every planned DNS change lowers the TTL at least one old TTL before the change.',
    'The old target stays up until its request and connection counts are near zero.',
    'The zone apex uses an alias record, never a CNAME.',
    'New records exist before the first client looks them up.',
    'Kubernetes clients use fully qualified names for external hosts, or the pod has a lower `ndots`.',
    'Clients set a DNS lookup timeout, and monitoring tracks DNS latency and error rates.',
  ],
  glossary: [
    'dns',
    'recursive-resolver',
    'authoritative-nameserver',
    'dns-ttl',
    'cname',
    'alias-record',
    'negative-caching',
    'search-domain',
  ],
};
