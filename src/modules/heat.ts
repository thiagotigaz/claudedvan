import { boxes } from '../engine/geom';
import { CITES, defineModule, type BomLine, type Check, type Ctx, type Fixture, type How, type PartInfo } from '../engine/types';
import { fmtIn } from '../model/format';
import { bayOf } from './electrical';

// ---------------------------------------------------------------------------------------------
// Shared by the heaters and the water heaters
// ---------------------------------------------------------------------------------------------

export interface Box3 {
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  d0: number;
  d1: number;
}
export const overlaps = (a: Box3, b: Box3, e = 0.01) =>
  a.x0 < b.x1 - e && b.x0 < a.x1 - e && a.h0 < b.h1 - e && b.h0 < a.h1 - e && a.d0 < b.d1 - e && b.d0 < a.d1 - e;

/**
 * Space the galley keeps around its fixtures until it draws the real things. Width across the
 * van, height, length along it. `wall`: the fixture is on the wall and the thing stands in front.
 */
const KEEP: Record<string, { w: number; h: number; l: number; wall?: boolean; h0?: number; fromFixture?: boolean }> = {
  tank: { w: 16, h: 12, l: 24 }, // 20 gal fresh tank
  fridge: { w: 20, h: 20, l: 24, wall: true },
  pump: { w: 7, h: 7, l: 8, wall: true },
  // The sink's 1-1/2" P-trap and its two supply stops, hanging from the bowl. The galley puts the
  // fixture (`sink-cold`) 3" under the bowl, where the stops are, so `h0` and `h` are measured from
  // the fixture, not the floor: the box runs from 1-1/2" under it to the bowl's bottom, 3" above.
  //   Trap: Plumb Pak PP20940-8, 1-1/2" polypropylene P-trap (Menards SKU 6797414, product page,
  //   Specifications): overall length 11-1/4", overall height 4-1/8", overall width 1-1/2".
  //   The length across the van is the trap's 11-1/4" (centred on the drain: which way its arm
  //   runs is up to the plumber). The length along the van is the trap's 1-1/2" width plus 3/4" each
  //   side for its slip nuts and the stops: our allowance, not from the sheet. The height is the
  //   trap's 4-1/8" under the bowl, which covers a stop's 3" body centred on the fixture, too.
  'sink-cold': { w: 11.25, l: 3, h0: -1.5, h: 3, fromFixture: true },
};
/** How much room the galley is assumed to need, said wherever that decides a fit. */
export const KEEP_NOTE = 'Until the galley draws its insides, it is assumed full of a 20 gal tank (16" x 24"), a fridge (20" x 24"), the pump, and the sink\'s P-trap (11-1/4" long, 4-1/8" under the bowl) with its two supply stops.';


/**
 * Everything an appliance must not overlap: built boxes, the space kept around galley fixtures,
 * and what the slots after this one will put there: the electrical bay and the subwoofer beside it.
 */
export function obstacles(ctx: Ctx): (Box3 & { part: string })[] {
  const out: (Box3 & { part: string })[] = ctx.solids.filter((s) => s.kind !== 'mark' && !s.layer && s.h1 > 0.01);
  if (ctx.has('electrical')) {
    const bay = bayOf(ctx);
    out.push({ part: 'bay', x0: bay.x0, x1: bay.x1, h0: 0, h1: bay.top, d0: bay.d0, d1: bay.d1 });
    // the speakers module puts its subwoofer across from the bay (if it has one: assume so)
    if (ctx.has('audio')) out.push({ part: 'subwoofer', x0: -bay.x1, x1: -bay.x0, h0: 0, h1: Math.min(14, bay.top) - 1, d0: bay.d0, d1: Math.min(bay.d1, bay.d0 + 16) });
  }
  out.push(...keepOuts(ctx.fixtures));
  return out;
}

/** The space kept clear around the galley's fixtures (tank, fridge, pump, the sink's trap), as boxes. */
export function keepOuts(fixtures: readonly Fixture[]): (Box3 & { part: string })[] {
  const out: (Box3 & { part: string })[] = [];
  for (const f of fixtures) {
    const k = KEEP[f.id];
    if (!k) continue;
    const side = Math.sign(f.x) || -1;
    const [a, b] = k.wall ? [f.x, f.x - side * k.w] : [f.x - k.w / 2, f.x + k.w / 2];
    const h0 = k.fromFixture ? f.h + (k.h0 ?? 0) : (k.h0 ?? 0);
    const h1 = k.fromFixture ? f.h + k.h : k.h;
    out.push({ part: f.id, x0: Math.min(a, b), x1: Math.max(a, b), h0, h1, d0: f.d - k.l / 2, d1: f.d + k.l / 2 });
  }
  return out;
}

/** A place an appliance may go. `within`: parts it may sit inside, like the galley cabinet. `walls`: which edges are the van wall. */
export interface Region {
  id: string;
  name: string;
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  top: number;
  within: string[];
  walls: (-1 | 1)[];
  /** for a cupboard: the room above its shelf, for the reason a fit fails */
  clear?: number;
}

/** A door stands 1/16" in from its bay's divider, so a bay runs that much past its doors on each side. */
const GAP = 0.0625;
/** Doors in one bay are 1/8" apart; doors in two bays are a divider and two gaps (7/8") apart. */
const SAME_BAY = 0.5;

/**
 * The built galley's door bays, read from its `galley-door` solids (marks are not visible here).
 * The sink bay is the one under the `sink` solid; the cupboard over the tank has a tall door that
 * starts at the floor. Each region runs from the wall to the doors' inner face, and from divider to
 * divider. Nothing is `within`: the bottom panel, the shelf and the sink bowl are all in the way,
 * and the box stands on the panel.
 */
function galleyBays(ctx: Ctx): Region[] {
  const doors = ctx.solids.filter((s) => s.part === 'galley-door').sort((a, b) => a.d0 - b.d0);
  const carcass = ctx.solids.filter((s) => s.part === 'galley-carcass');
  if (!doors.length || !carcass.length) return [];
  const side: -1 | 1 = doors[0].x0 + doors[0].x1 < 0 ? -1 : 1;
  const inner = side < 0 ? Math.min(...doors.map((s) => s.x0)) : Math.max(...doors.map((s) => s.x1));
  const wall = side < 0 ? Math.min(...carcass.map((s) => s.x0)) : Math.max(...carcass.map((s) => s.x1));
  const x0 = Math.min(wall, inner);
  const x1 = Math.max(wall, inner);
  const group = (list: typeof doors) => {
    const bays: { d0: number; d1: number; top: number }[] = [];
    let prev: (typeof doors)[number] | undefined;
    for (const s of list) {
      const last = bays[bays.length - 1];
      if (last && prev && s.d0 - prev.d1 < SAME_BAY) {
        last.d1 = s.d1 + GAP;
        last.top = Math.max(last.top, s.h1 + 0.125);
      } else bays.push({ d0: s.d0 - GAP, d1: s.d1 + GAP, top: s.h1 + 0.125 });
      prev = s;
    }
    return bays;
  };
  // the cupboard door stands on the floor; a bay's doors start above the kick
  const bays = group(doors.filter((s) => s.h0 > 1));
  const cups = group(doors.filter((s) => s.h0 <= 1));
  const sink = ctx.solids.find((s) => s.part === 'sink');
  const sinkD = sink ? (sink.d0 + sink.d1) / 2 : undefined;
  const dist = (b: { d0: number; d1: number }) => (sinkD === undefined ? Infinity : Math.max(b.d0 - sinkD, sinkD - b.d1, 0));
  let sinkBay = -1;
  bays.forEach((b, i) => {
    if (sinkD !== undefined && (sinkBay < 0 || dist(b) < dist(bays[sinkBay]))) sinkBay = i;
  });
  const walls: (-1 | 1)[] = [side];
  const out: Region[] = [];
  const region = (id: string, name: string, b: { d0: number; d1: number; top: number }, extra: Partial<Region> = {}): Region => ({ id, name, x0, x1, d0: b.d0, d1: b.d1, top: b.top, within: [], walls, ...extra });
  if (sinkBay >= 0) out.push(region('sink', 'under the galley sink', bays[sinkBay]));
  bays.forEach((b, i) => {
    if (i !== sinkBay) out.push(region('bay', `inside the galley cabinet at ${Math.round(b.d0)}" to ${Math.round(b.d1)}" from the rear doors`, b));
  });
  for (const c of cups) {
    // the room above the cupboard's shelf, which the tank stands under: judged as built
    const shelves = ctx.solids.filter((s) => s.part === 'galley-shelf' && s.d1 > c.d0 && s.d0 < c.d1);
    const shelfTop = shelves.length ? Math.max(...shelves.map((s) => s.h1)) : 0;
    out.push(region('cupboard', 'in the cupboard over the tank', c, { clear: c.top - shelfTop }));
  }
  return out;
}

/** Under the galley sink, in its other door bays, in the cupboard over the tank, then under the bed, when they are in the build. */
export function places(ctx: Ctx): Region[] {
  const { g, p } = ctx;
  const half = p.widthLow / 2;
  const out: Region[] = galleyBays(ctx);
  const galley = ctx.solids.find((s) => s.part === 'galley');
  if (galley) {
    const walls: (-1 | 1)[] = galley.x0 <= -half + 0.5 ? [-1] : galley.x1 >= half - 0.5 ? [1] : [];
    out.push({ id: 'galley', name: 'inside the galley base', x0: galley.x0, x1: galley.x1, d0: galley.d0, d1: galley.d1, top: galley.h1 - 2, within: ['galley'], walls });
  }
  if (ctx.has('bed')) out.push({ id: 'bed', name: 'under the bed', x0: -half, x1: half, d0: g.zone.d0, d1: g.zone.d1, top: g.lower.beamBottom, within: [], walls: [-1, 1] });
  return out;
}

const grid = (a: number, b: number) => {
  const out: number[] = [];
  for (let v = a; v < b; v += 1) out.push(v);
  if (b >= a) out.push(b);
  return out;
};

/**
 * The first free spot for a box `w` across, `l` along and `h` tall, region by region. It stands on
 * the floor or on top of something already there, turned either way. Lowest first, then nearest
 * to `near` [x, d], or against a wall. `wall`: it must stand against the van wall (a cutout).
 * `upright`: the box keeps its `h` and stays on its base, as a tank must (a water heater is never
 * laid on its side). Turning only ever swaps `w` and `l`, so this holds with or without it; the
 * option says so at the call and the test pins it.
 */
export function findSpot(ctx: Ctx, size: { w: number; l: number; h: number }, regions: Region[], opts: { wall?: boolean; near?: [number, number]; ok?: (b: Box3) => boolean; upright?: boolean } = {}) {
  const all = obstacles(ctx);
  for (const r of regions) {
    const inside = all.filter((o) => !r.within.includes(o.part) && o.x1 > r.x0 && o.x0 < r.x1 && o.d1 > r.d0 && o.d0 < r.d1 && o.h0 < r.top);
    const levels = [...new Set([0, ...inside.map((o) => o.h1)])].filter((h) => h >= 0 && h + size.h <= r.top);
    const found: Box3[] = [];
    const turns = size.w === size.l ? [[size.w, size.l]] : [[size.w, size.l], [size.l, size.w]];
    for (const [w, l] of opts.wall ? [[size.w, size.l]] : turns) {
      const xs = opts.wall ? r.walls.map((s) => (s < 0 ? r.x0 : r.x1 - w)) : grid(r.x0, r.x1 - w);
      for (const h0 of levels) {
        for (const x0 of xs) {
          for (const d0 of grid(r.d0, r.d1 - l)) {
            const b = { x0, x1: x0 + w, h0, h1: h0 + size.h, d0, d1: d0 + l };
            if (inside.some((o) => overlaps(o, b))) continue;
            if (opts.ok && !opts.ok(b)) continue;
            found.push(b);
          }
        }
      }
    }
    if (!found.length) continue;
    const score = (b: Box3) => {
      const cx = (b.x0 + b.x1) / 2;
      const cd = (b.d0 + b.d1) / 2;
      const toWall = Math.min(b.x0 - r.x0, r.x1 - b.x1);
      return b.h0 * 100 + (opts.near ? Math.hypot(cx - opts.near[0], cd - opts.near[1]) : toWall);
    };
    found.sort((a, b) => score(a) - score(b));
    return { box: found[0], region: r };
  }
  return { box: undefined, region: undefined };
}

/** The first region's corner, when nothing fits: drawn there and flagged. */
export const fallback = (ctx: Ctx, size: { w: number; l: number; h: number }, regions: Region[]): Box3 => {
  const r = regions[0] ?? { x0: -ctx.p.widthLow / 2, d0: 4 };
  return { x0: r.x0, x1: r.x0 + size.w, h0: 0, h1: size.h, d0: r.d0, d1: r.d0 + size.l };
};

/** What to look for under the van before opening a hole, the same list as the post holes. */
export const CHECK_UNDER =
  'Look around each one from underneath: frame rails, crossmembers, brake lines, fuel and EVAP lines, the fuel tank, the exhaust pipe and its heat shields, wiring, the spare tire. If anything is within 1", move the hole and drill again.';

/** An exhaust ending at (x, d): never under the sliding door, where people step and an open door lets fumes in. */
export function exhaustCheck(ctx: Ctx, id: string, what: string, x: number, d: number): Check {
  const { slider } = ctx.g.shell;
  const half = ctx.p.widthLow / 2;
  const PAD = 12;
  const passenger = x > half - 18;
  const along = d < slider.d0 ? slider.d0 - d : d > slider.d1 ? d - slider.d1 : 0;
  const under = passenger && along < PAD;
  const rear = d < PAD;
  return {
    id,
    label: `${what} exhaust clear of the sliding door`,
    value: !passenger ? (x < 0 ? 'driver side' : 'under the middle') : under ? 'under the sliding door' : `${fmtIn(along)} from the door`,
    status: under ? 'fail' : rear ? 'warn' : 'ok',
    detail: under
      ? `It ends ${fmtIn(d)} from the rear doors on the passenger side, and the sliding door opening runs ${fmtIn(slider.d0)} to ${fmtIn(slider.d1)}. With the door open the fumes come straight in, and everyone steps over it. Keep it ${fmtIn(PAD)} past the opening, or move it to the driver side.`
      : rear
        ? 'It ends right at the rear doors: fumes drift in when they are open and reach anyone cooking there. Turn it toward the side.'
        : `Ends ${fmtIn(d)} from the rear doors, away from the sliding door (${fmtIn(slider.d0)} to ${fmtIn(slider.d1)}). Keep it away from opening windows and from its own air intake too.`,
  };
}

/** A CO alarm in the sleeping area. Bought once, by the first fuel burner in the build. */
export function coAlarm(ctx: Ctx, step: string, what: string) {
  const had = ctx.solids.some((s) => s.part === 'co-alarm');
  const bed = ctx.has('bed');
  const h = bed ? ctx.g.lower.mattressTop + 10 : 40;
  const d = bed ? ctx.g.zone.d1 - 8 : 30;
  const x0 = -ctx.g.halfAt(h);
  const b = boxes(step);
  if (!had) b.add('co-alarm', 'metal', x0, x0 + 1.25, h - 2.5, h + 2.5, d - 1.5, d + 1.5);
  const bom: BomLine[] = had ? [] : [{ item: 'co-alarm', qty: 1, step, for: `sleeping area, for the ${what}` }];
  const check: Check = {
    id: `co-${step}`,
    group: 'safety',
    sources: [CITES['N-CO'], CITES['M-CO']],
    label: 'Carbon monoxide alarm',
    value: had ? 'already in the build' : 'in the shopping list',
    status: 'ok',
    detail: `On the wall in the sleeping area, ${fmtIn(h)} up. Anything that burns fuel inside a van where four people sleep gets one. Test it monthly; replace it at 10 years.`,
  };
  const info: Record<string, PartInfo> = { 'co-alarm': { name: 'Carbon monoxide alarm', note: 'Sealed 10-year battery, sleeping area.', items: ['co-alarm'] } };
  return { solids: b.out, bom, check, info, h };
}

/** Heater fuel: the van's own tank or a small separate one, and which engine the van has. */
const FUEL = {
  kind: 'choice' as const,
  value: 'separate',
  label: 'Fuel from',
  choices: [
    { id: 'separate', label: 'A small separate diesel tank' },
    { id: 'tank', label: "The van's fuel tank (auxiliary port)" },
  ],
  note: "A separate tank works with any van and any heater; you fill it from a can. The Transit's fuel sender has a capped auxiliary port for this, but the heater has to burn what the van burns.",
};
const ENGINE = {
  kind: 'choice' as const,
  value: 'gasoline',
  label: "Van's engine",
  choices: [
    { id: 'gasoline', label: 'Gasoline' },
    { id: 'diesel', label: 'Diesel' },
  ],
  note: 'US Transits since 2020 are all gasoline. Only matters when the heater feeds from the van tank.',
};

function fuelCheck(v: { fuel: string; engine: string }, combi: boolean): Check {
  const gasTank = v.fuel === 'tank' && v.engine === 'gasoline';
  return {
    id: combi ? 'combi-fuel' : 'heater-fuel',
    label: 'Heater fuel',
    value: v.fuel === 'separate' ? 'separate diesel tank' : `van tank, ${v.engine}`,
    status: gasTank ? (combi ? 'fail' : 'warn') : 'ok',
    detail: gasTank
      ? combi
        ? 'The combi burns diesel only and this van runs on gasoline. Use a separate diesel tank.'
        : 'A gasoline van needs a gasoline heater: swap the heater for the Webasto Air Top 2000 STC gasoline on the Budget page. The VEVOR, the Webasto diesel and the Espar D2L burn diesel only.'
      : v.fuel === 'tank'
        ? "Installers report the Transit's auxiliary port starves the heater below about half a tank. Keep it over half full in winter."
        : 'About 0.2 L an hour on low: a 10 L tank lasts four or five cold nights. Fill it from a jerry can with winter diesel.',
  };
}

// ---------------------------------------------------------------------------------------------
// Diesel air heater
// ---------------------------------------------------------------------------------------------

/** VEVOR 2 kW: the biggest of the three. The Webasto and the Espar fit in the same space. */
const HEATER = { len: 15.5, w: 5.5, h: 6.5 };
/** Muffler length, and the exhaust run before it turns to its exit. */
const MUFFLER = 10;

interface Rect {
  x0: number;
  x1: number;
  d0: number;
  d1: number;
}

/** How far each hole stays from a no-drill zone, inches. */
const ZONE_CLEAR = 1;

/** How far the body stays from a bench leg, inches. */
const LEG_CLEAR = 1;

/**
 * Where a heater turned along the van fits under the bench: the first center across the van, taken
 * from the bench's driver end and moving inboard through its driver half, where the body is clear of
 * the bench legs and all three holes are at least 1" clear of every no-drill zone. The driver end is
 * the farthest from the fuel tank zone and from the sliding door. `undefined` when nothing fits.
 */
export function heaterSpot(bench: Rect, legs: Rect[], zones: Rect[]): { cx: number; cd: number } | undefined {
  const cd = (bench.d0 + bench.d1) / 2;
  const from = bench.x0 + HEATER.w / 2;
  const to = (bench.x0 + bench.x1) / 2;
  const holeDs = [cd - 0.3 * HEATER.len, cd, cd + 0.3 * HEATER.len];
  for (let cx = from; cx <= to + 1e-9; cx += 0.25) {
    const body = { x0: cx - HEATER.w / 2, x1: cx + HEATER.w / 2, d0: cd - HEATER.len / 2, d1: cd + HEATER.len / 2 };
    if (legs.some((l) => body.x0 < l.x1 + LEG_CLEAR && l.x0 - LEG_CLEAR < body.x1 && body.d0 < l.d1 && l.d0 < body.d1)) continue;
    const clear = holeDs.every((d) => zones.every((z) => cx < z.x0 - ZONE_CLEAR || cx > z.x1 + ZONE_CLEAR || d < z.d0 - ZONE_CLEAR || d > z.d1 + ZONE_CLEAR));
    if (clear) return { cx, cd };
  }
  return undefined;
}

/**
 * A 2 kW diesel air heater: the van-life standard. It burns outside air in a sealed chamber,
 * blows warm cabin air through a duct, and exhausts under the van. Four holes in the floor,
 * checked from underneath like the post feet. A CO alarm comes with it.
 */
export const DIESEL_HEATER = defineModule({
  id: 'diesel-heater',
  slot: 'heat',
  name: 'Diesel air heater',
  blurb: 'Warm all night on about 1 A and a cup of diesel an hour. Under the 2nd-row bench by default, exhaust and air intake through the floor. VEVOR 2 kW by default; swap for a Webasto Air Top 2000 STC or an Espar S2 on the Budget page. Comes with a CO alarm.',
  requires: ['electrical'],
  params: {
    where: {
      kind: 'choice',
      value: 'bench',
      label: 'Heater goes',
      choices: [
        { id: 'bench', label: 'Under the 2nd-row bench' },
        { id: 'seat', label: 'Under the passenger seat base, in the cab' },
        { id: 'floor', label: 'On the floor against a wall, where you say' },
      ],
      note: 'Under the bench blows straight into the back. The passenger seat base has Transit install kits but heats the cab first, and rules out a swivel seat.',
    },
    side: { kind: 'choice', value: 'driver', label: 'On the floor: wall', choices: [{ id: 'driver', label: 'Driver side' }, { id: 'passenger', label: 'Passenger side' }] },
    at: { value: 64, source: 'design', label: 'On the floor: rear end, from the rear doors', step: 1 },
    seatAhead: { value: 40, source: 'estimate', label: 'Passenger seat base center, ahead of the bench back', note: 'Measure on the van.', step: 1 },
    exit: {
      kind: 'choice',
      value: 'auto',
      label: 'Exhaust tail',
      choices: [
        { id: 'auto', label: 'Out the side on the driver side, under the middle on the passenger side' },
        { id: 'side', label: 'Out to the side of the van' },
        { id: 'inboard', label: 'Down, under the middle of the van' },
      ],
    },
    fuel: FUEL,
    engine: ENGINE,
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const L = g.shell.length;
    const half = p.widthLow / 2;
    const steel = -g.floor.top;
    const bench = ctx.solids.filter((s) => s.part === 'bench').sort((a, b) => a.h0 - b.h0)[0];

    // ---- the heater body: across the van under a seat, along the wall on the floor ----
    let body: Box3;
    let along = false;
    let place: string;
    if (v.where === 'floor') {
      const s = v.side === 'passenger' ? 1 : -1;
      const a = s * (half - 0.5);
      const b = s * (half - 0.5 - HEATER.w);
      body = { x0: Math.min(a, b), x1: Math.max(a, b), h0: 0, h1: HEATER.h, d0: v.at, d1: v.at + HEATER.len };
      along = true;
      place = `against the ${v.side} wall, ${fmtIn(v.at)} from the rear doors`;
    } else {
      const seat = v.where === 'seat' || !bench;
      // under the bench: turned along the van at its driver end, moved inboard only as far as it takes
      // to clear the maker's no-drill zones and the bench legs; if nothing fits, across and warned
      const legs = ctx.solids.filter((s) => s.part === 'bench-frame');
      const spot = seat ? undefined : heaterSpot(bench, legs, ctx.noDrill ?? []);
      if (spot) {
        const h0 = steel + 0.25;
        body = { x0: spot.cx - HEATER.w / 2, x1: spot.cx + HEATER.w / 2, h0, h1: h0 + HEATER.h, d0: spot.cd - HEATER.len / 2, d1: spot.cd + HEATER.len / 2 };
        along = true;
        place = 'under the 2nd-row bench, along the van at its driver end';
      } else {
        // under the bench: its driver half, away from the sliding door side
        const cx = seat ? half - 16 : bench.x0 + (bench.x1 - bench.x0) * 0.3;
        const cd = seat ? L + v.seatAhead : (bench.d0 + bench.d1) / 2;
        const h0 = steel + (seat ? 1 : 0.25);
        body = { x0: cx - HEATER.len / 2, x1: cx + HEATER.len / 2, h0, h1: h0 + HEATER.h, d0: cd - HEATER.w / 2, d1: cd + HEATER.w / 2 };
        place = seat ? 'in the passenger seat base' : 'under the 2nd-row bench';
      }
    }
    const cx = (body.x0 + body.x1) / 2;
    const cd = (body.d0 + body.d1) / 2;
    const side = Math.sign(cx) || -1;
    // ports on the bottom: exhaust at the outboard end, combustion air at the other, fuel between
    const port = (t: number): [number, number] => (along ? [cx, cd + t * HEATER.len] : [cx + side * t * HEATER.len, cd]);
    const [px, pd] = port(0.3);
    const [ix, id] = port(-0.3);
    const [fx, fd] = port(0);

    // ---- exhaust: down through the floor, forward through the muffler, then to its exit ----
    const exit = v.exit === 'auto' ? (side < 0 ? 'side' : 'inboard') : v.exit;
    const ex = exit === 'side' ? side * (g.shell.skinAt(0) - 1) : side * 10;
    const ed = pd + MUFFLER + 2;
    const hu = steel - 2;
    const r = 0.5;
    const exitText = exit === 'side' ? `out to the ${side < 0 ? 'driver' : 'passenger'} side of the van, ${fmtIn(ed)} from the rear doors` : `${fmtIn(Math.abs(ex))} ${side < 0 ? 'driver' : 'passenger'} side of the center line, turned down, ${fmtIn(ed)} from the rear doors`;

    const b = boxes('layout');
    b.as({ until: v.where === 'floor' ? 'floor-insulate' : 'heater' });
    for (const [x, d] of [[px, pd], [ix, id], [fx, fd]]) b.add('mark-heater', 'mark', x - 0.75, x + 0.75, steel, steel + 0.12, d - 0.75, d + 0.75);
    b.at('heater');
    b.as({});
    b.add('heater', 'metal', body.x0, body.x1, body.h0, body.h1, body.d0, body.d1);
    // warm air out
    if (v.where === 'floor') {
      b.add('heater-outlet', 'drawer', cx - 1.5, cx + 1.5, 1, 4, body.d1, body.d1 + 3);
      b.add('heater-outlet', 'metal', cx - 2, cx + 2, 0.5, 4.5, body.d1 + 3, body.d1 + 4);
    } else {
      const back = v.where === 'bench' && bench ? bench.d0 : body.d0 - 3;
      b.add('heater-outlet', 'drawer', cx - 1.5, cx + 1.5, body.h0 + 1.5, body.h0 + 4.5, back + 0.5, body.d0);
      b.add('heater-outlet', 'metal', cx - 2, cx + 2, body.h0 + 1, body.h0 + 5, back - 0.5, back + 0.5);
    }
    // under the van
    b.at('heater-under');
    b.add('heater-exhaust', 'metal', px - r, px + r, hu - r, body.h0, pd - r, pd + r);
    b.add('heater-exhaust', 'metal', px - 1.5, px + 1.5, hu - 1.5, hu + 1.5, pd, pd + MUFFLER);
    b.add('heater-exhaust', 'metal', px - r, px + r, hu - r, hu + r, pd + MUFFLER, ed + r);
    b.add('heater-exhaust', 'metal', Math.min(px, ex) - r, Math.max(px, ex) + r, hu - r, hu + r, ed - r, ed + r);
    b.add('heater-exhaust', 'metal', ex - r, ex + r, hu - 3, hu + r, ed - r, ed + r);
    b.add('heater-intake', 'metal', ix - r, ix + r, hu - 2, body.h0, id - r, id + r);
    b.add('heater-intake', 'metal', ix - 1, ix + 1, hu - 4, hu - 2, id - 1, id + 1);
    // fuel: down beside the heater, back to the dosing pump, then to the tank
    b.add('heater-fuel', 'metal', fx - 0.2, fx + 0.2, hu + 0.3, body.h0, fd - 0.2, fd + 0.2);
    b.add('heater-fuel', 'metal', fx - 0.2, fx + 0.2, hu + 0.3, hu + 0.7, fd - 14, fd);
    b.add('heater-fuel', 'metal', fx - 0.9, fx + 0.9, hu - 1, hu + 0.8, fd - 18, fd - 14);
    if (v.fuel === 'separate') b.add('heater-tank', 'drawer', fx - 4, fx + 4, steel - 9, steel - 1, fd - 30, fd - 19);
    else b.add('heater-fuel', 'metal', fx - 0.2, fx + 0.2, hu + 0.3, hu + 0.7, fd - 48, fd - 18);

    const co = coAlarm(ctx, 'heater-test', 'diesel heater');
    const power: Fixture =
      v.where === 'floor'
        ? { id: 'heater-power', label: 'Diesel heater 12V', note: 'Fuse 15 A at the bay.', system: 'dc', cable: 'wire-10-2', draw: { amps: 10, source: 'estimate', note: 'Diesel air heaters pull their peak while the glow plug starts; the catalog row gives no current and no maker fuse, so no fuse is set here.', drop: 3 }, step: 'layout', x: side * (g.halfAt(10) - 0.25), h: 10, d: cd }
        : {
            id: 'heater-power', label: 'Diesel heater 12V', system: 'dc', cable: 'wire-10-2', draw: { amps: 10, source: 'estimate', note: 'Diesel air heaters pull their peak while the glow plug starts; the catalog row gives no current and no maker fuse, so no fuse is set here.', drop: 3 }, step: 'layout', x: -(g.halfAt(6) - 0.25), h: 6, d: L - 2,
            note: `Fuse 15 A at the bay. From this tail the heater's own harness runs under the bench${v.where === 'seat' ? ' and the floor trim to the passenger seat base' : ''}.`,
          };

    // anything already standing where a floor heater would go
    const hits = v.where === 'seat' ? [] : [...new Set(obstacles(ctx).filter((o) => o.part !== 'bench' && overlaps(o, body)).map((o) => o.part))];
    const checks: Check[] = [
      { ...exhaustCheck(ctx, 'heater-exhaust', 'Heater', ex, ed), group: 'safety', sources: [CITES['N-EXH'], CITES['M-HEAT']] },
      co.check,
      fuelCheck(v, false),
      {
        id: 'heater-room', label: 'Room for the heater', value: hits.length ? `hits ${hits.join(', ')}` : place, status: hits.length ? 'fail' : 'ok',
        detail: hits.length
          ? `A ${fmtIn(HEATER.len)} x ${fmtIn(HEATER.w)} heater ${place} lands on the ${hits.join(' and ')}. Pick another spot.`
          : `${fmtIn(HEATER.len)} x ${fmtIn(HEATER.w)} x ${fmtIn(HEATER.h)}, plus about 4" at the warm-air end for the duct.${v.where === 'bench' ? ' Check the bench still folds and latches over it.' : ''}`,
      },
      {
        id: 'heater-amps', group: 'electrical', label: 'Heater power', value: '1 to 3 A running', status: 'ok',
        detail: 'Draws about 8 to 10 A for a minute or two while the glow plug lights it, then 1 to 3 A. Plan about 25 Ah for a cold night. Never stop it by cutting the power: it needs its cool-down run.',
      },
    ];

    const fuelHow: How =
      v.fuel === 'separate'
        ? { text: 'Hang the small tank under the floor near the heater on two steel straps, with its cap where you can reach it from the side. Mount the dosing pump between tank and heater on its rubber mount, outlet end raised 15 to 35 degrees as its manual shows.', show: ['heater-tank', 'heater-fuel'] }
        : {
            text: `Lower the van's fuel tank enough to reach the top of the fuel sender. Fit the ${v.engine} Transit connector to the capped auxiliary port, run the fuel line along the frame rail to the dosing pump, then on to the heater. The pump sits outlet end raised 15 to 35 degrees.`,
            show: ['heater-fuel'],
          };
    const bom: BomLine[] = [
      { item: 'diesel-heater-vevor', qty: 1, step: 'heater-holes', for: 'heater kit, bought before drilling: its template sets the holes' },
      { item: 'sealant', qty: 1, step: 'heater-holes', for: 'heater studs and every hole through the floor' },
      { item: 'ss-p-clamps', qty: 1, step: 'heater-under', for: 'exhaust and fuel line hangers' },
      { item: 'duct-outlet-75', qty: 1, step: 'heater' },
      ...(v.where === 'seat' ? [{ item: 'heater-duct-75', qty: 1, step: 'heater', for: 'carry the warm air back past the bench' }] : []),
      ...(v.fuel === 'separate'
        ? [{ item: 'heater-tank', qty: 1, step: 'heater-under', for: 'skip if the heater kit has one' }]
        : [{ item: v.engine === 'diesel' ? 'transit-fuel-tap-diesel' : 'transit-fuel-tap-gas', qty: 1, step: 'heater-under' }]),
      ...co.bom,
    ];

    return {
      solids: [...b.out, ...co.solids],
      fixtures: [power],
      holes: [[px, pd], [ix, id], [fx, fd]].map(([x, d], i) => ({ id: `heater-hole-${i}`, label: 'Diesel heater holes', step: 'heater-holes', x, d })),
      checks,
      bom,
      extend: [{ step: 'layout', how: [{ text: `Mark the diesel heater ${place}: its three holes through the floor, and where the exhaust ends, ${exitText}.`, show: ['mark-heater'], view: 'top' }] }],
      steps: [
        {
          id: 'heater-holes', phase: 'floor', order: 14, view: 'under', hours: 3, needs: ['layout'],
          title: 'Drill the diesel heater holes, check under the van',
          why: 'The heater takes its combustion air from under the van and sends its exhaust back there. Every hole is checked from below before it is opened, and the exhaust path is planned while you can see both sides.',
          how: [
            { text: `Set the heater's mounting plate or paper template ${place} and mark its holes: exhaust and combustion air, about 1" each, the fuel line, about 3/8", and the mounting studs.${v.where !== 'floor' ? ' Cut the factory floor mat back to the steel first.' : ''}`, show: ['mark-heater'] },
            ...(v.where === 'bench' ? [{ text: "Before drilling, set the real bench on the floor and check its legs: the heater body must clear them, and the bench must still fold and latch over it. Move the marks if the bench's legs are somewhere other than drawn.", show: ['mark-heater', 'bench-frame'] }] : []),
            { text: 'Drill a 1/8" pilot at each mark from inside. Push a wire through and find it from underneath.', show: ['mark-heater'] },
            { text: CHECK_UNDER, show: ['mark-heater'] },
            { text: `Plan the exhaust before opening anything: down through the floor, ${fmtIn(MUFFLER)} of muffler, then ${exitText}. Never under the sliding door, an opening window or the rear doors, and at least 2" from fuel lines, brake lines and anything plastic. The air intake points the other way.`, show: ['mark-heater'] },
            { text: 'Open the holes to size with a step drill. Deburr, prime the bare edge, let it dry.', show: ['mark-heater'] },
            ...(v.where === 'floor' ? [{ text: 'The new floor goes over these holes. Mark them on the wall, and drill up through the plywood from the steel holes later, as for the post feet.', show: ['mark-heater'] }] : []),
          ],
          check: 'Every hole is clear underneath and painted, and the exhaust has a clear path to its exit.',
          tools: ['drill', 'step-drill', 'deburr', 'jack-stands', 'headlamp', 'utility-knife'],
        },
        {
          id: 'heater', phase: 'furniture', order: 60, view: 'aisle', hours: 3, needs: ['heater-holes', 'wires', ...(v.where === 'floor' ? ['floor-vinyl'] : [])],
          title: 'Mount the diesel heater',
          how: [
            { text: `${v.where === 'floor' ? 'Drill up through the floor from the steel holes. ' : ''}Bolt the heater ${place} on its gasket over the holes, nuts and the backing plate from underneath. Seal around the studs.`, show: ['heater'] },
            { text: 'Warm air: the duct to the outlet, as short and straight as it goes. Leave a gap so the heater can draw cabin air back in.', show: ['heater-outlet'] },
            { text: 'Connect the power tail, fused at the bay. Mount the controller where you can reach it from the bed and run its cable.', show: ['heater-power', 'run-heater-power'] },
          ],
          tools: ['socket-set', 'wire-stripper', 'crimper'],
        },
        {
          id: 'heater-under', phase: 'furniture', order: 61, view: 'under', hours: 4, needs: ['heater'],
          title: 'Heater exhaust, air and fuel under the van',
          how: [
            { text: `The exhaust pipe down through its hole, the muffler, then ${exitText}. Stainless clamps every 12", 2" or more from fuel lines, brake lines and plastic.`, show: ['heater-exhaust'] },
            { text: 'Combustion air: the short intake pipe with its filter, pointing back, away from the exhaust tail.', show: ['heater-intake'] },
            fuelHow,
          ],
          check: 'Nothing under the van touches the exhaust, and every fuel joint is clamped.',
          tools: ['jack-stands', 'socket-set', 'headlamp'],
        },
        {
          id: 'heater-test', phase: 'finish', order: 46, view: 'aisle', hours: 2, needs: ['heater-under'],
          title: 'Fire the heater and fit the CO alarm',
          how: [
            { text: 'Prime the pump until diesel reaches the heater; most controllers have a prime mode.', show: ['heater-fuel'] },
            { text: 'Run it on high for 30 minutes, doors shut, someone watching. White smoke for the first minutes is normal; black smoke or exhaust smell inside is not.', show: ['heater', 'heater-exhaust'] },
            { text: `Fit the CO alarm on the wall in the sleeping area, ${fmtIn(co.h)} up, and press test.`, show: ['co-alarm'] },
            'Run it on high for 15 minutes once a month, summer too, so it does not clog with carbon.',
          ],
          check: 'The CO alarm reads 0 after an hour with the heater on high and the doors shut.',
        },
      ],
      info: {
        ...co.info,
        'mark-heater': { name: 'Heater holes', note: 'Exhaust, combustion air and fuel line through the floor.' },
        heater: { name: 'Diesel air heater', note: `2 kW, ${place}.`, items: ['diesel-heater-vevor'] },
        'heater-exhaust': { name: 'Heater exhaust and muffler', note: `Under the van, ending ${exitText}.`, items: ['diesel-heater-vevor', 'ss-p-clamps'] },
        'heater-intake': { name: 'Combustion air intake', note: 'Under the van, filter pointing back.', items: ['diesel-heater-vevor'] },
        'heater-fuel': { name: 'Fuel line and dosing pump', note: `${v.fuel === 'separate' ? 'From the small tank' : "From the van tank's auxiliary port"}. The pump ticks while the heater runs: rubber mount, outlet end up.`, items: ['diesel-heater-vevor'] },
        'heater-tank': { name: 'Heater diesel tank', note: '8 to 10 L under the floor.', items: ['heater-tank'] },
        'heater-outlet': { name: 'Warm-air duct and outlet', items: ['diesel-heater-vevor', 'duct-outlet-75'] },
      },
    };
  },
});

// ---------------------------------------------------------------------------------------------
// Diesel combi: air heat and hot water in one box
// ---------------------------------------------------------------------------------------------

/** Truma Combi D: 20 5/8" x 18 3/8" x 11 3/4", plus room for the duct and water fittings. */
const COMBI = { w: 18.375, l: 22.625, h: 13 };

/**
 * One diesel box that heats the van and a 2.64 gal water tank. The European van standard. Big,
 * dear, and it needs a wall cowl for its exhaust, a fuel line and a frost drain through the floor.
 */
export const DIESEL_COMBI = defineModule({
  id: 'diesel-combi',
  slot: 'heat',
  name: 'Diesel combi: heat and hot water',
  blurb: 'One diesel unit that heats the van and makes hot water. Truma Combi D by default, about $3,000 and sold through dealers; a Chinese copy is about $900. Needs a space about 21" x 19" under the bed or in the galley. Leave Hot water empty with this.',
  requires: ['electrical', 'plumbing'],
  params: {
    where: { kind: 'choice', value: 'auto', label: 'Unit goes', choices: [{ id: 'auto', label: 'First place it fits' }, { id: 'bed', label: 'Under the bed' }, { id: 'galley', label: 'Inside the galley base' }] },
    fuel: FUEL,
    engine: ENGINE,
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const steel = -g.floor.top;
    // the combi is too big for a cabinet bay or the tank cupboard: it only goes where it always has
    const regions = places(ctx).filter((r) => (v.where === 'auto' ? r.id === 'galley' || r.id === 'bed' : r.id === v.where));
    const sink = ctx.fixtures.find((f) => f.id === 'sink-hot') ?? ctx.fixtures.find((f) => f.id === 'tank');
    const spot = findSpot(ctx, COMBI, regions, { near: sink ? [sink.x, sink.d] : undefined });
    const box = spot.box ?? fallback(ctx, COMBI, regions);
    const cx = (box.x0 + box.x1) / 2;
    const cd = (box.d0 + box.d1) / 2;
    const side = Math.sign(cx) || -1;
    const wallX = side * ctx.g.halfAt(box.h0 + 6);
    const skinX = side * g.shell.skinAt(box.h0 + 6);
    const ch = box.h0 + 6;
    // the cowl goes in the skin between two pillars, as near the unit as it can
    const { pillars, pillarW } = g.shell;
    const gaps = pillars.map((d, i) => [d + pillarW / 2 + 4, (pillars[i + 1] ?? g.shell.length) - pillarW / 2 - 4] as const).filter(([a, b]) => b >= a);
    const cowlD = gaps.map(([a, b]) => Math.min(b, Math.max(a, cd))).sort((a, b) => Math.abs(a - cd) - Math.abs(b - cd))[0] ?? cd;
    const sideName = side < 0 ? 'driver' : 'passenger';

    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-combi', 'mark', box.x0, box.x1, steel, steel + 0.06, box.d0, box.d1);
    b.at('combi-cowl');
    b.as({});
    b.add('combi-cowl', 'metal', skinX - side * 0.25, skinX + side * 1, ch - 3, ch + 3, cowlD - 3, cowlD + 3);
    b.at('combi');
    b.add('combi', 'metal', box.x0, box.x1, box.h0, box.h1 - 1, box.d0, box.d1);
    const edge = side > 0 ? box.x1 : box.x0;
    b.add('combi-flue', 'metal', edge - 1, edge + 1, ch - 1, ch + 1, Math.min(cd, cowlD) - 1, Math.max(cd, cowlD) + 1);
    b.add('combi-flue', 'metal', Math.min(wallX, edge), Math.max(wallX, edge), ch - 1, ch + 1, cowlD - 1, cowlD + 1);
    b.add('combi-drain', 'metal', cx - 0.4, cx + 0.4, steel - 3, box.h0, box.d0 + 2, box.d0 + 2.8);
    b.add('combi-fuel', 'metal', cx + 3 - 0.2, cx + 3 + 0.2, steel - 2, box.h0, box.d0 + 3, box.d0 + 3.4);
    b.add('combi-fuel', 'metal', cx + 2.1, cx + 3.9, steel - 3, steel - 1.2, box.d0 - 4, box.d0);
    if (v.fuel === 'separate') b.add('heater-tank', 'drawer', cx - 1, cx + 7, steel - 10, steel - 2, box.d0 - 16, box.d0 - 5);
    b.add('heater-outlet', 'drawer', cx - 1.5, cx + 1.5, box.h0 + 2, box.h0 + 5, box.d1, box.d1 + 3);
    b.add('heater-outlet', 'metal', cx - 2, cx + 2, box.h0 + 1.5, box.h0 + 5.5, box.d1 + 3, box.d1 + 4);

    const co = coAlarm(ctx, 'combi-test', 'diesel combi');
    const top = box.h1 - 1;
    const fixtures: Fixture[] = [
      { id: 'water-heater', label: 'Water heater, hot out', note: 'Every hot line starts here.', system: 'hot', step: 'layout', x: cx + 2, h: top, d: cd + 2 },
      { id: 'water-heater-cold', label: 'Water heater, cold in', system: 'cold', step: 'layout', x: cx - 2, h: top, d: cd + 2 },
      { id: 'heater-power', label: 'Combi heater 12V', note: 'Fuse 15 A at the bay.', system: 'dc', cable: 'wire-10-2', draw: { amps: 10, source: 'estimate', note: 'A combi heater pulls its peak while the glow plug starts; the catalog row gives no current and no maker fuse, so no fuse is set here.', drop: 3 }, step: 'layout', x: side * (g.halfAt(top + 3) - 0.25), h: top + 3, d: cd },
    ];
    const dims = `${fmtIn(COMBI.l)} x ${fmtIn(COMBI.w)} x ${fmtIn(COMBI.h)}`;
    const checks: Check[] = [
      {
        id: 'combi-fit', label: 'Room for the combi heater', value: spot.region ? spot.region.name : 'no room', status: spot.region ? 'ok' : 'fail',
        detail: spot.region
          ? `${dims} with its fittings, ${spot.region.name}, ${fmtIn(box.d0)} to ${fmtIn(box.d1)} from the rear doors.`
          : `Needs ${dims} of clear space ${regions.map((r) => r.name).join(' or ') || 'under the bed or in the galley'}, and nothing there is free. ${KEEP_NOTE}`,
      },
      exhaustCheck(ctx, 'combi-exhaust', 'Combi', skinX, cowlD),
      fuelCheck(v, true),
      co.check,
      { id: 'combi-freeze', label: 'Freezing', value: 'drains itself', status: 'ok', detail: 'Its frost valve dumps the water tank near freezing with the heater off. In winter keep it running, or drain it and refill after.' },
    ];
    return {
      solids: [...b.out, ...co.solids],
      fixtures,
      holes: [{ id: 'combi-drain', label: 'Heater frost drain and fuel line', step: 'combi-holes', x: cx, d: box.d0 + 2.4 }],
      checks,
      bom: [
        { item: 'truma-combi-d', qty: 1, step: 'combi-cowl', for: 'bought first: the cowl and floor holes follow its templates' },
        { item: 'sealant', qty: 1, step: 'combi-holes', for: 'cowl and floor holes' },
        { item: 'ss-p-clamps', qty: 1, step: 'combi', for: 'fuel line under the van' },
        { item: 'duct-outlet-75', qty: 2, step: 'combi', for: 'one by the bed, one by the door' },
        { item: 'heater-duct-75', qty: 2, step: 'combi' },
        { item: 'wh-bypass', qty: 1, step: 'combi' },
        ...(v.fuel === 'separate' ? [{ item: 'heater-tank', qty: 1, step: 'combi' }] : v.engine === 'diesel' ? [{ item: 'transit-fuel-tap-diesel', qty: 1, step: 'combi' }] : []),
        ...co.bom,
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the combi heater ${spot.region?.name ?? 'outline'}, ${dims}, ${fmtIn(box.d0)} to ${fmtIn(box.d1)} from the rear doors. Mark its wall cowl on the ${sideName} wall, ${fmtIn(ch)} up.`, show: ['mark-combi'], view: 'top' }] }],
      steps: [
        {
          id: 'combi-cowl', phase: 'prep', order: 38, view: 'side', hours: 2, needs: ['layout'],
          title: 'Cut the combi heater wall cowl hole',
          why: 'The combi breathes and exhausts through one cowl in the wall. It goes in with the other body holes, while the wall is bare.',
          how: [
            { text: `From the cowl's template, cut its hole in the ${sideName} skin ${fmtIn(ch)} up and ${fmtIn(cowlD)} from the rear doors, between two pillars. Look outside first: no fuel filler, no window, not the sliding door.`, show: ['combi-cowl'] },
            { text: 'Prime the bare edge, set the cowl in butyl and sealant, screw it, and seal the screws.', show: ['combi-cowl'] },
          ],
          check: 'Hose test from outside before the insulation goes in.',
          tools: ['drill', 'step-drill', 'jigsaw', 'metal-blades', 'deburr', 'caulk-gun'],
        },
        {
          id: 'combi-holes', phase: 'floor', order: 14, view: 'under', hours: 2, needs: ['layout'],
          title: 'Combi fuel line and drain holes, check under the van',
          how: [
            { text: 'Mark the fuel line hole, about 3/8", and the frost drain hole, about 1", from the unit\'s template. Drill a 1/8" pilot at each from inside and find it from underneath.', show: ['mark-combi'] },
            { text: CHECK_UNDER, show: ['mark-combi'] },
            { text: 'Open them to size, deburr, prime the edges. The floor goes over them: mark them on the wall to drill up through the plywood later.', show: ['mark-combi'] },
          ],
          tools: ['drill', 'step-drill', 'deburr', 'jack-stands', 'headlamp'],
        },
        {
          id: 'combi', phase: 'furniture', order: 62, view: 'aisle', hours: 10, needs: ['combi-holes', 'combi-cowl', 'wires', 'plumbing', 'floor-vinyl'],
          tools: ['socket-set', 'jack-stands', 'pex-cutter'],
          title: 'Install the combi heater',
          how: [
            { text: `Screw the unit down ${spot.region?.name ?? ''}, then the exhaust and air pipe to the cowl, as short as the manual allows.`, show: ['combi', 'combi-flue', 'combi-cowl'] },
            { text: 'Under the van: the fuel line through its hole to the dosing pump, outlet end raised 15 to 35 degrees, then to the tank. Stainless clamps every 12".', show: ['combi-fuel', ...(v.fuel === 'separate' ? ['heater-tank'] : [])], view: 'under' },
            { text: 'Frost drain through the floor, pointing down. Cold stub to its inlet, hot outlet to the hot line, with shutoffs.', show: ['combi-drain', 'water-heater', 'water-heater-cold'] },
            { text: 'Warm-air ducts to an outlet by the bed and one by the sliding door.', show: ['heater-outlet'] },
            { text: 'Connect the power tail, fused at the bay, and the control panel.', show: ['heater-power', 'run-heater-power'] },
          ],
        },
        {
          id: 'combi-test', phase: 'finish', order: 46, view: 'aisle', hours: 2, needs: ['combi'],
          title: 'Fire the combi and fit the CO alarm',
          how: [
            { text: 'Fill the water side and open a hot tap until it runs without air. Prime the fuel pump.', show: ['water-heater', 'combi-fuel'] },
            { text: 'Run it on high for 30 minutes, doors shut, someone watching. No exhaust smell inside, no drips.', show: ['combi'] },
            { text: `Fit the CO alarm on the wall in the sleeping area, ${fmtIn(co.h)} up, and press test.`, show: ['co-alarm'] },
          ],
          check: 'The CO alarm reads 0 after an hour on high with the doors shut.',
        },
      ],
      info: {
        ...co.info,
        'mark-combi': { name: 'Combi heater outline', note: 'Tape on the floor.' },
        combi: { name: 'Diesel combi heater', note: 'Heats the van and 2.64 gal of water.', items: ['truma-combi-d'] },
        'combi-cowl': { name: 'Wall cowl', note: 'Combustion air in, exhaust out.', items: ['truma-combi-d'] },
        'combi-flue': { name: 'Exhaust and air pipe', items: ['truma-combi-d'] },
        'combi-drain': { name: 'Frost drain', note: 'Through the floor.', items: ['truma-combi-d'] },
        'combi-fuel': { name: 'Fuel line and dosing pump', items: ['truma-combi-d'] },
        'heater-tank': { name: 'Heater diesel tank', note: '8 to 10 L under the floor.', items: ['heater-tank'] },
        'heater-outlet': { name: 'Warm-air duct and outlet', items: ['heater-duct-75', 'duct-outlet-75'] },
      },
    };
  },
});

// ---------------------------------------------------------------------------------------------
// No fuel burner
// ---------------------------------------------------------------------------------------------

/**
 * Nothing burns fuel in the van: a small electric heater for nights on shore power. Honest
 * about its limits: no rooftop air conditioner here heats, and a battery cannot run a heater.
 */
export const SHORE_HEAT = defineModule({
  id: 'shore-heat',
  slot: 'heat',
  name: 'Electric heat on shore power only',
  blurb: 'No fuel, no holes, no exhaust. A small electric heater for campgrounds with hookups. Off grid it does nothing: a battery runs it about an hour, and the Velit 2000R air conditioner only cools.',
  requires: ['electrical'],
  params: {},
  build: (ctx) => {
    const outlets = ctx.fixtures.filter((f) => f.system === 'ac' && f.fitting).map((f) => f.id);
    const shore = ctx.fixtures.some((f) => f.id === 'shore');
    return {
      checks: [
        {
          id: 'heat-offgrid', label: 'Heat off grid', value: 'none', status: 'warn',
          detail: `A 750 W heater empties a 100 Ah battery in about 1 1/2 hours through an inverter.${ctx.has('climate') === 'roof-ac-12v' ? ' The Velit 2000R only cools.' : ''} Cold nights without hookups need a diesel heater.`,
        },
        {
          id: 'heat-shore', label: 'Shore power to run it', value: shore ? 'inlet in the build' : 'no inlet yet', status: shore ? 'ok' : 'warn',
          detail: shore ? 'The shore inlet comes with the 120V air conditioner.' : 'Needs a shore power inlet and a 120V outlet. The 120V rooftop air conditioner adds the inlet; otherwise it comes with the electrical system later.',
        },
      ],
      bom: [{ item: 'space-heater', qty: 1, step: 'heat-shore', later: true }],
      steps: [
        {
          id: 'heat-shore', phase: 'finish', order: 47, view: 'aisle', hours: 0, needs: ['wall-panels'],
          title: 'Electric heater for hookup nights',
          how: [
            { text: 'Plug it only into a 120V outlet on shore power, never through the inverter overnight.', show: outlets.length ? outlets : ['@fixtures'] },
            'Stand it on the floor in the aisle, clear of bedding and curtains, with tip-over and overheat shutoff. Store it strapped down for driving.',
          ],
        },
      ],
    };
  },
});
