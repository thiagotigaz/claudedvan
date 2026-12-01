import type { Pt, Run, Solid, SolidKind } from './types';

/** Collects boxes for one step. Coordinates may come in either order. */
export function boxes(step: string) {
  const out: Solid[] = [];
  let extra: Pick<Solid, 'layer' | 'until'> = {};
  const add = (part: string, kind: SolidKind, x0: number, x1: number, h0: number, h1: number, d0: number, d1: number, move = false) => {
    out.push({ part, kind, step, x0: Math.min(x0, x1), x1: Math.max(x0, x1), h0: Math.min(h0, h1), h1: Math.max(h0, h1), d0: Math.min(d0, d1), d1: Math.max(d0, d1), move, ...extra });
  };
  return {
    out,
    add,
    /** later boxes belong to this step */
    at: (s: string) => {
      step = s;
      extra = {};
    },
    /** later boxes are part of a wall or ceiling layer, or get covered at a later step */
    as: (e: Pick<Solid, 'layer' | 'until'>) => {
      extra = e;
    },
  };
}

export const SIDES = [-1, 1] as const;

export function pathLength(pts: Pt[]): number {
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    sum += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return sum;
}

/** Feet to buy for a run: the path plus a tail at each end. Wires get 3 ft tails, pipes 1 ft. */
export function runFeet(r: Pick<Run, 'pts' | 'system'>): number {
  const tail = r.system === 'cold' || r.system === 'hot' || r.system === 'fill' ? 1 : 3;
  return Math.ceil(pathLength(r.pts) / 12 + 2 * tail);
}

const KERF = 0.125;

/** First-fit-decreasing: which cuts go on which board. Cuts longer than a board are split. */
export function packBoards(cuts: number[], board: number): number[][] {
  const pieces = cuts.flatMap((c) => {
    if (!Number.isFinite(c)) return [];
    if (c <= board) return [c];
    const n = Math.min(1000, Math.ceil(c / (board - KERF)));
    return Array.from({ length: n }, () => c / n);
  });
  const out: { left: number; cuts: number[] }[] = [];
  for (const c of [...pieces].sort((a, b) => b - a)) {
    const hit = out.find((b) => b.left >= c);
    if (hit) {
      hit.cuts.push(c);
      hit.left -= c + KERF;
    } else {
      out.push({ left: board - c - KERF, cuts: [c] });
    }
  }
  return out.map((b) => b.cuts);
}

/** Sheets of 4x8 needed for a list of rectangles, with a waste allowance. */
export function sheets(rects: [number, number][], waste = 1.2): number {
  const area = rects.reduce((s, [w, l]) => s + w * l, 0);
  return Math.max(1, Math.ceil((area * waste) / (48 * 96)));
}

const SHEET: [number, number] = [48, 96];
const MAX_SPLITS = 8;

/**
 * How many 4x8 sheets a list of panels needs. Panels too big for a sheet are split in half
 * across their long side (a seam to land on a rail) until they fit. Simple shelf packing,
 * each panel tried both ways round, so the count is honest but not optimal.
 */
export function sheetsFor(panels: [number, number][]): { sheets: number; split: boolean } {
  let split = false;
  const fits = ([a, b]: [number, number]) => (a <= SHEET[0] && b <= SHEET[1]) || (b <= SHEET[0] && a <= SHEET[1]);
  // a panel with a side that is not a real, positive length (a module that cannot fit in its van)
  // is not cut from a sheet at all; the module reports the misfit as a check
  const queue = panels
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0)
    .map(([a, b]) => [Math.min(a, b), Math.max(a, b), 0] as [number, number, number]);
  const parts: [number, number][] = [];
  while (queue.length) {
    const [a, b, depth] = queue.pop()!;
    // Halving only the long side never fits a panel wider than a sheet both ways, so stop after
    // a few splits (a real panel needs three at most) and let it take a sheet of its own.
    if (fits([a, b]) || depth >= MAX_SPLITS) parts.push([a, b]);
    else {
      split = true;
      queue.push([a, b / 2, depth + 1], [a, b / 2, depth + 1]);
    }
  }
  // shelves across the 48" width, stacked along the 96" length
  const sheets: { used: number; shelves: { h: number; left: number }[] }[] = [];
  for (const [a, b] of parts.sort((x, y) => y[0] * y[1] - x[0] * x[1])) {
    let placed = false;
    for (const s of sheets) {
      for (const [w, h] of [[a, b], [b, a]] as const) {
        if (w > SHEET[0]) continue;
        const shelf = s.shelves.find((sh) => sh.h >= h && sh.left >= w);
        if (shelf) {
          shelf.left -= w;
          placed = true;
          break;
        }
        if (s.used + h <= SHEET[1]) {
          s.shelves.push({ h, left: SHEET[0] - w });
          s.used += h;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      const [w, h] = a <= SHEET[0] && b <= SHEET[1] ? [a, b] : [b, a];
      sheets.push({ used: h, shelves: [{ h, left: SHEET[0] - w }] });
    }
  }
  return { sheets: sheets.length, split };
}

/** Standard mattress sizes, width x length, for the items the catalog sells. */
export const MATTRESS: Record<string, [number, number]> = {
  'mattress-twin-3': [38, 75],
  'mattress-full-3': [54, 75],
  'mattress-full-4': [54, 75],
  'mattress-queen-4': [60, 80],
  'mattress-king-4': [76, 80],
  'mattress-shortqueen': [60, 74],
};

/** The smallest mattress from the list that covers a bed, to be cut down to size. */
export function mattressFor(bed: [number, number], ids: string[]): { id: string; covers: boolean } {
  const [bw, bl] = [Math.min(...bed), Math.max(...bed)];
  const ok = ids.filter((id) => MATTRESS[id][0] >= bw - 0.5 && MATTRESS[id][1] >= bl - 0.5);
  const area = (id: string) => MATTRESS[id][0] * MATTRESS[id][1];
  if (ok.length) return { id: ok.sort((a, b) => area(a) - area(b))[0], covers: true };
  return { id: ids.sort((a, b) => area(b) - area(a))[0], covers: false };
}
