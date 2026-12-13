import { memo, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { setupOpenToggledParams, track, viewChangedParams } from '../analytics';
import type { Project } from '../engine/compose';
import { elevation, type ElevationArea } from '../engine/elevation';
import { layout, type Footprint, type FootprintKind } from '../engine/layout';
import { fraction, planShift, rearShift } from '../engine/movers';
import { SLOTS, type Mover, type Solid, type SolidKind } from '../engine/types';

// ---------- what goes where, from above ----------
// The footprints come from layout() in src/engine/layout.ts, shared with anything else that needs a plan view.
export type { Footprint, FootprintKind, Side } from '../engine/layout';

/** Floor layers, wall layers, marks and the steel itself are not furniture. */
const SKIP = new Set<SolidKind>(['mark', 'foam', 'vinyl', 'steel', 'deadener', 'plate', 'well', 'insul']);
const floorLevel = (s: Solid) => s.h0 < 40 && s.h1 > 0.1 && !s.layer && !SKIP.has(s.kind) && !s.part.startsWith('floor');
const moduleOf = (project: Project, step: string) => project.steps[project.stepIndex.get(step) ?? -1]?.module ?? 'base';

/**
 * Every area of the van seen from above, in drawing order (later ones sit on top): the boxes
 * near the floor (starting below 40"), projected on x (across) and d (forward from the rear
 * doors), outlined per slot for the bed, the space under it, the galley and the bathroom, and per
 * part for anything else a module stands on the floor.
 *
 * This is the map's only projection. Swap its body for `return layout(project)` once
 * src/engine/layout.ts is here.
 */
export function layoutOf(project: Project): Footprint[] {
  return layout(project);
}

/** The slot a footprint belongs to, for jumping to it: by kind, else by the module that builds its part. */
function slotFor(project: Project, f: Pick<Footprint, 'kind' | 'part'>): string | undefined {
  const byKind: Partial<Record<FootprintKind, string>> = { bed: 'bed', underbed: 'underbed', galley: 'galley', bathroom: 'bathroom', bay: 'electrical' };
  const k = byKind[f.kind];
  if (k && SLOTS.some((s) => s.id === k)) return k;
  const solid = f.part ? project.solids.find((s) => s.part === f.part) : undefined;
  const mod = solid && moduleOf(project, solid.step);
  return project.modules.find((m) => m.def.id === mod)?.slot;
}

/** Boxes that stand on the floor (drawers, a toilet, posts), drawn faintly inside the areas for a sense of what is there. */
function detailOf(project: Project): Rect[] {
  return project.solids.filter((s) => floorLevel(s) && s.h0 < 14 && s.kind !== 'future').map(({ x0, x1, d0, d1, mover }) => ({ x0, x1, d0, d1, mover }));
}

// ---------- drawing ----------

export interface Rect {
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  /** the moving part it slides with: drawn in that mover's group */
  mover?: string;
}

const travelOf = (project: Pick<Project, 'movers'>, id: string): Mover['travel'] => project.movers.find((m) => m.id === id)?.travel ?? {};

/** The boxes that stay put, and the boxes of each mover together (in order of first appearance). */
function byMover<T extends { mover?: string }>(items: T[]): { loose: T[]; groups: [string, T[]][] } {
  const loose: T[] = [];
  const groups = new Map<string, T[]>();
  for (const it of items) {
    if (it.mover === undefined) loose.push(it);
    else groups.set(it.mover, [...(groups.get(it.mover) ?? []), it]);
  }
  return { loose, groups: [...groups] };
}

/** The group's CSS transform: x and y in the SVG's own units (inches). */
const shiftStyle = ([x, y]: [number, number]): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` });

/** Label text height, inches. The map scales to its box, so text stays in step with the drawing. */
const FS = 5;
const SUB = 3.6;
const PAD = 1.2;
const LINE = FS * 1.15;
/** Footprints smaller than this (square inches), like a drain fitting, are drawn but not labelled. */
const TINY = 12;
/** Longest line of a label beside the van, characters. */
const SIDE_CHARS = 16;
const textW = (s: string, fs: number) => s.length * fs * 0.56;

/** Break a label into lines of at most `max` characters, at spaces. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

interface Label {
  id: string;
  slot?: string;
  lines: string[];
  sub?: string;
  /** anchor x, and the first baseline in d */
  x: number;
  d: number;
  anchor: 'middle' | 'end' | 'start';
  box: Rect;
  leader?: [number, number, number, number];
}

const hit = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.d0 < b.d1 && b.d0 < a.d1;
const fmt = (v: number) => `${Math.round(v)}"`;

/**
 * Put each label inside its own area when it fits, else beside the van on the area's side with
 * a leader, sliding along until it touches no other label. Small areas go first: they have the
 * fewest spots.
 */
function placeLabels(project: Project, fps: Footprint[], half: number, dMax: number, taken: Rect[]): Label[] {
  const out: Label[] = [];
  const free = (r: Rect) => !taken.some((t) => hit(t, r));
  const area = (b: Rect) => (b.x1 - b.x0) * (b.d1 - b.d0);
  const todo = fps.filter((f) => f.kind !== 'well' && f.kind !== 'door' && area(f) >= TINY).sort((a, b) => area(a) - area(b));
  for (const f of todo) {
    const bw = f.x1 - f.x0;
    const bd = Math.min(f.d1, dMax) - f.d0;
    const cx = (f.x0 + f.x1) / 2;
    const slot = slotFor(project, f);
    const sub = `${fmt(bw)} × ${fmt(f.d1 - f.d0)}`;
    let placed: Label | undefined;

    // inside: name and size, then the name alone; centered, then near the front or rear edge
    const lines = wrap(f.label, Math.max(4, Math.floor((bw - 2 * PAD) / (FS * 0.56))));
    // the bed area is the floor it covers, wall to wall; its own length (into the flares) is in the checks
    for (const withSub of f.kind === 'bed' ? [false] : [true, false]) {
      const w = Math.max(...lines.map((l) => textW(l, FS)), withSub ? textW(sub, SUB) : 0) + 2 * PAD;
      const h = lines.length * LINE + (withSub ? SUB * 1.3 : 0) + 2 * PAD;
      if (w > bw || h > bd || lines.length > 2) continue;
      const top = f.d0 + bd;
      for (const cy of [f.d0 + bd / 2, top - h / 2, f.d0 + h / 2]) {
        const r = { x0: cx - w / 2, x1: cx + w / 2, d0: cy - h / 2, d1: cy + h / 2 };
        if (!free(r)) continue;
        placed = { id: f.id, slot, lines, sub: withSub ? sub : undefined, x: cx, d: r.d1 - PAD - FS * 0.9, anchor: 'middle', box: r };
        break;
      }
      if (placed) break;
    }

    // beside the van, on the footprint's own side first
    if (!placed) {
      const sl = wrap(f.label, SIDE_CHARS);
      const w = Math.max(...sl.map((l) => textW(l, FS)));
      const h = sl.length * LINE + PAD;
      const cy = Math.min(Math.max(f.d0 + bd / 2, h), dMax - h);
      const first = f.side === 'driver' ? -1 : f.side === 'passenger' ? 1 : cx < 0 ? -1 : 1;
      for (const side of [first, -first]) {
        const tx = side * (half + 3);
        for (let i = 0; i < 60 && !placed; i++) {
          const y = cy + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * LINE * 0.5;
          if (y - h / 2 < 0 || y + h / 2 > dMax) continue;
          const r = side < 0 ? { x0: tx - w - PAD / 2, x1: tx + PAD / 2, d0: y - h / 2, d1: y + h / 2 } : { x0: tx - PAD / 2, x1: tx + w + PAD / 2, d0: y - h / 2, d1: y + h / 2 };
          if (!free(r)) continue;
          const ex = side < 0 ? f.x0 + Math.min(2.5, bw / 2) : f.x1 - Math.min(2.5, bw / 2);
          const ey = Math.min(Math.max(y, f.d0 + Math.min(2, bd / 2)), f.d0 + bd - Math.min(2, bd / 2));
          placed = { id: f.id, slot, lines: sl, x: tx, d: r.d1 - PAD / 2 - FS * 0.9, anchor: side < 0 ? 'end' : 'start', box: r, leader: [tx - (side * PAD) / 2, y, ex, ey] };
        }
        if (placed) break;
      }
    }
    if (placed) {
      taken.push(placed.box);
      out.push(placed);
    }
  }
  return out;
}

/** The part of the drawing a map shows, in inches: x across, d forward from the rear doors. */
export interface Frame {
  xL: number;
  xR: number;
  dTop: number;
  dBottom: number;
}

/** Everything a map draws, worked out once: areas, where their labels go, and the frame around them. */
export function planMap(project: Project, withOpen = false) {
  const { g } = project;
  const half = g.halfAt(0);
  const len = g.shell.length;
  const fps = layoutOf(project);
  const door = fps.find((f) => f.kind === 'door');
  // the door runs on into the cab; show the van as far as the last thing in it
  const dMax = Math.max(len, ...fps.filter((f) => f.kind !== 'door').map((f) => f.d1)) + 4;
  const detail = detailOf(project);

  // where the boxes of moving parts stand fully open (as drawn, cropped at dMax): with a Closed / Open
  // switch the frame holds them, and no label is put there, so nothing needs to move when it is toggled
  const open: Rect[] = [];
  if (withOpen) {
    for (const r of detail) {
      if (r.mover === undefined) continue;
      const [sx, sy] = planShift(travelOf(project, r.mover), 1);
      if (!sx && !sy) continue;
      open.push({ x0: r.x0 + sx, x1: r.x1 + sx, d0: r.d0 - sy, d1: Math.min(r.d1, dMax) - sy });
    }
  }
  // inches the open boxes reach past the rear doors, and past the front end of the drawing
  const below = Math.max(0, ...open.map((r) => -r.d0));
  const above = Math.max(0, ...open.map((r) => r.d1 - dMax));

  // drawn before the labels are placed, so no label lands on it
  const taken: Rect[] = [...open];
  const doorLabel = door && door.d0 < dMax ? (() => {
    const d = (door.d0 + Math.min(door.d1, dMax)) / 2;
    const r = { x0: half + 3, x1: half + 3 + textW(door.label, FS) + PAD, d0: d - FS * 0.8, d1: d + FS * 0.8 };
    taken.push(r);
    return { d, r, d0: door.d0, d1: Math.min(door.d1, dMax), text: door.label };
  })() : undefined;
  const labels = placeLabels(project, fps, half, dMax, taken);
  // cropped to the van and the labels beside it; room above for the side names, below for the doors and the scale bar
  const frame: Frame = {
    xL: Math.min(-half - 2, ...labels.map((l) => l.box.x0), ...open.map((r) => r.x0)) - 1,
    xR: Math.max(half + 2, ...labels.map((l) => l.box.x1), doorLabel?.r.x1 ?? 0, ...open.map((r) => r.x1)) + 1,
    dTop: dMax + above + FS * 2.6,
    dBottom: -below - FS * 4.4,
  };
  return { half, len, fps, detail, dMax, doorLabel, labels, frame, below, above, slots: new Map(fps.map((f) => [f.id, slotFor(project, f)])) };
}
export type MapPlan = ReturnType<typeof planMap>;

/** One frame that holds every plan, so maps shown side by side share a scale. */
export const unionFrame = (plans: MapPlan[]): Frame => ({
  xL: Math.min(...plans.map((p) => p.frame.xL)),
  xR: Math.max(...plans.map((p) => p.frame.xR)),
  dTop: Math.max(...plans.map((p) => p.frame.dTop)),
  dBottom: Math.min(...plans.map((p) => p.frame.dBottom)),
});

interface MapProps {
  project: Project;
  plan?: MapPlan;
  frame?: Frame;
  onPick?: (slot: string) => void;
  title?: string;
  /** How far open the moving parts are drawn, 0 (closed, the default) to 1. Only their groups move. */
  open?: number;
}

/** The build from above, rear doors at the bottom and the driver side on the left. */
export function AboveMap({ project, plan, frame, onPick, title, open = 0 }: MapProps) {
  const { half, len, fps, detail, dMax, doorLabel, labels, slots, frame: own, below, above } = plan ?? planMap(project);
  const f = frame ?? own;
  const dEnd = dMax + above; // the front end of the drawing: names above it
  const dRear = -below; // the rear end: the doors' name and the scale bar below it
  const { loose, groups } = byMover(detail);
  const Y = (d: number) => f.dTop - d; // drawing d runs up the page; SVG y runs down
  const R = (r: Rect) => ({ x: r.x0, y: Y(Math.min(r.d1, dMax)), width: r.x1 - r.x0, height: Math.max(0, Math.min(r.d1, dMax) - r.d0) });
  const bar = 24; // scale bar, inches
  const passengerWall = doorLabel ? [[0, doorLabel.d0], [doorLabel.d1, dMax]] : [[0, dMax]];
  const pick = (slot?: string) => (slot && onPick ? () => onPick(slot) : undefined);

  return (
    <figure className="lm">
      <svg className="lm-svg" viewBox={`${f.xL} 0 ${f.xR - f.xL} ${f.dTop - f.dBottom}`} role="img" aria-label={title ?? 'Floor plan of the build'}>
        <rect x={-half} y={Y(Math.min(len, dMax))} width={2 * half} height={Math.min(len, dMax)} className="lm-floor" />

        {/* areas, in the order given: later ones sit on top */}
        {fps.filter((x) => x.kind !== 'door').map((x) => (
          <rect key={x.id} {...R(x)} className={`lz lz-${x.kind}${slots.get(x.id) && onPick ? ' pick' : ''}`} onClick={pick(slots.get(x.id))}>
            <title>{x.note ? `${x.label}: ${x.note}` : x.label}</title>
          </rect>
        ))}
        {loose.map((r, i) => <rect key={i} {...R(r)} className="lm-detail" />)}
        {/* a moving part's boxes, drawn closed and moved as one group (+d is up the page) */}
        {groups.map(([id, rs]) => (
          <g key={id} data-mover={id} className="lm-mover" style={shiftStyle(planShift(travelOf(project, id), fraction(open, id)))}>
            {rs.map((r, i) => <rect key={i} {...R(r)} className="lm-detail" />)}
          </g>
        ))}

        {/* walls: the driver side, then the passenger side with the sliding door left open */}
        <line x1={-half} y1={Y(0)} x2={-half} y2={Y(Math.min(len, dMax))} className="ln shell" />
        {passengerWall.map(([a, b], i) => Math.min(b, len) > a && (
          <line key={i} x1={half} y1={Y(a)} x2={half} y2={Y(Math.min(b, len))} className="ln shell" />
        ))}
        {dMax > len && <>
          <line x1={-half} y1={Y(len)} x2={-half} y2={Y(dMax)} className="ln lm-beyond" />
          {(!doorLabel || doorLabel.d1 < dMax) && <line x1={half} y1={Y(Math.max(len, doorLabel?.d1 ?? len))} x2={half} y2={Y(dMax)} className="ln lm-beyond" />}
          <line x1={-half} y1={Y(len)} x2={half} y2={Y(len)} className="ln lm-beyond" />
        </>}
        <line x1={-half} y1={Y(0)} x2={half} y2={Y(0)} className="ln door" />
        {doorLabel && <>
          <line x1={half + 1} y1={Y(doorLabel.d0)} x2={half + 1} y2={Y(doorLabel.d1)} className="ln lm-slider" />
          <text x={half + 3} y={Y(doorLabel.d) + FS * 0.35} fontSize={FS} className="tx lm-tx lm-slidertx">{doorLabel.text}</text>
        </>}

        {labels.map((l) => (
          <g key={l.id} className={`lm-label${l.slot && onPick ? ' pick' : ''}`} onClick={pick(l.slot)}>
            {l.leader && <>
              <line x1={l.leader[0]} y1={Y(l.leader[1])} x2={l.leader[2]} y2={Y(l.leader[3])} className="ln leader" />
              <circle cx={l.leader[2]} cy={Y(l.leader[3])} r={0.9} className="leader-dot" />
            </>}
            <rect {...R(l.box)} rx={1.2} className="lm-plate" />
            <text x={l.x} y={Y(l.d)} fontSize={FS} textAnchor={l.anchor} className="tx lm-tx lm-name">
              {l.lines.map((ln, i) => <tspan key={i} x={l.x} dy={i ? LINE : 0}>{ln}</tspan>)}
            </text>
            {l.sub && <text x={l.x} y={Y(l.d) + (l.lines.length - 1) * LINE + SUB * 1.3} fontSize={SUB} textAnchor="middle" className="tx lm-tx lm-sub">{l.sub}</text>}
          </g>
        ))}

        {/* orientation */}
        <text x={-half} y={Y(dEnd) - FS * 0.9} fontSize={FS * 0.85} className="tx lm-tx note">Driver</text>
        <text x={half} y={Y(dEnd) - FS * 0.9} fontSize={FS * 0.85} textAnchor="end" className="tx lm-tx note">Passenger</text>
        <text x={0} y={Y(dEnd) - FS * 0.9} fontSize={FS * 0.85} textAnchor="middle" className="tx lm-tx note">Front ↑</text>
        <text x={0} y={Y(dRear) + FS * 1.5} fontSize={FS * 0.85} textAnchor="middle" className="tx lm-tx note">Rear doors</text>

        {/* scale bar: two feet, a tick every foot */}
        <g>
          <line x1={-half} y1={Y(dRear) + FS * 4} x2={-half + bar} y2={Y(dRear) + FS * 4} className="ln lm-bar" />
          {[0, 12, 24].map((t) => <line key={t} x1={-half + t} y1={Y(dRear) + FS * 4 - 1.6} x2={-half + t} y2={Y(dRear) + FS * 4} className="ln lm-bar" />)}
          <text x={-half} y={Y(dRear) + FS * 4 - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">0</text>
          <text x={-half + 12} y={Y(dRear) + FS * 4 - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">1</text>
          <text x={-half + bar + 1.5} y={Y(dRear) + FS * 4 - 2.4} fontSize={FS * 0.8} className="tx lm-tx note">2 ft</text>
        </g>
      </svg>
      <figcaption className="lm-legend">
        <span><i className="sw lm-sw lz-bed" /> bed</span>
        <span><i className="sw lm-sw lz-underbed" /> under the bed</span>
        <span><i className="sw lm-sw lz-galley" /> galley, bathroom, other</span>
        <span><i className="sw lm-sw lz-well" /> wheel well</span>
        <span><i className="sw lm-sw lz-seat" /> seat that stays</span>
        {doorLabel && <span><i className="sw lm-sw-slider" /> sliding door</span>}
      </figcaption>
    </figure>
  );
}

// ---------- the build from the rear doors ----------

interface HRect {
  x0: number;
  x1: number;
  h0: number;
  h1: number;
}

interface RearLabel {
  id: string;
  slot?: string;
  lines: string[];
  sub?: string;
  /** anchor x, and the height of the first baseline's line top */
  x: number;
  anchor: 'middle' | 'end' | 'start';
  box: HRect;
  leader?: [number, number, number, number];
}

const hhit = (a: HRect, b: HRect) => a.x0 < b.x1 && b.x0 < a.x1 && a.h0 < b.h1 && b.h0 < a.h1;
const within = (r: HRect, a: HRect) => r.x0 >= a.x0 && r.x1 <= a.x1 && r.h0 >= a.h0 && r.h1 <= a.h1;
/** A label may sit inside an outline or clear of it, but not across its edge. */
const crosses = (r: HRect, a: HRect) => hhit(r, a) && !within(r, a) && !within(a, r);

/**
 * Put each label inside its own area when it fits without crossing another area's outline or
 * label, else beside the van on the area's side with a leader. Small areas go first.
 */
function placeRear(project: Project, areas: ElevationArea[], tubs: HRect[], half: number, top: number, reserved: HRect[] = []): RearLabel[] {
  const out: RearLabel[] = [];
  const taken: HRect[] = [...reserved];
  const area = (a: HRect) => (a.x1 - a.x0) * (a.h1 - a.h0);
  const free = (r: HRect) => !taken.some((t) => hhit(t, r));
  const clear = (r: HRect, self: string) => areas.every((a) => a.id === self || !crosses(r, a)) && !tubs.some((t) => crosses(r, t));
  const todo = areas.filter((a) => area(a) >= TINY).sort((a, b) => area(a) - area(b));
  for (const a of todo) {
    const bw = a.x1 - a.x0;
    const bh = a.h1 - a.h0;
    const cx = (a.x0 + a.x1) / 2;
    const slot = slotFor(project, a);
    const sub = `${fmt(bw)} × ${fmt(bh)}`;
    let placed: RearLabel | undefined;

    const lines = wrap(a.label, Math.max(4, Math.floor((bw - 2 * PAD) / (FS * 0.56))));
    for (const withSub of a.kind === 'bed' ? [false] : [true, false]) {
      const w = Math.max(...lines.map((l) => textW(l, FS)), withSub ? textW(sub, SUB) : 0) + 2 * PAD;
      const h = lines.length * LINE + (withSub ? SUB * 1.3 : 0) + 2 * PAD;
      if (w > bw || h > bh || lines.length > 2) continue;
      for (const cy of [a.h0 + bh / 2, a.h1 - h / 2, a.h0 + h / 2]) {
        const r = { x0: cx - w / 2, x1: cx + w / 2, h0: cy - h / 2, h1: cy + h / 2 };
        if (!free(r) || !clear(r, a.id)) continue;
        placed = { id: a.id, slot, lines, sub: withSub ? sub : undefined, x: cx, anchor: 'middle', box: r };
        break;
      }
      if (placed) break;
    }

    if (!placed) {
      const sl = wrap(a.label, SIDE_CHARS);
      const w = Math.max(...sl.map((l) => textW(l, FS)));
      const h = sl.length * LINE + PAD;
      const cy = Math.min(Math.max(a.h0 + bh / 2, h), top - h);
      const first = cx < 0 ? -1 : 1;
      for (const side of [first, -first]) {
        const tx = side * (half + 3);
        for (let i = 0; i < 60 && !placed; i++) {
          const y = cy + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * LINE * 0.5;
          if (y - h / 2 < 0 || y + h / 2 > top) continue;
          const r = side < 0 ? { x0: tx - w - PAD / 2, x1: tx + PAD / 2, h0: y - h / 2, h1: y + h / 2 } : { x0: tx - PAD / 2, x1: tx + w + PAD / 2, h0: y - h / 2, h1: y + h / 2 };
          if (!free(r)) continue;
          const ex = side < 0 ? a.x0 + Math.min(2.5, bw / 2) : a.x1 - Math.min(2.5, bw / 2);
          const ey = Math.min(Math.max(y, a.h0 + Math.min(2, bh / 2)), a.h1 - Math.min(2, bh / 2));
          placed = { id: a.id, slot, lines: sl, x: tx, anchor: side < 0 ? 'end' : 'start', box: r, leader: [tx - (side * PAD) / 2, y, ex, ey] };
        }
        if (placed) break;
      }
    }
    if (placed) {
      taken.push(placed.box);
      out.push(placed);
    }
  }
  return out;
}

/**
 * Everything the rear view draws, worked out once: the shell and areas (closed), where the labels
 * go, and the frame. Boxes of moving parts at full opening are kept clear of labels and inside the
 * frame, so opening or closing changes nothing but the groups' transforms.
 */
export function planRear(project: Project) {
  const { shell, areas } = elevation(project, 'rear', 0);
  const top = Math.max(...shell.outline.map(([, h]) => h));
  const half = Math.max(...shell.outline.map(([x]) => Math.abs(x)));
  const open: HRect[] = [];
  for (const a of areas) {
    for (const b of a.boxes) {
      if (b.mover === undefined) continue;
      const [sx, sy] = rearShift(travelOf(project, b.mover), 1);
      if (!sx && !sy) continue;
      open.push({ x0: b.x0 + sx, x1: b.x1 + sx, h0: b.h0 - sy, h1: b.h1 - sy });
    }
  }
  const labels = placeRear(project, areas, shell.tubs, half, top, open);
  const xL = Math.min(-half - 2, ...labels.map((l) => l.box.x0), ...open.map((r) => r.x0)) - 1;
  const xR = Math.max(half + 2, ...labels.map((l) => l.box.x1), ...open.map((r) => r.x1)) + 1;
  const yTop = Math.min(0, top - Math.max(...open.map((r) => r.h1))) - FS * 2.6;
  const yBottom = top + Math.max(0, ...open.map((r) => -r.h0)) + FS * 4.4;
  return { shell, areas, labels, top, half, xL, xR, yTop, yBottom };
}
export type RearPlan = ReturnType<typeof planRear>;

/**
 * The build seen from the open rear doors, driver side on the left: the doorway outline, the
 * floor and the wheel tubs, each area outlined with its boxes drawn faintly inside. Click an
 * area to jump to its slot. No hooks, so it can be called directly.
 */
export function RearElevation({ project, onPick, title, plan, open = 0 }: { project: Project; onPick?: (slot: string) => void; title?: string; plan?: RearPlan; open?: number }) {
  const { shell, areas, labels, top, half, xL, xR, yTop, yBottom } = plan ?? planRear(project);
  const Y = (h: number) => top - h; // h runs up the page; SVG y runs down
  const boxes = byMover(areas.flatMap((a) => a.boxes.map((b, i) => ({ key: `${a.id}-${i}`, mover: b.mover, box: b }))));
  const R = (r: HRect) => ({ x: r.x0, y: Y(r.h1), width: r.x1 - r.x0, height: Math.max(0, r.h1 - r.h0) });
  const pick = (slot?: string) => (slot && onPick ? () => onPick(slot) : undefined);
  const bar = 24;
  const by = Y(0) + FS * 4;

  return (
    <svg className="lm-svg lm-rear" viewBox={`${xL} ${yTop} ${xR - xL} ${yBottom - yTop}`} role="img" aria-label={title ?? 'Rear view of the build, from the open rear doors'}>
      <polygon points={shell.outline.map(([x, h]) => `${x},${Y(h)}`).join(' ')} className="ln lm-rear-shell" />
      {shell.tubs.map((t, i) => <rect key={i} {...R(t)} className="lm-rear-tub" />)}

      {/* areas, in the order given: later ones sit on top */}
      {areas.map((a) => {
        const slot = slotFor(project, a);
        return (
          <rect key={a.id} data-area={a.id} {...R(a)} className={`lz lz-${a.kind}${slot && onPick ? ' pick' : ''}`} onClick={pick(slot)}>
            <title>{a.label}</title>
          </rect>
        );
      })}
      {boxes.loose.map(({ key, box }) => <rect key={key} {...R(box)} className={`lm-detail${box.outline ? ' lm-detail-outline' : ''}`} />)}
      {/* a moving part's boxes, drawn closed and moved as one group (+h is up the page) */}
      {boxes.groups.map(([id, bs]) => (
        <g key={id} data-mover={id} className="lm-mover" style={shiftStyle(rearShift(travelOf(project, id), fraction(open, id)))}>
          {bs.map(({ key, box }) => <rect key={key} {...R(box)} className={`lm-detail${box.outline ? ' lm-detail-outline' : ''}`} />)}
        </g>
      ))}

      <line x1={shell.floor.x0} y1={Y(0)} x2={shell.floor.x1} y2={Y(0)} className="ln lm-rear-floor" />

      {labels.map((l) => (
        <g key={l.id} className={`lm-label${l.slot && onPick ? ' pick' : ''}`} onClick={pick(l.slot)}>
          {l.leader && <>
            <line x1={l.leader[0]} y1={Y(l.leader[1])} x2={l.leader[2]} y2={Y(l.leader[3])} className="ln leader" />
            <circle cx={l.leader[2]} cy={Y(l.leader[3])} r={0.9} className="leader-dot" />
          </>}
          <rect {...R(l.box)} rx={1.2} className="lm-plate" />
          <text x={l.x} y={Y(l.box.h1) + PAD + FS * 0.9} fontSize={FS} textAnchor={l.anchor} className="tx lm-tx lm-name">
            {l.lines.map((ln, i) => <tspan key={i} x={l.x} dy={i ? LINE : 0}>{ln}</tspan>)}
          </text>
          {l.sub && <text x={l.x} y={Y(l.box.h1) + PAD + FS * 0.9 + (l.lines.length - 1) * LINE + SUB * 1.3} fontSize={SUB} textAnchor="middle" className="tx lm-tx lm-sub">{l.sub}</text>}
        </g>
      ))}

      {/* orientation */}
      <text x={-half} y={yTop + FS * 1.7} fontSize={FS * 0.85} className="tx lm-tx note">Driver</text>
      <text x={half} y={yTop + FS * 1.7} fontSize={FS * 0.85} textAnchor="end" className="tx lm-tx note">Passenger</text>

      {/* scale bar: two feet, a tick every foot */}
      <g>
        <line x1={-half} y1={by} x2={-half + bar} y2={by} className="ln lm-bar" />
        {[0, 12, 24].map((t) => <line key={t} x1={-half + t} y1={by - 1.6} x2={-half + t} y2={by} className="ln lm-bar" />)}
        <text x={-half} y={by - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">0</text>
        <text x={-half + 12} y={by - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">1</text>
        <text x={-half + bar + 1.5} y={by - 2.4} fontSize={FS * 0.8} className="tx lm-tx note">2 ft</text>
      </g>
    </svg>
  );
}

function RearMap({ project, onPick, title, plan, open }: Pick<MapProps, 'project' | 'onPick' | 'title' | 'open'> & { plan?: RearPlan }) {
  return (
    <figure className="lm">
      <RearElevation project={project} onPick={onPick} title={title} plan={plan} open={open} />
      <figcaption className="lm-legend">
        <span><i className="sw lm-sw lz-bed" /> bed</span>
        <span><i className="sw lm-sw lz-underbed" /> under the bed</span>
        <span><i className="sw lm-sw lz-galley" /> galley, bathroom, other</span>
        <span><i className="sw lm-sw lz-well" /> wheel well</span>
        <span>Driver side on the left</span>
      </figcaption>
    </figure>
  );
}

export type MapView = 'above' | 'rear';

/**
 * The build from above (rear doors at the bottom, driver side on the left) or, with `tabs`, from
 * the open rear doors too. Click an area to jump to its slot. Pass a `frame` to draw several
 * Above maps at one scale. `caption` is drawn under the map and follows the tab.
 */
export const LayoutMap = memo(function LayoutMap({ tabs, caption, ...props }: MapProps & { tabs?: boolean; caption?: (view: MapView) => ReactNode }) {
  const [view, setView] = useState<MapView>('above');
  // component state only: not saved, not in the address
  const [open, setOpen] = useState(false);
  const { project, plan } = props;
  // worked out when the build or the view changes, never when the switch is toggled
  const abovePlan = useMemo(() => (tabs ? plan ?? planMap(project, true) : undefined), [tabs, plan, project]);
  const rearPlan = useMemo(() => (tabs && view === 'rear' ? planRear(project) : undefined), [tabs, view, project]);
  if (!tabs) return <AboveMap {...props} />;
  const choose = (v: MapView) => {
    if (v === view) return;
    setView(v);
    track('setup_view_changed', viewChangedParams(v));
  };
  const openTo = (next: boolean) => {
    if (next === open) return;
    setOpen(next);
    track('setup_open_toggled', setupOpenToggledParams(next ? 'open' : 'closed'));
  };
  const switchBtn = (next: boolean, label: string) => (
    <button key={label} type="button" aria-pressed={open === next} className={open === next ? 'on' : undefined} onClick={() => openTo(next)}>{label}</button>
  );
  const tabBtn = (v: MapView, label: string, id?: string) => (
    <button key={v} type="button" role="tab" id={id} aria-selected={view === v} className={view === v ? 'on' : undefined} onClick={() => choose(v)}>{label}</button>
  );
  return (
    <>
      <div className="lm-controls">
        <div role="tablist" aria-label="Map view" className="lm-tabs">
          {tabBtn('above', 'Above')}
          {tabBtn('rear', 'Rear doors', 'lm-tab-rear')}
        </div>
        {project.movers.length > 0 && (
          <div role="group" aria-label="Drawers and slab" className="lm-switch">
            {switchBtn(false, 'Closed')}
            {switchBtn(true, 'Open')}
          </div>
        )}
      </div>
      {view === 'above'
        ? <AboveMap {...props} plan={abovePlan} open={open ? 1 : 0} />
        : <RearMap project={project} onPick={props.onPick} title={props.title} plan={rearPlan} open={open ? 1 : 0} />}
      {caption?.(view)}
    </>
  );
});
