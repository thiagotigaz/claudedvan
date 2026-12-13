/**
 * Moving parts: a box that slides with a mover is shifted by the open fraction × the mover's travel.
 * Pure, no React. Types only from compose, which imports `moverProblems` from here.
 */
import { fmtIn } from '../model/format';
import type { Project } from './compose';
import type { Check, Mover, Solid } from './types';

/** One fraction (0 closed, 1 fully open) for every mover, or one per mover id; an id not in the map is closed. */
export type Open = number | Record<string, number>;

/** How far open a mover is, clamped to 0..1. */
export function fraction(open: Open, id: string): number {
  const f = typeof open === 'number' ? open : open[id] ?? 0;
  return Number.isFinite(f) ? Math.min(1, Math.max(0, f)) : 0;
}

/** The solid where it sits at this opening. A solid with no mover comes back as the same object. */
export function placed(solid: Solid, project: Pick<Project, 'movers'>, open: Open): Solid {
  if (solid.mover === undefined) return solid;
  const mover = project.movers.find((m) => m.id === solid.mover);
  if (!mover) throw new Error(`Unknown mover "${solid.mover}"`);
  const f = fraction(open, mover.id);
  const dx = f * (mover.travel.x ?? 0);
  const dh = f * (mover.travel.h ?? 0);
  const dd = f * (mover.travel.d ?? 0);
  return { ...solid, x0: solid.x0 + dx, x1: solid.x1 + dx, h0: solid.h0 + dh, h1: solid.h1 + dh, d0: solid.d0 + dd, d1: solid.d1 + dd };
}

/**
 * How far the boxes of a mover are shifted in the plan view at this opening, as [x, y] in SVG units:
 * x across, y down the page. The plan draws d up the page, so +d is -y.
 */
export function planShift(travel: Mover['travel'], f: number): [number, number] {
  return [f * (travel.x ?? 0) || 0, -f * (travel.d ?? 0) || 0];
}

/** The same for the rear view: [x, y] in SVG units, h up the page so +h is -y. The rear view does not draw d. */
export function rearShift(travel: Mover['travel'], f: number): [number, number] {
  return [f * (travel.x ?? 0) || 0, -f * (travel.h ?? 0) || 0];
}

/** Mistakes in how movers are declared and used, one line each. */
export function moverProblems(movers: Mover[], solids: Solid[], stepIds: Iterable<string> | Set<string>): string[] {
  const out: string[] = [];
  const steps = new Set(stepIds);
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const m of movers) {
    if (seen.has(m.id) && !dup.has(m.id)) {
      dup.add(m.id);
      out.push(`Two movers share the id "${m.id}".`);
    }
    seen.add(m.id);
  }
  for (const m of movers) {
    if (!steps.has(m.step)) out.push(`Mover "${m.id}" belongs to step "${m.step}", which is not in this build.`);
  }
  for (const s of solids) {
    if (s.mover !== undefined && !seen.has(s.mover)) out.push(`"${s.part}" slides with mover "${s.mover}", which no module declares.`);
  }
  const used = new Set(solids.map((s) => s.mover));
  for (const id of seen) {
    if (!used.has(id)) out.push(`Mover "${id}" has no solid that slides with it.`);
  }
  return out;
}

/** Overlap smaller than this (1/16") is a rounding touch, not a hit. */
const TOUCH = 1 / 16;
/** Boxes that are furniture: the same kinds `fixtureClear` (layout.ts) counts. */
const FURNITURE = new Set<Solid['kind']>(['future', 'ply', 'lumber', 'drawer', 'metal']);
/** Soft things that open or push aside: never in the way. Same list as `SOFT` in src/modules/media.ts. */
const SOFT = new Set(['curtain']);

/** Furniture in the finished build: not a wall layer, not the base module's reservations, not soft, not covered later. */
const isFurniture = (s: Solid): boolean =>
  s.until === undefined && FURNITURE.has(s.kind) && !s.layer && s.module !== 'base' && !SOFT.has(s.part);

/** How far two boxes overlap on x, h and d (a negative number is a gap). */
const overlaps = (a: Solid, b: Solid): [number, number, number] => [
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0),
  Math.min(a.h1, b.h1) - Math.max(a.h0, b.h0),
  Math.min(a.d1, b.d1) - Math.max(a.d0, b.d0),
];

/**
 * Checks on the moving parts at full opening, made once the whole build is known: the under-bed
 * composes before the galley and the bathroom, so its module can't see what its drawers would hit.
 * - `open-<id>` (one per mover): fails when any of its boxes, fully open, overlaps by more than
 *   1/16" furniture built in the finished build. Boxes of movers (checked closed), boxes the mover
 *   already overlaps closed (its carcass and slides) and soft parts don't count. The overlap quoted is
 *   the smallest of the three axes: how far the part would have to move to clear it.
 * - `aisle-<id>` (movers that open into the aisle: x travel, or d travel towards the cab): always
 *   `ok`, its value the clear width across the van beside the open part, from its side to the nearest
 *   other furniture or to the wall. There is no sourced minimum, so no pass or fail.
 * `halfAt` is the half width of the van at a height; without it the wall is not a limit.
 */
export function openChecks(movers: Mover[], solids: Solid[], steps: Iterable<string> | Set<string>, halfAt?: (h: number) => number): Check[] {
  const inBuild = new Set(steps);
  const project = { movers };
  const furniture = solids.filter(isFurniture);
  const out: Check[] = [];
  for (const m of movers) {
    if (!inBuild.has(m.step)) continue;
    const own = solids.filter((s) => s.mover === m.id);
    if (!own.length) continue;
    const closed = own.map((s) => placed(s, project, 0));
    const open = own.map((s) => placed(s, project, 1));

    // ---- nothing in the way when fully open ----
    const hits = new Map<string, number>();
    for (const s of furniture) {
      if (s.mover !== undefined) continue;
      if (closed.some((c) => overlaps(c, s).every((o) => o > TOUCH))) continue;
      for (const o of open) {
        const ov = overlaps(o, s);
        if (ov.every((v) => v > TOUCH)) hits.set(s.part, Math.max(hits.get(s.part) ?? 0, Math.min(...ov)));
      }
    }
    const names = [...hits].map(([part, by]) => `${part} by ${fmtIn(by)}`);
    out.push({
      id: `open-${m.id}`,
      label: `${m.label} opens clear`,
      value: names.length ? `hits ${[...hits.keys()].join(', ')}` : 'clear',
      status: names.length ? 'fail' : 'ok',
      detail: names.length
        ? `Opened all the way, the ${m.label.toLowerCase()} hits ${names.join(', ')}. Move the furniture, shorten the slides or make it a cupboard.`
        : `Opened all the way, nothing built in the finished van is in the way of the ${m.label.toLowerCase()}.`,
      group: 'fit',
    });

    // ---- the aisle left beside it ----
    const intoAisle = (m.travel.x ?? 0) !== 0 || (m.travel.d ?? 0) > 0;
    if (!intoAisle) continue;
    const lo = (f: (s: Solid) => number) => Math.min(...open.map(f));
    const hi = (f: (s: Solid) => number) => Math.max(...open.map(f));
    // across the van, which way the aisle lies from the part: its travel on x, else away from its own wall
    const side = (m.travel.x ?? 0) !== 0 ? Math.sign(m.travel.x ?? 0) : (lo((s) => s.x0) + hi((s) => s.x1)) / 2 < 0 ? 1 : -1;
    const edge = side > 0 ? hi((s) => s.x1) : lo((s) => s.x0);
    // what the open part takes beyond its closed place
    const strip: Solid = {
      part: m.id, kind: 'ply', step: m.step,
      x0: lo((s) => s.x0), x1: hi((s) => s.x1), h0: lo((s) => s.h0), h1: hi((s) => s.h1),
      d0: (m.travel.x ?? 0) !== 0 ? lo((s) => s.d0) : Math.max(...closed.map((s) => s.d1)),
      d1: hi((s) => s.d1),
    };
    let limit = side > 0 ? Infinity : -Infinity;
    let against = 'the wall';
    for (const s of furniture) {
      if (s.mover === m.id) continue;
      const [, oh, od] = overlaps(strip, s);
      if (oh <= TOUCH || od <= TOUCH) continue;
      if (side > 0 ? s.x1 <= edge : s.x0 >= edge) continue;
      const at = side > 0 ? Math.max(edge, s.x0) : Math.min(edge, s.x1);
      if (side > 0 ? at < limit : at > limit) {
        limit = at;
        against = `the ${s.part}`;
      }
    }
    if (halfAt) {
      const wall = Math.min(halfAt(Math.max(0, strip.h0)), halfAt(Math.max(0, strip.h1))) * side;
      if (side > 0 ? wall < limit : wall > limit) {
        limit = wall;
        against = 'the wall';
      }
    }
    if (!Number.isFinite(limit)) continue;
    const width = Math.max(0, side > 0 ? limit - edge : edge - limit);
    out.push({
      id: `aisle-${m.id}`,
      label: `Aisle beside the open ${m.label.toLowerCase()}`,
      value: fmtIn(width),
      status: 'ok',
      detail: `Opened all the way, ${fmtIn(width)} is clear across the van beside the ${m.label.toLowerCase()}, out to ${against}. There is no sourced minimum, so this is for you to judge.`,
      group: 'fit',
    });
  }
  return out;
}

/** Pixels a pointer may travel between press and release and still count as a tap. A drag that turns the model is longer. */
export const TAP_SLOP = 5;

/** A click whose pointer travelled `delta` pixels (R3F's `e.delta`) is a tap, not the end of a drag. */
export function isTap(delta: number): boolean {
  return delta <= TAP_SLOP;
}

/** The kind of a mover for analytics: the kitchen slab, or a drawer (drawers and the fridge tray). */
export function moverKind(m: Pick<Mover, 'id'>): 'slab' | 'drawer' {
  return m.id === 'slab' ? 'slab' : 'drawer';
}

/** The movers built by now: `built(step)` says whether a step is at or before the one on screen. */
export function builtMovers(movers: Mover[], built: (step: string) => boolean): Mover[] {
  return movers.filter((m) => built(m.step));
}

/**
 * Flip one mover between closed (0) and open (1). A mover that is unknown, or whose step is not built yet,
 * can't be toggled: `undefined`. `state` is what it is going to.
 */
export function toggleMover(
  fractions: Record<string, number>,
  movers: Mover[],
  id: string,
  built: (step: string) => boolean,
): { fractions: Record<string, number>; mover: Mover; state: 'open' | 'closed' } | undefined {
  const mover = movers.find((m) => m.id === id);
  if (!mover || !built(mover.step)) return undefined;
  const to = fraction(fractions, id) >= 0.5 ? 0 : 1;
  return { fractions: { ...fractions, [id]: to }, mover, state: to === 1 ? 'open' : 'closed' };
}

/** "Open all" (1) or "Close all" (0): every built mover goes there; the rest are left as they are. `changed` are the ones that moved. */
export function setAllMovers(
  fractions: Record<string, number>,
  movers: Mover[],
  built: (step: string) => boolean,
  to: 0 | 1,
): { fractions: Record<string, number>; changed: Mover[] } {
  const mine = builtMovers(movers, built);
  const next = { ...fractions };
  const changed: Mover[] = [];
  for (const m of mine) {
    if (fraction(fractions, m.id) !== to) changed.push(m);
    next[m.id] = to;
  }
  return { fractions: next, changed };
}

/** Where `cur` is after `delta` seconds of heading for `target`, if the whole 0..1 trip takes `seconds`. Never overshoots. */
export function easeToward(cur: number, target: number, delta: number, seconds: number): number {
  if (cur === target) return cur;
  const step = seconds > 0 ? Math.max(0, delta) / seconds : 1;
  return cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
}

/** Smoothstep: the trip from `easeToward` starts and ends gently. */
export const smooth = (p: number): number => p * p * (3 - 2 * p);
