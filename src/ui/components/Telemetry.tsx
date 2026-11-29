import { useId } from 'react';
import type { MetricChart, TraceSpan } from '../../content/schema';

const W = 340;
const H = 150;
const L = 40;
const R = 8;
const T = 10;
const B = 24;

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * p;
}

const fmt = (v: number) => (Math.abs(v) >= 1000 ? `${+(v / 1000).toFixed(1)}k` : `${+v.toFixed(2)}`);

/** Line chart for failure drills. Series 1 uses --text, series 2 uses --accent, series 3 is dashed. A data table follows for screen readers. */
export function MetricView({ chart }: { chart: MetricChart }) {
  const uid = useId().replace(/:/g, '');
  const values = chart.series.flatMap((s) => s.points.filter((p): p is number => p !== null));
  const max = niceMax(Math.max(...values, chart.threshold?.value ?? 0));
  const n = chart.x.length;
  const xs = (i: number) => L + (n <= 1 ? 0 : (i * (W - L - R)) / (n - 1));
  const ys = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, max / 2, max];
  const labelEvery = Math.max(1, Math.ceil(n / 5));

  return (
    <figure className="metric" aria-labelledby={`${uid}-t`}>
      <div className="metric__head">
        <span className="metric__title" id={`${uid}-t`}>
          {chart.title}
        </span>
        <span className="metric__unit">{chart.unit}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="metric__svg" aria-hidden="true">
        {ticks.map((t) => (
          <g key={t} className="metric__grid">
            <line x1={L} x2={W - R} y1={ys(t)} y2={ys(t)} />
            <text x={L - 6} y={ys(t) + 3.5} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ))}
        {chart.x.map((x, i) =>
          i % labelEvery === 0 || i === n - 1 ? (
            <text key={i} className="metric__x" x={xs(i)} y={H - 6} textAnchor="middle">
              {x}
            </text>
          ) : null,
        )}
        {chart.threshold && (
          <g className="metric__threshold">
            <line x1={L} x2={W - R} y1={ys(chart.threshold.value)} y2={ys(chart.threshold.value)} />
            <text x={W - R} y={ys(chart.threshold.value) - 4} textAnchor="end">
              {chart.threshold.label}
            </text>
          </g>
        )}
        {chart.series.map((s, si) => {
          const segs: string[] = [];
          let cur = '';
          s.points.forEach((p, i) => {
            if (p === null) {
              if (cur) segs.push(cur);
              cur = '';
              return;
            }
            cur += `${cur ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(p).toFixed(1)} `;
          });
          if (cur) segs.push(cur);
          return segs.map((d, k) => <path key={`${si}-${k}`} className={`metric__line metric__line--${si % 3}`} d={d} />);
        })}
      </svg>
      {chart.series.length > 1 && (
        <div className="metric__legend" aria-hidden="true">
          {chart.series.map((s, si) => (
            <span key={s.label} className={`metric__key metric__key--${si % 3}`}>
              {s.label}
            </span>
          ))}
        </div>
      )}
      <details className="metric__data">
        <summary>Data table</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Time</th>
                {chart.series.map((s) => (
                  <th scope="col" key={s.label}>
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.x.map((x, i) => (
                <tr key={i}>
                  <th scope="row">{x}</th>
                  {chart.series.map((s) => (
                    <td key={s.label}>{s.points[i] ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Trace waterfall. Each row: span name, service, a bar on the time axis. Error spans use --error and a ✗ label. */
export function TraceView({ title, spans }: { title: string; spans: TraceSpan[] }) {
  const end = Math.max(...spans.map((s) => s.start + s.duration), 1);
  return (
    <figure className="trace">
      <div className="metric__head">
        <span className="metric__title">{title}</span>
        <span className="metric__unit">{end} ms total</span>
      </div>
      <ol className="trace__rows">
        {spans.map((s, i) => (
          <li key={i} className={`trace__row${s.error ? ' trace__row--error' : ''}`}>
            <span className="trace__name" style={{ paddingLeft: `${s.depth * 12}px` }}>
              <span className="trace__svc">{s.service}</span> {s.name}
              {s.error && <span className="trace__err"> ✗ error</span>}
            </span>
            <span className="trace__track" aria-hidden="true">
              <span className="trace__bar" style={{ left: `${(s.start / end) * 100}%`, width: `${Math.max(0.8, (s.duration / end) * 100)}%` }} />
            </span>
            <span className="trace__ms">
              {s.duration} ms<span className="visually-hidden">, starts at {s.start} ms</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
