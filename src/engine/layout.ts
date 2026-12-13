/**
 * What goes where, seen from above at floor level: one rectangle per area of the van.
 *
 * `layout(project)` is a pure function for top-down maps. Coordinates are the project's: x across
 * the van (driver side negative), d forward from the inside face of the rear doors, both in inches.
 * Rectangles come in drawing order, back to front: draw them in that order and later ones sit on
 * top (the bay and the storage pocket sit inside the bed zone, the galley and bathroom over open
 * floor). The sliding door strip runs past the bench, into the cab: clip it to what you show.
 */
import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Project } from './compose';
import type { Check, Fixture, Solid } from './types';

export type FootprintKind = 'well' | 'door' | 'seat' | 'bed' | 'underbed' | 'storage' | 'bay' | 'galley' | 'bathroom' | 'other';
export type Side = 'driver' | 'passenger' | 'across';

export interface Footprint {
  /** stable id: the kind, plus the side when there is one per side ('well-driver') */
  id: string;
  kind: FootprintKind;
  label: string;
  note?: string;
  /** which side of the center line it sits on; 'across' when it spans both */
  side: Side;
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  /** a part id to show in 3D or look up in `project.info`, when there is one */
  part?: string;
}

export const sideOf = (x0: number, x1: number): Side => (x1 <= 1 ? 'driver' : x0 >= -1 ? 'passenger' : 'across');

/** Furniture and reserved space at floor level: what blocks the floor, not the shell, marks or wall layers. */
const FLOOR_KINDS = new Set<Solid['kind']>(['future', 'ply', 'lumber', 'drawer', 'metal', 'mattress']);
const furnitureKind = (s: Solid) => FLOOR_KINDS.has(s.kind) && !s.layer;
/** A module's furniture at any height (the elevation): `FLOOR_KINDS`, no wall layer, not the base module's reservations. */
export const isFurniture = (s: Solid) => furnitureKind(s) && s.module !== 'base';
const onFloor = (s: Solid) => furnitureKind(s) && s.h0 > -0.5 && s.h0 < 30;

export function bbox(list: Solid[]) {
  return {
    x0: Math.min(...list.map((s) => s.x0)),
    x1: Math.max(...list.map((s) => s.x1)),
    d0: Math.min(...list.map((s) => s.d0)),
    d1: Math.max(...list.map((s) => s.d1)),
  };
}

/** A footprint with the solids that make the area, at any height: what `elevation()` projects. */
export type AreaGroup = Footprint & { solids: Solid[] };

/** Every area of the van with its solids, in drawing order. `layout()` is this without the solids. */
export function areaGroups(project: Project): AreaGroup[] {
  const { g, p, solids, modules, info } = project;
  const out: AreaGroup[] = [];
  const add = (f: Omit<Footprint, 'side'> & { side?: Side }, own: Solid[] = []) => out.push({ ...f, side: f.side ?? sideOf(f.x0, f.x1), solids: own });
  const mod = (slot: string) => modules.find((m) => m.slot === slot);
  const furnitureOf = (m: { def: { id: string } } | undefined) => solids.filter((s) => s.module === m?.def.id && isFurniture(s));
  const half = p.widthLow / 2;
  const { well, shell } = g;

  for (const s of [-1, 1]) {
    const name = s < 0 ? 'driver' : 'passenger';
    add({ id: `well-${name}`, kind: 'well', label: 'Wheel well', part: 'wheel-tub', x0: s < 0 ? -half : well.x0, x1: s < 0 ? -well.x0 : half, d0: well.d0, d1: well.d1 });
  }
  add({ id: 'slider', kind: 'door', label: 'Sliding door', note: 'Keep clear: nothing stands in the opening.', side: 'passenger', x0: half - 6, x1: half, d0: shell.slider.d0, d1: shell.slider.d1 });
  const bench = solids.filter((s) => s.part === 'bench');
  if (bench.length) add({ id: 'bench', kind: 'seat', label: '2nd-row bench', part: 'bench', ...bbox(bench) }, bench);

  const bed = mod('bed');
  if (bed) add({ id: 'bed', kind: 'bed', label: 'Bed', note: bed.def.name, side: 'across', x0: -half, x1: half, d0: g.zone.d0, d1: g.zone.d1 }, furnitureOf(bed));
  const under = mod('underbed');
  if (under && bed) add({ id: 'underbed', kind: 'underbed', label: 'Under the bed', note: under.def.name, side: 'across', x0: -p.betweenWells / 2, x1: p.betweenWells / 2, d0: g.zone.d0, d1: g.zone.d1 }, furnitureOf(under));

  // the pockets behind the wheel wells, outboard of the under-bed: one holds the bay, the other is free
  const bay = solids.find((s) => s.part === 'bay');
  if (bay) add({ id: 'bay', kind: 'bay', label: 'Electrical bay', note: 'Batteries, fuses and inverter. Every wire starts here.', part: 'bay', x0: bay.x0, x1: bay.x1, d0: bay.d0, d1: bay.d1 }, [bay]);
  if (bed) {
    const d0 = bay?.d0 ?? g.zone.d0;
    const d1 = bay?.d1 ?? well.d0 - 0.5;
    for (const s of [-1, 1]) {
      const [x0, x1] = s < 0 ? [-half, -p.betweenWells / 2] : [p.betweenWells / 2, half];
      if (bay && Math.sign(bay.x0 + bay.x1) === s) continue;
      const name = s < 0 ? 'driver' : 'passenger';
      const sub = solids.some((x) => x.part === 'subwoofer' && Math.sign(x.x0 + x.x1) === s);
      add({ id: `storage-${name}`, kind: 'storage', label: 'Free space behind the wheel well', note: sub ? 'The subwoofer takes the rear part.' : 'Room for a water tank, batteries or gear.', x0, x1, d0, d1 });
    }
  }

  // the galley and the bathroom: the outline of everything their module puts on the floor
  for (const slot of ['galley', 'bathroom'] as const) {
    const m = mod(slot);
    const own = solids.filter((s) => s.module === m?.def.id && onFloor(s));
    if (m && own.length) add({ id: slot, kind: slot, label: slot === 'galley' ? 'Galley' : 'Bathroom', note: m.def.name, ...bbox(own) }, furnitureOf(m));
  }

  // anything else a module stands on the floor, one rectangle per part and side (a subwoofer,
  // a water heater, a tank on each wheel well): a part on both sides is two rectangles, not one across
  const known = new Set(['floor', 'walls', 'seats', 'bed', 'underbed', 'galley', 'bathroom']);
  const others = new Map<string, Solid[]>();
  for (const s of solids) {
    if (!s.module || s.module === 'base' || s.part === 'bay' || !onFloor(s)) continue;
    const slot = modules.find((m) => m.def.id === s.module)?.slot;
    if (!slot || known.has(slot)) continue;
    const key = `${s.part}:${sideOf(s.x0, s.x1)}`;
    others.set(key, [...(others.get(key) ?? []), s]);
  }
  for (const [key, list] of others) {
    const part = list[0].part;
    const split = [...others.keys()].filter((k) => k.startsWith(`${part}:`)).length > 1;
    add({ id: split ? key.replace(':', '-') : part, kind: 'other', label: info[part]?.name ?? part, note: info[part]?.note, part, ...bbox(list) }, list);
  }
  return out;
}

/** Every area of the van from above. See the file comment for the coordinates and order. */
export function layout(project: Project): Footprint[] {
  return areaGroups(project).map(({ solids, ...f }) => f);
}

/**
 * A check that nothing stands in the sliding door opening: no socket, light or stub on the
 * passenger wall, and no furniture on the floor against it. Ceiling fixtures are fine.
 */
export function doorCheck(g: Geo, fixtures: Fixture[], solids: Solid[]): Check {
  const door = g.shell.slider;
  const H = g.p.interiorHeight;
  const half = g.p.widthLow / 2;
  const inside = (d0: number, d1: number) => d0 < door.d1 && d1 > door.d0;
  const onWall = fixtures.filter((f) => f.x > 0 && f.h < H - 1 && f.x > g.halfAt(Math.max(0, f.h)) - 8 && inside(f.d, f.d));
  const inTheWay = solids.filter((s) => onFloor(s) && s.x1 > half - 6 && inside(s.d0, s.d1));
  const names = [...onWall.map((f) => f.label), ...new Set(inTheWay.map((s) => s.part))];
  return {
    id: 'slider-clear',
    label: 'Sliding door opening clear',
    value: names.length ? `${names.length} in the way` : 'clear',
    status: names.length ? 'fail' : 'ok',
    detail: names.length
      ? `In the opening, ${fmtIn(door.d0)} to ${fmtIn(door.d1)} from the rear doors on the passenger side: ${names.join(', ')}. Move them to the other wall or out of that stretch.`
      : `Nothing on the passenger wall or floor between ${fmtIn(door.d0)} and ${fmtIn(door.d1)} from the rear doors. Measure the door on your van.`,
  };
}

/**
 * A check that no wall fixture (a 12V or 120V socket) sits inside another module's furniture, or
 * directly over it within 12": a socket inside a curtain or over a toilet lid cannot be used.
 * A module's own fixtures are fine in its own boxes (the fridge socket in the galley).
 */
export function fixtureClear(fixtures: Fixture[], solids: Solid[]): Check {
  const REACH = 12;
  // Furniture: boxes you can't put a hand into. Thin sheets (floor build-up, decks, ledgers, counter
  // tops), sleeping surfaces, wall layers, marks, deadener and the base module's reservations don't count.
  const FURNITURE = new Set<Solid['kind']>(['future', 'ply', 'lumber', 'drawer', 'metal']);
  const furniture = solids.filter(
    (s) => FURNITURE.has(s.kind) && !s.layer && s.module !== 'base' && s.x1 - s.x0 >= 6 && s.h1 - s.h0 >= 6 && s.d1 - s.d0 >= 6,
  );
  const wired = fixtures.filter((f) => f.system === 'dc' || (f.system === 'ac' && f.fitting));
  const hits: string[] = [];
  for (const f of wired) {
    // only the boxes standing where the fixture is count: inside one, or up to 12" over its top
    const over = furniture.filter(
      (s) => s.module !== f.module && f.x >= s.x0 && f.x <= s.x1 && f.d >= s.d0 && f.d <= s.d1 && f.h >= s.h0 && f.h <= s.h1 + REACH,
    );
    if (over.length) hits.push(`${f.label} (${f.h <= over[0].h1 ? 'inside' : 'over'} the ${[...new Set(over.map((s) => s.part))].join(', ')})`);
  }
  return {
    id: 'fixture-clear',
    label: 'Sockets clear of furniture',
    value: hits.length ? `${hits.length} in the way` : 'clear',
    status: hits.length ? 'fail' : 'ok',
    detail: hits.length
      ? `A socket sits inside or right over furniture from another module: ${hits.join('; ')}. Move one of them.`
      : 'No socket or outlet is inside, or within 12\" above, another module\'s furniture.',
  };
}
