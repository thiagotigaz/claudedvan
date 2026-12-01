import type { Geo } from '../model/derive';
import type { Pt } from '../engine/types';

/** Which wall: -1 driver, 1 passenger. */
export const sideName = (side: number) => (side < 0 ? 'driver' : 'passenger');

/**
 * Paths through the wall cavity, just outboard of the pillar faces, behind the panels.
 * A route is built from moves: along the wall, up or down the wall, across the ceiling.
 *
 * `overDoor`: a move along the passenger wall that would pass the sliding door opening goes up
 * and over it, in the wall above the door, instead. Wires use it. Water never runs that high, so
 * its routes leave it off.
 */
export function router(g: Geo, H: number, opts: { overDoor?: boolean } = {}) {
  const IN = 0.4; // how far outboard of the pillar face a run sits
  const wallX = (side: number, h: number) => side * (g.shell.pillarAt(h) + IN);
  const ceil = H + g.shell.ceilingBuild + 0.3;
  const pts: Pt[] = [];
  let cur: { side: number; h: number; d: number } = { side: -1, h: 0, d: 0 };
  const push = (p: Pt) => pts.push(p);
  const api = {
    /** start at a point already inside the wall */
    start(side: number, h: number, d: number, from?: Pt) {
      pts.length = 0;
      if (from) push(from);
      cur = { side, h, d };
      push([wallX(side, h), h, d]);
      return api;
    },
    /** move to another height on the same wall, following its curve */
    to(h: number) {
      const n = Math.max(1, Math.ceil(Math.abs(h - cur.h) / 3));
      for (let i = 1; i <= n; i++) {
        const hh = cur.h + ((h - cur.h) * i) / n;
        push([wallX(cur.side, Math.min(hh, H)), Math.min(hh, ceil), cur.d]);
      }
      cur.h = h;
      return api;
    },
    /** move forward or back along the wall at the current height */
    along(d: number) {
      const door = g.shell.slider;
      const passes = Math.min(cur.d, d) < door.d1 && Math.max(cur.d, d) > door.d0;
      if (opts.overDoor && cur.side > 0 && cur.h < H && passes) {
        const h = cur.h;
        // along the wall to just short of the opening, up into the wall above it, along, and down past it
        const edge = d > cur.d ? door.d0 - 2 : door.d1 + 2;
        if (d > cur.d ? cur.d < edge : cur.d > edge) {
          cur.d = edge;
          push([wallX(cur.side, cur.h), cur.h, edge]);
        }
        api.to(H);
        cur.d = d;
        push([wallX(cur.side, H), H, d]);
        // back down once past the opening; a stop inside it stays up, and the door check reports it
        if (d < door.d0 || d > door.d1) api.to(h);
        return api;
      }
      cur.d = d;
      push([wallX(cur.side, cur.h), cur.h, d]);
      return api;
    },
    /** up into the ceiling and across to x */
    overTo(x: number) {
      api.to(H);
      push([cur.side * (g.halfAt(H) - 2), ceil, cur.d]);
      push([x, ceil, cur.d]);
      return api;
    },
    /** up into the ceiling, across, and down the other wall to h */
    across(h: number) {
      api.overTo(-cur.side * (g.halfAt(H) - 2));
      cur = { side: -cur.side, h: H, d: cur.d };
      push([wallX(cur.side, H), H, cur.d]);
      return api.to(h);
    },
    /** leave the wall to a point in the room */
    end(p: Pt) {
      push(p);
      return [...pts];
    },
    done: () => [...pts],
  };
  return api;
}
