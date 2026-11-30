import type { Diagram, GlossaryTerm, Lesson } from '../../schema';

export const glossary: GlossaryTerm[] = [
  {
    id: 'time-series',
    term: 'Time series',
    definition:
      'A sequence of values of one measurement, each with a timestamp. Writes arrive in time order, and queries read a time range and aggregate it.',
    aws: 'Amazon Timestream for InfluxDB, Amazon Managed Service for Prometheus',
    gcp: 'Google Cloud Managed Service for Prometheus',
    azure: 'Azure Monitor managed service for Prometheus, Azure Data Explorer',
  },
  {
    id: 'metric-series',
    term: 'Series',
    definition:
      'One metric name plus one set of label values, such as `http_latency{host="web-7",route="/cart"}`. Each new label value makes a new series.',
  },
  {
    id: 'metric-label',
    term: 'Label (metric)',
    definition: 'A key and value pair that names one dimension of a metric, such as `host` or `route`. The set of labels identifies the series.',
  },
  {
    id: 'metric-sample',
    term: 'Sample',
    definition: 'One timestamp and one value in a series. A series with one sample every 10 seconds has 8,640 samples per day.',
  },
  {
    id: 'data-retention',
    term: 'Retention',
    definition: 'The rule for how long a store keeps data before it removes it. Each tier of a time-series store has its own retention.',
  },
  {
    id: 'downsampling',
    term: 'Downsampling',
    definition:
      'Replacing many raw samples with fewer summary points at a lower resolution, such as one point per minute or per hour. It keeps long history at a lower cost.',
  },
  {
    id: 'rollup',
    term: 'Rollup',
    definition:
      'A summary point for one time bucket, such as one hour. A correct rollup stores aggregates that can combine again: min, max, sum, count, and histogram buckets.',
  },
  {
    id: 'hypertable',
    term: 'Hypertable',
    definition:
      'A TimescaleDB table that looks like one PostgreSQL table but stores its rows in many chunks, each for one time range.',
  },
  {
    id: 'timescale-chunk',
    term: 'Chunk (TimescaleDB)',
    definition:
      'One child table of a hypertable that holds one time range, such as one day. Retention drops a whole chunk, which frees its disk at once.',
  },
  {
    id: 'continuous-aggregate',
    term: 'Continuous aggregate',
    definition:
      'A TimescaleDB materialized view of a hypertable, grouped by time bucket. A policy refreshes a window of recent buckets on a schedule.',
  },
  {
    id: 'prometheus-block',
    term: 'Block (Prometheus)',
    definition:
      'A directory of compressed samples for one time range, 2 hours at first. Prometheus deletes whole blocks when they pass the retention time.',
  },
  {
    id: 'tsdb-compaction',
    term: 'Compaction (time series)',
    definition:
      'A background process that merges small time blocks into larger ones. In Thanos, the compactor also makes the 5-minute and 1-hour downsampled data.',
  },
];

export const diagrams: Diagram[] = [
  {
    id: 'd10-6-ts-partitions',
    title: 'Time partitions and retention',
    cols: 4,
    rows: 2,
    nodes: [
      { id: 'w', kind: 'service', label: 'collector', sub: '20,000 rows/s', col: 0, row: 0 },
      { id: 'c1', kind: 'datastore', label: 'chunk Oct 30', sub: 'oldest', col: 1, row: 1 },
      { id: 'c2', kind: 'datastore', label: 'chunk Nov 29', col: 2, row: 1 },
      { id: 'c3', kind: 'datastore', label: 'chunk Nov 30', sub: 'newest', col: 3, row: 1 },
      { id: 'h', kind: 'datastore', label: 'metrics', sub: 'hypertable', col: 2, row: 0 },
      { id: 'n', kind: 'note', label: 'drop whole chunk', sub: 'no DELETE', col: 0, row: 1 },
    ],
    edges: [
      { id: 'e0', from: 'w', to: 'h', kind: 'sync', label: 'INSERT' },
      { id: 'l1', from: 'h', to: 'c1', kind: 'link' },
      { id: 'l2', from: 'h', to: 'c2', kind: 'link' },
      { id: 'l3', from: 'h', to: 'c3', kind: 'link', label: 'new rows' },
    ],
    steps: [
      {
        caption: 'New samples go into the chunk for today. Older chunks get no writes, so they compress well.',
        active: ['w', 'h', 'c3', 'e0', 'l3'],
        packet: 'e0',
      },
      {
        caption: 'Queries read the chunks that overlap their time range. Recent chunks are read most.',
        active: ['h', 'c2', 'c3', 'l2', 'l3'],
      },
      {
        caption: 'Retention drops the oldest chunk as one metadata operation. The disk space is free at once, and vacuum has no work.',
        active: ['c1', 'n'],
        failed: ['c1'],
      },
    ],
  },
  {
    id: 'd10-6-tiers',
    title: 'Downsampling tiers',
    cols: 3,
    rows: 2,
    nodes: [
      { id: 'raw', kind: 'datastore', label: 'raw 10 s', sub: 'keep 15 days', col: 0, row: 0 },
      { id: 'm1', kind: 'datastore', label: '1-minute tier', sub: 'keep 90 days', col: 1, row: 0 },
      { id: 'h1', kind: 'datastore', label: '1-hour tier', sub: 'keep 2 years', col: 2, row: 0 },
      { id: 'n1', kind: 'note', label: 'refresh window', sub: 'ends before drop', col: 0, row: 1 },
      { id: 'n2', kind: 'note', label: 'keep sum, count', sub: 'min, max, buckets', col: 1, row: 1 },
    ],
    edges: [
      { id: 'e1', from: 'raw', to: 'm1', kind: 'async', label: 'refresh' },
      { id: 'e2', from: 'm1', to: 'h1', kind: 'async', label: 'refresh' },
    ],
    steps: [
      {
        caption: 'A refresh job reads raw samples of recent buckets and writes one rollup row per series per minute.',
        active: ['raw', 'm1', 'e1'],
        packet: 'e1',
      },
      {
        caption: 'A second job builds hourly rows from the minute tier. Each row keeps aggregates that can combine again.',
        active: ['m1', 'h1', 'e2', 'n2'],
        packet: 'e2',
      },
      {
        caption: 'Each refresh window must end before the source data is dropped. If not, a refresh over missing raw data removes rollup rows.',
        active: ['raw', 'n1'],
      },
    ],
  },
];

export const lesson: Lesson = {
  id: '10.6',
  title: 'Time-series stores: retention and downsampling',
  minutes: 20,
  objectives: [
    'Select retention and downsampling rules for a metric set, and predict the relative storage size they give.',
    'Select the rollup aggregates that keep each query correct, and reject an average-only rollup for a p99 panel.',
    'Find a retention job that deletes rows instead of dropping time partitions.',
  ],
  pretest: [
    {
      id: '10.6.p1',
      type: 'choice',
      exercise: 'predict',
      prompt:
        "A PostgreSQL metrics table gets 1.7 billion rows per day. A nightly job runs `DELETE FROM metrics WHERE ts < now() - interval '30 days'`. What happens to the disk?",
      options: [
        {
          id: 'a',
          text: 'It does not shrink. The deleted rows become dead tuples, vacuum runs for hours, and the free space is reused only inside the table.',
          correct: true,
          why: 'A `DELETE` marks row versions as dead. Vacuum makes the space reusable, but plain vacuum rarely returns it to the operating system (09.4).',
        },
        {
          id: 'b',
          text: 'It shrinks by one day of data each night.',
          correct: false,
          why: 'This is what dropping a time partition does. A row delete does not free the file space.',
        },
        {
          id: 'c',
          text: 'It shrinks after the `DELETE` commits, because PostgreSQL removes the rows at commit.',
          correct: false,
          why: 'MVCC keeps the old row versions until vacuum. Commit only makes the delete visible.',
        },
      ],
      explanation: 'Time-series retention must drop whole time partitions. A row delete is the most expensive way to remove old data.',
    },
    {
      id: '10.6.p2',
      type: 'choice',
      exercise: 'predict',
      prompt: 'An hourly rollup stores only `avg(latency_ms)`. Can a dashboard show the p99 latency per day from it?',
      options: [
        {
          id: 'a',
          text: 'No. A percentile cannot come from averages. The rollup needs histogram buckets or a sketch.',
          correct: true,
          why: 'An average hides the shape of the distribution. Many different distributions have the same average and different p99 values (01.7).',
        },
        {
          id: 'b',
          text: 'Yes, by taking the 99th percentile of the 24 hourly averages.',
          correct: false,
          why: 'This gives the highest hourly average, not the latency that 99% of requests stayed below. Spikes inside an hour disappear.',
        },
        {
          id: 'c',
          text: 'Yes, if the rollup also stores the count.',
          correct: false,
          why: 'Count and average give a correct combined average. They still give no information about the tail.',
        },
      ],
      explanation: 'Select the rollup aggregates from the panels they must serve.',
    },
  ],
  scenario: [
    {
      kind: 'p',
      text: "Fleet metrics live in one plain PostgreSQL table: 200,000 series, one sample every 10 s. An agent-written cron job runs `DELETE FROM metrics WHERE ts < now() - interval '30 days'` every night.",
    },
    {
      kind: 'p',
      text: 'The disk still grows by 40 GB per week. Autovacuum on the table runs for 6 hours each night. The team now wants one year of latency trends, but a 30-day query over raw samples already times out.',
    },
  ],
  segments: [
    {
      id: '10.6.s1',
      heading: 'The time-series shape',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:time-series}} store holds many {{term:metric-series|series}}. A series is one metric name plus its {{term:metric-label|labels}}. Writes append {{term:metric-sample|samples}} in time order. Queries read a time range and aggregate it, and recent data is read most.',
        },
        {
          kind: 'p',
          text: 'The store keeps data in time partitions. In TimescaleDB, a {{term:hypertable}} stores rows in {{term:timescale-chunk|chunks}}, one per time range. Prometheus writes 2-hour {{term:prometheus-block|blocks}}, and {{term:tsdb-compaction|compaction}} merges them into larger ones.',
        },
        { kind: 'diagram', diagramId: 'd10-6-ts-partitions', caption: 'Step through: writes go to the newest chunk, and retention drops the oldest.' },
      ],
    },
    {
      id: '10.6.s2',
      heading: 'Retention: drop partitions, do not delete rows',
      blocks: [
        {
          kind: 'p',
          text: 'In PostgreSQL a `DELETE` makes {{term:dead-tuple|dead tuples}}. {{term:autovacuum|Autovacuum}} must clean them, and the table bloats (09.4). Dropping a whole chunk is a metadata operation, and it frees the disk at once.',
        },
        {
          kind: 'table',
          head: ['Store', 'Retention setting', 'What it removes'],
          rows: [
            ['TimescaleDB', "`add_retention_policy('metrics', drop_after => INTERVAL '30 days')`", 'Whole chunks older than 30 days'],
            ['Prometheus', '`--storage.tsdb.retention.time=15d` (default 15 days)', 'Whole blocks older than the limit'],
            ['PostgreSQL native partitions', '`DROP TABLE` or `DETACH PARTITION` on old partitions', 'One partition per time range'],
          ],
        },
        {
          kind: 'ask',
          question: 'What does the nightly DELETE do to vacuum and to the disk?',
          answer:
            'It creates about 1.7 billion dead tuples each night. Autovacuum works for hours and competes with the inserts for I/O. The disk does not shrink, because the free space stays inside the table files.',
        },
      ],
    },
    {
      id: '10.6.s3',
      heading: 'Downsampling tiers',
      blocks: [
        {
          kind: 'p',
          text: '{{term:downsampling|Downsampling}} keeps raw data for a short time and summary points for longer. Each tier has its own {{term:data-retention|retention}}: raw 10 s for 15 days, 1-minute rollups for 90 days, and 1-hour rollups for 2 years.',
        },
        { kind: 'diagram', diagramId: 'd10-6-tiers', caption: 'Each tier is built from the tier before it, and each serves its own queries.' },
        {
          kind: 'list',
          items: [
            'TimescaleDB builds tiers with {{term:continuous-aggregate|continuous aggregates}} and a refresh policy.',
            'Prometheus does not downsample. The Thanos compactor makes 5-minute and 1-hour data.',
            'Rule: the refresh window (`start_offset`) must be shorter than the raw `drop_after`. Otherwise a refresh over dropped raw data removes rollup rows.',
          ],
        },
        {
          kind: 'table',
          head: ['Tier', 'Resolution', 'Retention', 'Points per series'],
          rows: [
            ['Raw', '10 s', '15 days', '129,600'],
            ['1-minute', '60 s', '90 days', '129,600'],
            ['1-hour', '3,600 s', '2 years', '17,520'],
          ],
        },
      ],
    },
    {
      id: '10.6.s4',
      heading: 'Rollups must keep the right aggregates',
      blocks: [
        {
          kind: 'p',
          text: 'A {{term:rollup}} must store aggregates that combine again. An average of averages is wrong when the counts differ. You cannot get a p99 from averages (01.7). Keep min, max, sum, and count, and keep histogram buckets or a sketch for percentile panels.',
        },
        {
          kind: 'table',
          head: ['Panel', 'Needed aggregate', 'Wrong aggregate'],
          rows: [
            ['Average latency per day', '`sum` and `count`, then sum ÷ count', 'Average of the hourly averages'],
            ['Worst spike per week', '`max`', '`avg`'],
            ['p99 latency per month', 'Histogram bucket counts, or a sketch such as `percentile_agg`', 'Average of hourly p99 values'],
            ['Requests per day', '`sum` of counts', '`avg` of rates'],
          ],
        },
        {
          kind: 'notice',
          level: 'caution',
          text: 'A p99 panel that reads an average-only rollup shows a smooth line. It looks healthy, and it hides every latency spike.',
        },
      ],
    },
    {
      id: '10.6.s5',
      heading: 'Relative storage size',
      blocks: [
        {
          kind: 'p',
          text: 'Storage ≈ series × points × bytes per point. Prometheus uses about 1 to 2 bytes per sample after compression. Each rollup point stores several aggregates, so it costs several values.',
        },
        {
          kind: 'p',
          text: 'The series count is an input here. Lesson 25.2 shows how labels make the series count grow. Ask for the storage estimate per tier, and compare it with raw data for the same history.',
        },
      ],
    },
  ],
  worked: {
    title: 'Select tiers and compare storage',
    problem: [
      {
        kind: 'p',
        text: 'A fleet has 200,000 series at one sample every 10 s. The team needs 1-minute detail for 90 days and 1-hour trends for 2 years. Select tiers, and compare the storage with raw data for 2 years.',
      },
    ],
    steps: [
      { text: 'Raw for 15 days: 15 × 8,640 = 129,600 points per series.', fade: 0 },
      { text: '1-minute tier for 90 days: 90 × 1,440 = 129,600 points. With 4 aggregates: 518,400 values.', fade: 0 },
      { text: '1-hour tier for 730 days: 17,520 points. With 4 aggregates: 70,080 values.', fade: 1 },
      { text: 'Total: about 718,000 values per series. Raw for 2 years: 730 × 8,640 = 6,307,200. The tiers are about 9x smaller.', fade: 2 },
      { text: 'Absolute check at 1.5 bytes per value: 718,000 × 200,000 × 1.5 B ≈ 215 GB, against about 1.9 TB for raw.', fade: 2 },
      { text: 'Write the rules: each tier, its retention, its aggregates, the refresh window, and the panels it serves.', fade: 0 },
    ],
    result:
      'Three tiers keep the needed history at about one ninth of the raw size. The rules name the query that each tier serves.',
  },
  failureModes: [
    {
      title: 'Row-delete retention',
      symptom: 'The disk grows every week, although the data has a 30-day limit. Inserts slow down at night.',
      signals:
        '`n_dead_tup` on the table grows each night. `pg_stat_progress_vacuum` shows autovacuum running for hours. The table size in `pg_total_relation_size` does not drop.',
      fix: 'Use time partitions and drop old ones: `add_retention_policy` on a hypertable, or `DROP TABLE` on an old native partition. The space inside the old table returns only after a rewrite, such as `pg_repack`.',
    },
    {
      title: 'Rollup gap',
      symptom: 'The dashboard shows empty hourly data for days that had data last week.',
      signals:
        'The refresh policy `start_offset` (90 days) is older than the raw `drop_after` (30 days). Rows older than 30 days disappear from the rollup after a refresh.',
      fix: 'Set `start_offset` shorter than `drop_after`. Then each bucket is complete before its raw data is gone.',
    },
    {
      title: 'Average-only rollup',
      symptom: 'The one-year p99 panel is a smooth line. Known latency spikes are not on it.',
      signals: 'The rollup view has only `avg(latency_ms)`. The panel query reads that column with a p99 title.',
      fix: 'Store `max` and histogram buckets, or a percentile sketch, in the rollup. Rebuild the rollup for the period that still has raw data.',
    },
  ],
  drill: {
    id: '10.6.d',
    type: 'defect',
    exercise: 'defect',
    proofs: ['b', 'c'],
    prompt: 'An agent wrote the TimescaleDB setup for fleet latency metrics. Mark the lines with defects.',
    artifact: {
      title: 'metrics/001_timescale_setup.sql (agent output)',
      language: 'sql',
      lines: [
        '-- Design note: fleet latency metrics, 200,000 series, one sample every 10 s.',
        '-- Raw data: keep 30 days. Hourly rollup: keep 2 years. It serves the "p99 latency, 1 year" panel.',
        '-- Cleanup: a nightly cron job deletes raw rows older than 30 days.',
        '',
        'CREATE TABLE metrics (',
        '  ts          timestamptz      NOT NULL,',
        '  series_id   integer          NOT NULL,',
        '  latency_ms  double precision NOT NULL',
        ');',
        "SELECT create_hypertable('metrics', 'ts', chunk_time_interval => INTERVAL '2 hours');",
        'CREATE INDEX ON metrics (series_id, ts DESC);',
        '',
        "ALTER TABLE metrics SET (timescaledb.compress, timescaledb.compress_segmentby = 'series_id');",
        "SELECT add_compression_policy('metrics', compress_after => INTERVAL '2 days');",
        '',
        'CREATE MATERIALIZED VIEW metrics_1h',
        'WITH (timescaledb.continuous) AS',
        "SELECT time_bucket(INTERVAL '1 hour', ts) AS bucket,",
        '       series_id,',
        '       avg(latency_ms) AS avg_latency_ms',
        'FROM metrics',
        'GROUP BY bucket, series_id',
        'WITH NO DATA;',
        '',
        "SELECT add_continuous_aggregate_policy('metrics_1h',",
        "  start_offset      => INTERVAL '90 days',",
        "  end_offset        => INTERVAL '1 hour',",
        "  schedule_interval => INTERVAL '1 hour');",
        "SELECT add_retention_policy('metrics_1h', drop_after => INTERVAL '2 years');",
        '',
        '-- cron (03:00 daily): psql -c "<statement below>"',
        "DELETE FROM metrics WHERE ts < now() - INTERVAL '30 days';",
      ],
    },
    defects: [
      {
        lines: [3, 31, 32],
        title: 'Retention deletes rows instead of dropping chunks',
        why: 'The job deletes about 1.7 billion rows each night, one row at a time. This makes dead tuples and hours of vacuum, and it competes with the inserts for I/O. On compressed chunks, the delete must also decompress data first.',
        fix: "Remove the cron job. Add `SELECT add_retention_policy('metrics', drop_after => INTERVAL '30 days');`.",
      },
      {
        lines: [26],
        title: 'Refresh window is longer than the raw retention',
        why: 'The policy refreshes buckets up to 90 days back, but raw data exists only for 30 days. A refresh over the missing range removes the rollup rows for days 30 to 90.',
        fix: "Set `start_offset => INTERVAL '3 days'`, shorter than the raw `drop_after` of 30 days.",
      },
      {
        lines: [20, 2],
        title: 'Average-only rollup serves a p99 panel',
        why: 'An hourly average cannot give a p99. The panel shows a smooth line and hides the spikes that the team needs to see.',
        fix: 'Add `max(latency_ms)`, `count(*)`, and a percentile sketch such as `percentile_agg(latency_ms)` from TimescaleDB Toolkit, or histogram bucket counts.',
      },
    ],
    decoys: [
      {
        lines: [10],
        why: 'TimescaleDB advises that the newest chunk and its indexes fit in about 25% of memory. At 20,000 rows per second, a 2-hour chunk is about 12 GB with its index. A 1-day chunk would be about 150 GB.',
      },
      {
        lines: [29],
        why: 'A retention policy on the continuous aggregate drops whole rollup chunks after 2 years. This is the correct mechanism.',
      },
    ],
    explanation:
      'All three defects look reasonable alone. Together they give hours of vacuum each night, a rollup with holes, and a p99 panel that cannot show a spike. Check retention, refresh windows, and aggregates against each other.',
  },
  retrieval: [
    {
      id: '10.6.r1',
      type: 'numeric',
      exercise: 'estimate',
      proofs: ['d'],
      prompt:
        'Series have one sample every 15 s. The plan keeps raw data for 7 days and a 5-minute tier with 4 aggregates for 1 year. Raw data for 1 year is the alternative. About how many times smaller is the tiered plan per series?',
      unit: 'times smaller',
      answer: 4.6,
      tolerance: { kind: 'ratio', factor: 1.5 },
      steps: [
        'Samples per day at 15 s: 86,400 ÷ 15 = 5,760.',
        'Raw for 7 days: 7 × 5,760 = 40,320 values.',
        '5-minute tier: 365 × 288 = 105,120 points × 4 aggregates = 420,480 values.',
        'Plan total: about 460,800 values. Raw for 1 year: 365 × 5,760 = 2,102,400. Ratio: about 4.6.',
      ],
      explanation:
        'Count values, not points: each rollup point stores several aggregates. The saving grows with longer history and coarser tiers.',
    },
    {
      id: '10.6.r2',
      type: 'choice',
      exercise: 'tradeoff',
      proofs: ['c'],
      justify: true,
      prompt:
        'A dashboard shows p99 latency per day for the last year. Raw data stays for 15 days. Which hourly rollup do you approve?',
      options: [
        {
          id: 'a',
          text: 'Count per latency bucket (a histogram), plus `max`, `sum`, and `count` per hour.',
          correct: true,
          why: 'Bucket counts add up across hours, so the daily p99 comes from the summed histogram. The cost is one value per bucket per hour.',
        },
        {
          id: 'b',
          text: 'The p99 of each hour. The daily p99 is the average of the 24 hourly values.',
          correct: false,
          why: 'Percentiles do not combine. An average of hourly p99 values is not the p99 of the day, and the error grows with uneven traffic.',
        },
        {
          id: 'c',
          text: '`avg` and `max` per hour.',
          correct: false,
          why: '`max` shows the worst sample, not the p99. `avg` hides the tail. Neither gives a percentile.',
        },
        {
          id: 'd',
          text: 'Keep raw samples for a full year.',
          correct: false,
          why: 'It gives exact answers, but at about 24 times the raw storage of 15 days, and slow year-long queries.',
        },
      ],
      explanation: 'Choose aggregates that combine: sums, counts, min, max, and histogram buckets or mergeable sketches.',
    },
    {
      id: '10.6.r3',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a'],
      prompt:
        'Host A served 1,000 requests with an average of 10 ms. Host B served 10 requests with an average of 500 ms. A rollup stores only the two averages. What does the average of the averages report, and what is the real average?',
      options: [
        {
          id: 'a',
          text: 'It reports 255 ms. The real average is about 15 ms.',
          correct: true,
          why: '(10 + 500) ÷ 2 = 255. The real value is (1,000 × 10 + 10 × 500) ÷ 1,010 ≈ 14.9 ms. Without counts, the rollup gives the small host the same weight.',
        },
        {
          id: 'b',
          text: 'It reports 255 ms. The real average is also 255 ms.',
          correct: false,
          why: 'This ignores the request counts. Host A has 100 times more requests.',
        },
        {
          id: 'c',
          text: 'It reports 15 ms, the same as the real average.',
          correct: false,
          why: 'Only `sum` and `count` give this result. The average of two averages does not.',
        },
      ],
      explanation: 'Store `sum` and `count` in every rollup. Then any combined average is sum ÷ count.',
    },
    {
      id: '10.6.r4',
      type: 'order',
      exercise: 'order',
      proofs: ['c'],
      prompt: 'Put the steps to replace a nightly `DELETE` job with tiers and retention policies in order.',
      items: [
        { id: 'a', text: 'List the panels and queries, with the time range and resolution each one needs.' },
        { id: 'b', text: 'Select the tiers and the aggregates each tier must keep.' },
        { id: 'c', text: 'Create the continuous aggregates and refresh them over the raw data that still exists.' },
        { id: 'd', text: 'Add refresh policies with a `start_offset` shorter than the raw retention.' },
        { id: 'e', text: 'Add retention policies that drop chunks for each tier, and remove the `DELETE` job.' },
        { id: 'f', text: 'After the next retention run, confirm that old chunks are gone and that the rollups still have their history.' },
      ],
      explanation:
        'Build and fill the rollups before raw data is dropped. If the retention runs first, the history for the rollups is lost.',
    },
    {
      id: '10.6.r5',
      type: 'choice',
      exercise: 'predict',
      proofs: ['a', 'b'],
      prompt:
        "Raw data has `drop_after => INTERVAL '30 days'`. The rollup policy has `start_offset => INTERVAL '90 days'`. What does the rollup show for day 45 after the next refresh?",
      options: [
        {
          id: 'a',
          text: 'No data, because the refresh recomputes day 45 from raw data that no longer exists.',
          correct: true,
          why: 'A refresh makes the rollup match the source for its window. The source is empty for day 45, so the rollup rows go too.',
        },
        {
          id: 'b',
          text: 'The old rollup values, because a rollup keeps what it has computed.',
          correct: false,
          why: 'Only buckets outside the refresh window keep their values. Day 45 is inside the 90-day window.',
        },
        {
          id: 'c',
          text: 'An error in the refresh job.',
          correct: false,
          why: 'The refresh runs without error. The loss is silent, so only a check on the dashboard finds it.',
        },
      ],
      explanation: 'The refresh window must end before the raw retention removes data.',
    },
  ],
  checklist: [
    'Check that retention drops time partitions, and that no loop or cron job deletes rows.',
    'Check that each tier names the query or panel it serves.',
    'Check that the rollup refresh window ends before the raw data is dropped.',
    'Check that percentile panels read histogram buckets or sketches, not averages.',
    'Ask for the storage estimate per tier: series × points × bytes per point.',
  ],
  glossary: [
    'time-series',
    'metric-series',
    'metric-label',
    'metric-sample',
    'data-retention',
    'downsampling',
    'rollup',
    'hypertable',
    'timescale-chunk',
    'continuous-aggregate',
    'prometheus-block',
    'tsdb-compaction',
  ],
};
