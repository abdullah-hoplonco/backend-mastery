import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'direct-dependency',
    term: 'Direct dependency',
    definition: 'A package that the service names in its own `package.json`. A reviewer sees it in the pull request diff.',
  },
  {
    id: 'transitive-dependency',
    term: 'Transitive dependency',
    definition:
      'A package that another package needs, at any depth. It appears only in the lockfile, but its code runs with the same permissions as the service.',
  },
  {
    id: 'install-script',
    term: 'Install script',
    definition:
      'A `preinstall`, `install`, or `postinstall` script in a package. The npm client runs it during install, with the environment, network, and files of the build host.',
  },
  {
    id: 'typosquatting',
    term: 'Typosquatting',
    definition:
      'Publishing a malicious package under a name close to a popular one, such as `expresss-validator` for `express-validator`. A typo or a guess installs it.',
  },
  {
    id: 'slopsquatting',
    term: 'Slopsquatting',
    definition:
      'Registering package names that AI models invent in their output. When an agent adds an import of a made-up name, the install fetches the attacker package.',
  },
  {
    id: 'dependency-confusion',
    term: 'Dependency confusion',
    definition:
      'An attack in which a private package name resolves from the public registry. The build does not map the private scope to the private registry, and an attacker publishes the name publicly.',
  },
  {
    id: 'scoped-package',
    term: 'Scoped package',
    definition:
      'An npm package with a name of the form `@scope/name`. A scope can map to one registry in `.npmrc`, for example `@acme:registry=https://…`.',
  },
  {
    id: 'provenance-attestation',
    term: 'Provenance attestation',
    definition:
      'A signed statement that links a published package version to its source repository and the CI run that built it. `npm audit signatures` verifies it.',
  },
  {
    id: 'release-age-gate',
    term: 'Release age gate',
    definition:
      'A rule that installs or proposes a new version only after it has been public for a set time, such as 3 or 7 days. Most malicious versions are found and removed in that time.',
  },
  {
    id: 'lockfile',
    term: 'Lockfile',
    definition:
      'A file, such as `package-lock.json`, that records the exact version, source URL, and integrity hash of every package in the tree. `npm ci` installs exactly this tree.',
  },
  {
    id: 'lockfile-resolved-url',
    term: 'resolved URL',
    definition:
      'The lockfile field that records where a package tarball came from. A new host, an `http://` URL, or a git source in this field needs a review.',
  },
  {
    id: 'integrity-hash',
    term: 'Integrity hash',
    definition:
      'The lockfile field with the SHA-512 of the package tarball. The npm client refuses a tarball whose hash differs, so a changed file on the registry cannot get in.',
  },
  {
    id: 'registry-proxy',
    term: 'Registry proxy',
    definition:
      'A private registry that all builds use. It serves internal packages and caches public ones, so you can block a package or a version in one place.',
    aws: 'AWS CodeArtifact',
    gcp: 'Artifact Registry (npm remote repository)',
    azure: 'Azure Artifacts (upstream sources)',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-6-dep-tree',
    title: 'Five direct dependencies, 214 packages',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'svc', kind: 'service', label: 'invoice-api', sub: 'package.json', col: 0, row: 1 },
      { id: 'd1', kind: 'process', label: 'pdfkit', sub: 'direct', col: 1, row: 0 },
      { id: 'd2', kind: 'process', label: 'pdf-render-bin', sub: 'direct', col: 1, row: 1 },
      { id: 'd3', kind: 'process', label: '+3 more', sub: 'direct', col: 1, row: 2 },
      { id: 't1', kind: 'process', label: 'fontkit', sub: 'transitive', col: 2, row: 0 },
      { id: 't2', kind: 'process', label: '+208 more', sub: 'lockfile only', col: 2, row: 1 },
      { id: 'ins', kind: 'note', label: 'install scripts', sub: 'CI env, tokens', col: 3, row: 0 },
      { id: 'run', kind: 'note', label: 'runtime code', sub: 'service role', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'svc', to: 'd1', kind: 'link' },
      { id: 'e2', from: 'svc', to: 'd2', kind: 'link' },
      { id: 'e3', from: 'svc', to: 'd3', kind: 'link' },
      { id: 'e4', from: 'd1', to: 't1', kind: 'link' },
      { id: 'e5', from: 'd2', to: 't2', kind: 'link' },
      { id: 'e6', from: 'd2', to: 'ins', kind: 'link', label: 'postinstall' },
      { id: 'e7', from: 't2', to: 'run', kind: 'link', label: 'require' },
    ],
    groups: [
      { id: 'g-ins', label: 'runs at install', col: 3, row: 0, w: 1, h: 1 },
      { id: 'g-run', label: 'runs in production', col: 3, row: 2, w: 1, h: 1 },
    ],
  },
  {
    id: 'd15-6-dep-confusion',
    title: 'Dependency confusion through a missing scope mapping',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'pj', kind: 'note', label: 'package.json', sub: '@acme/pdf-theme', col: 0, row: 0 },
      { id: 'rc', kind: 'note', label: '.npmrc', sub: 'no @acme line', col: 0, row: 1 },
      { id: 'npm', kind: 'process', label: 'npm ci', sub: 'CI runner', col: 1, row: 0 },
      { id: 'pub', kind: 'external', label: 'npmjs registry', sub: '2.99.1, attacker', col: 3, row: 0 },
      { id: 'priv', kind: 'datastore', label: 'CodeArtifact', sub: '2.3.0, internal', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-pj', from: 'pj', to: 'npm', kind: 'link' },
      { id: 'e-rc', from: 'rc', to: 'npm', kind: 'link' },
      { id: 'e-pub', from: 'npm', to: 'pub', kind: 'sync', label: 'GET @acme/…' },
      { id: 'e-priv', from: 'npm', to: 'priv', kind: 'sync', label: 'never asked' },
    ],
    steps: [
      {
        caption: '`package.json` asks for `@acme/pdf-theme` with the range `^2.3.0`. The team publishes it only to the private registry.',
        active: ['pj', 'npm', 'e-pj'],
      },
      {
        caption: '`.npmrc` sets the default registry to npmjs and has no `@acme:registry=` line. The npm client uses one registry per scope, so it asks npmjs.',
        active: ['rc', 'npm', 'e-rc'],
        failed: ['e-priv'],
      },
      {
        caption: 'An attacker registered `@acme` on npmjs and published 2.99.1. It is inside the range `^2.3.0`.',
        active: ['npm', 'pub', 'e-pub'],
        packet: 'e-pub',
      },
      {
        caption: 'The build installs the attacker version. Its install script runs in CI, and its code ships in the image.',
        active: ['npm', 'pub'],
        failed: ['npm'],
      },
    ],
  },
  {
    id: 'd15-6-install-script',
    title: 'An install script reads the build secrets',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'ci', kind: 'service', label: 'CI runner', sub: 'npm ci', col: 0, row: 0 },
      { id: 'pkg', kind: 'process', label: 'postinstall', sub: 'new package', col: 1, row: 0 },
      { id: 'env', kind: 'note', label: 'environment', sub: 'NPM_TOKEN, AWS_*', col: 1, row: 1 },
      { id: 'ext', kind: 'external', label: 'attacker host', sub: 'HTTPS POST', col: 3, row: 0 },
    ],
    edges: [
      { id: 'e-run', from: 'ci', to: 'pkg', kind: 'sync', label: 'run script' },
      { id: 'e-env', from: 'pkg', to: 'env', kind: 'sync', label: 'read' },
      { id: 'e-out', from: 'pkg', to: 'ext', kind: 'sync', label: 'send tokens' },
    ],
    steps: [
      {
        caption: '`npm ci` starts on the CI runner. The job environment has an npm publish token and deploy credentials.',
        active: ['ci'],
      },
      {
        caption: 'npm runs the `postinstall` script of a new package. The script runs as the CI user, with network access.',
        active: ['ci', 'pkg', 'e-run'],
        packet: 'e-run',
      },
      {
        caption: 'The script reads the environment and the files of the runner, such as `~/.npmrc` and cloud credential files.',
        active: ['pkg', 'env', 'e-env'],
        packet: 'e-env',
      },
      {
        caption: 'It sends the tokens to an external host. With the npm token, a worm can publish itself into your own packages.',
        active: ['pkg', 'ext', 'e-out'],
        failed: ['e-out'],
        packet: 'e-out',
      },
    ],
  },
  {
    id: 'd15-6-registry-proxy',
    title: 'One registry proxy for every build',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'b', kind: 'service', label: 'build hosts', sub: 'CI and laptops', col: 0, row: 0 },
      { id: 'px', kind: 'cache', label: 'CodeArtifact', sub: 'npm proxy', col: 2, row: 0 },
      { id: 'pub', kind: 'external', label: 'npmjs registry', sub: 'upstream', col: 3, row: 0 },
      { id: 'int', kind: 'datastore', label: 'internal repo', sub: '@acme only', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e-b', from: 'b', to: 'px', kind: 'sync', label: 'all installs' },
      { id: 'e-up', from: 'px', to: 'pub', kind: 'async', label: 'cache miss' },
      { id: 'e-int', from: 'px', to: 'int', kind: 'link', label: '@acme scope' },
    ],
  },
];

export const lesson: Lesson = {
  id: '15.6',
  title: 'Dependencies that agents add',
  minutes: 24,
  objectives: [
    'Evaluate five new dependencies in an agent pull request, and reject those with name, maintenance, install-script, or registry risk.',
    'Order the checks for a new dependency from cheap to expensive.',
    'Write the dependency rules of an agent spec: a source registry, an age gate, install scripts off by default, and a lockfile review.',
  ],
  pretest: [
    {
      id: '15.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'CI runs `npm ci` with `NPM_TOKEN` and AWS deploy credentials in the job environment. A new transitive package has a `postinstall` script. What can the script read?',
      options: [
        {
          id: 'a',
          text: 'All environment variables of the job, the files of the runner, and the network.',
          correct: true,
          why: 'npm runs install scripts as normal child processes of the build, with the same environment and permissions. No sandbox exists by default.',
        },
        {
          id: 'b',
          text: 'Only the files inside its own package directory.',
          correct: false,
          why: 'npm does not restrict the file access of a script. It runs with the permissions of the CI user.',
        },
        {
          id: 'c',
          text: 'Nothing, because transitive packages do not run install scripts.',
          correct: false,
          why: 'npm runs the install scripts of every package in the tree, at any depth, unless you turn scripts off.',
        },
      ],
      explanation:
        'An install script is code from a stranger that runs in your build with your secrets. Turn scripts off by default, and keep secrets out of the install step.',
    },
    {
      id: '15.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        '`package.json` asks for `@acme/pdf-theme` `^2.3.0`. The team publishes it only to a private registry. `.npmrc` has only `registry=https://registry.npmjs.org/`. Where does npm get the package?',
      options: [
        {
          id: 'a',
          text: 'From the public npm registry, because the `@acme` scope has no registry mapping.',
          correct: true,
          why: 'npm asks one registry per scope. With no mapping for `@acme`, it asks the default registry. Anybody who owns `@acme` there controls what installs.',
        },
        {
          id: 'b',
          text: 'From the private registry, because the package is private.',
          correct: false,
          why: 'npm does not know which packages are private. Only the scope mapping in `.npmrc` sends a request to the private registry.',
        },
        {
          id: 'c',
          text: 'From whichever registry has the higher version.',
          correct: false,
          why: 'npm does not compare registries. It uses the one registry configured for the scope. The attack works because that registry is the wrong one.',
        },
      ],
      explanation:
        'Map every private scope to the private registry, and own the scope on the public registry so that nobody else can publish under it.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent pull request "add PDF export" adds 5 direct dependencies to `invoice-api`. The lockfile diff adds 214 packages. The tests pass, and the agent says all packages "install cleanly".',
    },
    {
      kind: 'p',
      text: 'One package was published 9 days ago by one maintainer. It has a `postinstall` script that downloads a binary. CI runs the install with an npm publish token and deploy credentials in the environment. You must decide on each package before the merge.',
    },
  ],
  segments: [
    {
      id: '15.6.s1',
      heading: 'One dependency, many packages',
      blocks: [
        {
          kind: 'p',
          text: 'Each {{term:direct-dependency|direct dependency}} brings {{term:transitive-dependency|transitive dependencies}}. Their code runs with the permissions of the service in production: its network, its files, and its cloud role.',
        },
        {
          kind: 'p',
          text: '{{term:install-script|Install scripts}} (`preinstall`, `install`, `postinstall`) run earlier, at install time. They get the environment of the build: tokens, network, and files. A package can attack the build even if the service never loads it.',
        },
        { kind: 'diagram', diagramId: 'd15-6-dep-tree', caption: 'The pull request diff shows 5 names. The lockfile shows the 214 packages that run.' },
        {
          kind: 'ask',
          question: 'Why review the lockfile diff and not only `package.json`?',
          answer:
            'The lockfile names every package that installs and runs, with its source and hash. A risky package is usually a transitive one that no human named. The `package.json` diff shows only the top of the tree.',
        },
      ],
    },
    {
      id: '15.6.s2',
      heading: 'Name risks',
      blocks: [
        {
          kind: 'list',
          items: [
            '{{term:typosquatting|Typosquatting}}: a name close to a popular one, such as `expresss-validator` for `express-validator`.',
            '{{term:slopsquatting|Slopsquatting}}: an attacker registers names that AI agents invent. A made-up import in agent code then installs the attacker package.',
            '{{term:dependency-confusion|Dependency confusion}}: a private {{term:scoped-package|scoped package}} resolves from the public registry, because the scope has no registry mapping.',
          ],
        },
        { kind: 'diagram', diagramId: 'd15-6-dep-confusion', caption: 'Step through a confusion attack on a private scope.' },
        {
          kind: 'notice',
          level: 'warning',
          text: 'Agents produce package names from patterns, not from a registry lookup. Check each new name against the package that the code means to use, and against its official repository.',
        },
      ],
    },
    {
      id: '15.6.s3',
      heading: 'Maintenance and trust signals',
      blocks: [
        {
          kind: 'table',
          head: ['Signal', 'Source', 'Accept', 'Reject or ask'],
          rows: [
            ['Last release', '`npm view <pkg> time`', 'Active in the last year', 'No release in years for a moving area, such as time zones'],
            ['Maintainers', '`npm view <pkg> maintainers`', 'Several, stable', 'One new owner, or a recent owner change'],
            ['Repository', 'GitHub page', 'Active, linked from the package', 'Archived, missing, or a different name'],
            ['Advisories', '`npm audit`, GitHub advisories', 'None open and critical', 'Open critical advisory'],
            ['Provenance', '`npm audit signatures`', 'Verified attestation', 'No attestation on a package that claims CI builds'],
            ['Downloads', 'npm page', 'Context only', 'Never accept on downloads alone'],
          ],
        },
        {
          kind: 'p',
          text: 'A {{term:provenance-attestation|provenance attestation}} links a version to its source repository and the CI run that built it. Downloads are a weak signal. In September 2025, attackers phished a maintainer and published malicious versions of widely used npm packages, such as `chalk` and `debug`.',
        },
      ],
    },
    {
      id: '15.6.s4',
      heading: 'Install scripts and release age',
      blocks: [
        {
          kind: 'p',
          text: 'Most malicious versions are found and removed within days. A {{term:release-age-gate|release age gate}} installs a new version only after it is a set number of days old. Examples are pnpm `minimumReleaseAge` and Renovate `minimumReleaseAge`.',
        },
        {
          kind: 'p',
          text: 'Turn install scripts off by default with `ignore-scripts=true` or `--ignore-scripts`, and allow them per package. Version 10 of pnpm does not run dependency scripts unless the package is in `onlyBuiltDependencies`. In 2025, the Shai-Hulud npm worm spread through install scripts and stole tokens from developer and CI hosts.',
        },
        { kind: 'diagram', diagramId: 'd15-6-install-script', caption: 'Step through a token theft at install time.' },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Keep publish tokens and deploy credentials out of the install step. Install in a job with no secrets, then pass the result to the jobs that need credentials.',
        },
      ],
    },
    {
      id: '15.6.s5',
      heading: 'Registry and lockfile review',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:lockfile}} records the {{term:lockfile-resolved-url|resolved URL}} and the {{term:integrity-hash|integrity hash}} of every package. Install with `npm ci`, which fails when the lockfile and `package.json` disagree. `npm install` can change the lockfile during the build.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'package-lock.json entry: what to read',
            language: 'json',
            lines: [
              '"node_modules/pdfkit": {',
              '  "version": "0.17.2",',
              '  "resolved": "https://acme-123456789012.d.codeartifact.eu-west-1.amazonaws.com/npm/internal/pdfkit/-/pdfkit-0.17.2.tgz",',
              '  "integrity": "sha512-…",',
              '  "dependencies": { "fontkit": "^2.0.4" }',
              '}',
            ],
          },
        },
        {
          kind: 'list',
          items: [
            'A new host in `resolved`, or an `http://` URL.',
            'A git or tarball URL instead of a registry.',
            '`"hasInstallScript": true` on a new package.',
            'A large jump in the package count for a small feature.',
          ],
        },
        {
          kind: 'p',
          text: 'Put one {{term:registry-proxy|registry proxy}}, such as AWS CodeArtifact, in front of the public registry. Every build installs through it. You can then block a package or a version in one place, and the private scope maps only to the internal repository.',
        },
        { kind: 'diagram', diagramId: 'd15-6-registry-proxy', caption: 'All installs go through one proxy. The private scope never reaches the public registry.' },
      ],
    },
  ],
  worked: {
    title: 'Decide on the five dependencies of the PDF export pull request',
    problem: [
      {
        kind: 'p',
        text: 'The pull request adds `@acme/pdf-theme`, `pdfkit`, `pdf-render-bin`, `moment-tz-lite`, and `zod`. Decide on each package: approve, approve with a script allow-list, or reject with a reason.',
      },
    ],
    steps: [
      {
        text: 'List the direct packages and the transitive count of each from the lockfile diff. `pdfkit` brings 31 packages, and `pdf-render-bin` brings 140.',
        fade: 0,
      },
      {
        text: 'Check each name against the import in the code and the official repository. All five names match their imports.',
        fade: 0,
      },
      {
        text: 'Check age, maintainers, advisories, and provenance. `moment-tz-lite` has had no release since 2019, and its repository is archived.',
        fade: 0,
      },
      {
        text: 'Check install scripts: `pdf-render-bin` is 9 days old, has one maintainer, and its `postinstall` downloads a binary from a personal domain.',
        fade: 1,
      },
      {
        text: 'Check the lockfile hosts and scopes: `@acme/pdf-theme` resolves from `registry.npmjs.org`, so the `@acme` scope mapping is missing.',
        fade: 1,
      },
      {
        text: 'Ask if the platform already does the job: `Intl.DateTimeFormat` handles time zones, and `pdfkit` already renders the PDF.',
        fade: 0,
      },
      {
        text: 'Decide: approve `pdfkit` and `zod`. Reject `pdf-render-bin` and `moment-tz-lite`. Block the merge until `@acme` maps to the private registry and the lockfile is regenerated.',
        fade: 2,
      },
    ],
    result:
      'Two packages are approved, two are rejected, and one needs a registry fix before the merge. The lockfile shrinks from 214 to about 40 new packages. The pull request also gets a CI job that installs with scripts off.',
  },
  failureModes: [
    {
      title: 'A compromised version runs in CI',
      symptom: 'A popular dependency publishes a malicious version, and your CI installs it.',
      signals:
        'DNS or HTTP requests from the build host to unknown domains during `npm ci`. New versions of your own packages that the team did not publish. The advisory feed names a version that is in your lockfile.',
      fix: 'Revoke every token that the build had. Pin the last good version, and block the bad version in the registry proxy. Check your own packages for versions you did not publish.',
    },
    {
      title: 'Dependency confusion',
      symptom: 'An internal package behaves differently in CI, or a security tool flags new network traffic from the service.',
      signals:
        'The lockfile shows `"resolved": "https://registry.npmjs.org/@acme/pdf-theme/-/pdf-theme-2.99.1.tgz"`. The version is much higher than the last internal release, 2.3.0.',
      fix: 'Map the scope to the private registry in `.npmrc`. Register the scope on the public registry. Rebuild from a clean cache, and revoke the build secrets.',
    },
    {
      title: 'Lockfile drift',
      symptom: 'Two builds of one commit produce different images, and a bug appears in only one of them.',
      signals:
        'CI runs `npm install`, and the lockfile changes during the build. The two images have different digests. `npm ls` shows different versions of one transitive package.',
      fix: 'Use `npm ci` and fail the build if the lockfile changes. Update dependencies only through reviewed pull requests.',
    },
  ],
  drill: {
    id: '15.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b'],
    prompt:
      'Review the agent pull request for PDF export: the description, the `package.json` diff, `npm view` output, a lockfile excerpt, and the project `.npmrc`. Mark every line with a defect.',
    artifact: {
      title: 'PR #812: Add PDF export (agent)',
      language: 'text',
      lines: [
        'Adds invoice PDF and CSV export. All new packages install cleanly, and tests pass.',
        '--- package.json (diff)',
        '+  "@acme/pdf-theme": "^2.3.0",',
        '+  "expresss-validator": "^7.2.1",',
        '+  "fast-csv-stream-x": "^1.0.4",',
        '+  "moment-tz-lite": "^0.9.2",',
        '+  "zod": "^4.1.12",',
        '--- npm view (agent notes)',
        'expresss-validator  7.2.1   maintainers: 1   published: 12 days ago   weekly downloads: 41',
        'fast-csv-stream-x   1.0.4   maintainers: 1   published: 6 days ago    scripts.postinstall: node scripts/fetch-bin.js',
        'moment-tz-lite      0.9.2   maintainers: 1   last publish: 2019-03-14  repository: archived',
        'zod                 4.1.12  maintainers: 2   published: 5 weeks ago   install scripts: none',
        '--- package-lock.json (excerpt)',
        '"node_modules/@acme/pdf-theme": {',
        '  "version": "2.99.1",',
        '  "resolved": "https://registry.npmjs.org/@acme/pdf-theme/-/pdf-theme-2.99.1.tgz",',
        '  "integrity": "sha512-Qm3vH0…" },',
        '"node_modules/fast-csv-stream-x": {',
        '  "version": "1.0.4",',
        '  "resolved": "https://registry.npmjs.org/fast-csv-stream-x/-/fast-csv-stream-x-1.0.4.tgz",',
        '  "integrity": "sha512-8ZtR2k…",',
        '  "hasInstallScript": true },',
        '"node_modules/zod": {',
        '  "version": "4.1.12",',
        '  "resolved": "https://registry.npmjs.org/zod/-/zod-4.1.12.tgz",',
        '  "integrity": "sha512-Fw0d9a…" },',
        '--- .npmrc',
        'registry=https://registry.npmjs.org/',
        '//acme-123456789012.d.codeartifact.eu-west-1.amazonaws.com/npm/internal/:_authToken=${CODEARTIFACT_TOKEN}',
      ],
    },
    defects: [
      {
        lines: [4, 9],
        title: '`expresss-validator` is a typosquat of `express-validator`.',
        why: 'The name has an extra "s". It has one maintainer, 41 weekly downloads, and copies the version number of the real package. Its code runs in the request path of the service.',
        fix: 'Replace it with `express-validator`, and check that the import in the code uses the real name.',
      },
      {
        lines: [3, 14, 15, 16, 28, 29],
        title: '`@acme/pdf-theme` resolves from the public registry: dependency confusion.',
        why: '`.npmrc` has a token for the internal registry but no `@acme:registry=` line, so npm asks npmjs for the scope. Version 2.99.1 is far above the last internal release and came from a stranger.',
        fix: 'Add `@acme:registry=https://acme-123456789012.d.codeartifact.eu-west-1.amazonaws.com/npm/internal/`. Register `@acme` on npmjs. Regenerate the lockfile, and revoke the CI secrets.',
      },
      {
        lines: [5, 10, 22],
        title: '`fast-csv-stream-x` is 6 days old, has one maintainer, and runs a `postinstall` that downloads a binary.',
        why: 'The install script runs in CI with the build secrets. A new package from one person that fetches code at install time is the pattern of most npm malware. The age gate exists for this case.',
        fix: 'Reject it. Use the existing CSV writer, or a maintained package older than the age gate, with install scripts off.',
      },
      {
        lines: [6, 11],
        title: '`moment-tz-lite` is unmaintained: no release since 2019, and the repository is archived.',
        why: 'Time zone rules change several times a year. An abandoned package has stale data and gets no security fixes. Nobody will answer an advisory.',
        fix: 'Use `Intl.DateTimeFormat` with the time zone database of the runtime, or a maintained library.',
      },
    ],
    decoys: [
      {
        lines: [7, 12],
        why: '`zod` is widely used, maintained by more than one person, has no install script, and is older than a typical age gate. Approve it.',
      },
      {
        lines: [23, 24, 25, 26],
        why: 'A normal lockfile entry from the public registry with an integrity hash. This is what an approved public package looks like.',
      },
    ],
    explanation:
      'Each defect is a different risk class: name, registry, install script with age, and maintenance. The agent note "installs cleanly" says nothing about any of them. Review every new name against these four classes, and approve the package that passes all of them.',
  },
  retrieval: [
    {
      id: '15.6.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['b', 'c'],
      prompt: 'Put the checks for a new dependency in order, from the cheapest to the most expensive.',
      items: [
        { id: 'a', text: 'Ask if the standard library or an existing dependency already does the job.' },
        { id: 'b', text: 'Check the name against the import and the official repository.' },
        { id: 'c', text: 'Check age, maintainers, advisories, and provenance with `npm view` and `npm audit`.' },
        { id: 'd', text: 'Read the full lockfile diff for install scripts, new hosts, and the package count.' },
        { id: 'e', text: 'Read the source of the install script or of the risky code path.' },
      ],
      explanation:
        'The first check is free: if the standard library or an existing dependency does the job, you need no other check. The cheap checks reject most bad packages in seconds. Keep the expensive source review for the few packages that pass them and still carry risk.',
    },
    {
      id: '15.6.r2',
      type: 'written',
      exercise: 'spec',
      proofs: ['c', 'b'],
      prompt:
        'Write the "Dependency rules" block of a spec that coding agents must follow when they add packages. Write 4–6 rules that CI or a reviewer can check.',
      modelAnswer: [
        'Source: all installs go through the CodeArtifact proxy. `@acme` maps only to the internal repository.',
        'Age: no version younger than 7 days, unless a security lead approves an urgent fix.',
        'Scripts: `ignore-scripts=true`. A package that needs a build script goes on a reviewed allow-list.',
        'Install: CI uses `npm ci` in a job with no publish or deploy secrets. The build fails if the lockfile changes.',
        'New packages: the pull request lists each new direct package with its purpose, maintainers, last release, and transitive count.',
        'Prefer the standard library or an existing dependency; explain why a new package is necessary.',
      ],
      rubric: [
        { id: 'r1', text: 'Names one source registry or proxy, and maps every private scope to it.' },
        { id: 'r2', text: 'Sets a release age gate with a number of days and an exception path.' },
        { id: 'r3', text: 'Turns install scripts off by default, with a per-package allow-list.' },
        { id: 'r4', text: 'Requires `npm ci` and a lockfile check in CI.' },
        { id: 'r5', text: 'Keeps secrets out of the install step.' },
        { id: 'r6', text: 'Requires a written justification and the trust signals for each new direct package.' },
      ],
      passCount: 4,
      explanation:
        'Each rule closes one attack class: the proxy and scope mapping close confusion, the age gate and script rule close fresh malware, `npm ci` closes drift. A rule that CI cannot check needs a reviewer step instead.',
    },
    {
      id: '15.6.r3',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'Your rules have a 7-day age gate. A critical remote code execution fix for your HTTP framework was released 1 day ago. What do you do?',
      options: [
        {
          id: 'a',
          text: 'Use the documented exception: a security lead approves, the reviewer checks the diff and provenance of the release, and you install with scripts off.',
          correct: true,
          why: 'The known risk of the open flaw is higher than the unknown risk of a fresh release. The exception path adds checks instead of skipping them.',
        },
        {
          id: 'b',
          text: 'Wait 6 more days, because the rule has no exceptions.',
          correct: false,
          why: 'The service stays open to a known, public exploit for a week. An age gate defends against unknown malware, not against known flaws.',
        },
        {
          id: 'c',
          text: 'Turn the age gate off for all packages until the fix is in.',
          correct: false,
          why: 'This opens every dependency update to fresh malware, not only the one fix. Use a narrow, per-package exception.',
        },
        {
          id: 'd',
          text: 'Install the fix from the git repository of the framework instead of the registry.',
          correct: false,
          why: 'A git source skips registry checks and provenance, and it puts a new host in the lockfile. It increases the risk.',
        },
      ],
      explanation:
        'Every gate needs an exception path with stronger checks. Write the path in the spec before you need it.',
    },
    {
      id: '15.6.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        'A Dockerfile runs `npm install`, not `npm ci`. A developer changed a range in `package.json` from `^3.4.0` to `^3.5.0`, but did not commit the new lockfile. The committed lockfile still pins 3.4.2. The registry has 3.5.0 and 3.5.1. What does the build do?',
      options: [
        {
          id: 'a',
          text: 'It installs the newest version inside `^3.5.0`, now 3.5.1, and writes a new lockfile inside the build. A later build of the same commit can get a different version.',
          correct: true,
          why: '`npm install` repairs a mismatch between `package.json` and the lockfile from the registry. The result depends on what the registry has on the day of the build, so the build is not reproducible.',
        },
        {
          id: 'b',
          text: 'It installs 3.4.2, because the lockfile wins.',
          correct: false,
          why: '3.4.2 is outside the range `^3.5.0`. `npm install` keeps a locked version only when it satisfies `package.json`. Here it does not, so npm resolves a new version.',
        },
        {
          id: 'c',
          text: 'The build fails, because `package.json` and the lockfile disagree.',
          correct: false,
          why: 'This is the behavior of `npm ci`, which stops with an error when the two files are not in sync. `npm install` resolves the difference with no error.',
        },
      ],
      explanation:
        'Use `npm ci` in every build. It installs exactly the lockfile and fails on a mismatch. The missing lockfile commit then shows up in the pull request, not in production.',
    },
    {
      id: '15.6.r5',
      type: 'choice',
      exercise: 'review',
      multiple: true,
      proofs: ['b'],
      prompt: 'You review a lockfile diff. Which changes need a closer look? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'A new package with `"hasInstallScript": true`.',
          correct: true,
          why: 'Its script runs at install time with the build environment. Check what it does, or keep scripts off.',
        },
        {
          id: 'b',
          text: 'A `resolved` URL on a host that no other package uses.',
          correct: true,
          why: 'A new source host bypasses your registry proxy and its blocks. It can be a confusion or a takeover path.',
        },
        {
          id: 'c',
          text: 'A `resolved` value of the form `git+ssh://…` or a tarball URL.',
          correct: true,
          why: 'Git and tarball sources skip the registry, its signatures, and the age gate.',
        },
        {
          id: 'd',
          text: 'A new `integrity` value for a package whose `version` did not change.',
          correct: true,
          why: 'The same version should always have the same tarball. A changed hash means the source changed, which needs an explanation.',
        },
        {
          id: 'e',
          text: 'A patch update from 2.1.3 to 2.1.4 of an approved package from the same registry.',
          correct: false,
          why: 'This is a normal update with a new version and a new hash. Check it against the age gate, but it is not a red flag by itself.',
        },
      ],
      explanation:
        'Read a lockfile diff for sources, scripts, and hashes, not only for versions. These fields show where the code comes from and what runs at install.',
    },
  ],
  checklist: [
    'Each new name matches the intended package, and the code imports it.',
    'Every private scope is mapped to the private registry, and the scope is registered publicly.',
    'Install scripts run only for allow-listed packages, with no secrets in the install environment.',
    'Each new version is older than the age gate, has an active maintainer, and has no open critical advisory.',
    'The lockfile diff shows only expected hosts and sources, and CI installs with `npm ci`.',
  ],
  glossary: [
    'direct-dependency',
    'transitive-dependency',
    'install-script',
    'typosquatting',
    'slopsquatting',
    'dependency-confusion',
    'scoped-package',
    'provenance-attestation',
    'release-age-gate',
    'lockfile',
    'lockfile-resolved-url',
    'integrity-hash',
    'registry-proxy',
  ],
};
