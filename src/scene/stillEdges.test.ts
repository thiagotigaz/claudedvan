import { describe, expect, it } from 'vitest';
import type { Solid } from '../engine/types';
import { boxEdgePositions, groupStillEdges } from './stillEdges';

const box = (o: Partial<Solid> = {}): Solid => ({ part: 'a', kind: 'lumber', step: 's', x0: 1, x1: 4, h0: 2, h1: 7, d0: 10, d1: 20, ...o });

const segments = (p: Float32Array) => {
  const out: number[][][] = [];
  for (let i = 0; i < p.length; i += 6) out.push([[p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]]]);
  return out;
};

describe('boxEdgePositions', () => {
  it('gives 12 edges (24 vertices) per box with endpoints on the corners', () => {
    const p = boxEdgePositions([box()]);
    expect(p.length).toBe(24 * 3);
    const segs = segments(p);
    expect(segs).toHaveLength(12);
    const keys = new Set<string>();
    for (const [a, b] of segs) {
      for (const [x, h, z] of [a, b]) {
        expect([1, 4]).toContain(x);
        expect([2, 7]).toContain(h);
        expect([-10, -20]).toContain(z);
      }
      // each edge runs along exactly one axis
      expect(a.filter((v, i) => v !== b[i])).toHaveLength(1);
      keys.add(JSON.stringify([a, b]));
    }
    expect(keys.size).toBe(12);
  });

  it('gives 24 edges for two boxes', () => {
    expect(segments(boxEdgePositions([box(), box({ x0: 10, x1: 12 })]))).toHaveLength(24);
  });
});

describe('groupStillEdges', () => {
  it('merges by colour and opacity', () => {
    const groups = groupStillEdges([
      { s: box(), color: '#111', opacity: 1 },
      { s: box(), color: '#111', opacity: 1 },
      { s: box(), color: '#222', opacity: 1 },
      { s: box(), color: '#111', opacity: 0.5 },
    ]);
    expect(groups).toHaveLength(3);
    const merged = groups.find((g) => g.color === '#111' && g.opacity === 1)!;
    expect(segments(merged.positions)).toHaveLength(24);
  });
});
