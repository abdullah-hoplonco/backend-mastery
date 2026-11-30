import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

/* ------------------------------------------------------------------ */
/* Diagrams                                                             */
/* ------------------------------------------------------------------ */

export const diagrams: Diagram[] = [
  {
    id: 'd00-3-counter-options',
    title: 'Two places to keep login counters',
    cols: 4,
    rows: 3,
    nodes: [
      { id: 'client', kind: 'client', label: 'API client', sub: 'POST /login', col: 0, row: 1 },
      { id: 'lb', kind: 'balancer', label: 'Load balancer', col: 1, row: 1 },
      { id: 'auth', kind: 'service', label: 'auth-service', sub: '3 replicas', col: 2, row: 1 },
      { id: 'redis', kind: 'cache', label: 'Redis', sub: 'option A: new', col: 3, row: 0 },
      { id: 'pg', kind: 'datastore', label: 'PostgreSQL 16', sub: 'users + counters', col: 3, row: 2 },
    ],
    edges: [
      { id: 'e-login', from: 'client', to: 'lb', kind: 'sync', label: 'POST /login' },
      { id: 'e-fwd', from: 'lb', to: 'auth', kind: 'sync' },
      { id: 'e-redis', from: 'auth', to: 'redis', kind: 'sync', label: 'INCR, EXPIRE' },
      { id: 'e-pg', from: 'auth', to: 'pg', kind: 'sync', label: 'user + count', labelSide: 'b' },
    ],
    steps: [
      {
        caption: 'Both options start the same way. Every login reads the user row from PostgreSQL, so login already depends on the database.',
        active: ['client', 'lb', 'auth', 'pg', 'e-login', 'e-fwd', 'e-pg'],
        packet: 'e-login',
      },
      {
        caption: 'Option A. Each failed login runs `INCR` and `EXPIRE` on one Redis key per account. All 3 replicas share the counter.',
        active: ['auth', 'redis', 'e-redis'],
        packet: 'e-redis',
      },
      {
        caption: 'Option A, failure path. Redis is down. The service must allow logins with no limit, or reject all logins.',
        active: ['auth', 'redis', 'e-redis'],
        failed: ['redis', 'e-redis'],
      },
      {
        caption: 'Option B. Each failed login runs one upsert on a counter row in the database that login already uses.',
        active: ['auth', 'pg', 'e-pg'],
        packet: 'e-pg',
      },
      {
        caption: 'Option B, failure path. When PostgreSQL is down, login fails already. The counter adds no new failure point, but it adds write load.',
        active: ['auth', 'pg', 'e-pg'],
        failed: ['pg'],
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Glossary                                                             */
/* ------------------------------------------------------------------ */

export const glossary: GlossaryTerm[] = [
  {
    id: 'decision-note',
    term: 'Decision note',
    definition:
      'A short record of one technical decision. It has the context with numbers, at least two options, the criteria, the choice with its reason, and the trigger that reopens it.',
  },
  {
    id: 'decision-criterion',
    term: 'Criterion (decision)',
    definition:
      'A property that you use to compare the options. It comes from the spec. A must criterion is pass or fail. A weighted criterion is high, medium, or low.',
  },
  {
    id: 'trade-off',
    term: 'Trade-off',
    definition:
      'What a choice gives up to get what it gains. Every option has one. A decision note names the trade-off of the chosen option.',
  },
  {
    id: 'revisit-trigger',
    term: 'Revisit trigger',
    definition:
      'A measurable condition that reopens a decision. Example: "counter writes stay above 1,500 per second for 10 minutes".',
  },
  {
    id: 'fail-open',
    term: 'Fail open and fail closed',
    definition:
      'Two behaviors when a check cannot run because its dependency is down. Fail open allows the request without the check. Fail closed rejects the request.',
    aws: 'AWS WAF default action when no rule matches (Allow or Block)',
  },
];

/* ------------------------------------------------------------------ */
/* Lesson                                                               */
/* ------------------------------------------------------------------ */

export const lesson: Lesson = {
  id: '00.3',
  title: 'Write a decision note',
  minutes: 25,
  objectives: [
    'Write a decision note with two options, the criteria, and the reason for the choice.',
    'Take the criteria from the spec, mark the must criteria, and support the reason with numbers.',
    'State the trade-off and a measurable revisit trigger. Find these gaps in an agent decision note.',
  ],
  pretest: [
    {
      id: '00.3.p1',
      type: 'choice',
      exercise: 'review',
      prompt:
        'An agent writes: "Use Redis for the login counters. Redis is fast and widely used." Login p99 is 300 ms today. What is the most important gap in this text?',
      options: [
        {
          id: 'a',
          text: 'It gives no benchmark of the Redis speed.',
          correct: false,
          why: 'Speed is not the question here. Both Redis and PostgreSQL add a few milliseconds to a 300 ms login. A benchmark answers a question that does not decide the choice.',
        },
        {
          id: 'b',
          text: 'It has one option and no criteria from the spec, so nobody can check the reason.',
          correct: true,
          why: 'With one option, the text is a proposal, not a decision. Without criteria, "fast and widely used" cannot be compared with anything the system needs.',
        },
        {
          id: 'c',
          text: 'It does not name the Redis version.',
          correct: false,
          why: 'The version rarely changes this decision. The missing parts are the alternative and the criteria, for example the behavior when the counter store is down.',
        },
        {
          id: 'd',
          text: 'Nothing is missing. Redis is the standard store for counters.',
          correct: false,
          why: 'A common choice can still be wrong for this system. Redis adds a new dependency, so the service must define what login does when Redis is down.',
        },
      ],
      explanation:
        'A decision needs at least two real options and criteria that come from the spec. "Fast" and "popular" are properties, not reasons, until a criterion makes them matter.',
    },
    {
      id: '00.3.p2',
      type: 'choice',
      multiple: true,
      exercise: 'recall',
      prompt:
        'A team must choose where to keep login counters for a service with 3 replicas. Which items are valid decision criteria? Select all that apply.',
      options: [
        {
          id: 'a',
          text: 'The limit holds across all 3 replicas and across restarts.',
          correct: true,
          why: 'This comes from the spec. It is a must criterion: an option that fails it is out, whatever its other scores.',
        },
        {
          id: 'b',
          text: 'The behavior of login when the counter store is down.',
          correct: true,
          why: 'A new store adds a failure path. The note must compare what each option does on that path.',
        },
        {
          id: 'c',
          text: 'The option that uses the newest technology.',
          correct: false,
          why: 'Newness does not change the behavior of the system. It is a preference, not a property that the spec asks for.',
        },
        {
          id: 'd',
          text: 'The agent already wrote the code for one option.',
          correct: false,
          why: 'This is sunk cost. An agent can rewrite the code in minutes. The system runs with the choice for years.',
        },
        {
          id: 'e',
          text: 'The added write load at 1,000 failed attempts per second.',
          correct: true,
          why: 'This is the load path from the spec, with a number. It shows if the chosen store has room during an attack.',
        },
      ],
      explanation:
        'A criterion is a property that the spec asks for: correctness, failure behavior, load, latency, operational effort, or cost. Preferences and sunk cost are not criteria.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: 'Lesson 00.1 found that `auth-service` keeps login failure counts in process memory. With 3 replicas, the limit of 5 failures is really about 15. The fix needs a shared counter store.',
    },
    {
      kind: 'p',
      text: 'An agent proposes Redis in one line: "fast and widely used". Your team runs PostgreSQL 16 on Amazon RDS and no Redis. The security spec says the limit must hold during an attack of 1,000 failed attempts per second.',
    },
    {
      kind: 'p',
      text: 'Two engineers disagree in the pull request thread. You must decide, and in six months somebody will ask why. You need a short written record that others can check.',
    },
  ],
  segments: [
    {
      id: '00.3.s1',
      heading: 'Why a decision needs a note',
      blocks: [
        {
          kind: 'p',
          text: 'An agent usually proposes one option and describes it well. The text does not show what the option gives up, or what the other options were. A reviewer cannot check a choice when the alternatives and the criteria are not on the page.',
        },
        {
          kind: 'p',
          text: 'A {{term:decision-note}} makes the choice checkable. It is short: 10 to 20 lines. It has a fixed order, so a reader finds each part in the same place.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            '**Decision**: one line that states the question.',
            '**Context**: the facts from the spec, with numbers.',
            '**Options**: at least two real options.',
            '**Criteria**: the must criteria and the weighted criteria, from the spec.',
            '**Comparison**: each option against each criterion, with numbers or evidence.',
            '**Choice and reason**: the deciding criterion, the number, and the {{term:trade-off}}.',
            '**Revisit when**: the measurable condition that reopens the decision.',
          ],
        },
        {
          kind: 'ask',
          question: 'Why write the note when the team agrees today?',
          answer: 'The team changes, and the load changes. Without the reason, a new engineer cannot tell if the old reason is still true. The team then repeats the debate, or reverses a correct choice.',
        },
      ],
    },
    {
      id: '00.3.s2',
      heading: 'Two real options, with their failure paths',
      blocks: [
        {
          kind: 'p',
          text: 'A note with one option is a proposal. Add at least one real alternative. A real alternative is one that a competent engineer could choose. The current design, or the smallest change, is often a good second option.',
        },
        {
          kind: 'p',
          text: 'Describe each option with true facts, including its failure path. Compare what happens when each part is slow or down. A new dependency adds a new failure path, and the note must say what the service does on it.',
        },
        {
          kind: 'diagram',
          diagramId: 'd00-3-counter-options',
          caption: 'Step through both options. Steps 3 and 5 show the failure path of each option.',
        },
        {
          kind: 'p',
          text: 'For option A, the service must choose to {{term:fail-open|fail open or fail closed}} when Redis is down. Fail open removes the brute-force limit during the outage. Fail closed stops all logins. Option B has no new choice of this kind.',
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'Check each fact that rejects an option. Agents sometimes reject an alternative with a wrong limit, for example "PostgreSQL cannot take 1,000 writes per second". A false fact gives a wrong decision that looks well argued.',
        },
        {
          kind: 'ask',
          question: 'Why must the note describe the failure path of each option, not only the happy path?',
          answer: 'On the happy path, both options count correctly. The options differ when a part fails. Option A adds a dependency that forces a fail-open or fail-closed choice, and option B does not.',
        },
      ],
    },
    {
      id: '00.3.s3',
      heading: 'Criteria come from the spec',
      blocks: [
        {
          kind: 'p',
          text: 'Take each {{term:decision-criterion|criterion}} from the {{term:spec}}. Use two kinds. A must criterion is pass or fail, and an option that fails it is out. A weighted criterion is high, medium, or low, and it ranks the options that pass all musts.',
        },
        {
          kind: 'table',
          head: ['Criterion', 'Kind', 'Source in the spec'],
          rows: [
            ['Limit holds across 3 replicas and restarts', 'Must', 'Security spec: 5 failures in 15 minutes'],
            ['Room for 1,000 failed attempts/s', 'Must', 'Security spec: attack load'],
            ['Behavior when a part is down', 'High', 'Login availability target'],
            ['New parts to run and to page on', 'Medium', 'Team of 5, one on-call person'],
            ['Added latency per login', 'Low', 'Login p99 300 ms; both add < 3 ms'],
            ['Cost to change the choice later', 'Low', 'Counters are 15-minute data; nothing to migrate'],
          ],
        },
        {
          kind: 'notice',
          level: 'note',
          text: '"Modern", "popular", "the team likes it", and "the agent wrote it already" are not criteria. Use them only when the spec makes them matter, for example a hiring constraint written in the spec.',
        },
        {
          kind: 'p',
          text: 'Give a criterion a low weight when both options are about equal on it. Latency here is low, because 2 ms against a 300 ms login does not change the result. A low weight keeps the note short and the reader focused.',
        },
      ],
    },
    {
      id: '00.3.s4',
      heading: 'Compare with numbers, then state the reason',
      blocks: [
        {
          kind: 'p',
          text: 'Fill one row for each criterion. Use a number or a piece of {{term:review-evidence|evidence}} in each cell where one exists. A load test, a metric, or vendor documentation is evidence. An adjective is not.',
        },
        {
          kind: 'table',
          head: ['Criterion', 'A: Redis (new)', 'B: PostgreSQL (existing)'],
          rows: [
            ['Shared across replicas and restarts (must)', 'Pass, with a replica or persistence', 'Pass'],
            ['1,000 failed attempts/s (must)', 'Pass: 2,000 commands/s, far below the limit of one node', 'Pass: load test, primary CPU 40% to 58%, alarm at 70%'],
            ['Behavior when a part is down (high)', 'New choice: fail open or fail closed', 'No new failure point'],
            ['New parts to run (medium)', 'Cluster in 2 zones, alarms, runbook', 'One counter table and a cleanup of old rows'],
            ['Added latency (low)', 'Under 1 ms', 'About 2 ms'],
          ],
        },
        {
          kind: 'p',
          text: 'Then write the reason in one pattern: the choice, the deciding criterion, the number, and the trade-off. Both options pass the musts, so the highest weighted criterion decides.',
        },
        {
          kind: 'artifact',
          artifact: {
            title: 'decision note: login counter store (final)',
            language: 'markdown',
            lines: [
              '## Choice and reason',
              'Choose B (PostgreSQL). Both options pass the musts.',
              'B adds no new failure point to login. Login already fails when PostgreSQL is down.',
              'Load test: +1,000 upserts/s takes primary CPU from 40% to 58%. The alarm is at 70%.',
              'Trade-off: we use 18 points of primary CPU during an attack, and we run a cleanup job.',
              '',
              '## Revisit when',
              '- Counter writes stay above 1,500/s for 10 minutes, or',
              '- primary CPU passes 70% during an attack, or',
              '- the team adds Redis for another use.',
            ],
          },
        },
        {
          kind: 'ask',
          question: 'The team later adds Redis for sessions, with alarms and a runbook. Is option B still correct?',
          answer: 'Not always. The deciding criterion was "no new failure point". After the sessions change, login depends on Redis anyway, so the criterion no longer separates the options. The third revisit trigger fires, and the team compares again.',
        },
      ],
    },
    {
      id: '00.3.s5',
      heading: 'The revisit trigger',
      blocks: [
        {
          kind: 'p',
          text: 'A decision is correct for its context. A {{term:revisit-trigger}} states which change in the context reopens it. Make it measurable, so that a metric or an alarm can show that it fired.',
        },
        {
          kind: 'table',
          head: ['Weak trigger', 'Strong trigger'],
          rows: [
            ['"If load grows a lot"', '"Counter writes above 1,500/s for 10 minutes"'],
            ['"If PostgreSQL becomes a problem"', '"Primary CPU above 70% during an attack"'],
            ['"When we have time"', '"When the team adds Redis for another use"'],
          ],
        },
        {
          kind: 'p',
          text: 'Put the trigger number below the limit that breaks the choice. Here, the CPU alarm at 70% is reached near 1,700 writes per second. A trigger at 1,500 gives the team time to act before the limit.',
        },
        {
          kind: 'notice',
          level: 'note',
          text: 'Spend less time on a choice that is cheap to change later. These counters hold 15 minutes of data, so a later move has almost no migration cost. Lesson 29.9 adds reversibility to the full decision record.',
        },
      ],
    },
  ],
  worked: {
    title: 'Write the decision note for payment webhooks',
    problem: [
      {
        kind: 'p',
        text: 'The PayCo {{term:webhook}} handler from lesson 00.1 calls `fulfillment-service` before it replies. PayCo waits 3 s for a 2xx reply, then sends the event again. Fulfillment p99 is 4 s. Peak volume is 40 events per second.',
      },
      {
        kind: 'p',
        text: 'Option A: keep the call in the handler. Option B: store the event in one transaction, reply 200, and let a worker create the shipment. The spec says a shipment starts within 1 minute of payment. Write the decision note.',
      },
    ],
    steps: [
      {
        text: '**Decision and context.** "Where do we create the shipment for a PayCo payment event?" Context: 40 events/s at peak. PayCo waits 3 s. Fulfillment p99 is 4 s. A shipment starts within 1 minute.',
        fade: 0,
      },
      {
        text: '**Options.** A: call fulfillment inside the webhook request. B: insert the event into a table, reply 200, and a worker that polls each second creates the shipment.',
        fade: 0,
      },
      {
        text: '**Criteria.** Musts: reply to PayCo within 3 s; no lost event; no duplicate shipment. Weighted: shipment delay (high), new parts to run (medium), code size (low).',
        fade: 1,
      },
      {
        text: '**Comparison.** A fails a must: with a 4 s p99, at least 1% of events pass 3 s, and PayCo resends them. B replies after one insert, in about 5 ms. The insert commits before the 200 reply, and a unique key on the event id drops duplicates. B adds up to 1 s of poll delay plus 4 s, far below 1 minute.',
        fade: 1,
      },
      {
        text: '**Choice and reason.** Choose B, because A fails the 3 s must at a fulfillment p99 of 4 s. Trade-off: one more deployment to run, and a shipment delay of up to about 5 s.',
        fade: 2,
      },
      {
        text: '**Revisit when.** Worker lag stays above 30 s for 10 minutes, or events pass 400 per second. Then compare a managed queue, such as Amazon SQS, with the table.',
        fade: 2,
      },
    ],
    result:
      'The note has 7 parts. The reader sees that A fails a must criterion with a number, sees what B costs, and knows which two metrics reopen the decision.',
  },
  failureModes: [
    {
      title: 'A decision with no written reason',
      symptom:
        'The team moves the login counters to Redis, back to PostgreSQL, and to Redis again within 8 months. Each move costs a migration and a short gap in the limit.',
      signals:
        'The history shows `a41c9e2 Move login counters to Redis (#1184)`, then `7be03d1 Revert "Move login counters to Redis" (#1240)`. Each pull request thread repeats the same arguments with no numbers.',
      fix: 'Write the decision note with criteria, numbers, and revisit triggers. Reopen the decision only when a trigger fires, and link the note in the code.',
    },
    {
      title: 'An option rejected on a false fact',
      symptom:
        'The note says "PostgreSQL cannot take 1,000 writes per second", so the team adds Redis. During a Redis failover, the service fails closed and nobody can log in.',
      signals:
        'auth-service logs `ERROR rate-limit check failed err="connect ETIMEDOUT 10.0.3.41:6379"` for 70 s. The `/login` 5xx rate goes from 0% to 100% for the same 70 s. PostgreSQL shows no errors.',
      fix: 'Ask for evidence for each fact that rejects an option: a load test, a metric, or vendor documentation. Compare the failure path of each option before the choice.',
    },
    {
      title: 'A choice with no revisit trigger',
      symptom:
        'The PostgreSQL counters work for a year. A credential-stuffing attack sends 4,000 failed logins per second. Checkout queries on the same primary become slow.',
      signals:
        'Amazon RDS `CPUUtilization` goes from 40% to 95%. `pg_stat_statements` shows `INSERT INTO login_failures ... ON CONFLICT (email) DO UPDATE` as the top statement, at about 4,100 calls per second.',
      fix: 'Write a measurable trigger below the limit, such as "counter writes above 1,500/s for 10 minutes". Put an alarm on it, so the team reopens the decision before the outage.',
    },
  ],
  drill: {
    id: '00.3.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt:
      'Review this agent decision note. Check the options, the criteria, and the reason. Mark the lines that contain a defect. Some lines look suspicious but are correct.',
    artifact: {
      title: 'decision note: run the nightly invoice job once (agent draft)',
      language: 'markdown',
      lines: [
        '# Decision: run the nightly invoice job once',
        '',
        '## Context',
        '- billing-service runs 3 replicas. Today each replica runs the job at 02:00.',
        '- The job sends about 12,000 invoice emails and takes about 8 minutes.',
        '- Spec: one invoice per customer per month. A missed run must be found within 1 hour.',
        '',
        '## Options',
        'A. A Kubernetes CronJob that starts one pod at 02:00.',
        'B. Keep the in-process scheduler. Each replica inserts (job, run_date) into job_runs.',
        '   A unique constraint on (job, run_date) lets only one insert succeed. That replica runs the job.',
        '',
        '## Criteria',
        '- No duplicate invoices (must).',
        '- Low operational effort (high).',
        '',
        '## Comparison',
        '- A: a CronJob cannot stop a second run while the first run is still active.',
        '- B: the unique row allows one run per date, also after a restart.',
        '- A: needs a new manifest and a separate entry point for the job.',
        '- B: no new deployment and no new manifest.',
        '',
        '## Decision',
        'Choose B. It is the only option that prevents a duplicate run.',
        '',
        '## Risks',
        '- None.',
      ],
    },
    defects: [
      {
        lines: [18, 24],
        title: 'Option A is rejected on a false fact',
        why: 'A CronJob with `concurrencyPolicy: Forbid` skips a new run while the previous Job still runs. Line 24 rests on the false claim in line 18, so the decision has no valid reason. Kubernetes also advises an idempotent job, because the controller can rarely create two Jobs.',
        fix: 'Correct line 18 with the documented behavior. Compare both options on the real facts, and state that the job must skip customers that already have an invoice.',
      },
      {
        lines: [6, 13, 14, 15],
        title: 'The criteria miss a must from the spec',
        why: 'Line 6 requires that a missed run is found within 1 hour. The criteria omit it. In B, a deploy can kill the winning replica at 02:03 after its insert. The row says "ran", no replica retries, and nobody sees the missing invoices.',
        fix: 'Add "a missed or failed run is detected within 1 hour (must)". Compare: a failed Job pod is retried up to `backoffLimit` and shows in `kube_job_status_failed`. B needs a completion record and an alarm.',
      },
      {
        lines: [26, 27],
        title: 'No trade-off and no revisit trigger',
        why: 'Every option has a cost. B keeps the job inside the web replicas, so a long job competes with requests and stops at every deploy. "None" hides this, and the note gives no condition to reopen the choice.',
        fix: 'State the trade-off of the chosen option. Add a measurable trigger, for example "the job takes longer than 30 minutes" or "a second scheduled job is added".',
      },
    ],
    decoys: [
      {
        lines: [11],
        why: 'This is correct. With a unique constraint, PostgreSQL lets exactly one of the concurrent inserts succeed. The other two get a unique violation and skip the run.',
      },
      {
        lines: [19],
        why: 'This is correct. The row stays in the table, so a replica that restarts at 03:00 finds it and does not run the job again for that date.',
      },
    ],
    explanation:
      'The note looks complete. But its reason rests on a false fact, it omits a must from its own context, and it hides the cost of the choice. Check each fact that rejects an option, and check each spec line against the criteria list.',
  },
  retrieval: [
    {
      id: '00.3.r1',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the parts of a decision note in the correct order.',
      items: [
        { id: 'decision', text: 'Decision: one line that states the question.' },
        { id: 'context', text: 'Context: the facts from the spec, with numbers.' },
        { id: 'options', text: 'Options: at least two real options.' },
        { id: 'criteria', text: 'Criteria: must and weighted, taken from the spec.' },
        { id: 'compare', text: 'Comparison: each option against each criterion, with evidence.' },
        { id: 'choice', text: 'Choice and reason: deciding criterion, number, and trade-off.' },
        { id: 'revisit', text: 'Revisit when: a measurable condition that reopens the decision.' },
      ],
      explanation:
        'The context and the options come before the criteria, and the criteria come before the comparison. The reason then points to a criterion that the reader has already seen.',
    },
    {
      id: '00.3.r2',
      type: 'choice',
      exercise: 'review',
      proofs: ['c'],
      prompt:
        'Both options for a login counter store pass the must criteria. Which sentence is a valid reason for choosing the PostgreSQL option?',
      options: [
        {
          id: 'a',
          text: '"Choose PostgreSQL, because it is a mature database."',
          correct: false,
          why: 'Maturity is a property, not a criterion. It does not say which system behavior is better, so nobody can check or reopen the reason.',
        },
        {
          id: 'b',
          text: '"Choose PostgreSQL, because it adds no new failure point to login. A load test at 1,000 failed attempts/s shows 58% CPU, below the 70% alarm."',
          correct: true,
          why: 'The sentence names the deciding criterion and gives a number with its limit. A reader can check both, and can see when the reason stops being true.',
        },
        {
          id: 'c',
          text: '"Choose PostgreSQL, because the team voted 4 to 2."',
          correct: false,
          why: 'A vote records who agreed, not why. When the context changes, nobody can tell if the old reason still holds.',
        },
        {
          id: 'd',
          text: '"Choose PostgreSQL, because Redis runs commands on a single thread."',
          correct: false,
          why: 'The fact does not connect to a criterion. One Redis node handles far more than 1,000 simple commands per second, so this point does not separate the options.',
        },
      ],
      explanation:
        'A valid reason names the deciding criterion, gives a number or evidence, and can become false in a way that someone can measure.',
    },
    {
      id: '00.3.r3',
      type: 'choice',
      exercise: 'tradeoff',
      justify: true,
      proofs: ['c'],
      prompt:
        'A team needs a shared login counter store. It already runs Amazon ElastiCache (Redis OSS) for sessions, with alarms and a runbook. Login already fails when Redis is down. The PostgreSQL primary peaks at 65% CPU, with an alarm at 70%. A load test shows +18 points of CPU for 1,000 counter writes per second. Which option do you choose?',
      options: [
        {
          id: 'a',
          text: 'Redis. It adds no new failure point here, and PostgreSQL has no room for the attack load.',
          correct: true,
          why: 'Login already depends on Redis, so the failure criterion no longer separates the options. PostgreSQL would reach about 83% CPU during an attack, above the 70% alarm, so it fails a must.',
        },
        {
          id: 'b',
          text: 'PostgreSQL. The team chose it for counters in another service last year.',
          correct: false,
          why: 'That decision had a different context. Here, 65% + 18% = 83% CPU, which fails the load must. A decision note is correct only for its own context.',
        },
        {
          id: 'c',
          text: 'Keep the counters in process memory, and add more replicas.',
          correct: false,
          why: 'More replicas make the defect worse. Each replica counts alone, so the real limit grows with the replica count.',
        },
        {
          id: 'd',
          text: 'PostgreSQL, and increase the CPU alarm to 90%.',
          correct: false,
          why: 'This changes the limit to fit the choice. The alarm protects checkout queries on the same primary, which become slow near full CPU.',
        },
      ],
      explanation:
        'The same question has a different answer in a different context. Check the musts with numbers first: 65% + 18% is above 70%. Then check which criteria still separate the options.',
    },
    {
      id: '00.3.r4',
      type: 'written',
      exercise: 'tradeoff',
      proofs: ['c'],
      prompt:
        'Write a decision note for `GET /orders` pagination. Option A: `WHERE customer_id = $1 ORDER BY id DESC LIMIT 100 OFFSET n`. Option B: `WHERE customer_id = $1 AND id < $last ORDER BY id DESC LIMIT 100`. Facts: the largest customer has 3.1 million orders. On a production copy, page 20,000 with A takes 4 s, and B takes 2 ms on every page. Spec: p99 < 300 ms for every customer. API clients request only the next page.',
      modelAnswer: [
        'Decision: how does `GET /orders` page through the orders of one customer?',
        'Options: A, `OFFSET` pagination. B, keyset pagination on `id`.',
        'Criteria: p99 < 300 ms for the largest customer (must). Client needs: next page only (high).',
        'Comparison: A takes 4 s at page 20,000, because it reads and skips 2 million rows. B reads 100 rows from an index on `(customer_id, id)`, about 2 ms on every page.',
        'Choice: B, because A fails the 300 ms must for large customers. Trade-off: clients cannot jump to page N.',
        'Revisit when: a client needs to jump to a page number, or a sort order other than `id`.',
      ],
      rubric: [
        { id: 'opts', text: 'Names both options in a way that a reader can tell apart.' },
        { id: 'must', text: 'States the 300 ms latency limit as a must criterion.' },
        { id: 'nums', text: 'Compares the options with the numbers: 4 s against 2 ms.' },
        { id: 'reason', text: 'The reason names the deciding criterion, not only a property such as "faster".' },
        { id: 'trade', text: 'States what the choice gives up: no jump to page N.' },
        { id: 'trigger', text: 'Gives a revisit trigger that someone can observe.' },
      ],
      passCount: 4,
      explanation:
        'Option A fails a must with a measured number, so the choice is clear. A good note still states the trade-off and the condition that would reopen the decision.',
    },
    {
      id: '00.3.r5',
      type: 'choice',
      exercise: 'recall',
      proofs: ['c'],
      prompt: 'Which revisit trigger is measurable?',
      options: [
        {
          id: 'a',
          text: '"Reopen this decision if the load grows a lot."',
          correct: false,
          why: 'Nobody can say when "a lot" is reached. The trigger never fires, so the decision stays after it becomes wrong.',
        },
        {
          id: 'b',
          text: '"Reopen this decision when the worker lag stays above 30 s for 10 minutes."',
          correct: true,
          why: 'A metric and an alarm can show this condition. The team learns that the context has changed before customers see it.',
        },
        {
          id: 'c',
          text: '"Reopen this decision when PostgreSQL becomes a bottleneck."',
          correct: false,
          why: '"Bottleneck" has no threshold. When it is clear, the outage has usually started.',
        },
        {
          id: 'd',
          text: '"Reopen this decision at the next architecture review."',
          correct: false,
          why: 'A date is not a condition. The context can change long before the review, or not at all.',
        },
      ],
      explanation:
        'A revisit trigger names a metric, a threshold, and a duration, or a clear event such as "a second service needs Redis".',
    },
    {
      id: '00.3.r6',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['c'],
      prompt:
        'A load test shows that each 1,000 counter writes per second add 18 points of CPU to a PostgreSQL primary. The primary peaks at 40% CPU today, and the alarm is at 70%. At about which write rate does an attack reach the alarm? Use the result to set a revisit trigger.',
      unit: 'writes/s',
      answer: 1667,
      tolerance: { kind: 'ratio', factor: 2 },
      steps: [
        'Room below the alarm: 70% - 40% = 30 points.',
        'Writes per point: 1,000 / 18 = about 56 writes/s.',
        'Rate at the alarm: 30 × 56 = about 1,670 writes/s.',
        'Set the revisit trigger below it, for example at 1,500 writes/s for 10 minutes.',
      ],
      explanation:
        'A trigger below the limit gives the team time to act. The calculation assumes that CPU grows in a straight line with writes, so confirm it with a load test near the limit.',
    },
  ],
  checklist: [
    'Check that the note has at least two real options, each with its failure path.',
    'Verify each fact that rejects an option, with a test, a metric, or vendor documentation.',
    'Check each line of the spec against the criteria list. Mark the must criteria.',
    'Check that the reason names the deciding criterion and gives a number.',
    'Check that the note states the trade-off of the chosen option.',
    'Check that the revisit trigger has a metric, a threshold, and a duration.',
  ],
  glossary: ['decision-note', 'decision-criterion', 'trade-off', 'revisit-trigger', 'fail-open'],
};
