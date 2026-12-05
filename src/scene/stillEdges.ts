import type { Solid } from '../engine/types';

/** The 12 edges of a box, as pairs of corner indices. Corner bits are x, h, d (0 = min, 1 = max). */
const EDGES: [number, number][] = [
  [0, 1], [2, 3], [4, 5], [6, 7], // along d
  [0, 2], [1, 3], [4, 6], [5, 7], // along h
  [0, 4], [1, 5], [2, 6], [3, 7], // along x
];

/**
 * Line-segment vertices (x, y, z triples, two vertices per edge) for the edges of each box, in
 * three.js coordinates: x across, y up, z = -d. Same space as the box mesh centre, so no offset.
 */
export function boxEdgePositions(solids: Solid[]): Float32Array {
  const out = new Float32Array(solids.length * EDGES.length * 6);
  let o = 0;
  for (const s of solids) {
    const corner = (i: number) => [i & 1 ? s.d1 : s.d0, i & 2 ? s.h1 : s.h0, i & 4 ? s.x1 : s.x0] as const;
    for (const [a, b] of EDGES) {
      for (const i of [a, b]) {
        const [d, h, x] = corner(i);
        out[o++] = x;
        out[o++] = h;
        out[o++] = -d;
      }
    }
  }
  return out;
}

export interface StillItem {
  s: Solid;
  color: string;
  opacity: number;
}

export interface EdgeGroup {
  color: string;
  opacity: number;
  positions: Float32Array;
}

/** Merge still boxes that share an edge colour and opacity, one position array per group. */
export function groupStillEdges(items: StillItem[]): EdgeGroup[] {
  const groups = new Map<string, { color: string; opacity: number; solids: Solid[] }>();
  for (const it of items) {
    const key = `${it.color}|${it.opacity}`;
    const g = groups.get(key);
    if (g) g.solids.push(it.s);
    else groups.set(key, { color: it.color, opacity: it.opacity, solids: [it.s] });
  }
  return [...groups.values()].map((g) => ({ color: g.color, opacity: g.opacity, positions: boxEdgePositions(g.solids) }));
}
