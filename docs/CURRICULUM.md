# Curriculum Map — v0.2

- Status: ACTIVE v0.2. Approved 2026-11-30. v0.1 is kept in docs/CURRICULUM-v0.1.md.
- Date: 2026-11-30.
- Scope: 4 levels, 38 modules, 266 lessons. v0.1 had 34 modules and 215 lessons.
- Inputs: v0.1, six expert reviews (88 findings), one synthesis, and one critic pass (21 adjustments).
- Each lesson shows one primary objective. The full lesson has 1–3 objectives.
- The lesson-level detail blocks (outcomes, segments, failure modes, drill artifact, exercise codes) come in the next step. See section 8.
- Section 7 gives each change, its reason, and the finding ids. It also maps each v0.2 id to its v0.1 id.

---

## 1. Structure

| Level | Name | Modules | Count | Lessons | Gate |
|---|---|---|---|---|---|
| 1 | Foundations | M00–M05 | 6 | 40 | Level 1 exam |
| 2 | Practitioner | M06–M17 | 12 | 82 | Level 2 exam |
| 3 | Senior | M18–M28 | 11 | 82 | Level 3 exam |
| 4 | Lead | M29–M37 | 9 | 62 | Capstone (M36, M37) |
| | **Total** | | **38** | **266** | |

- A lesson takes 15–25 minutes. It has 6–10 segments. The capstone session format is different (section 2).
- A module has 4–9 lessons.
- Lessons in a module are linear.
- Modules in a level follow a prerequisite graph. You can select the next module when its prerequisites are complete.
- A new level unlocks when you pass the exam of the previous level. Each entry module of a level shows this exam in its prerequisites.
- No lesson uses a concept that a later module teaches. When a lesson needs a concept early, it teaches a short version of it.

**Depth rule.** A topic has enough depth when the learner can do three things:

1. Predict the behavior of the system under load and failure.
2. Find the defect in agent output.
3. Select an option and support it with numbers.

Implementation detail that does not change these three results is out of scope.

| Rejected depth | Reason |
|---|---|
| Raft log-matching internals | The reviewer needs election, quorum, and odd node counts (19.6). Log matching does not change a review decision. |
| B-tree page splits | Index selection and write cost (07.4, 07.5) give the review result. Page layout does not. |
| TCP congestion algorithms | Slow start and loss effects (03.2, 04.4) explain the latency. The algorithm choice is a kernel setting, not a review item. |
| Kubernetes controller internals | Manifest review and failure diagnosis (M22) need object behavior, not the reconcile code. |

---

## 2. Assessment and gating

| Gate | Rule |
|---|---|
| Placement test | Adaptive, level by level. One performance item per module. A wrong answer, or a correct answer with confidence ≤ 2, starts 2–3 lesson-level items for that module. |
| Placement stop rule | A failed module locks only the modules that depend on it in the prerequisite graph. The other modules of the level continue. |
| Placement time cap | The test takes 60–90 minutes. At 90 minutes it stops. Untested modules open in the normal order. |
| Test-out of a module | ≥ 85% correct, and confidence ≥ 3 on the correct items. |
| Tested-out content | Its questions go into the review queue with a longer first interval. |
| Lesson mastery | ≥ 80% correct on the retrieval set. |
| High-confidence error | Confidence 4 and wrong. The question gets extra review. You must answer it correctly in a later session. |
| Module complete | All lessons mastered, and ≥ 80% on a mixed module review. |
| Level exam: content | Interleaved items from all modules in the level. It has ≥ 1 failure drill and ≥ 1 architecture review. Each exercise type that the level teaches appears at least once. Level 1 has no spec item. |
| Level exam: proof weights | Each proof (a–e, section 4) has ≥ 15% of the exam weight. |
| Level exam: pass | ≥ 80% total, ≥ 70% per module, and ≥ 70% per proof. |
| Defect items: scoring | Recall = planted defects found ÷ planted defects. Precision = correct findings ÷ all findings. The item score is the lower of the two. |
| Clean artifact | Each level exam and each capstone module has exactly one artifact with no blocking defect. The correct answer is "approve". A blocker on it is a false blocker, and the item scores 0. |
| Capstone gate | Each review: ≥ 80% recall and ≤ 1 false blocker. Each estimate: within 2x of the model answer. Each decision, ADR, and postmortem: ≥ 70% on its rubric. |
| Failed level exam | The app makes a review set from the weak modules and weak proofs. You can retake the exam after 48 hours, with new items. |

**Proof e by level.** Proof e has ≥ 15% of the Level 1–3 exams, so it starts before Level 4.

| Level | Proof e means | Main lessons |
|---|---|---|
| 1 | Diagnose from evidence (logs, metrics, a trace). | 02.6, 05.6 |
| 2 | Diagnose and select the first mitigation. | 09.5, 11.6, 12.6 |
| 3 | Declare the incident, mitigate, and record a timeline and a short postmortem. | 22.9, 25.8, 26.7 |
| 4 | Lead the incident and write the postmortem. | M32, M33, 37.5, 37.6 |

**Capstone session format.** Lessons 36.2, 36.4, 36.6, 37.1, 37.3, and 37.5 use this format instead of the 10-part template:

- 2-minute brief.
- 18–20 minutes of review.
- 5-minute debrief with the model answer and the rubric.
- No pretest and no worked example.
- Artifact cap: ≤ 1,200 words of design doc and ≤ 150 lines of config.
- Lessons 35.3 (12-minute limit) and 35.5 (snippets of ≤ 15 lines) keep the normal template.

---

## 3. Cross-cutting threads

These skills repeat in all modules. Difficulty increases with the level.

**Base rules**

| Thread | Method lesson | Rule |
|---|---|---|
| Agent-review drill | 00.1, 00.2, 00.4 | Every lesson. Defects become more subtle at each level. Some artifacts are clean. |
| Decision note | 00.3 | One decision item per module from M05, with a written reason. |
| Estimation | 01.3, 01.7, 03.8, 05.8 | One estimation item per module from M05. Each item checks against the 03.8 reference card. |
| Failure drill | 05.6 | One drill per module from M05. Full incident drills in M32. Incident capstone in 37.5. |
| Architecture checklist | 05.9 | Fading reviews in 17.6 and 28.7. Full reviews in M35–M37. |
| Spec writing | 06.1 | One spec item per module from M06. |
| Security pass | 05.4 | From M07, each module drill set has ≥ 1 planted security defect. |
| Vendor mapping | 05.2 | Each cloud concept has an AWS name. GCP and Azure names go in a reference table. |

**Spiral threads.** Each thread comes back in the lessons below. Each revisit adds one layer.

| Thread | Rule | Lessons |
|---|---|---|
| Idempotency | Method semantics, then retries, API contract, database race, consumer, job, and capstone. | 04.1, 05.7, 06.5, 09.6, 12.4, 13.2, 13.6, 18.4, 36.4 |
| Timeouts and deadlines | Connection timeouts first, then pools and locks, then deadlines across hops. | 04.4, 04.6, 05.5, 07.7, 09.5, 18.1, 18.2, 22.3, 26.3 |
| Retries and retry storms | Basic retry rules in Level 1, amplification and budgets in Level 3. | 05.7, 12.6, 13.2, 18.3, 18.4, 20.2, 26.7, 32.4 |
| Backpressure and overload | Event loop and pools first, then queues, utilization, and load shedding. | 01.5, 07.7, 11.4, 12.8, 24.3, 26.4, 26.5, 26.7, 36.6 |
| Consistency and stale reads | Index and cache staleness in Level 2, replication models in Level 3. | 10.4, 11.3, 19.2, 19.3, 19.4, 23.1, 23.2, 29.5 |
| Durability and data loss | Each store and each failover states which acknowledged writes can be lost. | 09.2, 12.3, 19.8, 21.4, 23.6, 26.9, 29.7, 32.6, 36.4 |
| Concurrency control and locks | Database locks first, then conditional writes, job locks, and fencing. | 09.5, 09.6, 10.4, 13.4, 18.6, 19.8 |
| Least privilege and identity | Host, service, cloud, cluster, pipeline, and agent credentials. | 02.2, 14.4, 14.6, 16.3, 16.4, 16.5, 21.2, 22.8, 27.3, 35.8 |
| Tenant isolation | Cache key, handler, data model, each layer, then the capstone review. | 11.1, 14.5, 23.7, 23.8, 37.1 |
| Security pass: untrusted input and trust boundaries | From M07, each module drill set has at least one planted security defect. The L2 and L3 exams each have one security item. The L3 exam also has one trust-boundary item. | 05.4, 07.9, 08.3, 08.4, 14.1, 14.5, 23.8, 30.2, 30.3, 35.9, 36.2 |
| Cost | Relative size only before 16.6. Numbers from M16 on. | 05.9, 10.8, 16.6, 17.3, 20.5, 20.6, 21.7, 30.9, 31.3, 31.5, 31.6, 36.3 |
| Estimation and Little's Law | Each item checks against the 03.8 reference card. | 01.3, 01.7, 03.8, 05.8, 07.7, 08.5, 11.5, 12.8, 20.2, 24.3, 24.4, 24.6, 36.3, 36.5, 36.7 |
| Spec writing | Fading: L2 worked template, then fill in the blanks. L3 learner writes the NFRs and tests in 23.5 and 27.5. L4 full spec from a one-line request. | 06.1, 06.5, 12.9, 23.5, 26.1, 27.5, 35.1, 35.2 |
| Failure drill scenarios | Fading: L1 hints at each step. L2 hints on request. L3 no hints. L4 noisy data and false leads. Every drill has the 'restart refills the pool' kind of wrong choice. | 05.6, 09.4, 09.5, 10.3, 11.6, 12.3, 12.6, 19.8, 22.9, 23.6, 25.8, 26.7, 32.4, 32.5, 32.6, 32.7, 37.5 |
| Architecture review and defect subtlety | L1 one defect in a named area. L2 no location hint. L3 two or three interacting defects with distractors. L4 cross-artifact defects plus clean artifacts to approve. | 00.1, 00.2, 00.4, 05.9, 17.6, 28.7, 35.3, 35.4, 35.5, 36.1, 36.2, 37.1 |
| Operational artifacts: dashboards, alerts, runbooks, postmortems | Artifact review matrix: after a type is introduced, it gets 2 more drills and 1 item in each later level exam. | 05.6, 25.5, 25.6, 25.7, 25.8, 32.2, 33.1, 33.2, 33.4 |
| Vendor mapping | From M05: AWS name in the concept segment and glossary. The reference table adds a 'behavior that changes a review' column. Cloud drills use Terraform artifacts from 17.5 on. | 05.2, 05.3, 10.3, 12.6, 16.3, 17.1, 17.5, 20.2, 21.3 |
| Decisions and ADRs | Decision note in Level 1, ADR with reversibility in Level 4. | 00.3, 01.4, 10.8, 13.6, 20.6, 21.6, 29.9, 36.5 |
| Contract and schema evolution | API, protobuf, event, and table schemas, then contract tests. | 06.6, 08.1, 12.9, 23.4, 28.3, 29.4, 35.2 |
| Deploy safety and rollback | Graceful shutdown first, then rollouts, flags, and rollback drills. | 02.3, 22.4, 27.1, 27.4, 27.5, 27.6, 27.7, 32.4 |

---

## 4. Proof matrix

| Proof | Name | The learner can … |
|---|---|---|
| a | Predict | Predict system behavior under load, concurrency, and failure. |
| b | Review | Find defects in agent output, and approve clean work. |
| c | Decide and specify | Select an option with a written reason, and write a spec. |
| d | Estimate | Calculate latency, capacity, and cost with numbers. |
| e | Operate | Diagnose, mitigate, and run an incident (see "Proof e by level"). |

P = primary, s = secondary, blank = none.

| Module | Title | a | b | c | d | e |
|---|---|---|---|---|---|---|
| M00 | Review method for agent output |  | P | s |  |  |
| M01 | How servers run | P | s | s | s |  |
| M02 | Operating a Linux server | P | s |  |  | s |
| M03 | Networking | P | s | s | P |  |
| M04 | HTTP in depth | P | P | s | s | s |
| M05 | The full request path | P | P | s | P | s |
| M06 | API design: contracts and specs | s | P | P |  |  |
| M07 | Relational databases I: modeling and query performance | s | P | s | P |  |
| M08 | API protocols and push delivery | P | P | P | s |  |
| M09 | Relational databases II: transactions, durability, and concurrency | P | P | s |  | s |
| M10 | Non-relational stores | P | P | P | s | s |
| M11 | Caching | P | P | P | s | s |
| M12 | Asynchronous messaging | P | P | s | s | s |
| M13 | Background jobs, scheduling, and workflows | s | P | P |  | s |
| M14 | Authentication and authorization | s | P | P |  |  |
| M15 | Containers | P | P | s |  | s |
| M16 | Cloud foundations I: regions, identity, accounts, and pricing | s | P | P | P | s |
| M17 | Cloud foundations II: networks and private connectivity | s | P | P | s | s |
| M18 | Distributed systems I: failure, time, and retries | P | P | s | s | s |
| M19 | Distributed systems II: replication, consistency, consensus | P | s | P | s | s |
| M20 | Compute models | P | s | P | s | s |
| M21 | Storage and managed services | P | P | P | s | s |
| M22 | Kubernetes operations | P | P | s |  | P |
| M23 | Data at scale | P | P | P | s | s |
| M24 | Performance and capacity | P | s | s | P | s |
| M25 | Observability | s | P | s |  | P |
| M26 | Reliability engineering | P | s | P | s | P |
| M27 | Infrastructure as code and CI/CD | s | P | P |  | s |
| M28 | Testing backend systems | s | P | s |  |  |
| M29 | Architecture styles and decisions | P | s | P | P |  |
| M30 | Security engineering | s | P | P | s | s |
| M31 | Cost engineering |  | s | P | P |  |
| M32 | Incident management I: response and drills | P | s | s |  | P |
| M33 | Incident management II: postmortems and readiness | s | P | P |  | P |
| M34 | Migration strategy | s | P | P | s | s |
| M35 | Leading AI agents on backend work |  | P | P |  | s |
| M36 | Capstone I: full system reviews | P | P | P | P |  |
| M37 | Capstone II: full system reviews and incident | P | P | P | P | P |
| | **Modules with P** | **23** | **28** | **22** | **9** | **6** |

---

## 5. Content defaults

| Item | Default | Reason |
|---|---|---|
| SQL engine | PostgreSQL | Common in agent output. Clear query plans and MVCC behavior. |
| Infrastructure as code | Terraform (HCL), AWS provider | AWS is the primary cloud. Terraform is vendor-neutral in concept. |
| Orchestration | Kubernetes YAML | Large review surface in agent output. |
| Service code | TypeScript (Node.js) | You read it fast. Your attention goes to the backend defect, not to the syntax. |
| Queue / stream | SQS-style queue, Kafka-style log | They show the two main delivery models. |
| Cache | Redis | Common default. Clear failure modes. |
| Key-value / wide-column | DynamoDB | AWS primary. Partition-key design is a frequent defect. |
| Metrics / traces | Prometheus model, OpenTelemetry | Vendor-neutral standards. |

---

## 6. Modules

### Level 1 — Foundations

#### M00 — Review method for agent output
- Prerequisites: none.
- Module outcome: You use one fixed method to review any agent output, report defects in a standard format, and record decisions with reasons.

| # | Lesson | Primary objective |
|---|---|---|
| 00.1 | The review loop: spec, assumptions, paths, evidence | Apply a 5-step review method to a short agent design note. Record each finding. |
| 00.2 | Severity and the defect report | Classify a defect as blocker, major, or minor. Write a report with location, impact, and fix. |
| 00.3 | Write a decision note | Write a decision note with two options, the criteria, and the reason for the choice. |
| 00.4 | Approve clean work: false positives and evidence thresholds | Judge four short agent artifacts. Approve the two clean ones, and report the defects in the other two with no false blocker. |

#### M01 — How servers run
- Prerequisites: M00.
- Module outcome: You predict how a server process uses CPU, memory, and I/O under concurrent load.

| # | Lesson | Primary objective |
|---|---|---|
| 01.1 | Processes, threads, and memory | Identify which resources a process and a thread share. Predict the effect of a crash in each. |
| 01.2 | System calls and the kernel boundary | Identify which operations in a request handler cause system calls, and why they cost time. |
| 01.3 | Blocking and non-blocking I/O | Predict concurrent request capacity for blocking and non-blocking servers, and calculate the threads needed from request rate and latency (Little's Law). |
| 01.4 | Event loop and thread pool models | Select an execution model for a CPU-bound and an I/O-bound workload. Give the reason. |
| 01.5 | CPU-bound work and event-loop starvation | Find the code that blocks an event loop in an agent-written handler. State the latency effect. |
| 01.6 | Heap, stack, garbage collection, and leaks | Identify a memory leak from a memory-over-time graph. Name two probable causes. |
| 01.7 | Latency distributions: percentiles and histograms | Calculate p50, p95, and p99 from a latency sample, and state what the average hides. |

#### M02 — Operating a Linux server
- Prerequisites: M01.
- Module outcome: You diagnose common server faults from error messages, kernel logs, and resource metrics.

| # | Lesson | Primary objective |
|---|---|---|
| 02.1 | Filesystems, file descriptors, and inodes | Diagnose "too many open files" and "no space left on device" from messages and metrics. |
| 02.2 | Users, permissions, and least privilege | Find permission defects in a service unit file and in file modes. |
| 02.3 | Signals and graceful shutdown | Order the steps of a graceful shutdown after SIGTERM. Find the defect in a shutdown handler. |
| 02.4 | Logs: stdout, journald, and rotation | Find where a service writes logs. Identify the risk of logs without rotation. |
| 02.5 | Resource limits: ulimit and the host OOM killer | Predict which process the OOM killer stops. Identify the evidence in kernel logs. |
| 02.6 | Diagnostic tools (concept level) | Select the correct tool for six symptoms: high CPU, memory growth, port in use, disk full, slow disk I/O, and DNS failure. |

#### M03 — Networking
- Prerequisites: M01.
- Module outcome: You predict the network cost and failure modes of a connection, from address lookup to encrypted transfer, and you check crypto choices in agent code.

| # | Lesson | Primary objective |
|---|---|---|
| 03.1 | IP addresses, subnets, and routing | Calculate the address count of a CIDR block. Tell if two addresses are in the same subnet. |
| 03.2 | TCP: handshake and reliability | Calculate connection setup time from the round-trip time, and predict the delay that one lost packet adds to tail latency. |
| 03.3 | UDP and when to use it | Select TCP or UDP for four workloads. Give the trade-off. |
| 03.4 | Ports, sockets, and connection states | Identify TIME_WAIT build-up and ephemeral port exhaustion from connection-state data. |
| 03.5 | DNS: resolution, records, TTL, caching | Predict how long a DNS change takes to reach clients, from the record TTLs. |
| 03.6 | Cryptography building blocks for reviewers | Select a hash, MAC, signature, or encryption for five server tasks, and find one misuse in agent code. |
| 03.7 | TLS: handshake, certificates, trust chains | Order the TLS 1.3 handshake steps. Diagnose an expired or mismatched certificate. |
| 03.8 | Latency and throughput numbers | Estimate the latency of a request path from latency constants, and check a throughput claim against the reference card. |

#### M04 — HTTP in depth
- Prerequisites: M03.
- Module outcome: You read and judge the HTTP contract of a service: semantics, caching, connection behavior, and connection failures.

| # | Lesson | Primary objective |
|---|---|---|
| 04.1 | Method semantics: safe and idempotent | Identify which methods are safe and idempotent. Find a GET that changes state. |
| 04.2 | Status codes as a contract | Select the correct status code for ten server outcomes. Find wrong codes in an API spec. |
| 04.3 | Headers: caching, negotiation, correlation | Predict cache behavior from Cache-Control, ETag, and Vary headers. |
| 04.4 | Connections: keep-alive, pooling, and slow start | Calculate the latency gain from connection reuse, including the slow-start round trips of a cold connection. |
| 04.5 | HTTP/2 and HTTP/3 | Compare HTTP/1.1, HTTP/2, and HTTP/3 behavior when one response is slow or packets are lost. |
| 04.6 | Connection failures: resets, idle timeouts, and pool exhaustion | Find an idle-timeout mismatch between a server and a client pool, and predict the reset errors in the logs. |

#### M05 — The full request path
- Prerequisites: M02, M04.
- Module outcome: You trace one request through every hop, find the hop that adds latency or fails, estimate its load, and apply a review checklist.

| # | Lesson | Primary objective |
|---|---|---|
| 05.1 | DNS → CDN → load balancer → gateway → service → database | Label each hop on a request-path diagram. Give its main function. |
| 05.2 | CDN and edge caching | Predict edge cache hits for a set of requests, and find a CDN rule that caches an authenticated or Set-Cookie response. |
| 05.3 | Load balancers: L4 and L7, algorithms, health checks | Select L4 or L7 balancing for a workload, and find a deep health check that removes all nodes when one dependency slows. |
| 05.4 | API gateways, reverse proxies, and trust boundaries | Assign concerns to the gateway or the service, and mark the trust boundaries where a hop must check identity and input. |
| 05.5 | Timeouts and unknown outcomes | Predict the server states after a client timeout, and find an inner timeout that is longer than the outer timeout. |
| 05.6 | Read a request through logs, metrics, and a trace | Find the slow hop from a trace and a p99 histogram, then select a mitigation before a root-cause action in a worked drill. |
| 05.7 | Retries: backoff, jitter, and limits | Find a retry loop with no backoff, jitter, or attempt limit, and state why a retried non-idempotent call needs an idempotency key. |
| 05.8 | Back-of-envelope method | Estimate peak QPS from daily users, actions per user, and a peak factor, and check the result against a reference number. |
| 05.9 | Apply an architecture checklist to a request path | Apply a six-item checklist (data, failure, security, scale, cost, operations) to a three-component design, and record one finding per item. |

---

### Level 2 — Practitioner

#### M06 — API design: contracts and specs
- Prerequisites: Level 1 exam, M05.
- Module outcome: You write a short spec for an endpoint, and you review an API contract for semantics, compatibility, and failure behavior.

| # | Lesson | Primary objective |
|---|---|---|
| 06.1 | Write a spec for an agent: the base template | Write a spec for one endpoint with scope, non-goals, constraints, failure behavior, numeric limits, and three acceptance checks. |
| 06.2 | Resource modeling and REST semantics | Find three REST contract defects in an agent-written OpenAPI spec. |
| 06.3 | Error contracts and rate-limit responses | Write an error contract that separates client errors, server errors, and retryable errors. |
| 06.4 | Pagination: offset and cursor | Predict the defect of offset pagination under concurrent inserts. Select a cursor design. |
| 06.5 | Idempotency keys: the contract | Specify the replay response, key scope, and expiry for an idempotency key, and order the server steps. |
| 06.6 | Versioning and backward compatibility | Classify ten API changes as compatible or breaking. |

#### M07 — Relational databases I: modeling and query performance
- Prerequisites: Level 1 exam, M05.
- Module outcome: You find schema, index, query, pool, and injection defects in agent-written data-access code.

| # | Lesson | Primary objective |
|---|---|---|
| 07.1 | Tables, keys, and constraints | Find missing constraints in an agent-written schema. State the data risk. |
| 07.2 | Normalization and deliberate denormalization | Identify an update anomaly. Decide when denormalization is acceptable. |
| 07.3 | Data types for money, time, and identifiers | Find type defects (float for money, time without time zone, guessable IDs) in a schema. |
| 07.4 | B-tree indexes | Predict whether a query uses an index, from the index columns and the WHERE clause. |
| 07.5 | Composite, partial, and covering indexes | Design an index for a query with a filter and a sort. State the write cost. |
| 07.6 | Query plans | Read EXPLAIN ANALYZE output. Identify a sequential scan, a bad join, or a row-count misestimate. |
| 07.7 | Connection pools and connection limits | Calculate the pool size from request rate and query latency, and find a pool-size defect or a missing acquire timeout. |
| 07.8 | N+1 queries and ORM pitfalls | Find N+1 queries and unbounded result sets in agent-written data-access code. |
| 07.9 | SQL injection and safe query building | Find string-built SQL in agent data-access code, such as a dynamic ORDER BY, and replace it with parameters or an allow-list. |

#### M08 — API protocols and push delivery
- Prerequisites: M06, M07.
- Module outcome: You review gRPC, GraphQL, webhook, and long-lived connection designs for delivery, security, and scale defects.

| # | Lesson | Primary objective |
|---|---|---|
| 08.1 | gRPC and Protocol Buffers on the server | Select REST or gRPC for an API, and find a field-number reuse or a gRPC service that an L4 balancer cannot spread. |
| 08.2 | GraphQL on the server: resolver batching and query cost | Find a missing resolver batch and a missing query-cost limit in a GraphQL server. |
| 08.3 | Webhooks: delivery, retries, and signing | Find the delivery, signing, and retry defects in a webhook sender design. |
| 08.4 | Outbound calls to user-supplied URLs: SSRF | Find a callback fetcher that can reach the metadata service or internal addresses, and select an allow-list, an egress proxy, and IMDSv2. |
| 08.5 | Long-lived connections: SSE and WebSocket on the server | Find the fan-out and reconnect-storm defects in a WebSocket design, and estimate connections per node. |

#### M09 — Relational databases II: transactions, durability, and concurrency
- Prerequisites: M06, M07.
- Module outcome: You predict the result of concurrent transactions and crashes, and you find race conditions and durability risks in code and config.

| # | Lesson | Primary objective |
|---|---|---|
| 09.1 | ACID in practice | Identify which ACID property each failure scenario violates. |
| 09.2 | Write-ahead log, fsync, and crash recovery | Predict which committed writes survive a crash for three durability settings, and find the agent setting that can lose acknowledged writes. |
| 09.3 | Isolation levels and anomalies | Predict what transaction B reads at READ COMMITTED, REPEATABLE READ, and SERIALIZABLE. |
| 09.4 | MVCC: row versions, snapshots, and bloat | Predict table bloat and vacuum delay from a long-running transaction. |
| 09.5 | Locks, lock waits, and deadlocks | Find the lock-order defect that causes a deadlock, and select lock_timeout and statement_timeout values that stop a lock pile-up. |
| 09.6 | Lost updates and write skew in application code | Find a check-then-act race, such as an idempotency check that reads then inserts, and fix it with a row lock, version column, or constraint. |
| 09.7 | Transaction scope | Find a network call inside a transaction. State its effect on locks and connections. |

#### M10 — Non-relational stores
- Prerequisites: M09.
- Module outcome: You select a data store from access patterns, and you find key-design, concurrency, and capacity defects.

| # | Lesson | Primary objective |
|---|---|---|
| 10.1 | Key-value stores | Select a key design that prevents hot keys for an access pattern. |
| 10.2 | Document stores | Model a document for an access pattern. Identify unbounded document growth. |
| 10.3 | Wide-column stores: partition keys and sort keys | Design partition and sort keys for three access patterns. Find a hot-partition defect. |
| 10.4 | Secondary indexes, conditional writes, and throttling | Find a read-modify-write with no condition expression, and predict a stale read from a secondary index and a throttle from capacity limits. |
| 10.5 | Search engines and inverted indexes | Identify when search needs a separate engine. State the index lag that follows. |
| 10.6 | Time-series stores: retention and downsampling | Select retention and downsampling rules for a metric set, and predict the relative storage size they give. |
| 10.7 | OLTP, OLAP, and analytics stores | Find an analytics query that runs on the primary database. Select a better store. |
| 10.8 | Store selection | Compare five stores by access pattern, consistency, scale, and relative cost, and write the decision. |

#### M11 — Caching
- Prerequisites: M05, M07.
- Module outcome: You select a cache strategy, predict stale data and overload failures, and find cache keys that leak data.

| # | Lesson | Primary objective |
|---|---|---|
| 11.1 | Cache layers and cache keys | Label the cache layers on a request path, and find a cache key that serves one user's data to another user. |
| 11.2 | Strategies: cache-aside, read-through, write-through, write-behind | Select a strategy for three workloads. State the staleness or data-loss risk. |
| 11.3 | Invalidation and TTLs | Find the race in an invalidation sequence that keeps stale data. |
| 11.4 | Stampedes and hot keys | Predict database load after a hot key expires. Select a protection. |
| 11.5 | Eviction and memory sizing | Calculate cache memory for a working set. Select an eviction policy. |
| 11.6 | Cache failure modes | Predict system behavior when the cache fails. Find a missing fallback limit. |

#### M12 — Asynchronous messaging
- Prerequisites: M06, M09.
- Module outcome: You predict duplicates, loss, and reordering in a message flow, and you find producer, consumer, and event-contract defects.

| # | Lesson | Primary objective |
|---|---|---|
| 12.1 | Queues, streams, and pub/sub | Select a queue, a stream, or a topic for four use cases. |
| 12.2 | Delivery semantics | Predict duplicate and lost messages when a consumer acknowledges before or after work. |
| 12.3 | Producer and broker durability | Find producer and topic settings, such as acks and in-sync replicas, that lose acknowledged messages, and state what an exactly-once claim covers end to end. |
| 12.4 | Idempotent consumers | Find the defect in a consumer that is not idempotent, and state the fix: a dedupe record, a unique constraint, or a conditional write. |
| 12.5 | Ordering, partitions, and consumer groups | Predict message order across partitions. Find a partition-key defect. |
| 12.6 | Visibility timeouts, retries, and dead-letter queues | Find a visibility-timeout defect. Design a dead-letter policy with alerts. |
| 12.7 | The dual-write problem and the outbox pattern | Find the dual-write defect in an agent design. Replace it with an outbox. |
| 12.8 | Backlog, lag, and consumer scaling | Calculate the time to drain a backlog from arrival rate and consumer throughput. |
| 12.9 | Event contracts and schema evolution | Classify eight event schema changes as safe or breaking for old consumers, new consumers, and replay, and select a compatibility mode. |

#### M13 — Background jobs, scheduling, and workflows
- Prerequisites: M12.
- Module outcome: You find duplicate-run, retry, and resume defects in job systems, and you select an orchestration model for multi-step flows.

| # | Lesson | Primary objective |
|---|---|---|
| 13.1 | Job queues and workers | Identify which work must move to a background job, and why. |
| 13.2 | Retries, attempt limits, and poison jobs | Find a job retry policy with no attempt limit, or one that repeats a non-idempotent side effect. |
| 13.3 | Scheduled jobs in distributed systems | Find the defect when a cron job runs on every instance. |
| 13.4 | Run a job once with the database | Select a unique run record, a SKIP LOCKED row lock, or an advisory lock so that one job runs once per period. |
| 13.5 | Long-running jobs: checkpoints and resume | Find the defect that runs a resumed export job twice or skips work after a crash. |
| 13.6 | Sagas: orchestration and choreography | Select a workflow engine or choreography for a multi-step flow, and order its steps and compensations. |

#### M14 — Authentication and authorization
- Prerequisites: M06, M07.
- Module outcome: You find identity, token, access-control, and secret defects in agent-written services.

| # | Lesson | Primary objective |
|---|---|---|
| 14.1 | Authentication and authorization; sessions and tokens | Compare server sessions and bearer tokens for revocation and risk, and find a CORS or cookie-attribute defect in a server config. |
| 14.2 | OAuth 2.0 and OIDC: the server view | Select authorization code with PKCE or client credentials for four clients, and find a flow misuse. |
| 14.3 | JWT pitfalls | Find five JWT validation defects in agent code, including an ID token used as an API access token. |
| 14.4 | Authorization models: RBAC, ABAC, ReBAC | Select an authorization model for three product requirements, and give the trade-off. |
| 14.5 | Enforce authorization in the service | Find a missing object, function, or tenant check in an agent-written handler and its query. |
| 14.6 | Service-to-service authentication | Select mTLS or short-lived signed tokens for service calls, and find a shared static credential. |
| 14.7 | Secrets management and rotation | Find secret-handling defects in config, logs, and CI files, and order a dual-credential rotation with no downtime. |
| 14.8 | Password storage and account protection | Find password-storage defects. Select the hash algorithm and its parameters. |

#### M15 — Containers
- Prerequisites: Level 1 exam, M02.
- Module outcome: You review container images, runtime limits, and new dependencies for security, size, and stability.

| # | Lesson | Primary objective |
|---|---|---|
| 15.1 | Images, layers, and build cache | Find layer-order defects that slow builds or leak secrets into a layer. |
| 15.2 | Registries, tags, and digests | Identify why a mutable tag causes non-reproducible deploys. Select digest pinning. |
| 15.3 | Runtime isolation: namespaces and cgroups | Identify what a container isolates and what it shares with the host. |
| 15.4 | CPU and memory limits | Predict CPU throttling from the CFS quota, and find a runtime heap size larger than the container memory limit. |
| 15.5 | Image security and minimal images | Find five defects, including a root user, in an agent-written Dockerfile. |
| 15.6 | Dependencies that agents add | Evaluate five new dependencies in an agent pull request, and reject those with name, maintenance, install-script, or registry risk. |

#### M16 — Cloud foundations I: regions, identity, accounts, and pricing
- Prerequisites: M03, M14.
- Module outcome: You predict IAM decisions, find trust and escalation defects, design an account structure, and calculate service cost from pricing units.

| # | Lesson | Primary objective |
|---|---|---|
| 16.1 | Regions, zones, and failure domains | Find a single-zone dependency in an architecture diagram. |
| 16.2 | Shared responsibility | Classify ten security tasks as provider or customer tasks for three service types. |
| 16.3 | IAM policy evaluation | Predict allow or deny for five requests from identity, resource, permission-boundary, and organization guardrail policies, including explicit deny. |
| 16.4 | Roles, trust, and privilege escalation | Find a wide trust policy, a missing external ID, and a PassRole escalation path in an agent-written IAM config. |
| 16.5 | Accounts, organizations, and guardrails | Design an account structure with separate production, logging, and security accounts, and find a guardrail that blocks a needed action. |
| 16.6 | How cloud services charge | Calculate a service's monthly cost from its pricing units, and predict which bill line grows fastest when traffic doubles. |

#### M17 — Cloud foundations II: networks and private connectivity
- Prerequisites: M11, M12, M16.
- Module outcome: You review cloud network config for exposure, address planning, egress cost, and private connectivity.

| # | Lesson | Primary objective |
|---|---|---|
| 17.1 | VPC, subnets, route tables, and IP planning | Identify public and private subnets from route tables, and plan non-overlapping CIDR blocks with room for container IP growth. |
| 17.2 | Security groups and network ACLs | Find an over-open ingress rule. Write the minimum rule set for a three-tier service. |
| 17.3 | NAT and egress control | Find unrestricted egress in a network design, and estimate the NAT data cost for a monthly volume. |
| 17.4 | Private endpoints, private DNS, and network links | Find a DNS setting that sends endpoint traffic to the public path, and select peering or a transit hub for five networks. |
| 17.5 | Terraform: read a plan | Read a plan output. Find an unintended destroy. |
| 17.6 | Review: a small service end to end | Review an agent design for a small service (API, database, cache, queue, network config) with no location hint, and report each defect with severity. |

---

### Level 3 — Senior

#### M18 — Distributed systems I: failure, time, and retries
- Prerequisites: Level 2 exam.
- Module outcome: You predict system behavior under partial failure, and you find deadline, retry-amplification, clock, and lock defects.

| # | Lesson | Primary objective |
|---|---|---|
| 18.1 | Failure models and partial failure | Classify the failures in five incident descriptions. |
| 18.2 | Timeouts and deadlines across hops | Set timeout budgets for a three-hop call chain with deadline propagation. |
| 18.3 | Retry amplification across layers | Calculate retry amplification in a three-layer call chain, and find a retry-storm defect. |
| 18.4 | Retry budgets and retryable errors | Classify errors as retryable or not, and set a retry budget for a client. |
| 18.5 | Clocks: wall, monotonic, skew, logical | Find a defect that uses wall-clock time to order events or measure durations. |
| 18.6 | Distributed locks, leases, and fencing tokens | Find the defect in a TTL lock without a fencing token after a process pause, and add the fencing check. |

#### M19 — Distributed systems II: replication, consistency, consensus
- Prerequisites: M18.
- Module outcome: You select replication and consistency models, and you predict the anomalies and failover data loss each one permits.

| # | Lesson | Primary objective |
|---|---|---|
| 19.1 | Replication: single-leader, multi-leader, leaderless | Compare replication models for write availability and conflict risk. |
| 19.2 | Synchronous and asynchronous replication; lag | Predict a read-your-writes failure from replica lag, and state the lag as WAL that the replica has not applied. |
| 19.3 | Consistency models and session guarantees | Identify the guarantee each of four user flows needs, and find the flow where the store setting gives less. |
| 19.4 | CAP and PACELC | Select latency or consistency for a requirement in normal operation and in a partition, and state the user-visible effect. |
| 19.5 | Quorums | Calculate if R + W > N gives read-write overlap for given settings. |
| 19.6 | Consensus and Raft (concept level) | Order the steps of a Raft leader election. Identify why clusters use odd node counts. |
| 19.7 | Conflict resolution | Find data loss from last-write-wins with clock skew. |
| 19.8 | Leader failover: lost writes and split brain | Predict which acknowledged writes an asynchronous failover loses, and find a failover design that has no fencing. |

#### M20 — Compute models
- Prerequisites: Level 2 exam, M15, M16, M17.
- Module outcome: You select a compute model for a workload, with its scale, latency, and cost trade-offs.

| # | Lesson | Primary objective |
|---|---|---|
| 20.1 | Virtual machines and autoscaling groups | Select a scaling policy and a warm pool for a spike profile, and state the scale-out delay of VM autoscaling. |
| 20.2 | Serverless functions: execution and concurrency | Predict throttling from concurrency limits and duration, and find a queue-triggered function where one bad message retries the full batch. |
| 20.3 | Cold starts | Identify cold-start causes. Select mitigations and state their cost. |
| 20.4 | Serverless and relational databases | Find the connection-exhaustion defect when functions connect directly to a database. |
| 20.5 | Instance types, burstable credits, and spot interruptions | Predict latency when CPU credits run out under steady load, and find a spot workload that loses work on interruption. |
| 20.6 | Selecting a compute model | Compare VMs, containers, and serverless for density, start time, operations load, and cost, and select one for four workloads. |

#### M21 — Storage and managed services
- Prerequisites: M16, M17, M19.
- Module outcome: You select storage and managed services, and you verify their recovery, encryption, performance limits, and quotas.

| # | Lesson | Primary objective |
|---|---|---|
| 21.1 | Block, file, and object storage | Select a storage type for four workloads. |
| 21.2 | Object storage: lifecycle, access, presigned URLs | Find a public bucket, a bucket policy with principal '*' and a weak condition, or a long-lived presigned URL. |
| 21.3 | Managed relational databases: failover and replicas | Predict application behavior during a managed failover. |
| 21.4 | Backups, snapshots, and point-in-time recovery | Calculate data loss for a backup schedule with WAL archiving, and identify an untested restore. |
| 21.5 | Encryption at rest and key management | Order the envelope-encryption steps. Find a key-policy defect. |
| 21.6 | Managed-service quotas and the managed-or-self-managed decision | Compare managed and self-managed options by operations load, limits, cost, and exit cost, and find a quota that a design exceeds. |
| 21.7 | Storage performance limits: IOPS, burst, and throttling | Predict database latency from IOPS limits and burst-balance graphs, and select on-demand or provisioned capacity for two traffic shapes. |

#### M22 — Kubernetes operations
- Prerequisites: M20, M21.
- Module outcome: You review Kubernetes manifests for scheduling, placement, and workload security, and you diagnose common workload failures.

| # | Lesson | Primary objective |
|---|---|---|
| 22.1 | Pod, Deployment, Service, Ingress | Label the objects on a diagram. Trace a request to a Pod. |
| 22.2 | Requests, limits, QoS, and scheduling | Find a Pod spec with missing requests or bad limits, and predict its QoS class and eviction order. |
| 22.3 | Probes: liveness, readiness, startup | Find a probe defect that causes a restart loop or traffic to an unready Pod. |
| 22.4 | Rolling updates, disruption budgets, termination | Order the Pod termination sequence, and predict the reconnect load when a rolling deploy closes long-lived connections. |
| 22.5 | Autoscaling: HPA and cluster autoscaler | Predict scale-out time. Find an HPA defect. |
| 22.6 | Config, secrets, and pod identity | Find a plain-text secret and a workload that uses the node role, and select an external secret sync and a per-workload identity. |
| 22.7 | Placement and zone failure | Find a manifest whose replicas can all land in one zone, and predict Pod scheduling after a zone loss with zonal volumes. |
| 22.8 | RBAC, pod security, and network policy | Find three workload-security defects in agent-written manifests, and state the lateral-movement path that each one opens. |
| 22.9 | Workload failure drill | Diagnose CrashLoopBackOff, Pending, and OOMKilled states from events and logs. |

#### M23 — Data at scale
- Prerequisites: M09, M14, M19, M21.
- Module outcome: You plan scale-out and schema changes with no downtime and no data loss, and you enforce tenant isolation in each layer.

| # | Lesson | Primary objective |
|---|---|---|
| 23.1 | Read replicas and read routing | Find a read-after-write defect from reads sent to replicas. |
| 23.2 | Sharding, shard keys, and secondary indexes | Select a shard key and a local or global secondary index for three queries, and predict the stale read a global index causes. |
| 23.3 | Partitioning schemes, resharding, and hot shards | Predict data movement for hash and consistent hashing when a node joins, and order the steps of a shard split. |
| 23.4 | Zero-downtime schema migrations: expand and contract | Order a column rename as expand, migrate, and contract steps. Find a migration that locks a table. |
| 23.5 | Backfills at scale | Write a backfill spec with batch size, a replica-lag throttle, checkpoints, and acceptance checks, so the job resumes after a crash. |
| 23.6 | Change data capture | Find the step in a CDC design that loses or duplicates rows at snapshot handoff, connector restart, or schema change. |
| 23.7 | Multi-tenant data isolation | Compare silo, bridge, and pool models for isolation, cost, and noisy-neighbor risk. |
| 23.8 | Enforce tenant isolation in each layer | Find four cross-tenant leak paths in an agent-written pool-model service: query, cache key, background job, and object path. |

#### M24 — Performance and capacity
- Prerequisites: M18, M19.
- Module outcome: You estimate load and capacity, and you find the bottleneck from metrics.

| # | Lesson | Primary objective |
|---|---|---|
| 24.1 | Latency percentiles | Find where an agent averages percentiles across hosts, and state the error. |
| 24.2 | Tail latency in fan-out | Calculate the probability that a fan-out request hits a slow backend. |
| 24.3 | Utilization and queueing | Predict queue growth and latency when utilization goes from 70% to 95%. |
| 24.4 | Storage, bandwidth, and fan-out estimates | Estimate three-year storage with replication and index overhead, and the bandwidth of a request with fan-out. |
| 24.5 | Load testing | Find defects in a load-test plan (coordinated omission, warm caches, unrealistic data). |
| 24.6 | Capacity planning and headroom | Calculate the instance count with N+1 and headroom, and reject a capacity claim above realistic component throughput. |
| 24.7 | Bottleneck analysis with USE and RED | Apply the USE method to identify the saturated resource from metrics. |

#### M25 — Observability
- Prerequisites: M24.
- Module outcome: You specify the telemetry, dashboards, alerts, and runbooks a service needs, and you find gaps that block diagnosis.

| # | Lesson | Primary objective |
|---|---|---|
| 25.1 | Structured logs | Find logging defects: no correlation ID, personal data in logs, unstructured text, volume cost. |
| 25.2 | Metrics: counters, gauges, histograms | Select the metric type for five signals. Find a cardinality defect. |
| 25.3 | Distributed tracing and context propagation | Find a broken trace caused by missing context propagation across a queue. |
| 25.4 | OpenTelemetry: SDK, collector, exporters | Label the components on a pipeline diagram. Select a sampling strategy. |
| 25.5 | Service dashboards | Find the missing panels and misleading aggregations, such as an average that hides p99, in an agent-written dashboard. |
| 25.6 | Alert design | Find defects in agent alert rules (no duration, no absent-data alert, wrong aggregation, no runbook link), and rewrite one cause-based alert as a symptom-based alert. |
| 25.7 | Runbooks for alerts | Write a runbook for one alert with checks, mitigations, and escalation, and find three gaps in an agent-written runbook. |
| 25.8 | From alert to incident: declare, mitigate, record | Set a severity from impact data, select the first mitigation, and write a timeline and a five-line postmortem for a drill incident. |

#### M26 — Reliability engineering
- Prerequisites: M18, M25.
- Module outcome: You set reliability targets, and you select the patterns that keep a system inside them, including zone failure and DR.

| # | Lesson | Primary objective |
|---|---|---|
| 26.1 | SLIs, SLOs, and error budgets | Write an SLI and SLO for an API and a freshness SLI for a queue pipeline, and calculate the error budget. |
| 26.2 | Burn-rate alerts and error-budget policy | Calculate a burn rate, select multi-window thresholds, and state the release action when the error budget is spent. |
| 26.3 | Circuit breakers and bulkheads | Predict system behavior with and without a circuit breaker when a dependency slows down. |
| 26.4 | Rate limiting, abuse limits, and load shedding | Select a rate-limit algorithm, a limit key, and a shedding priority, and find an OTP flow that limits only by IP. |
| 26.5 | Backpressure and bounded queues | Find an unbounded queue. Predict its failure under overload. |
| 26.6 | Graceful degradation and fallbacks | Design fallbacks for three dependencies. Find a fallback that adds load. |
| 26.7 | Metastable failures and retry storms | Identify a metastable failure from metrics. Select the recovery actions. |
| 26.8 | Zone failure: static stability and health checks | Find recovery steps that call a control plane during a zone outage, and select a shallow or deep health check. |
| 26.9 | Disaster recovery: RPO, RTO, strategies | Select a DR strategy for an RPO, RTO, and budget, and reject an RPO-zero claim that uses asynchronous replication. |

#### M27 — Infrastructure as code and CI/CD
- Prerequisites: M16, M17, M22, M23, M26.
- Module outcome: You review infrastructure plans and release plans for safe apply, safe deploy, and safe rollback.

| # | Lesson | Primary objective |
|---|---|---|
| 27.1 | Replacement and identity in Terraform | Find three plan changes that replace a stateful resource, and select a lifecycle rule, a moved block, or an import. |
| 27.2 | State management, drift, and pinning | Find state defects and unpinned providers or modules, and split one state file by environment and blast radius. |
| 27.3 | CI/CD pipelines and artifact promotion | Find pipeline defects, including an OIDC trust condition that lets any repository assume the deploy role. |
| 27.4 | Deploy strategies: rolling, blue/green, canary | Select rolling, blue/green, or canary for two risk profiles, and set canary abort criteria and a rollback trigger. |
| 27.5 | Progressive rollout across zones and regions | Write a rollout spec across zones and regions with bake times and abort checks, and find a plan that deploys to all zones at once. |
| 27.6 | Feature flags and config changes | Find flag defects and a configuration change that skips the staged rollout. |
| 27.7 | Rollback and roll-forward | Identify when rollback is not safe. Order a safe recovery. |

#### M28 — Testing backend systems
- Prerequisites: M18, M23, M27.
- Module outcome: You judge whether a test suite verifies the real risks of a service.

| # | Lesson | Primary objective |
|---|---|---|
| 28.1 | Test strategy for services | Map test types to the risks of a service. Find the gaps. |
| 28.2 | Integration tests with real dependencies | Find tests that mock the database and so miss a constraint or transaction defect. |
| 28.3 | Contract tests between services | Select contract tests for a service pair. Find a breaking change they catch. |
| 28.4 | Testing migrations and data changes | Design a migration test that measures lock time on a production-volume copy, and set a pass limit. |
| 28.5 | Fault injection and chaos experiments | Write a chaos experiment with a hypothesis, a blast radius, and an abort condition. |
| 28.6 | Reviewing agent-written tests | Find tests that pass but verify nothing. |
| 28.7 | Review: a replicated service and its deploy plan | Find two or three interacting defects in a replicated service and its deploy plan, ignore the distractors, and give a decision with evidence. |

---

### Level 4 — Lead

#### M29 — Architecture styles and decisions
- Prerequisites: Level 3 exam.
- Module outcome: You select an architecture style, a region topology, and a blast-radius boundary for a team and a product, and you record the decision.

| # | Lesson | Primary objective |
|---|---|---|
| 29.1 | Monolith and modular monolith | Identify module-boundary violations in a modular monolith. |
| 29.2 | Microservices: costs and preconditions | Decide if a team of six meets the preconditions for microservices, and name the missing preconditions from its context. |
| 29.3 | Service boundaries and data ownership | Find a shared-database defect between services. |
| 29.4 | Event-driven integration between services | Select notification events or state-carrying events for three integrations, and state the coupling cost of each. |
| 29.5 | Event sourcing and CQRS | Decide if event sourcing fits a domain, and estimate the projection rebuild time and the read-model lag that users see. |
| 29.6 | Synchronous coupling and availability | Calculate the availability of a chain of synchronous dependencies. |
| 29.7 | Multi-region topologies and failover | Select active-passive or active-active for a stated RPO, RTO, and write pattern, and calculate failover time from DNS TTL. |
| 29.8 | Blast radius: cells and shuffle sharding | Calculate the share of customers that one bad cell affects, with and without shuffle sharding, and select a cell boundary. |
| 29.9 | Architecture Decision Records | Write an ADR with options and consequences, and classify the decision as reversible or irreversible with the evidence it needs. |

#### M30 — Security engineering
- Prerequisites: Level 3 exam.
- Module outcome: You model threats for a system, find security defects in agent output, and design data deletion and edge protection.

| # | Lesson | Primary objective |
|---|---|---|
| 30.1 | Threat modeling with STRIDE | Apply STRIDE to a data-flow diagram. List threats and mitigations. |
| 30.2 | OWASP API Security Top 10 | Apply the OWASP API Top 10 as a checklist to a full API, and rank the defects by risk. |
| 30.3 | Injection beyond SQL: command, template, and deserialization | Find a command-injection or unsafe-deserialization defect in server code, and select the fix. |
| 30.4 | Build pipeline integrity | Find four CI defects: tag-pinned actions, wide token permissions, fork code that runs with secrets, and unsigned artifacts. |
| 30.5 | Data protection | Classify data fields. Select a protection for each class. |
| 30.6 | Data retention and deletion across copies | List every copy of a record, including an event store, and design a deletion path that reaches each copy within the retention target. |
| 30.7 | Compliance basics: GDPR, SOC 2, PCI DSS | Identify the design choices that put a system in GDPR, SOC 2, or PCI DSS scope, and select a change that decreases each scope. |
| 30.8 | Audit logging and the cloud audit trail | Specify which events go to an audit log. Find a tamper risk. |
| 30.9 | Edge protection: WAF, DDoS, and origin lock-down | Find an origin that clients can reach without the edge, and select the edge controls for a public API with their cost. |

#### M31 — Cost engineering
- Prerequisites: Level 3 exam.
- Module outcome: You estimate the cost of a design, find the designs that cause runaway cost, and calculate break-even points.

| # | Lesson | Primary objective |
|---|---|---|
| 31.1 | Data transfer and egress | Calculate the cross-zone and egress cost of an architecture. Find the expensive path. |
| 31.2 | Pricing models: on-demand, reserved, savings plans, spot | Select a pricing model per workload. Calculate the savings. |
| 31.3 | Cost estimation for a design | Estimate the monthly cost of a proposed system from usage assumptions. |
| 31.4 | FinOps practices: tags, budgets, unit cost, rightsizing | Define a unit-cost metric, find missing cost tags in IaC, and find over-provisioned resources from utilization data. |
| 31.5 | Runaway cost and denial of wallet | Find three runaway-cost defects in an agent design, such as a recursive trigger or unthrottled SMS, and estimate each monthly cost. |
| 31.6 | Break-even analysis | Calculate the traffic level where two compute options cost the same, and select one for a growth forecast. |

#### M32 — Incident management I: response and drills
- Prerequisites: M26, M30.
- Module outcome: You run an incident from alert to resolution for four incident types, including a security incident.

| # | Lesson | Primary objective |
|---|---|---|
| 32.1 | Incident roles, severity, and on-call | Assign incident roles, set severity from impact data, and specify on-call rotation and escalation rules for a team. |
| 32.2 | Triage: mitigate first, find the change | Find the change that caused an incident from deploy events and audit logs, and select mitigation before root-cause actions. |
| 32.3 | Communication during incidents | Write a status update with impact, actions, and next update time. |
| 32.4 | Drill: bad deploy or infrastructure change | Decide rollback or roll-forward from canary metrics and audit logs, and restore the SLO within the drill time limit. |
| 32.5 | Drill: zone or provider outage | Decide to evacuate a zone or wait, from flow logs and load balancer logs, and verify recovery against the SLO. |
| 32.6 | Drill: data corruption and restore | Order the actions that stop bad writes and find affected rows, and select a restore point with its data loss against the RPO. |
| 32.7 | Security incident drill: leaked cloud credential | Order the response to a leaked cloud key: revoke, keep evidence, scope its use from the audit trail, rotate, and decide notification. |

#### M33 — Incident management II: postmortems and readiness
- Prerequisites: M31, M32.
- Module outcome: You write and review postmortems that prevent recurrence, and you decide if a service is ready for production.

| # | Lesson | Primary objective |
|---|---|---|
| 33.1 | Blameless postmortems | Write a postmortem with timeline, contributing factors, and action items. |
| 33.2 | Review an agent-drafted postmortem | Find the blame language and the missing contributing factor in an agent-drafted postmortem, and rewrite the contributing factors. |
| 33.3 | Effective action items | Classify action items by effect. Find weak action items. |
| 33.4 | Production readiness review | Apply a readiness checklist to an agent-built service, find the gaps that block launch, and decide go or no-go. |

#### M34 — Migration strategy
- Prerequisites: Level 3 exam, M23.
- Module outcome: You plan a system migration with measured risk and a tested rollback path.

| # | Lesson | Primary objective |
|---|---|---|
| 34.1 | Strangler fig | Order the steps of a strangler-fig migration for one endpoint group. |
| 34.2 | Source of truth during a data migration | Order the backfill, dual write or CDC, and verification steps so no write is lost, and name the source of truth per phase. |
| 34.3 | Shadow traffic and comparison | Design a shadow read that compares the old and new systems. |
| 34.4 | Data migration and reconciliation | Design reconciliation checks for a data migration. |
| 34.5 | Cutover and rollback plans | Write a cutover plan with go/no-go criteria, a rollback path, and the top three risks with their owners. |

#### M35 — Leading AI agents on backend work
- Prerequisites: Level 3 exam, M28, M30.
- Module outcome: You specify, decompose, constrain, and verify backend work that several agents do, and you defend the workflow against untrusted input.

| # | Lesson | Primary objective |
|---|---|---|
| 35.1 | Specs for system-level work | Write a multi-service spec with numeric non-functional limits, failure behavior, rollout, and failure-path acceptance tests that passes a 10-point rubric. |
| 35.2 | Decomposing work for agents: contracts first | Split a feature into agent tasks with contracts written first, and find the defect when two agents change one contract. |
| 35.3 | Checklist: code and data changes | Apply the code-and-data checklist to one bundled agent change, and find all planted defects in 12 minutes. |
| 35.4 | Checklist: infrastructure and operations changes | Apply the infrastructure checklist to a bundled agent change, and add two checks that the general list misses for a new artifact type. |
| 35.5 | Agent red flags | Find at least 8 of 10 planted red flags in ten agent snippets of 15 lines or fewer, with at most one false flag. |
| 35.6 | Verify agent claims with evidence | Find three unsupported claims in an agent completion report, and name the evidence that proves or disproves each one. |
| 35.7 | Verification strategy by risk | Assign full review, sampled review, tests, canary, or shadow traffic to ten agent changes by risk, and justify each cost. |
| 35.8 | Agent credentials, blast radius, and guardrails | Design the credential set and approval gates for an agent task, and write one policy rule that blocks a weakened security control. |
| 35.9 | Untrusted input in agent workflows | Find three prompt-injection paths in an agent workflow diagram, and select a control for each path. |

#### M36 — Capstone I: full system reviews
- Prerequisites: M29, M30, M31, M32, M33, M34, M35.
- Module outcome: You review a full agent-produced proposal, estimate its capacity and cost, and give a decision with evidence.

| # | Lesson | Primary objective |
|---|---|---|
| 36.1 | The architecture review checklist: find what a design doc does not say | Apply the architecture checklist to an agent design doc, and find the missing alternatives, failure modes, rollout, operations, and cost parts. |
| 36.2 | Review: notification service | Find at least 80% of the planted defects, including SSRF through a callback URL, with no more than one false blocker. |
| 36.3 | Decide: notification service | Estimate peak QPS and monthly cost within 2x of the model answer, and write an approve, reject, or change decision. |
| 36.4 | Review: payments ledger | Find at least 80% of planted defects, including an async-commit setting and a multi-region failover defect, with no more than one false blocker. |
| 36.5 | Decide: payments ledger | Estimate write QPS, three-year storage, and monthly cost, find the assumption that breaks, and write the decision as an ADR. |
| 36.6 | Review: telemetry ingestion pipeline | Find at least 80% of the planted defects, including an acks=1 producer, an event-schema break, and tenant spoofing, with at most one false blocker. |
| 36.7 | Decide: telemetry ingestion pipeline | Estimate ingest bandwidth, storage, and monthly cost within 2x, and write the decision with a freshness SLO. |

#### M37 — Capstone II: full system reviews and incident
- Prerequisites: M36.
- Module outcome: You review two more full proposals, then lead an unguided incident and write its postmortem.

| # | Lesson | Primary objective |
|---|---|---|
| 37.1 | Review: multi-tenant SaaS on Kubernetes | Find at least 80% of planted defects in Terraform and manifests, including IAM trust, network exposure, origin bypass, and a deletion gap. |
| 37.2 | Decide: multi-tenant SaaS on Kubernetes | Estimate cluster size and cost per tenant within 2x, and write the decision on the tenant isolation model. |
| 37.3 | Review: monolith migration plan | Find at least 80% of the planted defects in cutover, data migration, and rollback, including a permission gap, with at most one false blocker. |
| 37.4 | Decide: monolith migration plan | Estimate the backfill duration and the dual-run cost, and write a go, no-go, or change decision with evidence. |
| 37.5 | Incident capstone: lead the incident | Lead an unguided multi-stage incident with noise and false leads until the SLO recovers, and state the evidence for each action. |
| 37.6 | Incident capstone: write the postmortem | Write the postmortem for the capstone incident with at least three action items rated by effect, and score it with the rubric. |

---

## 7. Changes from v0.1

- Lesson ids below are v0.2 ids, unless the text says "v0.1".
- "A1" to "A21" are the critic adjustments. The other ids are review findings.

| Change | Reason | Finding ids |
|---|---|---|
| Add method lessons before the threads that grade them: 00.3 decision note, 05.7 retries, 05.8 estimation method, 05.9 architecture checklist, 06.1 spec template. | Threads graded decisions, estimates, and specs from Level 1 and 2. The methods came in Level 3 and 4. | ID-01, BF-02, BF-03, BF-06, CA-12, LD-07, SEC-07 |
| Add 00.4: approve clean work and avoid false positives. | Exams now score precision and contain a clean artifact. No lesson taught when to approve. | ID-03, A2 |
| Add 01.7: percentiles and histograms. 24.1 builds on it. | 05.6 reads a p99 histogram in Level 1. Percentiles came only in Level 3. | ID-05, A4 |
| Change 01.3 and 03.8: add Little's Law and a reference card of throughput numbers. | Estimation items need a method, and numbers to check agent claims. | BF-03, ID-12 |
| Change 02.2, 02.5, and 02.6: remove the Dockerfile and cgroup overlap with M15. Add more symptoms to 02.6. | Two lessons tested the same outcome as M15. 02.6 had a vague symptom list. | BF-15, BF-16, LD-12 |
| Add 03.6: cryptography building blocks, before TLS. Change 14.3 and 14.8 to use it. | Six later lessons use hashes, MACs, signatures, and encryption. No lesson taught them. | BF-05, SEC-11 |
| Change 03.2 and 04.4: slow start moves to 04.4. Merge v0.1 04.5 and 04.6 into 04.5. Add 04.6: connection failures. | v0.1 03.2 held all of TCP. Connection failure modes had no lesson. | BF-07, BF-11, ID-08 |
| Merge v0.1 16.2 into 05.5: timeouts and unknown outcomes. | Level 2 lessons need the unknown result of a timeout. | BF-02, BF-15 |
| Change 05.2, 05.3, and 05.4: CDN caching of private responses, deep health checks, and trust boundaries. 05.6 adds a worked mitigation drill. | Common edge and gateway defects had no lesson. Level 1 had no worked drill. | BF-14, CA-16, ID-08, CA-01, SEC-07, ID-01, ID-05 |
| Split v0.1 M06 into M06 (contracts and specs) and M08 (protocols and push delivery). 06.5 becomes the idempotency-key contract. | v0.1 M06 was too large. The idempotency race needs Level 2 database concepts. | BF-06, ID-07, DS-11, BF-10 |
| Split v0.1 06.8: 08.3 webhooks, 08.4 SSRF, 08.5 SSE and WebSocket. | One lesson held three topics. SSRF is a new concept that 20.1 and 36.2 use. | BF-10, BF-01, SEC-08, ID-08, BF-05, A11 |
| Put M08 (API protocols) after M07 (Relational databases I). | 08.2 uses the N+1 concept from 07.8. | A6 |
| Add 07.9: SQL injection. Change 07.7: pool size from Little's Law and an acquire timeout. | The learner reviews SQL from Level 2, but injection came in Level 4. | BF-01, SEC-08, BF-03, ID-05, BF-08 |
| Add 09.2: write-ahead log, fsync, and crash recovery. Segments in 19.2, 21.3, 21.4, and 23.6 build on it. | Four Level 3 lessons assume commit durability. No lesson taught it. | DS-01, BF-04 |
| Change 09.5 and 09.6: lock timeouts, and the idempotency check that reads then inserts. M09 now needs M06. | The idempotency race and lock pile-ups had no lesson. 09.6 uses the key contract from 06.5. | BF-08, DS-11, ID-07, A6 |
| Add 10.4: secondary indexes, conditional writes, and throttling. Rename 10.3 to wide-column stores. Change 10.6 and 10.8. | Non-relational lessons had no concurrency control, read consistency, or relative cost. | BF-09, DS-12, DS-08, DS-02, DS-15, BF-15, ID-06, A18 |
| Change 11.1: cache keys that leak data between users. | Cross-user data leaks from cache keys had no lesson. | BF-14 |
| Add 12.3: producer and broker durability, with a segment on leader and follower replicas. Add 12.9: event contracts. | Message loss at the producer and event schema breaks had no lesson. 12.3 needs replicas before 19.1. | DS-04, DS-03, DS-15, ID-08, A17 |
| Change 12.4: state the fix (dedupe record, unique constraint, or conditional write). | The learner reviews code. The learner does not write it. | A20 |
| Change 13.2, 13.4, and 13.5. Move v0.1 11.7 sagas to 13.6 with orchestration. | 13.4 needed leases before they were taught. Workflow orchestration had no lesson. | BF-13, BF-15, BF-02, DS-11, ID-07, DS-09, DS-05 |
| Split authorization: 14.4 model choice, 14.5 enforcement in the service. Add CORS and cookies to 14.1. Add rotation to 14.7. | The v0.1 objective tested only BOLA. CSRF, CORS, and secret rotation were missing. | BF-12, SEC-03, SEC-12, SEC-05, ID-08, BF-16, BF-05 |
| Add 15.6: dependencies that agents add. Change 15.4 and 15.5. | Agents add packages often. Supply chain came only in Level 4. | SEC-06, BF-15, BF-16 |
| Split v0.1 M15 into M16 (identity, accounts, pricing) and M17 (networks). Add 16.4 and 17.4. Move v0.1 29.1 to 16.6. | IAM and accounts had one lesson each. Cost decisions came before cost was taught. | CA-02, SEC-01, LD-13, BF-16, CA-07, ID-06, CA-14 |
| Move Terraform plan reading from v0.1 25.1 to 17.5. | Cloud drills from M16 on review Terraform. The learner had no lesson on how to read it. | A7 |
| Add 17.6: review a small service end to end. M17 now needs M11 and M12. | The architecture review thread jumped from 05.9 (Level 1) to M35 (Level 4). | A8 |
| Change M18: rename 18.3 to retry amplification. Extend 18.1, 18.4, and 18.6. | 18.3 and 26.7 had the same title words. Fencing needs the TTL-lock case. | BF-02, BF-15, DS-11, ID-07, BF-13, A19 |
| Add 19.8: leader failover, lost writes, and split brain. Change 19.2, 19.3, and 19.4 to decisions. | Failover data loss had no lesson. Consistency objectives tested only classification. | DS-07, DS-15, DS-13, ID-09, BF-04 |
| Run Compute (M20), Storage (M21), and Kubernetes (M22) before Data at scale (M23). M23 needs M21. M24 needs M19. | Data at scale uses managed replicas and object paths from M21. 24.4 uses the replication factor from M19. | CA-11, A6 |
| Add 20.5: instance types, burst credits, and spot. Merge v0.1 19.2 into 20.6. Change 20.1 and 20.2. | Instance economics, spot interruption, and IMDS were missing. | CA-09, SEC-08, ID-05, ID-14 |
| Add 21.7: storage performance limits. Change 21.2, 21.4, and 21.6. | IOPS limits, capacity modes, and the managed-or-self-managed decision were missing. | CA-10, LD-01, LD-13, DS-01, DS-08, ID-13 |
| Add 22.7 (placement and zone failure) and 22.8 (RBAC, pod security, network policy). Pod identity goes to 22.6. | Kubernetes workload security and placement were missing. The first 22.8 draft was too large for 25 minutes. | CA-03, SEC-04, BF-15, ID-08, A10 |
| Merge v0.1 17.7 into 23.3. Add 23.8: tenant isolation in each layer. 23.5 becomes a backfill spec. Change 23.2 and 23.6. | Partitioning was taught twice. Tenant isolation had no enforcement lesson. Level 3 had no spec item. | DS-08, DS-09, DS-10, DS-01, BF-04, DS-15, SEC-03, BF-15, A9 |
| Change 24.1, 24.3, 24.4, and 24.6: percentile aggregation defects, queueing, and realistic throughput. | Percentiles and Little's Law moved to Level 1. Level 3 now applies them. | ID-05, BF-03, CA-12, ID-12 |
| Change 25.5 and 25.6 to review agent dashboards and alerts. 25.6 keeps the cause-to-symptom rewrite. Add 25.7 runbooks. | Runbooks had no lesson. v0.2 draft dropped the symptom-based alert outcome with no reason. | LD-05, LD-02, CA-17, CA-05, ID-02, A14 |
| Add 25.8: from alert to incident (declare, mitigate, record). 32.1 and 33.1 build on it. | Proof e has 15% of the Level 1–3 exams. Severity and postmortems came only in Level 4. | ID-02, LD-10, A5 |
| Add 26.8: zone failure and static stability. Change 26.1, 26.2, 26.4, and 26.9. | Multi-zone design had one lesson. Abuse limits and error-budget policy were missing. | CA-01, CA-17, LD-03, SEC-09, DS-07, ID-13 |
| Add 27.1: replacement and identity in Terraform. Change 27.2, 27.3, and 27.6. | Terraform review stopped at 'find an unintended destroy'. OIDC trust and config-change safety were missing. | CA-04, LD-14, SEC-01, LD-13, CA-13 |
| Change 27.4: select a deploy strategy. Add 27.5: progressive rollout with a rollout spec. | The 27.4 objective did not match its title. Rollout across zones and regions had no lesson. | CA-13, CA-11, A13, A9 |
| Add 28.7: review a replicated service and its deploy plan. M28 now needs M27. Change 28.4. | Level 3 had no full architecture review. 28.4 only repeated the task. | ID-14, A8 |
| Split v0.1 27.4 into 29.4 and 29.5. Add 29.7 (multi-region) and 29.8 (cells). Change 29.2 and 29.9. | One lesson held three topics. Multi-region and blast radius had no lesson. | DS-14, ID-08, CA-01, DS-07, LD-09, ID-09, LD-12 |
| Move the deletion segment (SEC-10) from 29.5 to 30.6. 30.6 uses the 29.5 event store as one copy. | 29.5 used data deletion before 30.6 taught it. | SEC-10, A16 |
| Add 30.6 (deletion across copies) and 30.9 (edge protection). Change 30.2, 30.3, 30.4, 30.7, and 30.8. | Deletion, edge protection, and build integrity were missing. The 30.7 objective did not match its title. | DS-06, SEC-10, ID-08, CA-08, SEC-06, LD-14, SEC-08, BF-01, SEC-05 |
| Add 31.6: break-even analysis. Change 31.4 and 31.5. | Cost had no break-even, rightsizing, or denial-of-wallet item. | CA-15, CA-14, ID-09, LD-12, SEC-09 |
| Split v0.1 M30 into M32 and M33. Add three drills (32.4–32.6), a security drill (32.7), postmortem review (33.2), and a PRR (33.4). | One drill cannot prove proof e. Security incidents, on-call, and readiness had no lesson. | CA-05, LD-10, SEC-05, ID-02, LD-01, LD-02, LD-03, CA-17, ID-01, CA-14, ID-09, LD-12 |
| Change 34.2 and 34.5: source of truth per phase, and risks with owners. | Backfill and dual-write topics repeated. Cutover plans had no risk owner. | DS-09, LD-09 |
| Add 35.4, 35.6, and 35.9. Change 35.1, 35.2, 35.7, and 35.8. | The module did not train a lead who directs several agents, or defend against prompt injection. | LD-04, LD-06, LD-07, ID-01, BF-06, SEC-02, ID-09, LD-12 |
| Resize 35.3 (12-minute limit) and 35.5 (snippets of ≤ 15 lines). | Both lessons did not fit 15–25 minutes. | LD-04, ID-09, LD-12, SEC-02, LD-06, A12 |
| Split v0.1 M33 into M36 and M37. Each case has a review session and a decide session. Add 36.1 (checklist) and 37.5–37.6 (incident capstone). | The capstone was oversized and did not test proof e or cloud infrastructure review. | CA-06, LD-08, LD-11, ID-03, ID-02, SEC-03, SEC-04, SEC-07, CA-03, CA-17, DS-15, ID-13 |
| Add the capstone session format (section 2) to 36.2, 36.4, 36.6, 37.1, 37.3, and 37.5. | A full system review does not fit the 10-part template in 25 minutes. | LD-11, A12 |
| Add level-exam prerequisites to M06, M07, M15, M20, and M34. | These modules opened before the exam of the previous level. | A3 |
| New gate rules: proof weights, per-proof pass, recall and precision, one clean artifact per exam. | A learner could pass with a weak proof, or block all work and get full marks. | ID-03, ID-10 |
| New placement rule: one item per module, lesson-level follow-ups, local stop rule, 60–90 minute cap. | One item per lesson gave several hours of testing. The old stop rule stopped a full level. | ID-11, A15 |
| Add the depth rule and the rejected-depth list (section 1). | The map gave no rule for when depth is enough. | A1 (part) |
| Mark 07.8, 09.4, 11.6, 12.6, 14.8, 18.2, 21.3, and 21.5 as changed: a new segment, same objective. | They carry finding ids, so their content changes. | A21 |

**Id mapping (v0.2 ← v0.1).** "new" = no v0.1 lesson. "+" = merged lessons.

| v0.2 module | v0.1 module | Lessons |
|---|---|---|
| M00 | M00 | 00.1 ← 00.1, 00.2 ← 00.2, 00.3 new, 00.4 new |
| M01 | M01 | 01.1 ← 01.1, 01.2 ← 01.2, 01.3 ← 01.3, 01.4 ← 01.4, 01.5 ← 01.5, 01.6 ← 01.6, 01.7 new |
| M02 | M02 | 02.1 ← 02.1, 02.2 ← 02.2, 02.3 ← 02.3, 02.4 ← 02.4, 02.5 ← 02.5, 02.6 ← 02.6 |
| M03 | M03 | 03.1 ← 03.1, 03.2 ← 03.2, 03.3 ← 03.3, 03.4 ← 03.4, 03.5 ← 03.5, 03.6 new, 03.7 ← 03.6, 03.8 ← 03.7 |
| M04 | M04 | 04.1 ← 04.1, 04.2 ← 04.2, 04.3 ← 04.3, 04.4 ← 04.4, 04.5 ← 04.5+04.6, 04.6 new |
| M05 | M05 | 05.1 ← 05.1, 05.2 ← 05.2, 05.3 ← 05.3, 05.4 ← 05.4, 05.5 ← 05.5+16.2, 05.6 ← 05.6, 05.7 new, 05.8 new, 05.9 new |
| M06 | M06 | 06.1 new, 06.2 ← 06.1, 06.3 ← 06.2, 06.4 ← 06.3, 06.5 ← 06.4, 06.6 ← 06.5 |
| M07 | M07 | 07.1 ← 07.1, 07.2 ← 07.2, 07.3 ← 07.3, 07.4 ← 07.4, 07.5 ← 07.5, 07.6 ← 07.6, 07.7 ← 07.7, 07.8 ← 07.8, 07.9 new |
| M08 | new (split) | 08.1 ← 06.6, 08.2 ← 06.7, 08.3 ← 06.8, 08.4 new, 08.5 new |
| M09 | M08 | 09.1 ← 08.1, 09.2 new, 09.3 ← 08.2, 09.4 ← 08.3, 09.5 ← 08.4, 09.6 ← 08.5, 09.7 ← 08.6 |
| M10 | M09 | 10.1 ← 09.1, 10.2 ← 09.2, 10.3 ← 09.3, 10.4 new, 10.5 ← 09.4, 10.6 ← 09.5, 10.7 ← 09.6, 10.8 ← 09.7 |
| M11 | M10 | 11.1 ← 10.1, 11.2 ← 10.2, 11.3 ← 10.3, 11.4 ← 10.4, 11.5 ← 10.5, 11.6 ← 10.6 |
| M12 | M11 | 12.1 ← 11.1, 12.2 ← 11.2, 12.3 new, 12.4 ← 11.3, 12.5 ← 11.4, 12.6 ← 11.5, 12.7 ← 11.6, 12.8 ← 11.8, 12.9 new |
| M13 | M12 | 13.1 ← 12.1, 13.2 ← 12.2, 13.3 ← 12.3, 13.4 ← 12.4, 13.5 ← 12.5, 13.6 ← 11.7 |
| M14 | M13 | 14.1 ← 13.1, 14.2 ← 13.2, 14.3 ← 13.3, 14.4 ← 13.4, 14.5 new, 14.6 ← 13.5, 14.7 ← 13.6, 14.8 ← 13.7 |
| M15 | M14 | 15.1 ← 14.1, 15.2 ← 14.2, 15.3 ← 14.3, 15.4 ← 14.4, 15.5 ← 14.5, 15.6 new |
| M16 | M15 | 16.1 ← 15.1, 16.2 ← 15.2, 16.3 ← 15.3, 16.4 new, 16.5 ← 15.7, 16.6 ← 29.1 |
| M17 | new (split) | 17.1 ← 15.4, 17.2 ← 15.5, 17.3 ← 15.6, 17.4 new, 17.5 ← 25.1, 17.6 new |
| M18 | M16 | 18.1 ← 16.1, 18.2 ← 16.3, 18.3 ← 16.4, 18.4 ← 16.5, 18.5 ← 16.6, 18.6 ← 16.7 |
| M19 | M17 | 19.1 ← 17.1, 19.2 ← 17.2, 19.3 ← 17.3, 19.4 ← 17.4, 19.5 ← 17.5, 19.6 ← 17.6, 19.7 ← 17.8, 19.8 new |
| M20 | M19 | 20.1 ← 19.1, 20.2 ← 19.3, 20.3 ← 19.4, 20.4 ← 19.5, 20.5 new, 20.6 ← 19.6+19.2 |
| M21 | M21 | 21.1 ← 21.1, 21.2 ← 21.2, 21.3 ← 21.3, 21.4 ← 21.4, 21.5 ← 21.5, 21.6 ← 21.6, 21.7 new |
| M22 | M20 | 22.1 ← 20.1, 22.2 ← 20.2, 22.3 ← 20.3, 22.4 ← 20.4, 22.5 ← 20.5, 22.6 ← 20.6, 22.7 new, 22.8 new, 22.9 ← 20.7 |
| M23 | M18 | 23.1 ← 18.1, 23.2 ← 18.2, 23.3 ← 18.3+17.7, 23.4 ← 18.4, 23.5 ← 18.5, 23.6 ← 18.6, 23.7 ← 18.7, 23.8 new |
| M24 | M22 | 24.1 ← 22.1, 24.2 ← 22.2, 24.3 ← 22.3, 24.4 ← 22.4, 24.5 ← 22.5, 24.6 ← 22.6, 24.7 ← 22.7 |
| M25 | M23 | 25.1 ← 23.1, 25.2 ← 23.2, 25.3 ← 23.3, 25.4 ← 23.4, 25.5 ← 23.5, 25.6 ← 23.6, 25.7 new, 25.8 new |
| M26 | M24 | 26.1 ← 24.1, 26.2 ← 24.2, 26.3 ← 24.3, 26.4 ← 24.4, 26.5 ← 24.5, 26.6 ← 24.6, 26.7 ← 24.8, 26.8 new, 26.9 ← 24.7 |
| M27 | M25 | 27.1 new, 27.2 ← 25.2, 27.3 ← 25.3, 27.4 ← 25.4, 27.5 new, 27.6 ← 25.5, 27.7 ← 25.6 |
| M28 | M26 | 28.1 ← 26.1, 28.2 ← 26.2, 28.3 ← 26.3, 28.4 ← 26.4, 28.5 ← 26.5, 28.6 ← 26.6, 28.7 new |
| M29 | M27 | 29.1 ← 27.1, 29.2 ← 27.2, 29.3 ← 27.3, 29.4 ← 27.4, 29.5 new, 29.6 ← 27.5, 29.7 new, 29.8 new, 29.9 ← 27.6 |
| M30 | M28 | 30.1 ← 28.1, 30.2 ← 28.2, 30.3 ← 28.3, 30.4 ← 28.4, 30.5 ← 28.5, 30.6 new, 30.7 ← 28.6, 30.8 ← 28.7, 30.9 new |
| M31 | M29 | 31.1 ← 29.2, 31.2 ← 29.3, 31.3 ← 29.4, 31.4 ← 29.5, 31.5 ← 29.6, 31.6 new |
| M32 | M30 | 32.1 ← 30.1, 32.2 ← 30.2, 32.3 ← 30.3, 32.4 ← 30.4, 32.5 new, 32.6 new, 32.7 new |
| M33 | new (split) | 33.1 ← 30.5, 33.2 new, 33.3 ← 30.6, 33.4 new |
| M34 | M31 | 34.1 ← 31.1, 34.2 ← 31.2, 34.3 ← 31.3, 34.4 ← 31.4, 34.5 ← 31.5 |
| M35 | M32 | 35.1 ← 32.1, 35.2 ← 32.6, 35.3 ← 32.2, 35.4 new, 35.5 ← 32.3, 35.6 new, 35.7 ← 32.4, 35.8 ← 32.5, 35.9 new |
| M36 | M33 | 36.1 new, 36.2 ← 33.1, 36.3 new, 36.4 ← 33.2, 36.5 new, 36.6 ← 33.3, 36.7 new |
| M37 | new (split) | 37.1 ← 33.4, 37.2 new, 37.3 ← 33.5, 37.4 new, 37.5 new, 37.6 new |

---

## 8. Deferred findings

| Finding | What waits | Reason |
|---|---|---|
| ID-04, A1 | Lesson-level detail blocks: 1–3 outcomes, 3–5 segments, 2–3 failure modes with their signal, the drill artifact and defect class, exercise-type codes, and per-lesson proofs. | The next step writes them for all lessons. This step fixes the structure first, so the blocks use stable ids. The depth rule (section 1) and the spiral threads (section 3) are done. |
| ID-14 (parts 1 and 3) | A separate comparison of backfill and dual-write patterns. | It conflicts with DS-09. 13.5 stays a general long-running job lesson with an export job. 34.2 orders the source-of-truth phases and does not compare patterns. |
| SEC-08 (one part) | A separate injection and SSRF lesson in M14. | 07.9 teaches SQL injection and 08.4 teaches SSRF at Level 2. A new lesson would repeat them. The other parts are done (M14 needs M07, IMDS in 20.1, the 30.2 rewrite). |
| BF-04 (one part) | A rewrite of 09.1 ACID in practice. | 09.2 is a separate lesson on the write-ahead log (DS-01). 09.1 keeps its v0.1 objective. The segments in 19.2, 21.3, 21.4, and 23.6 are done. |
| BF-11 (one part) | A slow-start segment in 03.2. | Slow start goes to 04.4 (ID-08). 03.2 keeps the lost-packet tail-latency outcome. |
| LD-01 (one part) | "Do not rename v0.1 M30." | v0.1 M30 grew to 11 lessons, so it splits into M32 and M33. Both titles start with "Incident management". The PRR is 33.4. |
