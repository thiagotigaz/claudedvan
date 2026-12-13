/**
 * Moving parts: a box that slides with a mover is shifted by the open fraction × the mover's travel.
 * Pure, no React. Types only from compose, which imports `moverProblems` from here.
 */
import type { Project } from './compose';
import type { Mover, Solid } from './types';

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
