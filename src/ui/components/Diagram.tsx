import { useEffect, useId, useMemo, useState } from 'react';
import type { Diagram as DiagramSpec, DiagramEdge, DiagramNode } from '../../content/schema';
import { getDiagram } from '../../content/registry';
import { Track } from './Band';
import { RichText } from './RichText';

/* Geometry (SVG units). See docs/DESIGN-SYSTEM.md section 7. */
const CW = 150;
const CH = 96;
const NW = 120;
const NH = 52;
const PAD = 12;

const center = (n: DiagramNode) => ({ x: PAD + n.col * CW + CW / 2, y: PAD + n.row * CH + CH / 2 });

function clip(from: { x: number; y: number }, to: { x: number; y: number }, margin: number) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const hw = NW / 2 + margin;
  const hh = NH / 2 + margin;
  const tx = dx === 0 ? Infinity : hw / Math.abs(dx);
  const ty = dy === 0 ? Infinity : hh / Math.abs(dy);
  const t = Math.min(tx, ty);
  return { x: from.x + dx * t, y: from.y + dy * t };
}

export interface EdgeGeom {
  edge: DiagramEdge;
  a: { x: number; y: number };
  b: { x: number; y: number };
  mid: { x: number; y: number };
  normal: { x: number; y: number };
}

export function edgeGeometry(d: DiagramSpec): EdgeGeom[] {
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  const pairCount = new Map<string, number>();
  const pairIndex = new Map<string, number>();
  for (const e of d.edges) {
    const k = [e.from, e.to].sort().join('|');
    pairCount.set(k, (pairCount.get(k) ?? 0) + 1);
  }
  return d.edges.flatMap((e) => {
    const f = byId.get(e.from);
    const t = byId.get(e.to);
    if (!f || !t) return [];
    const k = [e.from, e.to].sort().join('|');
    const count = pairCount.get(k) ?? 1;
    const idx = pairIndex.get(k) ?? 0;
    pairIndex.set(k, idx + 1);
    const c1 = center(f);
    const c2 = center(t);
    const len = Math.hypot(c2.x - c1.x, c2.y - c1.y) || 1;
    // Normal relative to a canonical direction so that parallel edges separate in both directions.
    const canonical = e.from < e.to ? 1 : -1;
    const nx = (-(c2.y - c1.y) / len) * canonical;
    const ny = ((c2.x - c1.x) / len) * canonical;
    const offset = count > 1 ? (idx - (count - 1) / 2) * 12 : 0;
    const s = { x: c1.x + nx * offset, y: c1.y + ny * offset };
    const g = { x: c2.x + nx * offset, y: c2.y + ny * offset };
    const a = clip(s, g, 2);
    const b = clip(g, s, 6);
    return [{ edge: e, a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, normal: { x: nx * canonical, y: ny * canonical } }];
  });
}

/* ---------- Edge label placement ----------
   A label must not cover a node box, and a node must not cover a label (the old defect: "rget ti", "tream").
   Labels draw after the nodes, with a halo in the diagram background color.
   Each label takes the first free place from a list of candidates:
   1. the mid-point of the edge, offset to its preferred side, then to the other side;
   2. other points along the edge (the longest free part of a long edge);
   3. larger offsets to each side (for short edges between adjacent nodes: above or below the gap).
   If no candidate is free, it takes the one with the smallest overlap. */

export const LABEL_CH = 6.4; // Approximate advance of one character of the 10.5 px label font.
export const LABEL_H = 13;

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface LabelPlace {
  x: number;
  y: number;
}

/** How much of a line segment runs through a box (sampled). Labels may cross lines (the halo keeps them readable), but a free place is better. */
function crossing(box: Box, a: { x: number; y: number }, b: { x: number; y: number }): number {
  let n = 0;
  for (let k = 0; k <= 16; k++) {
    const x = a.x + ((b.x - a.x) * k) / 16;
    const y = a.y + ((b.y - a.y) * k) / 16;
    if (x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1) n++;
  }
  return n;
}

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

export function nodeBox(n: DiagramNode, margin: number): Box {
  const c = center(n);
  return { x0: c.x - NW / 2 - margin, y0: c.y - NH / 2 - margin, x1: c.x + NW / 2 + margin, y1: c.y + NH / 2 + margin };
}

/** Place every edge label. Returns a map from edge id to the label center. Exported for tests. */
export function placeEdgeLabels(d: DiagramSpec, edges: EdgeGeom[]): Map<string, LabelPlace> {
  const w = PAD * 2 + d.cols * CW;
  const h = PAD * 2 + d.rows * CH;
  const nodes = d.nodes.filter((n) => n.kind !== 'note').map((n) => nodeBox(n, 2));
  const placed: Box[] = [];
  const out = new Map<string, LabelPlace>();
  for (const g of edges) {
    const label = g.edge.label;
    if (!label) continue;
    const lw = label.length * LABEL_CH + 4;
    const side = g.edge.labelSide === 'b' ? -1 : 1;
    const dx = g.b.x - g.a.x;
    const dy = g.b.y - g.a.y;
    // Offset that clears the label box from the line, whatever the edge direction.
    const clear = (Math.abs(g.normal.x) * lw) / 2 + (Math.abs(g.normal.y) * LABEL_H) / 2 + 3;
    const cands: { t: number; off: number }[] = [];
    for (const off of [clear, -clear]) cands.push({ t: 0.5, off: off * side });
    for (const t of [0.35, 0.65, 0.25, 0.75, 0.15, 0.85]) for (const off of [clear, -clear]) cands.push({ t, off: off * side });
    for (const extra of [8, 16, 24, 32, 40, 52])
      for (const t of [0.5, 0.35, 0.65]) for (const off of [clear + extra, -(clear + extra)]) cands.push({ t, off: off * side });
    let best: { p: LabelPlace; cost: number } | null = null;
    for (const c of cands) {
      const x = g.a.x + dx * c.t + g.normal.x * c.off;
      const y = g.a.y + dy * c.t + g.normal.y * c.off;
      const box = { x0: x - lw / 2, y0: y - LABEL_H / 2, x1: x + lw / 2, y1: y + LABEL_H / 2 };
      // Weights: covering a node is the worst, then going outside the drawing, then covering another label, then crossing a line.
      const outside = box.x0 < 0 || box.y0 < 0 || box.x1 > w || box.y1 > h ? 20 * lw * LABEL_H : 0;
      let cost = outside;
      for (const nb of nodes) cost += 100 * overlap(box, nb);
      for (const pb of placed) cost += 10 * overlap(box, pb);
      for (const o of edges) if (o !== g) cost += crossing(box, o.a, o.b) * 6;
      // Prefer the first candidates (near the middle, on the preferred side) when costs are equal.
      if (!best || cost < best.cost) best = { p: { x, y }, cost };
      if (cost === 0) break;
    }
    if (!best) continue;
    out.set(g.edge.id, best.p);
    placed.push({ x0: best.p.x - lw / 2, y0: best.p.y - LABEL_H / 2, x1: best.p.x + lw / 2, y1: best.p.y + LABEL_H / 2 });
  }
  return out;
}

function NodeShape({ n }: { n: DiagramNode }) {
  const c = center(n);
  const x = c.x - NW / 2;
  const y = c.y - NH / 2;
  switch (n.kind) {
    case 'client':
      return (
        <g className="dg-shape">
          <rect x={x} y={y} width={NW} height={NH} />
          <line className="dg-heavy" x1={x} y1={y + 2} x2={x + NW} y2={y + 2} />
        </g>
      );
    case 'service':
      return <rect className="dg-shape" x={x} y={y} width={NW} height={NH} />;
    case 'process':
      return <rect className="dg-shape dg-thin" x={x} y={y} width={NW} height={NH} />;
    case 'external':
      return <rect className="dg-shape dg-dashed" x={x} y={y} width={NW} height={NH} />;
    case 'balancer': {
      const k = 14;
      const pts = [
        [x + k, y],
        [x + NW - k, y],
        [x + NW, c.y],
        [x + NW - k, y + NH],
        [x + k, y + NH],
        [x, c.y],
      ]
        .map((p) => p.join(','))
        .join(' ');
      return <polygon className="dg-shape" points={pts} />;
    }
    case 'datastore':
    case 'cache': {
      const ry = 7;
      const d = `M${x},${y + ry} A${NW / 2},${ry} 0 0 1 ${x + NW},${y + ry} L${x + NW},${y + NH - ry} A${NW / 2},${ry} 0 0 1 ${x},${y + NH - ry} Z M${x},${y + ry} A${NW / 2},${ry} 0 0 0 ${x + NW},${y + ry}`;
      return <path className={n.kind === 'cache' ? 'dg-shape dg-dashed' : 'dg-shape'} d={d} />;
    }
    case 'queue':
      return (
        <g className="dg-shape">
          <rect x={x} y={y} width={NW} height={NH} />
          {[1, 2, 3].map((i) => (
            <line key={i} x1={x + i * 12} y1={y} x2={x + i * 12} y2={y + NH} />
          ))}
        </g>
      );
    case 'note':
      return null;
  }
}

function NodeView({ n, state }: { n: DiagramNode; state: 'normal' | 'active' | 'dim' | 'failed' }) {
  const c = center(n);
  const textX = n.kind === 'queue' ? c.x + 18 : c.x;
  const labelSize = n.label.length > 14 ? 11.5 : 13;
  return (
    <g className={`dg-node dg-${state}`} data-kind={n.kind}>
      <NodeShape n={n} />
      <text className="dg-label" x={textX} y={n.sub ? c.y - 3 : c.y + 4.5} fontSize={labelSize} textAnchor="middle">
        {n.label}
      </text>
      {n.sub && (
        <text className="dg-sub" x={textX} y={c.y + 13} textAnchor="middle">
          {n.sub}
        </text>
      )}
      {state === 'failed' && <FailMark x={c.x + NW / 2 - 2} y={c.y - NH / 2 + 2} />}
    </g>
  );
}

function FailMark({ x, y }: { x: number; y: number }) {
  return (
    <g className="dg-failmark" aria-hidden="true">
      <circle cx={x} cy={y} r={9} />
      <path d={`M${x - 4},${y - 4} L${x + 4},${y + 4} M${x + 4},${y - 4} L${x - 4},${y + 4}`} />
    </g>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const fn = () => setReduced(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return reduced;
}

function describe(d: DiagramSpec): string {
  const byId = new Map(d.nodes.map((n) => [n.id, n.label]));
  const kinds: Record<string, string> = { sync: 'calls', async: 'sends a message to', reply: 'replies to', link: 'links to' };
  return d.edges.map((e) => `${byId.get(e.from)} ${kinds[e.kind]} ${byId.get(e.to)}${e.label ? ` (${e.label})` : ''}.`).join(' ');
}

export function DiagramView({ id, caption }: { id: string; caption?: string }) {
  const d = getDiagram(id);
  if (!d) return <p className="error-text">Diagram {id} is missing.</p>;
  return <DiagramRender d={d} caption={caption} />;
}

export function DiagramRender({ d, caption }: { d: DiagramSpec; caption?: string | undefined }) {
  const uid = useId().replace(/:/g, '');
  const [step, setStep] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const reduced = usePrefersReducedMotion();
  const edges = useMemo(() => edgeGeometry(d), [d]);
  const labels = useMemo(() => placeEdgeLabels(d, edges), [d, edges]);
  const w = PAD * 2 + d.cols * CW;
  const h = PAD * 2 + d.rows * CH;
  const steps = d.steps ?? [];
  const cur = step === null ? null : steps[step];
  const active = new Set(cur?.active ?? []);
  const failed = new Set([...(d.failures ?? []), ...(cur?.failed ?? [])]);
  const dimming = cur !== null && cur !== undefined && (active.size > 0 || cur.packet !== undefined);
  if (cur?.packet) active.add(cur.packet);

  const edgeState = (eid: string) => (failed.has(eid) ? 'failed' : active.has(eid) ? 'active' : dimming ? 'dim' : 'normal');
  const nodeState = (nid: string) => (failed.has(nid) ? 'failed' : active.has(nid) ? 'active' : dimming ? 'dim' : 'normal');

  const onKey = (e: React.KeyboardEvent) => {
    if (steps.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setStep((s) => (s === null ? 0 : Math.min(steps.length - 1, s + 1)));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setStep((s) => (s === null || s === 0 ? null : s - 1));
    }
  };

  const packetEdge = cur?.packet ? edges.find((g) => g.edge.id === cur.packet) : undefined;

  return (
    <figure className="diagram" aria-labelledby={`${uid}-t`}>
      <div className="diagram__bar">
        <span className="diagram__title" id={`${uid}-t`}>
          {d.title}
        </span>
        <span className="diagram__zoom" role="group" aria-label="Zoom">
          <button type="button" className="btn-icon" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} aria-label="Zoom out" disabled={zoom <= 1}>
            −
          </button>
          <button type="button" className="btn-icon" onClick={() => setZoom(1)} aria-label="Fit to width" disabled={zoom === 1}>
            Fit
          </button>
          <button type="button" className="btn-icon" onClick={() => setZoom((z) => Math.min(3, z + 0.5))} aria-label="Zoom in" disabled={zoom >= 3}>
            +
          </button>
        </span>
      </div>
      <div className="diagram__viewport" tabIndex={0} onKeyDown={onKey} aria-label={`${d.title}. Scroll to pan.${steps.length ? ' Use the arrow keys to move through the steps.' : ''}`}>
        <svg
          className="diagram__svg"
          viewBox={`0 0 ${w} ${h}`}
          style={{ width: `${zoom * 100}%`, minWidth: zoom > 1 ? undefined : Math.min(w, 320) }}
          role="img"
          aria-labelledby={`${uid}-t ${uid}-d`}
        >
          <desc id={`${uid}-d`}>{describe(d)}</desc>
          <defs>
            {(['normal', 'active', 'failed'] as const).map((s) => (
              <g key={s}>
                <marker id={`${uid}-fill-${s}`} className={`dg-marker dg-marker-${s}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 Z" />
                </marker>
                <marker id={`${uid}-open-${s}`} className={`dg-marker-open dg-marker-${s}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10" />
                </marker>
              </g>
            ))}
          </defs>
          {(d.groups ?? []).map((g) => {
            const st = active.has(g.id) ? 'active' : dimming ? 'dim' : 'normal';
            return (
              <g key={g.id} className={`dg-group dg-${st}`}>
                <rect x={PAD + g.col * CW + 4} y={PAD + g.row * CH + 2} width={g.w * CW - 8} height={g.h * CH - 4} />
                <text x={PAD + g.col * CW + 10} y={PAD + g.row * CH + 14}>
                  {g.label}
                </text>
              </g>
            );
          })}
          {edges.map((g) => {
            const e = g.edge;
            const st = edgeState(e.id);
            const markerState = st === 'dim' ? 'normal' : st;
            const marker = e.kind === 'link' ? undefined : e.kind === 'async' ? `url(#${uid}-open-${markerState})` : `url(#${uid}-fill-${markerState})`;
            return (
              <g key={e.id} className={`dg-edge dg-edge-${e.kind} dg-${st}`}>
                <line x1={g.a.x} y1={g.a.y} x2={g.b.x} y2={g.b.y} markerEnd={marker} />
              </g>
            );
          })}
          {d.nodes.map((n) => (
            <NodeView key={n.id} n={n} state={nodeState(n.id)} />
          ))}
          {/* Edge labels and failure marks after the nodes, so that no node covers them. */}
          {edges.map((g) => {
            const e = g.edge;
            const st = edgeState(e.id);
            const at = labels.get(e.id);
            if (!at && st !== 'failed') return null;
            return (
              <g key={`l-${e.id}`} className={`dg-edge-text dg-${st}`}>
                {at && (
                  <text className="dg-edge-label" x={at.x} y={at.y + 3.5} textAnchor="middle">
                    {e.label}
                  </text>
                )}
                {st === 'failed' && <FailMark x={g.mid.x} y={g.mid.y} />}
              </g>
            );
          })}
          {packetEdge &&
            (reduced ? (
              <circle className="dg-packet" cx={packetEdge.b.x} cy={packetEdge.b.y} r={5} />
            ) : (
              <circle key={`p-${step}`} className="dg-packet" r={5}>
                <animateMotion dur="1.1s" fill="freeze" path={`M${packetEdge.a.x},${packetEdge.a.y} L${packetEdge.b.x},${packetEdge.b.y}`} />
              </circle>
            ))}
        </svg>
      </div>
      {steps.length > 0 && (
        <div className="diagram__steps">
          <Track className="track--diagram" total={steps.length} current={step ?? -1} done={(k) => step !== null && k < step} />
          <div className="diagram__stepbar">
            <button type="button" className="btn-secondary" onClick={() => setStep((s) => (s === null || s === 0 ? null : s - 1))} disabled={step === null}>
              Back
            </button>
            <span className="diagram__count" aria-hidden="true">
              {step === null ? `${steps.length} steps` : `Step ${step + 1} of ${steps.length}`}
            </span>
            <button type="button" className="btn-secondary" onClick={() => setStep((s) => (s === null ? 0 : Math.min(steps.length - 1, s + 1)))} disabled={step === steps.length - 1}>
              {step === null ? 'Start' : 'Next'}
            </button>
          </div>
          <p className="diagram__caption" aria-live="polite">
            {cur ? (
              <>
                <span className="visually-hidden">{`Step ${(step ?? 0) + 1} of ${steps.length}. `}</span>
                <RichText text={cur.caption} />
              </>
            ) : (
              <span className="muted">Select Start to step through the sequence.</span>
            )}
          </p>
        </div>
      )}
      {caption && (
        <figcaption className="diagram__figcaption">
          <RichText text={caption} />
        </figcaption>
      )}
    </figure>
  );
}
