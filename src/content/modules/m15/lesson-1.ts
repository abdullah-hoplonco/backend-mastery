import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'oci-image',
    term: 'OCI image',
    definition:
      'A container image in the Open Container Initiative format: a manifest, a config, and an ordered list of layers. Docker, containerd, ECR, and Kubernetes all use this format.',
    aws: 'Amazon ECR image',
    gcp: 'Artifact Registry image',
    azure: 'Azure Container Registry image',
  },
  {
    id: 'image-manifest',
    term: 'Image manifest',
    definition:
      'A small JSON document that lists the digest of the image config and the digest and size of each layer. The digest of the manifest identifies the image.',
  },
  {
    id: 'image-config',
    term: 'Image config',
    definition:
      'A JSON document in the image with the environment variables, the start command, the user, the working directory, and the build history. Anyone who can pull the image can read it.',
  },
  {
    id: 'image-layer',
    term: 'Image layer',
    definition:
      'A compressed tar file with the file changes of one build step. Layers are read-only and identified by their SHA-256 digest, so a host stores and pulls an equal layer only once.',
  },
  {
    id: 'overlayfs',
    term: 'overlayfs',
    definition:
      'The Linux union filesystem that stacks the read-only image layers and one writable layer into one directory tree. A write to an image file first copies the file to the writable layer.',
  },
  {
    id: 'container-writable-layer',
    term: 'Writable container layer',
    definition:
      'The top overlayfs layer that belongs to one container. It holds every file that the container creates or changes. It disappears when the container is removed.',
  },
  {
    id: 'whiteout-file',
    term: 'Whiteout file',
    definition:
      'A marker in a later layer that hides a file from an earlier layer. The file is not deleted: its bytes stay in the earlier layer tar.',
  },
  {
    id: 'build-context',
    term: 'Build context',
    definition:
      'The set of files that the build client sends to the builder. Only files in the context can be copied into the image.',
  },
  {
    id: 'dockerignore',
    term: '.dockerignore',
    definition:
      'A file at the root of the build context that lists paths to keep out of the context, such as `.git`, `.env`, and local `node_modules`.',
  },
  {
    id: 'build-cache',
    term: 'Build cache',
    definition:
      'Stored results of earlier build steps. The builder reuses a step when its instruction, its parent step, and its inputs are unchanged.',
  },
  {
    id: 'cache-miss-cascade',
    term: 'Cache miss cascade',
    definition:
      'The rule that a cache miss on one build step makes every later step in the same stage run again. This happens even when those later steps did not change.',
  },
  {
    id: 'buildkit',
    term: 'BuildKit',
    definition:
      'The default image builder of Docker Engine 23 and later, also used by `docker buildx`. It runs independent stages in parallel, supports secret mounts, and can export the cache to a registry.',
  },
  {
    id: 'build-secret-mount',
    term: 'Build secret mount',
    definition:
      'A BuildKit feature (`RUN --mount=type=secret`) that gives a secret file or variable to one build step. The secret is written to no layer and to no history entry.',
  },
  {
    id: 'multi-stage-build',
    term: 'Multi-stage build',
    definition:
      'A Dockerfile with more than one `FROM`. Early stages compile and install. The final stage copies only the run-time output, so build tools and build inputs stay out of the shipped image.',
  },
  {
    id: 'registry-build-cache',
    term: 'Registry build cache',
    definition:
      'Build cache that BuildKit exports to an image registry (`--cache-to type=registry`) and imports in a later build (`--cache-from`). It lets ephemeral CI runners reuse earlier steps.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd15-1-image-anatomy',
    title: 'What an image is',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'reg', kind: 'datastore', label: 'ECR registry', sub: 'orders-api', col: 0, row: 0 },
      { id: 'man', kind: 'note', label: 'manifest', sub: 'sha256:7c1e…', col: 1, row: 0 },
      { id: 'cfg', kind: 'note', label: 'config', sub: 'env, cmd, history', col: 2, row: 0 },
      { id: 'l1', kind: 'datastore', label: 'layer 1', sub: 'Debian files', col: 0, row: 1 },
      { id: 'l2', kind: 'datastore', label: 'layer 2', sub: 'Node.js runtime', col: 1, row: 1 },
      { id: 'l3', kind: 'datastore', label: 'layer 3', sub: 'node_modules', col: 2, row: 1 },
      { id: 'l4', kind: 'datastore', label: 'layer 4', sub: 'dist/', col: 3, row: 1 },
      { id: 'wr', kind: 'process', label: 'writable layer', sub: 'one per container', col: 1, row: 2 },
      { id: 'proc', kind: 'process', label: 'node process', sub: 'sees merged view', col: 2, row: 2 },
    ],
    edges: [
      { id: 'e-reg', from: 'reg', to: 'man', kind: 'link', label: 'stores' },
      { id: 'e-cfg', from: 'man', to: 'cfg', kind: 'link', label: 'digest' },
      { id: 'e-l1', from: 'man', to: 'l1', kind: 'link' },
      { id: 'e-l2', from: 'man', to: 'l2', kind: 'link' },
      { id: 'e-l3', from: 'man', to: 'l3', kind: 'link' },
      { id: 'e-l4', from: 'man', to: 'l4', kind: 'link' },
      { id: 'e-wr', from: 'wr', to: 'l2', kind: 'link', label: 'overlayfs' },
      { id: 'e-proc', from: 'proc', to: 'wr', kind: 'sync', label: 'writes' },
    ],
    groups: [
      { id: 'g-img', label: 'image, read-only', col: 0, row: 1, w: 4, h: 1 },
      { id: 'g-ctr', label: 'container', col: 1, row: 2, w: 2, h: 1 },
    ],
  },
  {
    id: 'd15-1-layer-leak',
    title: 'A later rm does not remove a file',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'df', kind: 'service', label: 'Dockerfile', sub: 'agent output', col: 0, row: 0 },
      { id: 'l4', kind: 'datastore', label: 'layer 4', sub: 'COPY .npmrc', col: 1, row: 0 },
      { id: 'l6', kind: 'datastore', label: 'layer 6', sub: 'whiteout .npmrc', col: 2, row: 0 },
      { id: 'view', kind: 'note', label: 'merged view', sub: 'no .npmrc', col: 3, row: 0 },
      { id: 'att', kind: 'external', label: 'pull access', sub: 'any reader', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'df', to: 'l4', kind: 'sync', label: 'step 4' },
      { id: 'e2', from: 'l4', to: 'l6', kind: 'link', label: 'stacked' },
      { id: 'e3', from: 'l6', to: 'view', kind: 'link', label: 'hides file' },
      { id: 'e4', from: 'att', to: 'l4', kind: 'sync', label: 'extract tar' },
    ],
    steps: [
      {
        caption: 'Step 4 copies `.npmrc` with the npm token into the image. The builder writes the file into the tar of layer 4.',
        active: ['df', 'l4', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'Step 6 runs `rm .npmrc`. The builder cannot change layer 4, so it writes a whiteout marker into layer 6.',
        active: ['l4', 'l6', 'e2'],
      },
      {
        caption: 'In the running container, overlayfs hides the file. `ls` shows no `.npmrc`, and a quick review sees a clean image.',
        active: ['l6', 'view', 'e3'],
      },
      {
        caption: 'Anybody with pull access downloads layer 4 and extracts the tar. The token is there, in plain text.',
        active: ['att', 'l4', 'e4'],
        failed: ['l4'],
        packet: 'e4',
      },
    ],
  },
  {
    id: 'd15-1-cache-chain',
    title: 'Step order decides what a change rebuilds',
    cols: 2,
    rows: 4,
    nodes: [
      { id: 'a1', kind: 'process', label: 'FROM node:24', sub: 'cached', col: 0, row: 0 },
      { id: 'a2', kind: 'process', label: 'COPY . .', sub: 'miss', col: 0, row: 1 },
      { id: 'a3', kind: 'process', label: 'RUN npm ci', sub: 'runs, 6 min', col: 0, row: 2 },
      { id: 'a4', kind: 'process', label: 'RUN build', sub: 'runs', col: 0, row: 3 },
      { id: 'b1', kind: 'process', label: 'COPY lockfile', sub: 'cached', col: 1, row: 0 },
      { id: 'b2', kind: 'process', label: 'RUN npm ci', sub: 'cached', col: 1, row: 1 },
      { id: 'b3', kind: 'process', label: 'COPY src', sub: 'miss', col: 1, row: 2 },
      { id: 'b4', kind: 'process', label: 'RUN build', sub: 'runs, 30 s', col: 1, row: 3 },
    ],
    edges: [
      { id: 'ea1', from: 'a1', to: 'a2', kind: 'sync' },
      { id: 'ea2', from: 'a2', to: 'a3', kind: 'sync', label: 'miss cascades' },
      { id: 'ea3', from: 'a3', to: 'a4', kind: 'sync', label: 'miss cascades' },
      { id: 'eb1', from: 'b1', to: 'b2', kind: 'sync' },
      { id: 'eb2', from: 'b2', to: 'b3', kind: 'sync' },
      { id: 'eb3', from: 'b3', to: 'b4', kind: 'sync', label: 'miss cascades' },
    ],
    groups: [
      { id: 'g-a', label: 'agent order', col: 0, row: 0, w: 1, h: 4 },
      { id: 'g-b', label: 'fixed order', col: 1, row: 0, w: 1, h: 4 },
    ],
    steps: [
      {
        caption: 'A developer changes one line in `src/`. In the agent order, `COPY . .` copies the whole repository, so its checksum changes.',
        active: ['a1', 'a2', 'ea1'],
        failed: ['a2'],
      },
      {
        caption: 'Every later step must run again: the full dependency install and the build. The build takes about 9 minutes.',
        active: ['a2', 'a3', 'a4', 'ea2', 'ea3'],
        failed: ['a3', 'a4'],
        packet: 'ea2',
      },
      {
        caption: 'In the fixed order, the lockfile copy and the install come first. Their inputs did not change, so they show `CACHED`.',
        active: ['b1', 'b2', 'eb1'],
      },
      {
        caption: 'Only the source copy and the build run again. The build takes less than 1 minute.',
        active: ['b3', 'b4', 'eb3'],
        failed: ['b3'],
        packet: 'eb3',
      },
    ],
  },
  {
    id: 'd15-1-multistage',
    title: 'Build stage and runtime stage',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'sec', kind: 'external', label: 'npm token', sub: 'secret mount', col: 0, row: 0 },
      { id: 'ci', kind: 'process', label: 'RUN npm ci', sub: 'all deps', col: 1, row: 0 },
      { id: 'bld', kind: 'process', label: 'RUN build', sub: 'tsc, prune', col: 1, row: 1 },
      { id: 'rt', kind: 'service', label: 'node:24-slim', sub: 'final image', col: 3, row: 0 },
      { id: 'files', kind: 'datastore', label: 'dist + prod deps', sub: 'no token', col: 3, row: 1 },
    ],
    edges: [
      { id: 'e-sec', from: 'sec', to: 'ci', kind: 'async', label: 'one step only' },
      { id: 'e-ci', from: 'ci', to: 'bld', kind: 'sync' },
      { id: 'e-copy', from: 'bld', to: 'files', kind: 'sync', label: 'COPY --from' },
      { id: 'e-rt', from: 'rt', to: 'files', kind: 'link' },
    ],
    groups: [
      { id: 'g-build', label: 'build stage', col: 0, row: 0, w: 2, h: 2 },
      { id: 'g-run', label: 'runtime stage', col: 3, row: 0, w: 1, h: 2 },
    ],
  },
  {
    id: 'd15-1-pull-path',
    title: 'Image size adds start delay on a new host',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'reg', kind: 'datastore', label: 'ECR', sub: 'compressed layers', col: 0, row: 0 },
      { id: 'host', kind: 'service', label: 'new host', sub: 'empty image cache', col: 1, row: 0 },
      { id: 'disk', kind: 'datastore', label: 'local disk', sub: 'unpacked layers', col: 2, row: 0 },
      { id: 'ctr', kind: 'process', label: 'container', sub: 'process starts', col: 3, row: 0 },
      { id: 'n', kind: 'note', label: 'MB ÷ MB/s', sub: '+ extract time', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e-pull', from: 'reg', to: 'host', kind: 'sync', label: 'pull' },
      { id: 'e-ext', from: 'host', to: 'disk', kind: 'sync', label: 'extract' },
      { id: 'e-start', from: 'disk', to: 'ctr', kind: 'sync', label: 'start' },
    ],
  },
];

export const lesson: Lesson = {
  id: '15.1',
  title: 'Images, layers, and build cache',
  minutes: 22,
  objectives: [
    'Find layer-order defects that slow builds or leak secrets into a layer.',
    'Predict which build steps run again after a change to one source file or to the lockfile.',
    'Estimate the extra start delay that a large image adds when a new host pulls it.',
  ],
  pretest: [
    {
      id: '15.1.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A Dockerfile has these steps in order: `FROM node:24`, `COPY . .`, `RUN npm ci`, `RUN npm run build`. A developer changes one line in `src/orders.ts`. The builder has a warm cache. Which steps run again?',
      options: [
        {
          id: 'a',
          text: '`COPY . .`, `RUN npm ci`, and `RUN npm run build`.',
          correct: true,
          why: 'The copied files changed, so the checksum of `COPY . .` changed. A miss on one step makes every later step run again, including the full install.',
        },
        {
          id: 'b',
          text: 'Only `RUN npm run build`, because the dependencies did not change.',
          correct: false,
          why: 'The builder does not know which files a `RUN` step reads. It only compares the instruction and the parent step. The parent step changed, so `npm ci` runs again.',
        },
        {
          id: 'c',
          text: 'Only `COPY . .`, because the other instructions are the same text.',
          correct: false,
          why: 'Equal instruction text is not enough. Each step depends on the result of the step before it. A new parent result is a cache miss for every child step.',
        },
        {
          id: 'd',
          text: 'All four steps, because any change starts a clean build.',
          correct: false,
          why: 'The `FROM` step and its layers are unchanged, so the builder reuses them. Only the steps from the first miss onward run again.',
        },
      ],
      explanation:
        'The build cache is a chain. A miss cascades down the chain. Put the steps whose inputs change rarely at the top.',
    },
    {
      id: '15.1.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'Step 4 of a Dockerfile copies `.npmrc` with an npm token into the image. Step 6 runs `rm .npmrc`. A user can pull the image but cannot start it. Can that user read the token?',
      options: [
        {
          id: 'a',
          text: 'Yes. The token is in the tar of the layer from step 4, and the user can download and extract that layer.',
          correct: true,
          why: 'Layers only add. Step 6 adds a whiteout marker that hides the file in the running container, but the bytes stay in the earlier layer.',
        },
        {
          id: 'b',
          text: 'No. The file is deleted, so the final image does not contain it.',
          correct: false,
          why: 'This mistake is common in agent output. The final view hides the file, but the image still ships every layer, and each layer is a plain tar.',
        },
        {
          id: 'c',
          text: 'Only if the user starts a container with root access.',
          correct: false,
          why: 'No container is necessary. A registry client can download any layer by its digest and read it with `tar`.',
        },
      ],
      explanation:
        'A later step cannot remove bytes from an earlier layer. Never let a secret reach a layer, the image config, or the build history.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'An agent wrote the Dockerfile for the `orders-api` service. CI builds take 9 minutes on every commit, also for a one-line change. The image is 1.3 GB, and each scale-out waits for the pull on new hosts.',
    },
    {
      kind: 'p',
      text: 'Then the registry scanner reports an npm token with publish rights in layer 4 of the image. The Dockerfile has `RUN rm .npmrc` in layer 6, so the agent says the token is gone. You must decide if the token leaked, fix the build, and approve the next Dockerfile.',
    },
  ],
  segments: [
    {
      id: '15.1.s1',
      heading: 'Image anatomy',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:oci-image|OCI image}} has three parts. The {{term:image-manifest|manifest}} lists the parts by digest. The {{term:image-config|image config}} holds the environment, the start command, the user, and the build history. Each {{term:image-layer|layer}} is a compressed tar file with the file changes of one build step.',
        },
        {
          kind: 'p',
          text: 'Each part has a SHA-256 digest, as lesson 03.6 teaches for hashes. Two images that share a base share its layers, so a host stores and pulls them once. At run time, {{term:overlayfs}} stacks the read-only layers. It adds one {{term:container-writable-layer|writable layer}} for each container.',
        },
        { kind: 'diagram', diagramId: 'd15-1-image-anatomy', caption: 'The manifest points to the config and to each layer. The container adds one writable layer on top.' },
        {
          kind: 'ask',
          question: 'Ten containers on one host run the same image. How many copies of the image layers are on the disk?',
          answer:
            'One copy. All ten containers share the read-only layers. Each container has only its own writable layer, which holds the files that it creates or changes.',
        },
      ],
    },
    {
      id: '15.1.s2',
      heading: 'Layers only add',
      blocks: [
        {
          kind: 'p',
          text: 'A build step cannot change an earlier layer. When a later step deletes a file, the builder writes a {{term:whiteout-file|whiteout file}} into the new layer. The running container does not show the file, but its bytes stay in the earlier tar.',
        },
        { kind: 'diagram', diagramId: 'd15-1-layer-leak', caption: 'Step through the leak: the file is hidden, not removed.' },
        {
          kind: 'p',
          text: 'Values from `ARG` and `ENV` also stay in the image. `ENV` values go into the image config. A build argument that a `RUN` step uses appears in the build history, for example `RUN |1 NPM_TOKEN=npm_9fQ… /bin/sh -c npm ci`. `docker history --no-trunc` shows it to anybody with pull access.',
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'A secret in a layer, in the config, or in the history is a leaked secret. Copies already exist in the registry, in CI caches, and on every host that pulled the image. Revoke the secret first. A rebuild alone does not remove the copies.',
        },
      ],
    },
    {
      id: '15.1.s3',
      heading: 'The build cache is a chain',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:build-cache|build cache}} reuses a step when the instruction, the parent step, and the inputs are unchanged. For `COPY` and `ADD`, the input is a checksum of the copied files. For `RUN`, the input is only the command text, so the builder does not see a changed package index on the internet.',
        },
        {
          kind: 'p',
          text: 'A miss makes every later step in the stage run again. This is the {{term:cache-miss-cascade|cache miss cascade}}. Put the steps that change rarely at the top: the base image, OS packages, the lockfile copy, and the dependency install. Put the source copy near the end.',
        },
        { kind: 'diagram', diagramId: 'd15-1-cache-chain', caption: 'Step through a one-line source change in both orders.' },
        {
          kind: 'ask',
          question: 'In the fixed order, a developer adds one package. Which steps run again?',
          answer:
            'The lockfile changes, so `COPY lockfile` misses. Then `npm ci`, the source copy, and the build all run again. This is correct: a new dependency needs a new install. The order makes only dependency changes pay for the install.',
        },
      ],
    },
    {
      id: '15.1.s4',
      heading: 'Build context, secrets, and stages',
      blocks: [
        {
          kind: 'p',
          text: 'The {{term:build-context|build context}} is every file that the client sends to the builder. A `{{term:dockerignore|.dockerignore}}` file keeps paths out of it. Exclude at least `.git`, `.env`, and the local `node_modules`, which can hold binaries built for a laptop and not for Linux.',
        },
        {
          kind: 'p',
          text: '{{term:buildkit|BuildKit}}, the default builder in Docker Engine 23 and later, has a {{term:build-secret-mount|secret mount}}. It gives a secret to one `RUN` step as a file or a variable. The secret goes into no layer and no history entry.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'Secret mount for a private npm registry',
            language: 'dockerfile',
            lines: [
              '# syntax=docker/dockerfile:1',
              'RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \\',
              '    --mount=type=cache,target=/root/.npm \\',
              '    npm ci',
              '',
              '# CI: docker buildx build --secret id=npmrc,src=$HOME/.npmrc .',
            ],
          },
        },
        {
          kind: 'p',
          text: 'A {{term:multi-stage-build|multi-stage build}} installs and compiles in a build stage. The final stage starts from a small base and copies only `dist/` and the production dependencies. The compiler, the dev dependencies, and the source stay in the build stage.',
        },
        { kind: 'diagram', diagramId: 'd15-1-multistage', caption: 'The secret reaches one step of the build stage. Only the run-time files reach the final image.' },
      ],
    },
    {
      id: '15.1.s5',
      heading: 'Cache in CI and the cost of size',
      blocks: [
        {
          kind: 'p',
          text: 'Ephemeral CI runners start with an empty local cache, so every step misses. Export the cache to the registry with `--cache-to type=registry,ref=…:buildcache,mode=max`, and import it with `--cache-from`. This is a {{term:registry-build-cache|registry build cache}}. The `mode=max` option also exports the steps of the build stage. Some registries, such as Amazon ECR, also need the options `image-manifest=true,oci-mediatypes=true`.',
        },
        {
          kind: 'p',
          text: 'Image size costs time on each new host. The host pulls the compressed layers, then extracts them to disk. Fargate does not cache images between tasks, so every task start pays the full pull. Size also adds registry storage and data transfer cost; lesson 16.6 adds the numbers.',
        },
        { kind: 'diagram', diagramId: 'd15-1-pull-path', caption: 'Pull time is about compressed size divided by throughput. Extraction adds more.' },
        {
          kind: 'table',
          head: ['Image', 'Compressed size', 'Pull at 60 MB/s', 'Typical cause'],
          rows: [
            ['Single stage, `node:24`, dev deps', '600 MB', 'about 10 s', 'Build tools and dev dependencies ship'],
            ['Multi-stage, `node:24-slim`', '90 MB', 'about 1.5 s', 'Runtime files only'],
            ['Multi-stage, distroless', '60 MB', 'about 1 s', 'No shell, no package manager (15.5)'],
          ],
        },
      ],
    },
  ],
  worked: {
    title: 'Rewrite the orders-api Dockerfile',
    problem: [
      {
        kind: 'p',
        text: 'Make a source change rebuild in under 1 minute, and keep every secret out of the layers and the history. Then estimate the pull time of the old and new image.',
      },
      {
        kind: 'artifact',
        artifact: {
          title: 'orders-api/Dockerfile (agent output, before)',
          language: 'dockerfile',
          lines: [
            'FROM node:24',
            'WORKDIR /app',
            'COPY . .',
            'COPY .npmrc .npmrc',
            'RUN npm ci',
            'RUN rm .npmrc',
            'RUN npm run build',
            'CMD ["node", "dist/server.js"]',
          ],
        },
      },
    ],
    steps: [
      {
        text: 'List each step and its input. `COPY . .` reads the whole repository. `RUN npm ci` reads the lockfile and the private registry. `RUN npm run build` reads the source.',
        fade: 0,
      },
      {
        text: 'Mark what changes on each commit: the source. The lockfile changes only when a dependency changes. So `COPY . .` on line 3 misses on every commit and starts the cascade.',
        fade: 0,
      },
      {
        text: 'Move `COPY package.json package-lock.json ./` and `RUN npm ci` above the source copy. Then the install runs only when the lockfile changes.',
        fade: 1,
      },
      {
        text: 'Delete lines 4 and 6. Give the token to the install step with `RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci`. Revoke the leaked token now.',
        fade: 1,
      },
      {
        text: 'Add a final stage `FROM node:24-slim`. Copy `dist/` and the pruned `node_modules` from the build stage with `COPY --from=build`.',
        fade: 0,
      },
      {
        text: 'Add `.dockerignore` with `.git`, `.env`, `.npmrc`, `node_modules`, and `*.log`. Without `.npmrc` in it, `COPY . .` still copies the token file. In CI, add `--cache-from` and `--cache-to type=registry,mode=max`.',
        fade: 0,
      },
      {
        text: 'Estimate the pull: 600 MB compressed at 60 MB/s is 10 s. The new image is 70 MB, about 1.2 s. Extraction adds time to both.',
        fade: 2,
      },
    ],
    result:
      'A source change now rebuilds only the source copy and the build, under 1 minute with the registry cache. No secret reaches a layer or the history. Each new host saves about 9 s of pull time.',
  },
  failureModes: [
    {
      title: 'Secret in an image',
      symptom: 'A scanner or a security report finds a credential in an image that is already in the registry.',
      signals:
        'A scanner finding names a layer digest. `docker history --no-trunc` shows `NPM_TOKEN=npm_…` in a `RUN` line. The build log has `WARN: SecretsUsedInArgOrEnv: Do not use ARG or ENV instructions for sensitive data (ARG "NPM_TOKEN")`.',
      fix: 'Revoke the token first, because copies exist in the registry and in host caches. Rebuild with a secret mount. Delete the old image digests, and check the token audit log for use after the leak.',
    },
    {
      title: 'The cache never hits',
      symptom: 'Every CI build takes the same 9 minutes, also for a one-line change.',
      signals:
        'No step shows `CACHED` in the BuildKit log. The log shows `#9 [5/7] RUN npm ci` with `#9 DONE 361.2s` on every build. The runners are ephemeral, and the build command has no `--cache-from`.',
      fix: 'Copy the lockfile before the source. Import and export a registry cache on ephemeral runners. Check the next build log for `CACHED` on the install step.',
    },
    {
      title: 'Context bloat and foreign binaries',
      symptom: 'Local builds are slow, and the service crashes at start after a build on a laptop.',
      signals:
        'The build log shows `transferring context: 2.10GB`. The service exits with `Error: /app/node_modules/bcrypt/lib/binding/napi-v3/bcrypt_lib.node: invalid ELF header`. A `node_modules` built on macOS replaced the Linux install.',
      fix: 'Add `node_modules`, `.git`, and `.env` to `.dockerignore`. Install dependencies inside the build, never copy them from the host.',
    },
  ],
  drill: {
    id: '15.1.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'a'],
    prompt:
      'An agent opened a pull request: "Speed up orders-api image build and use the private registry." Review the Dockerfile, the `.dockerignore`, and the CI command. Mark every line with a defect.',
    artifact: {
      title: 'orders-api: Dockerfile, .dockerignore, .github/workflows/build.yml (excerpt)',
      language: 'dockerfile',
      lines: [
        '# syntax=docker/dockerfile:1',
        'FROM node:24-bookworm-slim',
        'ARG NPM_TOKEN',
        'WORKDIR /app',
        'ENV NODE_ENV=production',
        'COPY . .',
        'RUN echo "@acme:registry=https://npm.pkg.github.com" > .npmrc \\',
        ' && echo "//npm.pkg.github.com/:_authToken=${NPM_TOKEN}" >> .npmrc \\',
        ' && npm ci --include=dev \\',
        ' && npm cache clean --force \\',
        ' && rm -f .npmrc',
        'RUN npm run build && npm prune --omit=dev',
        'EXPOSE 8080',
        'CMD ["node", "dist/server.js"]',
        '',
        '# .dockerignore',
        '.git',
        'node_modules',
        '.env',
        '*.log',
        '',
        '# build.yml, step "build image"',
        'docker buildx build \\',
        '  --build-arg NPM_TOKEN=${{ secrets.NPM_TOKEN }} \\',
        '  --cache-from type=registry,ref=$ECR/orders-api:buildcache \\',
        '  --cache-to type=registry,ref=$ECR/orders-api:buildcache,mode=max,image-manifest=true,oci-mediatypes=true \\',
        '  -t $ECR/orders-api:$GITHUB_SHA --push .',
      ],
    },
    defects: [
      {
        lines: [3, 8, 24],
        title: 'The npm token goes in as a build argument, so it is in the image history.',
        why: 'A build argument that a `RUN` step uses is recorded in the build history of the image, for example `RUN |1 NPM_TOKEN=…`. The `rm -f .npmrc` removes the file, but not the history entry. Anybody with pull access can read the token.',
        fix: 'Delete the `ARG` and the `--build-arg`. Use `RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci` and pass `--secret id=npmrc,src=…` in CI. Revoke the current token.',
      },
      {
        lines: [9, 12],
        title: 'The dev dependencies ship in the image, because the prune runs in a later layer.',
        why: 'Line 9 writes all dependencies, dev dependencies included, into the layer of the install step. The prune on line 12 adds only whiteouts in a new layer. The bytes of the dev dependencies, the source, and the compiler still ship, so the image stays large.',
        fix: 'Use a multi-stage build. Install, build, and prune in a build stage. Copy only `dist/` and the pruned `node_modules` to a slim final stage.',
      },
      {
        lines: [6],
        title: 'The full source copy comes before the dependency install.',
        why: 'Every commit changes the copied files, so the install step misses the cache on every build. The registry cache cannot help, because the parent step differs each time. Builds stay slow.',
        fix: 'Copy `package.json` and `package-lock.json` first, run the install, then `COPY . .` before the build step.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: '`npm cache clean --force` runs in the same `RUN` step as the install. The cache files are deleted before the layer is written, so they never reach a layer. This is correct.',
      },
      {
        lines: [25, 26],
        why: 'The registry cache import and export with `mode=max` is correct for ephemeral runners. ECR needs the `image-manifest=true` option, and it is present. The cache flags are not the leak: the token leaks through the build argument.',
      },
    ],
    explanation:
      'All three defects pass a quick read. The `rm -f .npmrc` looks like cleanup, but the token is in the history, not in a file. The prune looks like a size fix, but a later layer cannot remove bytes. The registry cache flags look like a speed fix, but the step order defeats them. Check where each secret goes, where the first cache miss is, and which layer holds each file.',
  },
  retrieval: [
    {
      id: '15.1.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A deploy starts 40 new Fargate tasks. Fargate does not cache images between tasks. The image is 750 MB compressed, and each task pulls at about 75 MB/s. Extraction adds about half of the pull time. Estimate the seconds from task start to process start that the image adds.',
      unit: 's',
      answer: 15,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Pull time: 750 MB ÷ 75 MB/s = 10 s.',
        'Extraction: about half of the pull time, 5 s.',
        'Total: about 15 s for each task. The tasks pull in parallel, so the deploy waits about 15 s, not 40 × 15 s.',
      ],
      explanation:
        'Pull time grows with compressed size, and every task on a host with no cache pays it. A 90 MB image would add under 2 s. Size matters most at scale-out, when new capacity is needed fast.',
    },
    {
      id: '15.1.r2',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A Dockerfile copies `package.json` and `package-lock.json`, runs `npm ci`, then copies `src/` and runs the build. The cache is warm. A developer upgrades one dependency, and the lockfile changes. Which steps run again?',
      options: [
        {
          id: 'a',
          text: 'The lockfile copy, `npm ci`, the source copy, and the build.',
          correct: true,
          why: 'The lockfile copy misses because its checksum changed. The miss cascades to every later step in the stage, even if `src/` is unchanged.',
        },
        {
          id: 'b',
          text: 'Only the lockfile copy and `npm ci`.',
          correct: false,
          why: 'The source copy depends on its parent step, and the parent changed. The builder must run it and the build again.',
        },
        {
          id: 'c',
          text: 'Only `npm ci`, because `COPY` steps are always fast.',
          correct: false,
          why: 'The speed of a step does not decide reuse. The changed checksum of the lockfile copy is the first miss.',
        },
        {
          id: 'd',
          text: 'No steps, because the cache stores results per package.',
          correct: false,
          why: 'The image build cache works per step, not per package. A package-level cache needs a cache mount such as `--mount=type=cache,target=/root/.npm`.',
        },
      ],
      explanation:
        'A dependency change must pay for the install. A source-only change must not. The step order decides which change pays for which steps.',
    },
    {
      id: '15.1.r3',
      type: 'order',
      exercise: 'order',
      proofs: ['b'],
      prompt: 'Put the steps of a Node.js build stage in the order that gives the most cache reuse.',
      items: [
        { id: 'a', text: '`FROM node:24-bookworm-slim AS build`' },
        { id: 'b', text: 'Install OS build packages with `apt-get`.' },
        { id: 'c', text: 'Copy `package.json` and `package-lock.json`.' },
        { id: 'd', text: 'Run `npm ci` with a secret mount for the private registry.' },
        { id: 'e', text: 'Copy `src/` and `tsconfig.json`.' },
        { id: 'f', text: 'Run the build and `npm prune --omit=dev`.' },
      ],
      explanation:
        'Order by change rate: the base changes least, then OS packages, then the lockfile, then the source. Each step reuses the cache until the first step whose input changed.',
    },
    {
      id: '15.1.r4',
      type: 'choice',
      exercise: 'recall',
      proofs: ['e', 'b'],
      prompt:
        'A scanner finds a cloud access key in layer 3 of an image that production pulled last week. What do you do first?',
      options: [
        {
          id: 'a',
          text: 'Revoke the key, then check its use in the audit log, then rebuild without it.',
          correct: true,
          why: 'Copies of the layer are in the registry, in CI caches, and on every host that pulled it. Only revocation makes the copies useless.',
        },
        {
          id: 'b',
          text: 'Add `RUN rm` for the key file and push a new image.',
          correct: false,
          why: 'A later step adds only a whiteout. The key stays in layer 3 of the new image too, and the old image is still in the registry.',
        },
        {
          id: 'c',
          text: 'Delete the image from the registry.',
          correct: false,
          why: 'This removes one copy. Hosts and CI caches still have the layer, and anybody who pulled it still has the key. Delete it later, after revocation.',
        },
        {
          id: 'd',
          text: 'Make the registry repository private.',
          correct: false,
          why: 'The people and systems that already had pull access keep their copies. The key stays valid until you revoke it.',
        },
      ],
      explanation:
        'Treat a secret in an image as a leaked secret. Revoke first, check for use, then fix the build so that the secret goes through a secret mount.',
    },
    {
      id: '15.1.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'A team moves its CI to ephemeral runners that start empty for each job. The Dockerfile has a good step order. The build command has no cache flags. What happens to build time?',
      options: [
        {
          id: 'a',
          text: 'Every build runs every step, because each runner starts with an empty cache.',
          correct: true,
          why: 'The step order only helps when a cache exists. An empty runner has no earlier results, so it must import them from the registry with `--cache-from`.',
        },
        {
          id: 'b',
          text: 'Build time stays the same, because the base image is cached in the registry.',
          correct: false,
          why: 'The base image is pulled, not built. The install and build steps have no stored result on a new runner.',
        },
        {
          id: 'c',
          text: 'Builds get faster, because a clean runner has no stale cache.',
          correct: false,
          why: 'A clean runner has no cache at all. Stale cache is not a cause of slow builds.',
        },
      ],
      explanation:
        'Ephemeral runners need a remote cache. Use `--cache-from` and `--cache-to type=registry,mode=max`, or the cache backend of your CI system.',
    },
  ],
  checklist: [
    'The lockfile copy and the dependency install come before the source copy.',
    'No secret goes through `COPY`, `ARG`, or `ENV`. A private registry token uses a secret mount.',
    '`.dockerignore` excludes `.git`, `.env`, `.npmrc`, and the local `node_modules`.',
    'The final stage holds only the run-time files: `dist/`, production dependencies, and the runtime.',
    'CI imports and exports a build cache when the runners are ephemeral.',
  ],
  glossary: [
    'oci-image',
    'image-manifest',
    'image-config',
    'image-layer',
    'overlayfs',
    'container-writable-layer',
    'whiteout-file',
    'build-context',
    'dockerignore',
    'build-cache',
    'cache-miss-cascade',
    'buildkit',
    'build-secret-mount',
    'multi-stage-build',
    'registry-build-cache',
  ],
};
