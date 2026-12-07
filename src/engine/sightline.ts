/**
 * Can you see a thing from where you lie? Straight lines against the boxes of the build.
 * Axes as everywhere else: x across the van, h up, d forward from the rear doors.
 * Pure geometry, no module knowledge: what counts as in the way is the caller's call.
 */

export interface Pt {
  x: number;
  h: number;
  d: number;
}

export interface Box {
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  d0: number;
  d1: number;
}

/** A box with the name of the part it belongs to. */
export type NamedBox = Box & { part: string };

/** The flat face of a screen, as the points a line of sight is drawn to. */
export interface Screen {
  centre: Pt;
  corners: Pt[];
}

/** What stands between one eye and a screen, as part names. */
export interface View {
  /** parts crossing the line to the middle of the screen */
  centre: string[];
  /** parts crossing the line to a corner but not to the middle */
  corners: string[];
}

const EPS = 1e-6;

/** The face of a screen at depth `d`: its middle and its four corners. */
export function screenAt(x0: number, x1: number, h0: number, h1: number, d: number): Screen {
  return {
    centre: { x: (x0 + x1) / 2, h: (h0 + h1) / 2, d },
    corners: [
      { x: x0, h: h0, d },
      { x: x1, h: h0, d },
      { x: x0, h: h1, d },
      { x: x1, h: h1, d },
    ],
  };
}

/** Is the point inside the box, edges included? */
export function boxHolds(s: Box, p: Pt): boolean {
  return p.x >= s.x0 - EPS && p.x <= s.x1 + EPS && p.h >= s.h0 - EPS && p.h <= s.h1 + EPS && p.d >= s.d0 - EPS && p.d <= s.d1 + EPS;
}

/**
 * Does the segment from `a` to `b` pass through the inside of the box? Slab method.
 * Only touching a face or an edge does not count.
 */
export function segmentHitsBox(a: Pt, b: Pt, s: Box): boolean {
  let t0 = 0;
  let t1 = 1;
  const axes: [number, number, number, number][] = [
    [a.x, b.x, s.x0, s.x1],
    [a.h, b.h, s.h0, s.h1],
    [a.d, b.d, s.d0, s.d1],
  ];
  for (const [from, to, lo, hi] of axes) {
    const delta = to - from;
    if (Math.abs(delta) < 1e-12) {
      // parallel to this pair of faces: it has to run between them
      if (from <= lo + EPS || from >= hi - EPS) return false;
      continue;
    }
    let ta = (lo - from) / delta;
    let tb = (hi - from) / delta;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t1 - t0 <= EPS) return false;
  }
  return true;
}

/** The names of the boxes the line from `from` to `to` crosses. A box that holds either end is not in the way: it is what you lie on, or what you look at. */
function crossing(from: Pt, to: Pt, boxes: NamedBox[]): Set<string> {
  const out = new Set<string>();
  for (const s of boxes) {
    if (boxHolds(s, from) || boxHolds(s, to)) continue;
    if (segmentHitsBox(from, to, s)) out.add(s.part);
  }
  return out;
}

/** What hides the screen from one eye: the parts across the line to its middle, and the ones that only cut a corner. */
export function viewOf(eye: Pt, screen: Screen, boxes: NamedBox[]): View {
  const centre = crossing(eye, screen.centre, boxes);
  const corners = new Set<string>();
  for (const c of screen.corners) for (const part of crossing(eye, c, boxes)) if (!centre.has(part)) corners.add(part);
  return { centre: [...centre], corners: [...corners] };
}

/** The same boxes with every moving one lifted by `dh`. */
export function liftMoving<T extends Box & { move?: boolean }>(boxes: T[], dh: number): T[] {
  return dh === 0 ? boxes : boxes.map((s) => (s.move ? { ...s, h0: s.h0 + dh, h1: s.h1 + dh } : s));
}
