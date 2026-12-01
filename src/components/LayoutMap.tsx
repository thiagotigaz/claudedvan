import { memo } from 'react';
import type { Project } from '../engine/compose';
import { describe } from '../engine/describe';
import { SLOTS, type Solid, type SolidKind } from '../engine/types';

// ---------- what goes where, from above ----------
// The same shape as `layout()` in src/engine/layout.ts. When that file is in this tree, import
// `Footprint` from it and make `layoutOf` return `layout(project)`.

export type FootprintKind = 'well' | 'door' | 'seat' | 'bed' | 'underbed' | 'storage' | 'bay' | 'galley' | 'bathroom' | 'other';
export type Side = 'driver' | 'passenger' | 'across';
export interface Footprint {
  id: string;
  kind: FootprintKind;
  label: string;
  note?: string;
  side: Side;
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  part?: string;
}

/** Floor layers, wall layers, marks and the steel itself are not furniture. */
const SKIP = new Set<SolidKind>(['mark', 'foam', 'vinyl', 'steel', 'deadener', 'plate', 'well', 'insul']);
const floorLevel = (s: Solid) => s.h0 < 40 && s.h1 > 0.1 && !s.layer && !SKIP.has(s.kind) && !s.part.startsWith('floor');
const sideOf = (x0: number, x1: number): Side => (x1 <= 1 ? 'driver' : x0 >= -1 ? 'passenger' : 'across');
const bbox = (list: Solid[]) => ({
  x0: Math.min(...list.map((s) => s.x0)),
  x1: Math.max(...list.map((s) => s.x1)),
  d0: Math.min(...list.map((s) => s.d0)),
  d1: Math.max(...list.map((s) => s.d1)),
});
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
  const { g, solids, modules, info } = project;
  const out: Footprint[] = [];
  const half = g.halfAt(0);
  // wall to wall at most: a mattress reaching into the flares still reads as the bed
  const add = (f: Omit<Footprint, 'side'> & { side?: Side }) => {
    const x0 = Math.max(-half, f.x0);
    const x1 = Math.min(half, f.x1);
    out.push({ ...f, x0, x1, side: f.side ?? sideOf(x0, x1) });
  };
  const { well } = g;
  for (const s of [-1, 1]) {
    const name = s < 0 ? 'driver' : 'passenger';
    add({ id: `well-${name}`, kind: 'well', label: 'Wheel well', part: 'wheel-tub', x0: s < 0 ? -half : well.x0, x1: s < 0 ? -well.x0 : half, d0: well.d0, d1: well.d1 });
  }
  // older shells have no sliding door opening
  const slider = (g.shell as { slider?: { d0: number; d1: number } }).slider;
  if (slider) add({ id: 'slider', kind: 'door', label: 'Sliding door', side: 'passenger', x0: half - 6, x1: half, d0: slider.d0, d1: slider.d1 });

  const floor = solids.filter(floorLevel);
  const bench = floor.filter((s) => s.part === 'bench');
  if (bench.length) add({ id: 'bench', kind: 'seat', label: info.bench?.name ?? '2nd-row bench', part: 'bench', ...bbox(bench) });

  // the van's own parts (the bay, a galley kept for later) and each module's boxes, by slot
  const bySlot = new Map<string, Solid[]>();
  const byPart = new Map<string, Solid[]>();
  for (const s of floor) {
    const mod = moduleOf(project, s.step);
    const slot = mod === 'base' ? (s.part === 'galley' ? 'galley' : undefined) : modules.find((m) => m.def.id === mod)?.slot;
    if (s.part === 'bay' || s.part === 'bench' || !slot || slot === 'floor' || slot === 'walls') {
      if (s.part === 'bay') byPart.set('bay', [...(byPart.get('bay') ?? []), s]);
      continue;
    }
    if (['bed', 'underbed', 'galley', 'bathroom'].includes(slot)) bySlot.set(slot, [...(bySlot.get(slot) ?? []), s]);
    else byPart.set(s.part, [...(byPart.get(s.part) ?? []), s]);
  }
  const noteOf = (slot: string) => modules.find((m) => m.slot === slot)?.def.name;
  const zone = (slot: 'bed' | 'underbed' | 'galley' | 'bathroom', label: string) => {
    const list = bySlot.get(slot);
    if (list?.length) add({ id: slot, kind: slot, label, note: noteOf(slot), ...bbox(list) });
  };
  zone('bed', 'Bed');
  zone('underbed', 'Under the bed');
  const bay = byPart.get('bay');
  if (bay) add({ id: 'bay', kind: 'bay', label: info.bay?.name ?? 'Electrical bay', note: info.bay?.note, part: 'bay', ...bbox(bay) });
  zone('galley', 'Galley');
  zone('bathroom', 'Bathroom');
  for (const [part, list] of byPart) {
    if (part === 'bay') continue;
    add({ id: part, kind: 'other', label: describe(project, part)?.title || info[part]?.name || part, note: info[part]?.note, part, ...bbox(list) });
  }
  return out;
}

/** The slot a footprint belongs to, for jumping to it: by kind, else by the module that builds its part. */
function slotFor(project: Project, f: Footprint): string | undefined {
  const byKind: Partial<Record<FootprintKind, string>> = { bed: 'bed', underbed: 'underbed', galley: 'galley', bathroom: 'bathroom', bay: 'electrical' };
  const k = byKind[f.kind];
  if (k && SLOTS.some((s) => s.id === k)) return k;
  const solid = f.part ? project.solids.find((s) => s.part === f.part) : undefined;
  const mod = solid && moduleOf(project, solid.step);
  return project.modules.find((m) => m.def.id === mod)?.slot;
}

/** Boxes that stand on the floor (drawers, a toilet, posts), drawn faintly inside the areas for a sense of what is there. */
function detailOf(project: Project): Rect[] {
  return project.solids.filter((s) => floorLevel(s) && s.h0 < 14 && s.kind !== 'future').map(({ x0, x1, d0, d1 }) => ({ x0, x1, d0, d1 }));
}

// ---------- drawing ----------

export interface Rect {
  x0: number;
  x1: number;
  d0: number;
  d1: number;
}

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
export function planMap(project: Project) {
  const { g } = project;
  const half = g.halfAt(0);
  const len = g.shell.length;
  const fps = layoutOf(project);
  const door = fps.find((f) => f.kind === 'door');
  // the door runs on into the cab; show the van as far as the last thing in it
  const dMax = Math.max(len, ...fps.filter((f) => f.kind !== 'door').map((f) => f.d1)) + 4;

  // drawn before the labels are placed, so no label lands on it
  const taken: Rect[] = [];
  const doorLabel = door && door.d0 < dMax ? (() => {
    const d = (door.d0 + Math.min(door.d1, dMax)) / 2;
    const r = { x0: half + 3, x1: half + 3 + textW(door.label, FS) + PAD, d0: d - FS * 0.8, d1: d + FS * 0.8 };
    taken.push(r);
    return { d, r, d0: door.d0, d1: Math.min(door.d1, dMax), text: door.label };
  })() : undefined;
  const labels = placeLabels(project, fps, half, dMax, taken);
  // cropped to the van and the labels beside it; room above for the side names, below for the doors and the scale bar
  const frame: Frame = {
    xL: Math.min(-half - 2, ...labels.map((l) => l.box.x0)) - 1,
    xR: Math.max(half + 2, ...labels.map((l) => l.box.x1), doorLabel?.r.x1 ?? 0) + 1,
    dTop: dMax + FS * 2.6,
    dBottom: -FS * 4.4,
  };
  return { half, len, fps, detail: detailOf(project), dMax, doorLabel, labels, frame, slots: new Map(fps.map((f) => [f.id, slotFor(project, f)])) };
}
export type MapPlan = ReturnType<typeof planMap>;

/** One frame that holds every plan, so maps shown side by side share a scale. */
export const unionFrame = (plans: MapPlan[]): Frame => ({
  xL: Math.min(...plans.map((p) => p.frame.xL)),
  xR: Math.max(...plans.map((p) => p.frame.xR)),
  dTop: Math.max(...plans.map((p) => p.frame.dTop)),
  dBottom: Math.min(...plans.map((p) => p.frame.dBottom)),
});

/**
 * The build from above, rear doors at the bottom and the driver side on the left, as if you
 * stood behind the van looking forward. Click an area to jump to its slot. Pass a `frame` to
 * draw several maps at one scale.
 */
export const LayoutMap = memo(function LayoutMap({ project, plan, frame, onPick, title }: { project: Project; plan?: MapPlan; frame?: Frame; onPick?: (slot: string) => void; title?: string }) {
  const { half, len, fps, detail, dMax, doorLabel, labels, slots, frame: own } = plan ?? planMap(project);
  const f = frame ?? own;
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
        {detail.map((r, i) => <rect key={i} {...R(r)} className="lm-detail" />)}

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
        <text x={-half} y={Y(dMax) - FS * 0.9} fontSize={FS * 0.85} className="tx lm-tx note">Driver</text>
        <text x={half} y={Y(dMax) - FS * 0.9} fontSize={FS * 0.85} textAnchor="end" className="tx lm-tx note">Passenger</text>
        <text x={0} y={Y(dMax) - FS * 0.9} fontSize={FS * 0.85} textAnchor="middle" className="tx lm-tx note">Front ↑</text>
        <text x={0} y={Y(0) + FS * 1.5} fontSize={FS * 0.85} textAnchor="middle" className="tx lm-tx note">Rear doors</text>

        {/* scale bar: two feet, a tick every foot */}
        <g>
          <line x1={-half} y1={Y(0) + FS * 4} x2={-half + bar} y2={Y(0) + FS * 4} className="ln lm-bar" />
          {[0, 12, 24].map((t) => <line key={t} x1={-half + t} y1={Y(0) + FS * 4 - 1.6} x2={-half + t} y2={Y(0) + FS * 4} className="ln lm-bar" />)}
          <text x={-half} y={Y(0) + FS * 4 - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">0</text>
          <text x={-half + 12} y={Y(0) + FS * 4 - 2.4} fontSize={FS * 0.8} textAnchor="middle" className="tx lm-tx note">1</text>
          <text x={-half + bar + 1.5} y={Y(0) + FS * 4 - 2.4} fontSize={FS * 0.8} className="tx lm-tx note">2 ft</text>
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
});
