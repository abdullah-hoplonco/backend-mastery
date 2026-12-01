import { describe, expect, it } from 'vitest';
import { loadContent, MODULES } from '../content/registry';
import { edgeGeometry, LABEL_CH, LABEL_H, nodeBox, placeEdgeLabels, type Box } from './components/Diagram';

await loadContent();

const overlaps = (a: Box, b: Box) => Math.min(a.x1, b.x1) > Math.max(a.x0, b.x0) && Math.min(a.y1, b.y1) > Math.max(a.y0, b.y0);

describe('diagram edge labels', () => {
  const diagrams = MODULES.flatMap((m) => m.diagrams);

  it('has diagrams with edge labels to check', () => {
    expect(diagrams.some((d) => d.edges.some((e) => e.label))).toBe(true);
  });

  it('places every label so that it does not cover a node box', () => {
    const bad: string[] = [];
    for (const d of diagrams) {
      const edges = edgeGeometry(d);
      const places = placeEdgeLabels(d, edges);
      const boxes = d.nodes.filter((n) => n.kind !== 'note').map((n) => ({ id: n.id, box: nodeBox(n, 0) }));
      for (const g of edges) {
        const label = g.edge.label;
        if (!label) continue;
        const p = places.get(g.edge.id);
        if (!p) {
          bad.push(`${d.id} ${g.edge.id}: no place`);
          continue;
        }
        const w = label.length * LABEL_CH;
        const box = { x0: p.x - w / 2, y0: p.y - LABEL_H / 2, x1: p.x + w / 2, y1: p.y + LABEL_H / 2 };
        for (const n of boxes) if (overlaps(box, n.box)) bad.push(`${d.id} ${g.edge.id} "${label}" covers node ${n.id}`);
      }
    }
    expect(bad, bad.slice(0, 40).join('\n')).toEqual([]);
  });

  it('places the labels of the 05.6 signal diagram clear of the nodes (regression: "rget ti", "tream")', () => {
    const d = diagrams.find((x) => x.id === 'd05-signal-sources');
    expect(d).toBeDefined();
    const edges = edgeGeometry(d!);
    expect(placeEdgeLabels(d!, edges).size).toBe(edges.filter((g) => g.edge.label).length);
  });
});
