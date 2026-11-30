import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'document-store',
    term: 'Document store',
    definition:
      'A data store that keeps each record as a nested document, such as JSON or BSON. One read returns the full document, and a write to one document is atomic.',
    aws: 'Amazon DocumentDB (MongoDB-compatible)',
    gcp: 'Firestore',
    azure: 'Azure Cosmos DB for MongoDB',
  },
  {
    id: 'document-aggregate',
    term: 'Aggregate (document model)',
    definition:
      'A group of data that the service reads and changes as one unit, such as an order with its line items. A document store keeps one aggregate in one document.',
  },
  {
    id: 'document-embedding',
    term: 'Embedding',
    definition:
      'Keeping child data inside the parent document, as a subdocument or an array. Use it when the data is read together, changes together, and has a small upper bound.',
  },
  {
    id: 'document-referencing',
    term: 'Referencing',
    definition:
      'Keeping child data in a separate collection, with the parent id in each child. Use it when the child list has no bound, or when another part of the system changes it.',
  },
  {
    id: 'single-document-atomicity',
    term: 'Single-document atomicity',
    definition:
      'The guarantee that one write to one document applies completely or not at all, and that no reader sees half of it. Writes across documents need a multi-document transaction.',
  },
  {
    id: 'unbounded-array',
    term: 'Unbounded array',
    definition:
      'An array in a document that grows with each event and has no upper limit. Each read and each write get slower, and the document finally reaches the size limit.',
  },
  {
    id: 'bucket-pattern',
    term: 'Bucket pattern',
    definition:
      'A model that splits a growing list into many documents, one per parent per time window or per fixed count. Example: one document per chat channel per hour.',
  },
  {
    id: 'multikey-index',
    term: 'Multikey index',
    definition:
      'A MongoDB index on an array field. It stores one index entry for each element of the array, so it grows with the total number of elements.',
  },
  {
    id: 'query-operator-injection',
    term: 'Query-operator injection',
    definition:
      'An attack that sends an object such as `{"$ne": null}` where the code expects a string. If the code puts the value into a filter, the operator changes the meaning of the query.',
  },
  {
    id: 'bson',
    term: 'BSON',
    definition:
      'The binary document format of MongoDB. It adds types such as dates, 64-bit integers, and decimals to the JSON model. One BSON document can have at most 16 MB.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-2-document-shape',
    title: 'One order document and one referenced collection',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'o', kind: 'datastore', label: 'orders', sub: 'one doc per order', col: 0, row: 1 },
      { id: 'f1', kind: 'note', label: '_id, customerId', sub: 'top-level fields', col: 1, row: 0 },
      { id: 'f2', kind: 'note', label: 'items[]', sub: 'max 100, embedded', col: 1, row: 1 },
      { id: 'f3', kind: 'note', label: 'statusHistory[]', sub: 'about 20, embedded', col: 1, row: 2 },
      { id: 'f4', kind: 'note', label: 'shipTo', sub: 'subdocument', col: 2, row: 0 },
      { id: 'c', kind: 'datastore', label: 'orderComments', sub: 'orderId, createdAt', col: 2, row: 2 },
    ],
    edges: [
      { id: 'l1', from: 'o', to: 'f1', kind: 'link' },
      { id: 'l2', from: 'o', to: 'f2', kind: 'link' },
      { id: 'l3', from: 'o', to: 'f3', kind: 'link' },
      { id: 'l4', from: 'f1', to: 'f4', kind: 'link' },
      { id: 'l5', from: 'o', to: 'c', kind: 'link', label: 'by orderId' },
    ],
  },
  {
    id: 'd10-2-bucket-pattern',
    title: 'Bucket pattern for chat messages',
    cols: 3,
    rows: 3,
    nodes: [
      { id: 'ch', kind: 'datastore', label: 'channels', sub: 'c-42 metadata', col: 0, row: 1 },
      { id: 'b1', kind: 'datastore', label: 'bucket 09:00', sub: 'c-42, 480 msgs', col: 2, row: 0 },
      { id: 'b2', kind: 'datastore', label: 'bucket 10:00', sub: 'c-42, 500 msgs', col: 2, row: 1 },
      { id: 'b3', kind: 'datastore', label: 'bucket 11:00', sub: 'c-42, 37 msgs', col: 2, row: 2 },
      { id: 'n', kind: 'note', label: 'max 500 per doc', sub: 'new bucket after', col: 1, row: 2 },
    ],
    edges: [
      { id: 'e1', from: 'ch', to: 'b1', kind: 'link' },
      { id: 'e2', from: 'ch', to: 'b2', kind: 'link' },
      { id: 'e3', from: 'ch', to: 'b3', kind: 'link', label: 'open bucket' },
    ],
  },
  {
    id: 'd10-2-operator-injection',
    title: 'Query-operator injection on password reset',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'atk', kind: 'client', label: 'attacker', col: 0, row: 0 },
      { id: 'svc', kind: 'service', label: 'auth service', sub: 'POST /reset', col: 1, row: 0 },
      { id: 'db', kind: 'datastore', label: 'users', sub: 'MongoDB', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'filter matches', sub: 'any pending token', col: 2, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'atk', to: 'svc', kind: 'sync', label: 'JSON body' },
      { id: 'e2', from: 'svc', to: 'db', kind: 'sync', label: 'findOne' },
      { id: 'e3', from: 'db', to: 'svc', kind: 'reply', label: 'user doc', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'The attacker sends `{"token": {"$ne": null}, "password": "..."}`. The JSON parser makes `token` an object, not a string.',
        active: ['atk', 'svc', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'The handler puts the value into the filter: `{ resetToken: { $ne: null } }`. The database reads it as an operator.',
        active: ['svc', 'db', 'e2'],
        packet: 'e2',
      },
      {
        caption: 'The filter matches the first user with any pending reset token. The handler sets the password of that user.',
        active: ['db', 'svc', 'e3', 'n'],
        packet: 'e3',
        failed: ['svc'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.2',
  title: 'Document stores',
  minutes: 20,
  objectives: [
    'Model a document for an access pattern. Identify unbounded document growth.',
    'Select embedding or referencing for a one-to-few and a one-to-many relation, from the read and write pattern.',
    'Find a query-operator injection in agent code that puts a request body field into a filter.',
  ],
  pretest: [
    {
      id: '10.2.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A chat service keeps each channel as one MongoDB document with a `messages` array. Each new message is added with `$push`. What happens to the busiest channel over months?',
      options: [
        {
          id: 'a',
          text: 'Reads and writes of that channel get slower as the document grows, and writes fail when it reaches 16 MB.',
          correct: true,
          why: 'Each read loads the full document, and each update writes a larger document. MongoDB rejects any document above 16 MB.',
        },
        {
          id: 'b',
          text: 'MongoDB moves old array elements to a new document when the array gets large.',
          correct: false,
          why: 'MongoDB never splits a document. The data model must do that, for example with buckets.',
        },
        {
          id: 'c',
          text: 'Performance stays the same, because `$push` appends without reading the array.',
          correct: false,
          why: 'The append is cheap to send, but the storage engine still writes the full, larger document, and every read loads all messages.',
        },
      ],
      explanation: 'A document has a hard size limit, and the cost of each read and write grows with its size long before the limit.',
    },
    {
      id: '10.2.p2',
      type: 'choice',
      exercise: 'predict',
      prompt:
        'A handler runs `users.findOne({ resetToken: req.body.token })`. The body is parsed JSON. What can an attacker send as `token` to match a user without knowing any token?',
      options: [
        {
          id: 'a',
          text: 'An object such as `{"$ne": null}`.',
          correct: true,
          why: 'The driver reads an object that starts with `$` as a query operator. The filter then matches any user whose token is not null.',
        },
        {
          id: 'b',
          text: "A string such as `' OR 1=1 --`.",
          correct: false,
          why: 'This is SQL injection. A MongoDB filter does not parse a string value as query syntax, so the string matches nothing.',
        },
        {
          id: 'c',
          text: 'Nothing. The MongoDB driver escapes every value.',
          correct: false,
          why: 'The driver sends the value as BSON with its structure. An object stays an object, with its operators.',
        },
      ],
      explanation: 'In a document store, the injection is in the structure of the value, not in a string. Check the type of every input value.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'A chat service keeps each channel as one MongoDB document with a `messages` array. The agent appends each new message with `$push`. The busiest channel reaches 14 MB, and its write p99 goes from 5 ms to 120 ms.',
    },
    {
      kind: 'artifact',
      artifact: {
        title: 'chat-api log, two weeks later',
        language: 'log',
        lines: [
          '{"level":"error","time":"2026-11-30T09:14:02.117Z","msg":"append failed","channel":"c-42","err":"MongoServerError: Resulting document after update is larger than 16777216","code":17419}',
        ],
      },
    },
    {
      kind: 'p',
      text: 'Nobody can post in channel `c-42`. The data model must change, and the large documents must move while users keep posting.',
    },
  ],
  segments: [
    {
      id: '10.2.s1',
      heading: 'The document model',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:document-store}} keeps one {{term:document-aggregate|aggregate}} together, such as an order and its line items. One read returns the full aggregate. MongoDB stores documents as {{term:bson|BSON}}, with a limit of 16 MB per document.',
        },
        { kind: 'diagram', diagramId: 'd10-2-document-shape', caption: 'The order keeps bounded data inside. Comments live in their own collection.' },
        {
          kind: 'p',
          text: 'A write to one document is atomic: this is {{term:single-document-atomicity}}. MongoDB also has multi-document transactions, but they cost more and hold locks for longer. A good model keeps the main write path inside one document.',
        },
      ],
    },
    {
      id: '10.2.s2',
      heading: 'Embed or reference: model from the access pattern',
      blocks: [
        {
          kind: 'p',
          text: 'Use {{term:document-embedding|embedding}} when the data is read together, changes together, and has a small upper bound. Use {{term:document-referencing|referencing}} when the child list has no bound, or when another part of the system changes it on its own.',
        },
        {
          kind: 'table',
          head: ['Relation', 'Upper bound', 'Read together', 'Updated alone', 'Choice'],
          rows: [
            ['Shipping address of a user', '1', 'Yes', 'No', 'Embed'],
            ['Line items of an order', '100 (product rule)', 'Yes', 'No', 'Embed'],
            ['Status history of an order', 'About 20', 'Yes', 'No', 'Embed'],
            ['Comments on a post', 'None', 'Only the last page', 'Yes, by other users', 'Reference'],
            ['Messages in a channel', 'None', 'Only recent ones', 'Yes', 'Reference or bucket'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Ask for the bound as a number. "A few" is not a bound. A product rule such as "at most 100 items" is a bound, and the code must enforce it.',
        },
      ],
    },
    {
      id: '10.2.s3',
      heading: 'Unbounded growth',
      blocks: [
        {
          kind: 'p',
          text: 'An {{term:unbounded-array}} grows with each event. The cost grows long before the limit. Each read loads the full document. Each update writes a larger document. A {{term:multikey-index}} on the array stores one entry per element.',
        },
        {
          kind: 'p',
          text: 'Size limits differ by store: MongoDB 16 MB, Firestore 1 MiB, and DynamoDB 400 KB per item. The fixes are a child collection keyed by parent id and time, or the {{term:bucket-pattern}}. If only the last N entries matter, use `$push` with `$each` and `$slice: -N`.',
        },
        { kind: 'diagram', diagramId: 'd10-2-bucket-pattern', caption: 'Each bucket holds one hour or at most 500 messages. A read loads only the recent buckets.' },
        {
          kind: 'ask',
          question: 'What happens to the read latency of a channel as its array doubles?',
          answer:
            'It roughly doubles, because each read moves the full document from disk or cache and over the network. Fewer documents fit in the cache, so the latency of other channels also grows.',
        },
      ],
    },
    {
      id: '10.2.s4',
      heading: 'Atomic in-place updates',
      blocks: [
        {
          kind: 'p',
          text: 'The operators `$inc`, `$set`, and `$push` change one document on the server, in one atomic step. Two concurrent `$inc` calls both count. A read in the service, a change in code, and a full replace can lose one of two concurrent writes.',
        },
        {
          kind: 'p',
          text: 'For a change that an operator cannot express, add a `version` field to the filter: `updateOne({ _id, version: 7 }, { $set: {...}, $inc: { version: 1 } })`. If another writer was first, `matchedCount` is 0, and the service reads again. This is the {{term:version-column}} fix from lesson 09.6. Lesson 10.4 shows the DynamoDB form.',
        },
      ],
    },
    {
      id: '10.2.s5',
      heading: 'Query-operator injection',
      blocks: [
        {
          kind: 'p',
          text: 'A JSON body can carry an object where the code expects a string. If the code puts `req.body.token` into a filter, an attacker can send `{"$ne": null}`. This is {{term:query-operator-injection}}. The filter then matches the first user with any pending reset token.',
        },
        { kind: 'diagram', diagramId: 'd10-2-operator-injection', caption: 'Step through the attack. No token is needed.' },
        {
          kind: 'list',
          items: [
            'Check that each filter value from a request is a string, or a number where you expect one.',
            'Reject any input key that starts with `$` or contains a dot.',
            'Use `$eq` for values from input: `{ resetToken: { $eq: token } }`.',
            'With Mongoose 6 or later, set `sanitizeFilter: true`.',
          ],
        },
        {
          kind: 'notice',
          level: 'warning',
          text: 'This defect gives account takeover on a password-reset path. A schema validator on the request body, such as a type check for `token`, stops it before the query.',
        },
      ],
    },
  ],
  worked: {
    title: 'Model the order document for the order page',
    problem: [
      {
        kind: 'p',
        text: 'The order page shows the line items, the status history, and the support comments. Model the document from the access patterns, and check its size.',
      },
    ],
    steps: [
      { text: 'List the access patterns: get order by id (500 per second), add a status change (rare), add a support comment (rare, no limit).', fade: 0 },
      { text: 'Line items: the product rule limits an order to 100 items, and the page reads them together. Embed.', fade: 0 },
      { text: 'Status history: at most about 20 changes, read together with the order. Embed.', fade: 1 },
      { text: 'Support comments: no upper bound, written by the tool of another team. Reference: collection `orderComments` with index `{ orderId: 1, createdAt: -1 }`.', fade: 1 },
      { text: 'Size check: 100 items × 300 bytes = 30 KB, plus about 2 KB of history. This is far below 16 MB.', fade: 2 },
      { text: 'Write the bound into the spec: "Reject an order with more than 100 items." The code must enforce it.', fade: 0 },
    ],
    result:
      'One order document holds items and history, at most about 32 KB. Comments are a referenced collection with an index on order id and time.',
  },
  failureModes: [
    {
      title: 'Document grows without a bound',
      symptom: 'Write latency of one parent grows over weeks. Later, all writes to that parent fail.',
      signals:
        'Document size and write p99 grow together. The cache hit ratio of the storage engine drops. Then `MongoServerError: Resulting document after update is larger than 16777216` (code 17419).',
      fix: 'Move the array to a child collection or to buckets. Migrate the large documents in batches while new writes go to the new model.',
    },
    {
      title: 'Multikey index growth',
      symptom: 'Index size and memory use grow faster than the collection. Writes slow down.',
      signals:
        '`db.users.stats().indexSizes` shows the index on `activity.at` larger than the data. Each `$push` adds one index entry.',
      fix: 'Do not index an unbounded array. Index the child collection instead.',
    },
    {
      title: 'Operator injection on password reset',
      symptom: 'Users report password changes that they did not ask for.',
      signals:
        'The database profiler or slow log shows `resetToken: { $ne: null }` or `{ $gt: "" }` in the filter. Reset requests come from few IPs.',
      fix: 'Add type checks on input and `$eq` in filters. Revoke the sessions and reset tokens made in the attack window, and tell the affected users.',
    },
  ],
  drill: {
    id: '10.2.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the users repository and its schema note. Mark the lines with defects.',
    artifact: {
      title: 'accounts/users-repo.ts (agent output)',
      language: 'ts',
      lines: [
        '// Schema note: users collection',
        '// { _id, email, passwordHash, shippingAddress: { line1, city, zip, country },',
        '//   loginCount, activity: [{ type, at, path }], resetToken, resetExpiresAt }',
        '// shippingAddress: one per user, read with the profile, so it is embedded.',
        '// activity: the account page shows "recent activity".',
        '// Indexes: { email: 1 } unique, { resetToken: 1 } sparse, { "activity.at": -1 }',
        "import { MongoClient, type ObjectId } from 'mongodb';",
        "import type { Request, Response } from 'express';",
        "import { hashPassword } from './crypto';",
        '',
        'const client = new MongoClient(process.env.MONGO_URL!);',
        "const users = client.db('shop').collection('users');",
        '',
        'export async function recordLogin(userId: ObjectId, path: string) {',
        '  await users.updateOne(',
        '    { _id: userId },',
        '    {',
        '      $inc: { loginCount: 1 },',
        "      $push: { activity: { type: 'login', at: new Date(), path } },",
        '    },',
        '  );',
        '}',
        '',
        'export async function recordPageView(userId: ObjectId, path: string) {',
        "  await users.updateOne({ _id: userId }, { $push: { activity: { type: 'view', at: new Date(), path } } });",
        '}',
        '',
        'export async function getProfile(userId: ObjectId) {',
        '  return users.findOne({ _id: userId }, { projection: { passwordHash: 0, resetToken: 0 } });',
        '}',
        '',
        'export async function resetPassword(req: Request, res: Response) {',
        '  const user = await users.findOne({',
        '    resetToken: req.body.token,',
        '    resetExpiresAt: { $gt: new Date() },',
        '  });',
        "  if (!user) return res.status(400).json({ error: 'invalid_token' });",
        '  await users.updateOne(',
        '    { _id: user._id },',
        "    { $set: { passwordHash: await hashPassword(req.body.password) }, $unset: { resetToken: '', resetExpiresAt: '' } },",
        '  );',
        '  return res.status(204).end();',
        '}',
      ],
    },
    defects: [
      {
        lines: [19, 25, 6],
        title: 'The activity array has no bound',
        why: 'Every login and every page view adds one element, and nothing removes elements. An active user adds thousands per week. Profile reads and updates slow down, the multikey index on `activity.at` grows, and the document finally reaches 16 MB.',
        fix: 'Move activity to a collection `userActivity` with index `{ userId: 1, at: -1 }` and a TTL index. If the page needs only recent items, use `$push` with `$each` and `$slice: -50`.',
      },
      {
        lines: [34],
        title: 'Query-operator injection on the password-reset path (security)',
        why: 'The code puts `req.body.token` into the filter with no type check. A body with `{"token": {"$ne": null}}` matches the first user with a pending reset, and the attacker sets that user password.',
        fix: 'Reject the request unless `typeof req.body.token === "string"`, and use `{ resetToken: { $eq: token } }`. Validate the body with a schema.',
      },
    ],
    decoys: [
      {
        lines: [4],
        why: 'The shipping address is one per user, has a fixed size, and is read with the profile. Embedding is correct here.',
      },
      {
        lines: [18],
        why: '`$inc` changes the count on the server in one atomic step, so concurrent logins all count.',
      },
    ],
    explanation:
      'The model defect grows slowly and fails months later. The security defect works on the first day. Check every array for a bound, and check every filter value from a request for its type.',
  },
  retrieval: [
    {
      id: '10.2.r1',
      type: 'match',
      exercise: 'label',
      proofs: ['c'],
      diagramId: 'd10-2-document-shape',
      prompt: 'Match each part of the order model to the reason for its place.',
      pairs: [
        { id: 'a', left: '`items[]` inside the order', right: 'Bounded at 100 and always read with the order' },
        { id: 'b', left: '`shipTo` subdocument', right: 'One value per order, fixed size' },
        { id: 'c', left: '`orderComments` collection', right: 'No upper bound and written by another tool' },
        { id: 'd', left: 'Index `{ orderId: 1, createdAt: -1 }`', right: 'Serves the newest comments of one order first' },
      ],
      explanation:
        'Each place follows from the bound and the access pattern. Embedded data must have a small bound. Referenced data needs an index on the parent id.',
    },
    {
      id: '10.2.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A product page shows the 10 newest reviews. Most products have 5 reviews. Popular products have up to 50,000. Where do the reviews go?',
      options: [
        {
          id: 'a',
          text: 'A `reviews` collection with `productId`, plus an index `{ productId: 1, createdAt: -1 }`. Optionally embed the 10 newest in the product.',
          correct: true,
          why: 'The list has no practical bound, so it needs its own collection. A small embedded copy of the newest reviews serves the page with one read, but the service must update two documents.',
        },
        {
          id: 'b',
          text: 'Embed all reviews in the product document, because most products have only 5.',
          correct: false,
          why: 'The model must fit the largest parent. 50,000 reviews of 1 KB is about 50 MB, above the 16 MB limit, and every product read would load them.',
        },
        {
          id: 'c',
          text: 'Embed all reviews and add a multikey index on `reviews.createdAt`.',
          correct: false,
          why: 'The index does not fix the size problem. It adds one entry per review, so it makes writes slower.',
        },
        {
          id: 'd',
          text: 'Store each review as a separate document with no index, and filter by `productId`.',
          correct: false,
          why: 'The model is right, but without the index each page read scans the full collection.',
        },
      ],
      explanation: 'Design for the largest realistic parent, not the average one. Then add the index that serves the page.',
    },
    {
      id: '10.2.r3',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d', 'a'],
      prompt:
        'A channel document stores every message in one array. The busiest channel gets 2,000 messages per day of about 400 bytes each. About how many days until it reaches the 16 MB limit?',
      unit: 'days',
      answer: 20,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Growth per day: 2,000 × 400 B = 800 KB.',
        'Limit: 16 MB, about 16,000 KB.',
        'Days: 16,000 ÷ 800 = 20 days. The latency grows during all 20 days.',
      ],
      explanation: 'A size check at the largest parent shows the failure date. Here the model fails in weeks, not years.',
    },
    {
      id: '10.2.r4',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Two requests update the same document at the same time. Each one reads `{ version: 7 }` and sends `updateOne({ _id, version: 7 }, { $set: {...}, $inc: { version: 1 } })`. What happens?',
      options: [
        {
          id: 'a',
          text: 'One update matches and sets version 8. The other gets `matchedCount: 0` and must read again.',
          correct: true,
          why: 'The filter and the update run atomically on one document. After the first update, no document has version 7.',
        },
        {
          id: 'b',
          text: 'Both updates apply, and version becomes 9.',
          correct: false,
          why: 'The second update looks for version 7, which no longer exists. It matches nothing.',
        },
        {
          id: 'c',
          text: 'The second update throws an error, so the service sees a failure.',
          correct: false,
          why: 'A filter that matches nothing is not an error. The code must check `matchedCount` itself, or it loses the write with no signal.',
        },
      ],
      explanation:
        'A version condition turns a lost update into a visible retry. The agent code must check the result count.',
    },
    {
      id: '10.2.r5',
      type: 'choice',
      exercise: 'defect',
      proofs: ['b'],
      multiple: true,
      prompt: 'Which filters can an attacker change by sending a JSON object in the body? Select all that apply.',
      options: [
        {
          id: 'a',
          text: '`users.findOne({ email: req.body.email })`',
          correct: true,
          why: 'No type check. `{"$gt": ""}` matches the first user.',
        },
        {
          id: 'b',
          text: '`users.findOne({ email: { $eq: req.body.email } })`',
          correct: false,
          why: '`$eq` compares with the value as data. An object matches only a field that holds the same object.',
        },
        {
          id: 'c',
          text: '`users.findOne({ email: String(req.body.email) })`',
          correct: false,
          why: '`String()` turns any object into the text `[object Object]`, so no operator reaches the query.',
        },
        {
          id: 'd',
          text: '`invites.findOne({ code: req.query.code })` with the `extended` query parser, the Express 4 default',
          correct: true,
          why: 'The `extended` parser (`qs`) reads `?code[$ne]=x` as an object, so the query string carries an operator too. Express 5 defaults to the `simple` parser.',
        },
      ],
      explanation:
        'Any input that a parser can turn into an object is a risk: JSON bodies and nested query strings. Check the type, or use `$eq`.',
    },
  ],
  checklist: [
    'For each array in a document, find its upper bound. "No bound" is a defect.',
    'Check the document size at the largest realistic parent, such as the busiest channel or the biggest customer.',
    'Check that each multi-step update uses one atomic operator or a version condition, and that the code checks `matchedCount`.',
    'Check that every filter value from a request has a type check, and that no key from input starts with `$`.',
    'Check every index on an array field. It creates one entry per element.',
  ],
  glossary: [
    'document-store',
    'document-aggregate',
    'document-embedding',
    'document-referencing',
    'single-document-atomicity',
    'unbounded-array',
    'bucket-pattern',
    'multikey-index',
    'query-operator-injection',
    'bson',
  ],
};
