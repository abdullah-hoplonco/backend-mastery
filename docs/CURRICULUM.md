# Curriculum Map — v0.1 (draft for approval)

- Status: DRAFT. Waiting for approval (Step 1).
- Date: 2026-11-30.
- Scope: 4 levels, 34 modules, 215 lessons.
- Each lesson shows one primary objective. The full lesson has 1–3 objectives. We write them when we author the module (Step 4).

---

## 1. Structure

| Level | Name | Modules | Lessons | Gate |
|---|---|---|---|---|
| 1 | Foundations | M00–M05 | 33 | Level 1 exam |
| 2 | Practitioner | M06–M15 | 67 | Level 2 exam |
| 3 | Senior | M16–M26 | 74 | Level 3 exam |
| 4 | Lead | M27–M33 | 41 | Capstone |
| | **Total** | **34** | **215** | |

- A lesson takes 15–25 minutes. It has 6–10 segments.
- Lessons in a module are linear.
- Modules in a level follow a prerequisite graph. You can select the next module when its prerequisites are complete.
- A new level unlocks when you pass the exam of the previous level.

---

## 2. Assessment and gating (defaults)

| Gate | Rule |
|---|---|
| Placement test | Adaptive, level by level. 3–5 items per module. The test stops a level after two failed modules. |
| Test-out of a module | ≥ 85% correct, and confidence ≥ 3 on the correct items. |
| Tested-out content | Its questions go into the review queue with a longer first interval. |
| Lesson mastery | ≥ 80% correct on the retrieval set. |
| High-confidence error | Confidence 4 and wrong. The question gets extra review. You must answer it correctly in a later session. |
| Module complete | All lessons mastered, and ≥ 80% on a mixed module review. |
| Level exam | Interleaved items from all modules in the level. It has ≥ 1 failure drill and ≥ 1 architecture review. Pass: ≥ 80% total and ≥ 70% per module. |
| Failed level exam | The app makes a review set from the weak modules. You can retake the exam after 48 hours, with new items. |

---

## 3. Cross-cutting threads

These skills repeat in all modules. Difficulty increases with the level.

| Thread | Starts | Rule |
|---|---|---|
| Agent-review drill | M00 | Every lesson. Defects become more subtle at each level. |
| Estimation | M03.7 | One estimation item per module from M05. |
| Failure drill | M05 | One drill per module from M05. Full incident runs in M30. |
| Trade-off decision | M05 | One decision item per module, with a written reason. |
| Spec writing | M06 | One spec item per module from M06. |
| Vendor mapping | M15 | Each cloud concept has an AWS name. GCP and Azure names go in a reference table. |

---

## 4. Content defaults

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

## 5. Modules

### Level 1 — Foundations

#### M00 — Review method for agent output
- Prerequisites: none.
- Module outcome: You use one fixed method to review any agent output, and you report defects in a standard format.

| # | Lesson | Primary objective |
|---|---|---|
| 00.1 | The review loop: spec, assumptions, paths, evidence | Apply a 5-step review method to a short agent design note. Record each finding. |
| 00.2 | Severity and the defect report | Classify a defect as blocker, major, or minor. Write a report with location, impact, and fix. |

#### M01 — How servers run
- Prerequisites: M00.
- Module outcome: You predict how a server process uses CPU, memory, and I/O under concurrent load.

| # | Lesson | Primary objective |
|---|---|---|
| 01.1 | Processes, threads, and memory | Identify which resources a process and a thread share. Predict the effect of a crash in each. |
| 01.2 | System calls and the kernel boundary | Identify which operations in a request handler cause system calls, and why they cost time. |
| 01.3 | Blocking and non-blocking I/O | Predict how many concurrent requests a blocking server and a non-blocking server can serve. |
| 01.4 | Event loop and thread pool models | Select an execution model for a CPU-bound and an I/O-bound workload. Give the reason. |
| 01.5 | CPU-bound work and event-loop starvation | Find the code that blocks an event loop in an agent-written handler. State the latency effect. |
| 01.6 | Heap, stack, garbage collection, and leaks | Identify a memory leak from a memory-over-time graph. Name two probable causes. |

#### M02 — Operating a Linux server
- Prerequisites: M01.
- Module outcome: You diagnose common server faults from error messages, kernel logs, and resource metrics.

| # | Lesson | Primary objective |
|---|---|---|
| 02.1 | Filesystems, file descriptors, and inodes | Diagnose "too many open files" and "no space left on device" from messages and metrics. |
| 02.2 | Users, permissions, and least privilege | Find permission defects in a service unit file and a Dockerfile. |
| 02.3 | Signals and graceful shutdown | Order the steps of a graceful shutdown after SIGTERM. Find the defect in a shutdown handler. |
| 02.4 | Logs: stdout, journald, and rotation | Find where a service writes logs. Identify the risk of logs without rotation. |
| 02.5 | Resource limits: ulimit, cgroups, OOM killer | Predict which process the OOM killer stops. Identify the evidence in kernel logs. |
| 02.6 | Diagnostic tools (concept level) | Select the correct tool for six symptoms (high CPU, port in use, disk full, and others). |

#### M03 — Networking
- Prerequisites: M01.
- Module outcome: You predict the network cost and failure modes of a connection, from address lookup to encrypted transfer.

| # | Lesson | Primary objective |
|---|---|---|
| 03.1 | IP addresses, subnets, and routing | Calculate the address count of a CIDR block. Tell if two addresses are in the same subnet. |
| 03.2 | TCP: handshake, reliability, flow and congestion control | Calculate the minimum time to open a TCP connection from the round-trip time. |
| 03.3 | UDP and when to use it | Select TCP or UDP for four workloads. Give the trade-off. |
| 03.4 | Ports, sockets, and connection states | Identify TIME_WAIT build-up and ephemeral port exhaustion from connection-state data. |
| 03.5 | DNS: resolution, records, TTL, caching | Predict how long a DNS change takes to reach clients, from the record TTLs. |
| 03.6 | TLS: handshake, certificates, trust chains | Order the TLS 1.3 handshake steps. Diagnose an expired or mismatched certificate. |
| 03.7 | Latency numbers | Estimate the latency of a request path from memory, disk, same-zone, and cross-region numbers. |

#### M04 — HTTP in depth
- Prerequisites: M03.
- Module outcome: You read and judge the HTTP contract of a service: semantics, caching, and connection behavior.

| # | Lesson | Primary objective |
|---|---|---|
| 04.1 | Method semantics: safe and idempotent | Identify which methods are safe and idempotent. Find a GET that changes state. |
| 04.2 | Status codes as a contract | Select the correct status code for ten server outcomes. Find wrong codes in an API spec. |
| 04.3 | Headers: caching, negotiation, correlation | Predict cache behavior from Cache-Control, ETag, and Vary headers. |
| 04.4 | Connections: keep-alive, pooling, timeouts | Calculate the latency gain from connection reuse between two services. |
| 04.5 | HTTP/2: multiplexing and head-of-line blocking | Compare HTTP/1.1 and HTTP/2 behavior when one response is slow. |
| 04.6 | HTTP/3 and QUIC | Identify when HTTP/3 decreases latency, and what it changes for load balancers. |

#### M05 — The full request path
- Prerequisites: M02, M04.
- Module outcome: You trace one request through every hop, and you find the hop that adds latency or fails.

| # | Lesson | Primary objective |
|---|---|---|
| 05.1 | DNS → CDN → load balancer → gateway → service → database | Label each hop on a request-path diagram. Give its main function. |
| 05.2 | CDN and edge caching | Predict an edge cache hit or miss for a set of requests and headers. |
| 05.3 | Load balancers: L4 and L7, algorithms, health checks | Select L4 or L7 balancing for a workload. Find a health-check defect. |
| 05.4 | API gateways and reverse proxies | Identify which concerns belong in the gateway and which belong in the service. |
| 05.5 | Timeouts along the path | Find a misconfiguration where an inner timeout is longer than the outer timeout. |
| 05.6 | Read a request through logs, metrics, and a trace | Use a trace and two log lines to find the hop that adds the most latency. |

---

### Level 2 — Practitioner

#### M06 — API design
- Prerequisites: M05.
- Module outcome: You review an API spec for semantics, compatibility, failure behavior, and abuse limits.

| # | Lesson | Primary objective |
|---|---|---|
| 06.1 | Resource modeling and REST semantics | Find three REST contract defects in an agent-written OpenAPI spec. |
| 06.2 | Error contracts and rate-limit responses | Write an error contract that separates client errors, server errors, and retryable errors. |
| 06.3 | Pagination: offset and cursor | Predict the defect of offset pagination under concurrent inserts. Select a cursor design. |
| 06.4 | Idempotency keys | Order the server steps for a request with an idempotency key. Find a race in an implementation. |
| 06.5 | Versioning and backward compatibility | Classify ten API changes as compatible or breaking. |
| 06.6 | gRPC and Protocol Buffers on the server | Select REST or gRPC for internal and external APIs. Find a field-number reuse defect. |
| 06.7 | GraphQL on the server: resolvers, N+1, query cost | Find an N+1 defect and a missing query-cost limit in a GraphQL server. |
| 06.8 | Webhooks and push APIs (SSE, WebSocket) | Find the delivery, signing, and retry defects in a webhook sender design. |

#### M07 — Relational databases I: modeling and query performance
- Prerequisites: M05.
- Module outcome: You find schema, index, and query defects in agent-written data-access code.

| # | Lesson | Primary objective |
|---|---|---|
| 07.1 | Tables, keys, and constraints | Find missing constraints in an agent-written schema. State the data risk. |
| 07.2 | Normalization and deliberate denormalization | Identify an update anomaly. Decide when denormalization is acceptable. |
| 07.3 | Data types for money, time, and identifiers | Find type defects (float for money, time without time zone, guessable IDs) in a schema. |
| 07.4 | B-tree indexes | Predict whether a query uses an index, from the index columns and the WHERE clause. |
| 07.5 | Composite, partial, and covering indexes | Design an index for a query with a filter and a sort. State the write cost. |
| 07.6 | Query plans | Read EXPLAIN ANALYZE output. Identify a sequential scan, a bad join, or a row-count misestimate. |
| 07.7 | Connection pools and connection limits | Calculate the total connections from N service instances. Find a pool-size defect. |
| 07.8 | N+1 queries and ORM pitfalls | Find N+1 queries and unbounded result sets in agent-written data-access code. |

#### M08 — Relational databases II: transactions and concurrency
- Prerequisites: M07.
- Module outcome: You predict the result of concurrent transactions, and you find race conditions in application code.

| # | Lesson | Primary objective |
|---|---|---|
| 08.1 | ACID in practice | Identify which ACID property each failure scenario violates. |
| 08.2 | Isolation levels and anomalies | Predict what transaction B reads at READ COMMITTED, REPEATABLE READ, and SERIALIZABLE. |
| 08.3 | MVCC: row versions, snapshots, and bloat | Predict table bloat and vacuum delay from a long-running transaction. |
| 08.4 | Locks, lock waits, and deadlocks | Find the lock-order defect that causes a deadlock between two transactions. |
| 08.5 | Lost updates and write skew in application code | Find a check-then-act race in agent code. Select a fix: row lock, version column, or constraint. |
| 08.6 | Transaction scope | Find a network call inside a transaction. State its effect on locks and connections. |

#### M09 — Non-relational stores
- Prerequisites: M07.
- Module outcome: You select a data store from access patterns, and you find key-design defects.

| # | Lesson | Primary objective |
|---|---|---|
| 09.1 | Key-value stores | Select a key design that prevents hot keys for an access pattern. |
| 09.2 | Document stores | Model a document for an access pattern. Identify unbounded document growth. |
| 09.3 | Wide-column stores and partition keys | Design partition and sort keys for three access patterns. Find a hot-partition defect. |
| 09.4 | Search engines and inverted indexes | Identify when search needs a separate engine. State the index lag that follows. |
| 09.5 | Time-series stores and cardinality | Predict the cost effect of a high-cardinality label. |
| 09.6 | OLTP, OLAP, and analytics stores | Find an analytics query that runs on the primary database. Select a better store. |
| 09.7 | Store selection | Compare five stores by access pattern, consistency, scale, and cost. Write the decision. |

#### M10 — Caching
- Prerequisites: M05, M07.
- Module outcome: You select a cache strategy, and you predict stale data and overload failures.

| # | Lesson | Primary objective |
|---|---|---|
| 10.1 | Cache layers | Label the cache layers on a request path. Identify what each layer can keep. |
| 10.2 | Strategies: cache-aside, read-through, write-through, write-behind | Select a strategy for three workloads. State the staleness or data-loss risk. |
| 10.3 | Invalidation and TTLs | Find the race in an invalidation sequence that keeps stale data. |
| 10.4 | Stampedes and hot keys | Predict database load after a hot key expires. Select a protection. |
| 10.5 | Eviction and memory sizing | Calculate cache memory for a working set. Select an eviction policy. |
| 10.6 | Cache failure modes | Predict system behavior when the cache fails. Find a missing fallback limit. |

#### M11 — Asynchronous messaging
- Prerequisites: M06, M08.
- Module outcome: You predict duplicates, loss, and reordering in a message flow, and you find consumer defects.

| # | Lesson | Primary objective |
|---|---|---|
| 11.1 | Queues, streams, and pub/sub | Select a queue, a stream, or a topic for four use cases. |
| 11.2 | Delivery semantics | Predict duplicate and lost messages when a consumer acknowledges before or after work. |
| 11.3 | Idempotent consumers | Find the defect in a consumer that is not idempotent. Write a fix. |
| 11.4 | Ordering, partitions, and consumer groups | Predict message order across partitions. Find a partition-key defect. |
| 11.5 | Visibility timeouts, retries, and dead-letter queues | Find a visibility-timeout defect. Design a dead-letter policy with alerts. |
| 11.6 | The dual-write problem and the outbox pattern | Find the dual-write defect in an agent design. Replace it with an outbox. |
| 11.7 | Sagas and compensation | Order the steps and compensations of a saga for a multi-service order flow. |
| 11.8 | Backlog, lag, and consumer scaling | Calculate the time to drain a backlog from arrival rate and consumer throughput. |

#### M12 — Background jobs and scheduling
- Prerequisites: M11.
- Module outcome: You find duplicate-run, retry, and resume defects in job systems.

| # | Lesson | Primary objective |
|---|---|---|
| 12.1 | Job queues and workers | Identify which work must move to a background job, and why. |
| 12.2 | Retries, timeouts, and poison jobs | Find a retry policy that repeats a non-idempotent side effect. |
| 12.3 | Scheduled jobs in distributed systems | Find the defect when a cron job runs on every instance. |
| 12.4 | Run a job once: locks and leader election | Select a mechanism that prevents two workers from running the same job. |
| 12.5 | Long-running jobs: checkpoints and resume | Design checkpoints for a backfill job so it resumes after a crash. |

#### M13 — Authentication and authorization
- Prerequisites: M06.
- Module outcome: You find identity, token, and access-control defects in agent-written services.

| # | Lesson | Primary objective |
|---|---|---|
| 13.1 | Authentication and authorization; sessions and tokens | Compare server sessions and bearer tokens for revocation, scale, and risk. |
| 13.2 | OAuth 2.0 flows and OIDC | Select the correct OAuth flow for four client types. Find a flow misuse. |
| 13.3 | JWT pitfalls | Find five JWT validation defects in agent code. |
| 13.4 | Authorization models: RBAC, ABAC, ReBAC | Find an object-level authorization defect (BOLA) in an agent-written handler. |
| 13.5 | Service-to-service authentication | Select a workload identity method. Find a shared static credential. |
| 13.6 | Secrets management | Find secret-handling defects in config, logs, and CI files. Select a secret store with rotation. |
| 13.7 | Password storage and account protection | Find password-storage defects. Select the hash algorithm and its parameters. |

#### M14 — Containers
- Prerequisites: M02.
- Module outcome: You review container images and runtime limits for security, size, and stability.

| # | Lesson | Primary objective |
|---|---|---|
| 14.1 | Images, layers, and build cache | Find layer-order defects that slow builds or leak secrets into a layer. |
| 14.2 | Registries, tags, and digests | Identify why a mutable tag causes non-reproducible deploys. Select digest pinning. |
| 14.3 | Runtime isolation: namespaces and cgroups | Identify what a container isolates and what it shares with the host. |
| 14.4 | CPU and memory limits | Predict CPU throttling and OOM kills from limits and usage graphs. |
| 14.5 | Image security and minimal images | Find five defects in an agent-written Dockerfile. |

#### M15 — Cloud foundations
- Prerequisites: M03, M13.
- Module outcome: You review cloud network and identity config for exposure and blast radius.

| # | Lesson | Primary objective |
|---|---|---|
| 15.1 | Regions, zones, and failure domains | Find a single-zone dependency in an architecture diagram. |
| 15.2 | Shared responsibility | Classify ten security tasks as provider or customer tasks for three service types. |
| 15.3 | IAM: principals, policies, roles | Find over-broad permissions in an agent-written IAM policy. |
| 15.4 | VPC, subnets, and route tables | Identify public and private subnets from route tables. Find a database in a public subnet. |
| 15.5 | Security groups and network ACLs | Find an over-open ingress rule. Write the minimum rule set for a three-tier service. |
| 15.6 | NAT, egress, and private connectivity | Select private endpoints to remove NAT traffic. Estimate the cost change. |
| 15.7 | Accounts and environments | Identify the blast-radius risk when one account holds all environments. |

---

### Level 3 — Senior

#### M16 — Distributed systems I: failure, time, and retries
- Prerequisites: Level 2 exam.
- Module outcome: You predict system behavior under partial failure, and you find timeout and retry defects.

| # | Lesson | Primary objective |
|---|---|---|
| 16.1 | Failure models | Classify the failures in five incident descriptions. |
| 16.2 | Partial failure and the meaning of a timeout | Predict the possible server states after a client timeout. |
| 16.3 | Timeouts and deadlines across hops | Set timeout budgets for a three-hop call chain with deadline propagation. |
| 16.4 | Retries, exponential backoff, and jitter | Calculate retry amplification in a three-layer call chain. Find a retry-storm defect. |
| 16.5 | Retry budgets and retryable errors | Classify errors as retryable or not. Find a retry of a non-idempotent call. |
| 16.6 | Clocks: wall, monotonic, skew, logical | Find a defect that uses wall-clock time to order events or measure durations. |
| 16.7 | Distributed locks, leases, and fencing tokens | Find the defect in a lock without a fencing token after a process pause. |

#### M17 — Distributed systems II: replication, consistency, consensus
- Prerequisites: M16.
- Module outcome: You select replication and consistency models, and you predict the anomalies each one permits.

| # | Lesson | Primary objective |
|---|---|---|
| 17.1 | Replication: single-leader, multi-leader, leaderless | Compare replication models for write availability and conflict risk. |
| 17.2 | Synchronous and asynchronous replication; lag | Predict a read-your-writes failure from replica lag. |
| 17.3 | Consistency models | Classify the consistency that a history of reads and writes shows. |
| 17.4 | CAP and PACELC | Classify five systems by PACELC behavior. Select a model for a requirement. |
| 17.5 | Quorums | Calculate if R + W > N gives read-write overlap for given settings. |
| 17.6 | Consensus and Raft (concept level) | Order the steps of a Raft leader election. Identify why clusters use odd node counts. |
| 17.7 | Partitioning: range, hash, consistent hashing | Predict data movement when a node is added, for hash and consistent hashing. |
| 17.8 | Conflict resolution | Find data loss from last-write-wins with clock skew. |

#### M18 — Data at scale
- Prerequisites: M08, M17.
- Module outcome: You plan scale-out and schema changes with no downtime and no data loss.

| # | Lesson | Primary objective |
|---|---|---|
| 18.1 | Read replicas and read routing | Find a read-after-write defect from reads sent to replicas. |
| 18.2 | Sharding strategies and shard keys | Select a shard key for a multi-tenant workload. Find a cross-shard query problem. |
| 18.3 | Resharding and hot shards | Order the steps of a shard split with no downtime. |
| 18.4 | Zero-downtime schema migrations: expand and contract | Order a column rename as expand, migrate, and contract steps. Find a migration that locks a table. |
| 18.5 | Backfills at scale | Design a backfill with batches, throttling, and checkpoints. |
| 18.6 | Change data capture | Select CDC or dual writes. Identify CDC failure modes. |
| 18.7 | Multi-tenant data isolation | Compare silo, bridge, and pool models for isolation, cost, and noisy-neighbor risk. |

#### M19 — Compute models
- Prerequisites: M14, M15.
- Module outcome: You select a compute model for a workload, with its scale, latency, and cost trade-offs.

| # | Lesson | Primary objective |
|---|---|---|
| 19.1 | Virtual machines and autoscaling groups | Identify the scale-out delay of VM autoscaling and its effect on a traffic spike. |
| 19.2 | Containers on managed orchestration | Compare VM and container deploys for density, start time, and operations load. |
| 19.3 | Serverless functions: execution and concurrency | Predict throttling from concurrency limits and request duration. |
| 19.4 | Cold starts | Identify cold-start causes. Select mitigations and state their cost. |
| 19.5 | Serverless and relational databases | Find the connection-exhaustion defect when functions connect directly to a database. |
| 19.6 | Selecting a compute model | Select a compute model for four workloads. Write the trade-off. |

#### M20 — Kubernetes operations
- Prerequisites: M19.
- Module outcome: You review Kubernetes manifests, and you diagnose common workload failures.

| # | Lesson | Primary objective |
|---|---|---|
| 20.1 | Pod, Deployment, Service, Ingress | Label the objects on a diagram. Trace a request to a Pod. |
| 20.2 | Requests, limits, and scheduling | Find a Pod spec with missing requests or bad limits. Predict the scheduling and eviction effect. |
| 20.3 | Probes: liveness, readiness, startup | Find a probe defect that causes a restart loop or traffic to an unready Pod. |
| 20.4 | Rolling updates, disruption budgets, termination | Order the Pod termination sequence. Find a defect that drops requests. |
| 20.5 | Autoscaling: HPA and cluster autoscaler | Predict scale-out time. Find an HPA defect. |
| 20.6 | Config, secrets, and RBAC in the cluster | Find over-broad RBAC and plain-text secret defects in manifests. |
| 20.7 | Workload failure drill | Diagnose CrashLoopBackOff, Pending, and OOMKilled states from events and logs. |

#### M21 — Storage and managed services
- Prerequisites: M15.
- Module outcome: You select storage and managed services, and you verify their recovery, encryption, and limits.

| # | Lesson | Primary objective |
|---|---|---|
| 21.1 | Block, file, and object storage | Select a storage type for four workloads. |
| 21.2 | Object storage: lifecycle, access, presigned URLs | Find a public bucket or a long-lived presigned URL defect. |
| 21.3 | Managed relational databases: failover and replicas | Predict application behavior during a managed failover. |
| 21.4 | Backups, snapshots, and point-in-time recovery | Calculate data loss for a backup schedule. Identify an untested restore. |
| 21.5 | Encryption at rest and key management | Order the envelope-encryption steps. Find a key-policy defect. |
| 21.6 | Managed-service quotas and limits | Find a design that exceeds a managed-service quota. |

#### M22 — Performance and capacity
- Prerequisites: M16.
- Module outcome: You estimate load and capacity, and you find the bottleneck from metrics.

| # | Lesson | Primary objective |
|---|---|---|
| 22.1 | Latency percentiles | Calculate p50, p95, and p99 from a sample. Identify why the average hides tail latency. |
| 22.2 | Tail latency in fan-out | Calculate the probability that a fan-out request hits a slow backend. |
| 22.3 | Little's Law and utilization | Calculate concurrency from throughput and latency. Predict latency as utilization approaches 100%. |
| 22.4 | Back-of-envelope estimation | Estimate peak QPS, yearly storage, and bandwidth for a product. |
| 22.5 | Load testing | Find defects in a load-test plan (coordinated omission, warm caches, unrealistic data). |
| 22.6 | Capacity planning and headroom | Calculate the instance count for a target load with N+1 and headroom. |
| 22.7 | Bottleneck analysis with USE and RED | Apply the USE method to identify the saturated resource from metrics. |

#### M23 — Observability
- Prerequisites: M22.
- Module outcome: You specify the telemetry a service must emit, and you find gaps that block diagnosis.

| # | Lesson | Primary objective |
|---|---|---|
| 23.1 | Structured logs | Find logging defects: no correlation ID, personal data in logs, unstructured text, volume cost. |
| 23.2 | Metrics: counters, gauges, histograms | Select the metric type for five signals. Find a cardinality defect. |
| 23.3 | Distributed tracing and context propagation | Find a broken trace caused by missing context propagation across a queue. |
| 23.4 | OpenTelemetry: SDK, collector, exporters | Label the components on a pipeline diagram. Select a sampling strategy. |
| 23.5 | Service dashboards | Design a service dashboard with RED metrics and dependency panels. |
| 23.6 | Alert design | Find alert defects. Rewrite cause-based alerts as symptom-based alerts. |

#### M24 — Reliability engineering
- Prerequisites: M16, M23.
- Module outcome: You set reliability targets, and you select the patterns that keep a system inside them.

| # | Lesson | Primary objective |
|---|---|---|
| 24.1 | SLIs, SLOs, and error budgets | Write an SLI and an SLO for an API. Calculate the monthly error budget. |
| 24.2 | Burn-rate alerts | Calculate a burn rate. Select multi-window alert thresholds. |
| 24.3 | Circuit breakers and bulkheads | Predict system behavior with and without a circuit breaker when a dependency slows down. |
| 24.4 | Rate limiting and load shedding | Select a rate-limit algorithm and a shedding priority. |
| 24.5 | Backpressure and bounded queues | Find an unbounded queue. Predict its failure under overload. |
| 24.6 | Graceful degradation and fallbacks | Design fallbacks for three dependencies. Find a fallback that adds load. |
| 24.7 | Disaster recovery: RPO, RTO, strategies | Select a DR strategy for an RPO, RTO, and cost target. |
| 24.8 | Metastable failures and retry storms | Identify a metastable failure from metrics. Select the recovery actions. |

#### M25 — Infrastructure as code and CI/CD
- Prerequisites: M15, M20.
- Module outcome: You review infrastructure changes and release plans for safe apply, safe deploy, and safe rollback.

| # | Lesson | Primary objective |
|---|---|---|
| 25.1 | Terraform: state, plan, apply, modules | Read a plan output. Find an unintended destroy. |
| 25.2 | State management and drift | Find state defects: local state, no lock, secrets in state. Select a remote backend with locking. |
| 25.3 | CI/CD pipelines and artifact promotion | Find pipeline defects: rebuild per environment, no test gate, long-lived credentials. |
| 25.4 | Deploy strategies: rolling, blue/green, canary | Select a deploy strategy for a risk profile. Define canary abort criteria. |
| 25.5 | Feature flags | Find flag defects: no safe default, stale flags, remote lookup in the hot path. |
| 25.6 | Rollback and roll-forward | Identify when rollback is not safe. Order a safe recovery. |

#### M26 — Testing backend systems
- Prerequisites: M16.
- Module outcome: You judge whether a test suite verifies the real risks of a service.

| # | Lesson | Primary objective |
|---|---|---|
| 26.1 | Test strategy for services | Map test types to the risks of a service. Find the gaps. |
| 26.2 | Integration tests with real dependencies | Find tests that mock the database and so miss a constraint or transaction defect. |
| 26.3 | Contract tests between services | Select contract tests for a service pair. Find a breaking change they catch. |
| 26.4 | Testing migrations and data changes | Design a test for a schema migration with production-like data volume. |
| 26.5 | Fault injection and chaos experiments | Write a chaos experiment with a hypothesis, a blast radius, and an abort condition. |
| 26.6 | Reviewing agent-written tests | Find tests that pass but verify nothing. |

---

### Level 4 — Lead

#### M27 — Architecture styles and decisions
- Prerequisites: Level 3 exam.
- Module outcome: You select an architecture style for a team and a product, and you record the decision.

| # | Lesson | Primary objective |
|---|---|---|
| 27.1 | Monolith and modular monolith | Identify module-boundary violations in a modular monolith. |
| 27.2 | Microservices: costs and preconditions | List the operational costs of microservices. Decide if a team meets the preconditions. |
| 27.3 | Service boundaries and data ownership | Find a shared-database defect between services. |
| 27.4 | Event-driven architecture, event sourcing, CQRS | Select when event sourcing fits. Identify its costs. |
| 27.5 | Synchronous coupling and availability | Calculate the availability of a chain of synchronous dependencies. |
| 27.6 | Architecture Decision Records | Write an ADR with context, options, decision, and consequences. |

#### M28 — Security engineering
- Prerequisites: Level 3 exam.
- Module outcome: You model threats for a system, and you find security defects in agent output.

| # | Lesson | Primary objective |
|---|---|---|
| 28.1 | Threat modeling with STRIDE | Apply STRIDE to a data-flow diagram. List threats and mitigations. |
| 28.2 | OWASP API Security Top 10 | Find five OWASP API defects in an agent-written API. |
| 28.3 | Injection and SSRF | Find an SSRF defect and an injection defect in server code. |
| 28.4 | Software supply chain | Find supply-chain risks in a repository and its CI. Select controls. |
| 28.5 | Data protection | Classify data fields. Select a protection for each class. |
| 28.6 | Compliance basics: GDPR, SOC 2, PCI DSS | Identify which design choices put a system in PCI scope, and how to decrease the scope. |
| 28.7 | Audit logging | Specify which events go to an audit log. Find a tamper risk. |

#### M29 — Cost engineering
- Prerequisites: Level 3 exam.
- Module outcome: You estimate the cost of a design, and you find the designs that cause runaway cost.

| # | Lesson | Primary objective |
|---|---|---|
| 29.1 | Cost drivers | Identify the top cost driver in a monthly bill breakdown. |
| 29.2 | Data transfer and egress | Calculate the cross-zone and egress cost of an architecture. Find the expensive path. |
| 29.3 | Pricing models: on-demand, reserved, savings plans, spot | Select a pricing model per workload. Calculate the savings. |
| 29.4 | Cost estimation for a design | Estimate the monthly cost of a proposed system from usage assumptions. |
| 29.5 | FinOps practices: tags, budgets, unit cost | Define a unit-cost metric. Find missing cost-allocation tags in IaC. |
| 29.6 | Runaway cost | Find designs that cause runaway cost. |

#### M30 — Incident management and postmortems
- Prerequisites: M24.
- Module outcome: You run an incident from alert to resolution, and you write a postmortem that prevents recurrence.

| # | Lesson | Primary objective |
|---|---|---|
| 30.1 | Incident roles and severity | Assign incident roles. Set severity from impact data. |
| 30.2 | Triage: mitigate first | Select mitigation actions before root-cause actions in an incident simulation. |
| 30.3 | Communication during incidents | Write a status update with impact, actions, and next update time. |
| 30.4 | Full incident drill | Run a step-through incident with logs, metrics, and traces. |
| 30.5 | Blameless postmortems | Write a postmortem with timeline, contributing factors, and action items. |
| 30.6 | Effective action items | Classify action items by effect. Find weak action items. |

#### M31 — Migration strategy
- Prerequisites: M18.
- Module outcome: You plan a system migration with measured risk and a tested rollback path.

| # | Lesson | Primary objective |
|---|---|---|
| 31.1 | Strangler fig | Order the steps of a strangler-fig migration for one endpoint group. |
| 31.2 | Dual writes and their risks | Find inconsistency windows in a dual-write migration plan. |
| 31.3 | Shadow traffic and comparison | Design a shadow read that compares the old and new systems. |
| 31.4 | Data migration and reconciliation | Design reconciliation checks for a data migration. |
| 31.5 | Cutover and rollback plans | Write a cutover plan with go/no-go criteria and a rollback path. |

#### M32 — Leading AI agents on backend work
- Prerequisites: M26, Level 3 exam.
- Module outcome: You specify, decompose, constrain, and verify backend work that agents do.

| # | Lesson | Primary objective |
|---|---|---|
| 32.1 | Writing specs for agents | Write a spec with scope, constraints, non-functional requirements, and acceptance tests. |
| 32.2 | Review checklists by artifact type | Apply checklists to a design doc, SQL, IaC, and service code. |
| 32.3 | Agent red flags | Identify frequent agent defects in a set of outputs. |
| 32.4 | Verification strategy by risk | Select verification methods by risk level. |
| 32.5 | Guardrails | Design guardrails: least-privilege credentials, policy as code, protected branches. |
| 32.6 | Decomposing work for agents | Split a feature into agent tasks with clear interfaces and order. |

#### M33 — Capstone: full system reviews
- Prerequisites: M27–M32.
- Module outcome: You review a full agent-produced proposal and give a decision with evidence.
- Each review: apply the architecture checklist, find all planted defects, estimate capacity and cost, write an ADR.

| # | Lesson | Primary objective |
|---|---|---|
| 33.1 | Review: notification service | Find all planted defects in delivery, retries, and rate limits. |
| 33.2 | Review: payments ledger | Find all planted defects in consistency, idempotency, and audit. |
| 33.3 | Review: telemetry ingestion pipeline | Find all planted defects in throughput, backpressure, and cost. |
| 33.4 | Review: multi-tenant SaaS on Kubernetes | Find all planted defects in isolation, security, and scaling. |
| 33.5 | Review: monolith migration plan | Find all planted defects in cutover, data migration, and rollback. |
