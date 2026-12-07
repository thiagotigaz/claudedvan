import { boxes, SIDES } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Check, type Ctx, type Fixture, type PartRow, type Solid } from '../engine/types';
import { fmtIn } from '../model/format';
import { WELL_SIDE } from '../model/params';

export const WATER_LB = 8.34;
/** What one person uses in a day, for how long the fresh tank lasts. */
export const GAL_PER_PERSON_DAY = 2;
/** Closed-cell foam the tank stands on. */
export const TANK_PAD = 0.5;
/** Gap to the wall panel and under the bed. */
const CLEAR = 0.25;
/** The straps only keep a tank seated. A hard stop is held by the boxed-in stops (ADR-0021), not by them. */
const STRAP_W = 1.25;
const STRAP_T = 0.08;
/** A 2x4 on edge: 1 1/2" thick along the van, 3 1/2" tall. */
const CLEAT_T = 1.5;
const CLEAT_H = 3.5;
/** An end cleat is a 2x4 ripped in half along its length, 3/4" thick, so it fits in the gap to what stands ahead of the tank. */
const END_T = CLEAT_T / 2;
/** The most a packing block can bridge between an end cleat and its pillar. */
const PACK_MAX = 1;
/** Seating straps per tank: the maker's two, or two coil straps when the maker ships none. */
const SEAT_STRAPS = 2;
/** End to end, the shortest SeeLevel sensor strip. */
const SENSOR = 9;
/** About what an empty polyethylene tank this size weighs. */
const EMPTY_LB = 25;

export interface Box { x0: number; x1: number; h0: number; h1: number; d0: number; d1: number }
export const volume = (b: Box) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.h1 - b.h0) * Math.max(0, b.d1 - b.d0);
export const overlaps = (a: Box, b: Box, e = 0.01) =>
  a.x0 < b.x1 - e && b.x0 < a.x1 - e && a.h0 < b.h1 - e && b.h0 < a.h1 - e && a.d0 < b.d1 - e && b.d0 < a.d1 - e;

/**
 * Ready-made tanks the owner can buy (ADR-0009). Outside length (along the van), depth (in from
 * the wall) and height, rated gallons, and the arch molded under it for the wheel tub: its length,
 * height and depth from the wall face. A tank with no arch stands on the floor ahead of the tub.
 * Sizes come from the catalog Notes (data/catalog-water.csv); arches marked "estimate" were not
 * published and must be measured before buying.
 */
export const TANK_MODELS = {
  'nwc-24': { item: 'tank-transit-nwc-c24', name: 'NW Conversions 24 gal Transit wheel well tank', l: 44.5, depth: 12.5, h: 16, gal: 24, makerStraps: 2, arch: { l: 37, h: 12, depth: 9, estimate: true } },
  'torva-20': { item: 'tank-torva-20', name: 'TORVA 20 gal wheel well tank', l: 47, depth: 11, h: 16, gal: 20, makerStraps: 0, arch: { l: 38, h: 12, depth: 9, estimate: true } },
  'torva-33': { item: 'tank-torva-33', name: 'TORVA 33 gal wheel well tank', l: 48, depth: 12.5, h: 20, gal: 33, makerStraps: 0, arch: { l: 39, h: 12.75, depth: 9.25, estimate: false } },
  'rect-20': { item: 'tank-rect-classa-t2000', name: 'Class A Customs 20 gal rectangular tank, ahead of the wheel well', l: 32.5, depth: 11.75, h: 11.75, gal: 20, makerStraps: 0, arch: undefined },
} as const;
export type TankModelId = keyof typeof TANK_MODELS;
const MODEL_CHOICES = (Object.entries(TANK_MODELS) as [TankModelId, (typeof TANK_MODELS)[TankModelId]][]).map(([id, m]) => ({ id, label: `${m.name}, ${m.l}" x ${m.depth}" x ${m.h}"` }));

type Use = 'fresh' | 'grey' | 'none';
const SIDE_NAME = { [-1]: 'driver', [1]: 'passenger' } as const;

/**
 * Where one ready-made tank stands on one side. Worked out with x positive outboard, then
 * mirrored. A wheel-well tank is centered over the tub with its back to the wall; a plain tank
 * stands on the floor just ahead of the tub.
 */
export function placeTank(ctx: Pick<Ctx, 'g' | 'p'>, s: -1 | 1, modelId: TankModelId) {
  const { g, p } = ctx;
  const { well } = g;
  const m = TANK_MODELS[modelId];
  const xo = p.widthLow / 2 - CLEAR;
  const xi = xo - m.depth;
  const center = (well.d0 + well.d1) / 2;
  const [d0, d1] = m.arch ? [center - m.l / 2, center + m.l / 2] : [well.d1 + 0.5, well.d1 + 0.5 + m.l];
  const outer: Box = { x0: xi, x1: xo, h0: TANK_PAD, h1: TANK_PAD + m.h, d0, d1 };
  const arch: Box | undefined = m.arch && { x0: xo - m.arch.depth, x1: xo + 1, h0: 0, h1: TANK_PAD + m.arch.h, d0: center - m.arch.l / 2, d1: center + m.arch.l / 2 };
  // the arch splits the tank into the part over the tub, the skirt inboard of it, and the two ends
  const parts: Box[] = arch
    ? [
        { ...outer, h0: arch.h1 },
        { ...outer, x1: arch.x0, h1: arch.h1 },
        { ...outer, x0: arch.x0, h1: arch.h1, d1: arch.d0 },
        { ...outer, x0: arch.x0, h1: arch.h1, d0: arch.d1 },
      ].filter((b) => volume(b) > 1e-6)
    : [outer];
  // the steel tub, measured from the wall face, against the arch it must fit in
  const tub = { l: well.d1 - well.d0, h: well.tubTop - TANK_PAD, depth: xo + CLEAR - (well.x0 + WELL_SIDE) };
  const fits = !m.arch || (tub.l <= m.arch.l && tub.h <= m.arch.h && tub.depth <= m.arch.depth);
  const toX = (b: Box): Box => (s > 0 ? b : { ...b, x0: -b.x1, x1: -b.x0 });
  const fullLb = m.gal * WATER_LB + EMPTY_LB;
  return { s, model: m, modelId, xi, xo, outer, arch, tub, fits, fullLb, top: outer.h1, toX, boxes: parts.map(toX), footprint: toX(outer) };
}
export type Tank = ReturnType<typeof placeTank>;

const USE_CHOICES = [{ id: 'fresh', label: 'Fresh water' }, { id: 'grey', label: 'Grey water' }, { id: 'none', label: 'None' }];

/**
 * Ready-made water tanks over the rear wheel wells (ADR-0009). They replace the plywood wheel
 * well boxes. No post pocket, so a bunk's front posts start at the bed, and the under-bed narrows
 * to clear how far the tanks reach in.
 */
export const WHEEL_WELL_TANKS = defineModule({
  id: 'wheel-well-tanks',
  slot: 'water',
  name: 'Ready-made tanks over the wheel wells',
  blurb: 'A ready-made polyethylene tank over each rear wheel well, in place of the plywood box: 20 to 33 gal each, molded to sit over the wheel tub. Fresh, grey or none on each side. The under-bed narrows to clear them, and a bunk\'s front posts start at the bed frame.',
  params: {
    driver: { kind: 'choice', value: 'fresh', label: 'Driver side tank', choices: USE_CHOICES, note: 'Two fresh tanks are linked low with a hose, so they fill and drain together.' },
    passenger: { kind: 'choice', value: 'fresh', label: 'Passenger side tank', choices: USE_CHOICES },
    driverModel: { kind: 'choice', value: 'nwc-24', label: 'Driver side tank model', choices: MODEL_CHOICES, note: 'The NW Conversions tank is shaped for the Transit wheel well. The TORVA 20 is cheaper on Amazon. The TORVA 33 holds most but is 20" tall.' },
    passengerModel: { kind: 'choice', value: 'nwc-24', label: 'Passenger side tank model', choices: MODEL_CHOICES },
  },
  resolve: (v) => {
    const used = (['driver', 'passenger'] as const).filter((s) => v[s] !== 'none');
    const depth = Math.max(0, ...used.map((s) => TANK_MODELS[(s === 'driver' ? v.driverModel : v.passengerModel) as TankModelId]?.depth ?? 0));
    return used.length ? { tankDepth: depth, frontPostsOnBed: 1 } : {};
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const { lower } = g;
    const bed = !!ctx.has('bed');
    const underbed = !!ctx.has('underbed');
    const use = { [-1]: v.driver as Use, [1]: v.passenger as Use } as Record<-1 | 1, Use>;
    const modelOf = { [-1]: v.driverModel as TankModelId, [1]: v.passengerModel as TankModelId } as Record<-1 | 1, TankModelId>;
    const tanks = SIDES.filter((s) => use[s] !== 'none' && TANK_MODELS[modelOf[s]]).map((s) => ({
      use: use[s] as Exclude<Use, 'none'>,
      side: SIDE_NAME[s],
      part: `tank-${SIDE_NAME[s]}`,
      ...placeTank(ctx, s, modelOf[s]),
    }));
    if (!tanks.length) return {};

    // the first fresh tank is `tank`: every water line starts there
    const fresh = tanks.filter((t) => t.use === 'fresh');
    const grey = tanks.filter((t) => t.use === 'grey');
    const freshGal = fresh.reduce((a, t) => a + t.model.gal, 0);
    const greyGal = grey.reduce((a, t) => a + t.model.gal, 0);
    type T = (typeof tanks)[number];
    const idOf = (t: T) => (t.use === 'fresh' ? (fresh.indexOf(t) === 0 ? 'tank' : 'tank-2') : grey.indexOf(t) === 0 ? 'grey-tank' : 'grey-tank-2');
    const nameOf = (t: T) => `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`;
    /** the maker's straps ship with the tank; otherwise two coil straps just seat it */
    const makerStraps = (t: T) => t.model.makerStraps > 0;
    /** the pillar nearest a tank end, from the rear doors */
    const pillarNear = (d: number) => g.shell.pillars.reduce((best, p) => (Math.abs(p - d) < Math.abs(best - d) ? p : best), g.shell.pillars[0]);
    /** the gap between the tank top and the bed ledger above it, filled with foam */
    const shimH = (t: T) => (bed ? Math.max(0, lower.ledger.bottom - t.top) : 0);
    const gal = (n: number) => `${Math.round(n * 10) / 10} gal`;

    const b = boxes('layout');
    const steel = -g.floor.top;
    const fixtures: Fixture[] = [];
    const strapRows: PartRow[] = [];
    const cleatRows: PartRow[] = [];
    const anchors: Anchor[] = [];
    let shimArea = 0;
    for (const t of tanks) {
      const { s, outer, toX } = t;
      // ---- layout: the footprint on the floor ----
      b.at('layout');
      b.as({ until: 'floor-insulate' });
      const f = t.footprint;
      for (const [d0, d1] of [[outer.d0, outer.d0 + 0.5], [outer.d1 - 0.5, outer.d1]]) b.add('mark-tank', 'mark', f.x0, f.x1, steel, steel + 0.06, d0, d1);
      const inb = toX({ ...outer, x1: outer.x0 + 0.5 });
      b.add('mark-tank', 'mark', inb.x0, inb.x1, steel, steel + 0.06, outer.d0, outer.d1);

      // ---- the tank and the foam pad under it ----
      b.at('tanks');
      b.as({});
      for (const x of t.boxes) b.add(t.part, t.use === 'fresh' ? 'drawer' : 'well', x.x0, x.x1, x.h0, x.h1, x.d0, x.d1);
      for (const x of t.boxes.filter((q) => q.h0 <= TANK_PAD + 1e-6)) b.add('tank-pad', 'foam', x.x0, x.x1, 0, TANK_PAD, x.d0, x.d1);

      // ---- boxed in: the wall outboard, the carcass (or an inboard cleat) inboard, the ledger above,
      // and a 2x4 cleat at each end bolted to an M8 rivnut in the nearest pillar ----
      const front = t.outer.d1;
      const rear = t.outer.d0;
      // each end cleat is a 2x4 ripped in half (3/4" thick): the galley and bathroom start 3/4" past the tank end
      for (const [c0, c1] of [[rear - END_T, rear], [front, front + END_T]]) {
        const q = toX({ x0: t.xi, x1: t.xo, h0: 0, h1: CLEAT_H, d0: c0, d1: c1 });
        b.add('tank-cleat', 'lumber', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
      }
      cleatRows.push({ id: 'tank-cleat', group: 'Water tanks', name: `Tank end cleats, ${t.side} side`, stock: '2x4', item: 'lumber-2x4', step: 'tanks', qty: 2, size: fmtIn(t.xo - t.xi), len: t.xo - t.xi, note: `Rip a 2x4 in half along its length to 3/4\" x 3 1/2\", then cut two. On edge across each end of the tank, from the wall to its inboard face. One M8 bolt into the rivnut in the pillar at each end; if a cleat stops short of the pillar, pack it out with a block.` });
      for (const end of [rear, front]) {
        anchors.push({ type: 'rivnut-m8', step: 'rivnuts', x: t.s * g.shell.pillarAt(CLEAT_H / 2), h: CLEAT_H / 2, d: pillarNear(end) });
      }
      if (!underbed) {
        // nothing built beside the tank on its inboard side: a cleat screwed to both end cleats stops it
        const q = toX({ x0: t.xi - CLEAT_T, x1: t.xi, h0: 0, h1: CLEAT_H, d0: rear, d1: front });
        b.add('tank-cleat', 'lumber', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
        cleatRows.push({ id: 'tank-cleat-inboard', group: 'Water tanks', name: `Tank inboard cleat, ${t.side} side`, stock: '2x4', item: 'lumber-2x4', step: 'tanks', qty: 1, size: fmtIn(front - rear), len: front - rear, note: 'On edge along the tank\'s inboard face, between the end cleats. Screwed to both.' });
      }
      const shim = shimH(t);
      if (bed && shim > 0.01) {
        // foam fills the gap under the wall ledger, so the ledger holds the tank down
        const sx0 = Math.max(t.xi, lower.ledger.x0);
        const sx1 = Math.min(t.xo, lower.ledger.x1);
        if (sx1 - sx0 > 0.01) {
          const q = toX({ x0: sx0, x1: sx1, h0: t.top, h1: t.top + shim, d0: Math.max(rear, lower.ledger.d0), d1: Math.min(front, lower.ledger.d1) });
          b.at('tanks');
          b.add('tank-shim', 'foam', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
          shimArea += (sx1 - sx0) * (q.d1 - q.d0);
        }
      }

      // ---- straps over the top: the maker's two keep the tank seated, they do not hold it in a hard stop ----
      const n = SEAT_STRAPS;
      for (let i = 0; i < n; i++) {
        const c = outer.d0 + ((outer.d1 - outer.d0) * (i + 0.5)) / n;
        const add = (u0: number, u1: number, h0: number, h1: number) => {
          const q = toX({ x0: u0, x1: u1, h0, h1, d0: c - STRAP_W / 2, d1: c + STRAP_W / 2 });
          b.add('tank-strap', 'metal', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
        };
        const e = underbed ? 0 : CLEAT_T; // the inboard cleat, when there is one, sits against the tank
        add(t.xi - e - STRAP_T, t.xo, t.top, t.top + STRAP_T);
        add(t.xi - e - STRAP_T, t.xi - e, 0, t.top);
        add(t.xi - e - 1.5, t.xi - e, 0, STRAP_T);
      }
      if (!makerStraps(t)) {
        const strapLen = (t.top + STRAP_T) * 2 + (t.xo - t.xi) + 1.5;
        strapRows.push({ id: 'tank-strap', group: 'Water tanks', name: `Tank straps, ${t.side} side`, stock: '1 1/4" x 16 ga galvanized coil strap', item: 'tank-strap', step: 'tanks', qty: n, size: fmtIn(strapLen), len: strapLen, note: 'Over the top and down both faces. They only keep the tank seated; the cleats hold it. Three #10 x 1 1/2" screws at each end.' });
      }

      // ---- fixtures: outlet low and inboard on the front end, fill and sensor beside it ----
      const id = idOf(t);
      const name = nameOf(t);
      const end = outer.d1;
      if (t.use === 'fresh') {
        fixtures.push({
          id, label: id === 'tank' ? 'Fresh water tank' : 'Second fresh water tank',
          note: id === 'tank' ? `${name}, outlet low on its front end. Every water line starts here.` : `${name}. Linked low to the first tank with a hose, so they fill and drain together.`,
          system: 'cold', step: 'layout', x: toX({ ...outer, x0: t.xi + 1, x1: t.xi + 1 }).x0, h: TANK_PAD + 1.5, d: end,
        });
      } else {
        fixtures.push({ id, label: id === 'grey-tank' ? 'Grey water tank' : 'Second grey water tank', note: `${name}. Inlet high on its front end, from the sink drain; dump valve low.`, system: 'fill', step: 'layout', x: toX({ ...outer, x0: t.xi + 1.5, x1: t.xi + 1.5 }).x0, h: t.top - 1.5, d: end });
      }
      if (id === 'tank') {
        fixtures.push({ id: 'tank-fill', label: 'Tank fill inlet', note: 'High on the outboard side of the fresh tank, near its front end. The fill hose from the port in the body comes down the wall to it. The vent goes beside it.', system: 'fill', step: 'layout', x: s * t.xo, h: t.top - 1.5, d: end - 3 });
      }
      fixtures.push({ id: `${id}-level`, label: `${id.startsWith('grey') ? 'Grey' : 'Fresh'} tank level sensor${id.endsWith('-2') ? ', second tank' : ''}`, note: `${name}: a ${fmtIn(SENSOR)} strip stuck on the front end.`, system: 'dc', cable: 'wire-14-2', draw: { amps: 0.05, source: 'estimate', note: 'A stick-on level strip and its readout draw a few milliamps; no model is named in the catalog.', drop: 3 }, step: 'layout', x: s * (t.xo - 1.5), h: Math.max(TANK_PAD + SENSOR / 2, t.top - SENSOR / 2), d: end });
    }

    // ---- checks ----
    const checks: Check[] = [];
    for (const t of tanks) {
      const m = t.model;
      checks.push({
        id: `tank-${t.side}`,
        label: `${t.side === 'driver' ? 'Driver' : 'Passenger'} ${t.use} tank`,
        value: `${gal(m.gal)}, ${Math.round(t.fullLb)} lb full`,
        status: 'ok',
        detail: `${m.name}: ${m.l}" long, ${m.depth}" in from the wall, ${m.h}" tall, from ${fmtIn(t.outer.d0)} to ${fmtIn(t.outer.d1)} forward of the doors.`,
      });
      if (m.arch) {
        checks.push({
          id: `tank-fit-${t.side}`,
          label: `${t.side === 'driver' ? 'Driver' : 'Passenger'} tank fits over the wheel tub`,
          value: t.fits ? 'fits' : 'too small',
          status: !t.fits ? 'fail' : m.arch.estimate ? 'warn' : 'ok',
          detail: `The tub is ${fmtIn(t.tub.l)} long, ${fmtIn(t.tub.h)} tall above the pad and ${fmtIn(t.tub.depth)} out from the wall; the arch is ${fmtIn(m.arch.l)} x ${fmtIn(m.arch.h)} x ${fmtIn(m.arch.depth)}.${m.arch.estimate ? ' The maker does not publish the arch: measure it, and your tub, before buying.' : ''}`,
        });
      }
    }
    if (fresh.length) {
      checks.push({ id: 'tank-fresh', label: 'Fresh water', value: gal(freshGal), status: freshGal >= 10 ? 'ok' : 'warn', detail: `About ${Math.round((freshGal / (GAL_PER_PERSON_DAY * 4)) * 10) / 10} days for four at 2 gal each a day.` });
    }
    const lb = (s: -1 | 1) => tanks.find((t) => t.s === s)?.fullLb ?? 0;
    const diff = Math.abs(lb(-1) - lb(1));
    checks.push({
      id: 'tank-balance', label: 'Left to right balance, tanks full', value: `${Math.round(diff)} lb`, status: diff <= 50 ? 'ok' : 'warn',
      detail: `Driver ${Math.round(lb(-1))} lb, passenger ${Math.round(lb(1))} lb. Within 50 lb keeps the van level on its springs.`,
    });
    // under the bed: the beams, the deck and the wall ledgers
    const bedParts = new Set(['bed-beam', 'ledger', 'bed-deck']);
    const hits = (t: T, list: Solid[]) => list.filter((x) => t.boxes.some((bx) => overlaps(bx, x)));
    if (bed) {
      const under = tanks.flatMap((t) => hits(t, ctx.solids.filter((x) => bedParts.has(x.part))));
      const gap = lower.ledger.bottom - Math.max(...tanks.map((t) => t.top));
      checks.push({
        id: 'tank-beams', label: 'Tanks under the bed and its ledgers',
        value: under.length ? `hits ${[...new Set(under.map((x) => x.part))].join(', ')}` : `${fmtIn(gap)} under the ledgers`,
        status: under.length ? 'fail' : 'ok',
        detail: under.length ? 'Pick a shorter tank: the 16" tanks fit under a bed this low.' : 'The wall ledgers sit just above the tanks; the beams and deck go on after them.',
      });
    }
    const other = ctx.solids.filter((x) => !bedParts.has(x.part) && x.layer === undefined && x.part !== 'post-front' && x.part !== 'post-rear');
    const crash = tanks.flatMap((t) => hits(t, other).map((x) => x.part));
    const slider = g.shell.slider;
    if (tanks.some((t) => t.s > 0 && t.outer.d1 > slider.d0 && t.outer.d0 < slider.d1)) crash.push('sliding door opening');
    checks.push({
      id: 'tank-clear', label: 'Tanks clear of the furniture', value: crash.length ? [...new Set(crash)].join(', ') : 'clear', status: crash.length ? 'fail' : 'ok',
      detail: crash.length ? 'A tank runs into something built before it.' : `The under-bed stops ${fmtIn(g.under.half)} out from the center line to clear them. Their ends reach ${fmtIn(Math.min(...tanks.map((t) => t.outer.d0)))} to ${fmtIn(Math.max(...tanks.map((t) => t.outer.d1)))} forward of the doors; the galley, bathroom and electrical bay stay clear of that.`,
    });
    // a full tank is held in every direction by something built into the van, never by its straps
    // Each direction names what stops it, or null when nothing does. A direction with none fails.
    // The ledger above is a stop only when it is over the tank; with no bed nothing is, which warns.
    const stopLines: string[] = [];
    const stopValues: string[] = [];
    let restraint: Check['status'] = 'ok';
    const worse = (to: Check['status']) => { if (to === 'fail' || restraint === 'ok') restraint = to; };
    for (const t of tanks) {
      const endCentres = [t.outer.d0 - END_T / 2, t.outer.d1 + END_T / 2];
      const hasPillar = g.shell.pillars.length > 0;
      const miss = hasPillar ? endCentres.map((c) => Math.abs(pillarNear(c) - c) - (g.shell.pillarW + END_T) / 2) : [];
      const underLedger = bed && t.outer.d0 < lower.ledger.d1 && t.outer.d1 > lower.ledger.d0;
      const stops: Record<'outboard' | 'inboard' | 'above' | 'ends', string | null> = {
        outboard: t.xo > 0 ? 'the wall' : null,
        inboard: underbed ? 'the under-bed carcass side' : 'an inboard cleat screwed to both end cleats',
        above: underLedger ? (shimH(t) > 0.01 ? 'the bed ledger over a foam shim' : 'the bed ledger') : null,
        ends: hasPillar ? 'a 2x4 cleat at each end on an M8 rivnut in the nearest pillar' : null,
      };
      const missing = (['outboard', 'inboard', 'ends'] as const).filter((k) => !stops[k]);
      if (missing.length) worse('fail');
      // a block up to an inch thick packs a cleat out to its pillar; further than that warns
      if (!stops.above || miss.some((m) => m > PACK_MAX)) worse('warn');
      const far = miss.filter((m) => m > 0);
      stopLines.push([
        `${t.side} tank. Outboard: ${stops.outboard ?? 'NONE'}`,
        `inboard: ${stops.inboard}`,
        `above: ${stops.above ?? 'NONE, nothing built over it and only the straps keep it seated, so add a ledger or a bed above it'}`,
        `ends: ${stops.ends ?? 'NONE, no pillar to bolt the end cleats to'}`,
      ].join('; ') + (far.length ? ` (a cleat is ${fmtIn(Math.max(...far))} from its pillar: pack it out with a block to reach the pillar)` : ''));
      stopValues.push(`${t.side}: ${[stops.outboard && 'wall', underbed ? 'carcass' : 'inboard cleat', stops.above && 'ledger', stops.ends && 'end cleats'].filter(Boolean).join(', ')}`);
    }
    checks.push({
      id: 'tank-restraint', group: 'safety', label: 'Tank restraint', value: stopValues.join('; '), status: restraint,
      detail: `${stopLines.join('. ')}. The straps only keep the tank seated; they make no load claim, and nothing here is held by floor plywood alone.`,
    });

    // ---- what to buy: each side's tank, by model ----
    const byItem = new Map<string, T[]>();
    for (const t of tanks) byItem.set(t.model.item, [...(byItem.get(t.model.item) ?? []), t]);
    const footprint = tanks.reduce((a, t) => a + (t.xo - t.xi) * (t.outer.d1 - t.outer.d0), 0);
    const bom: BomLine[] = [
      ...[...byItem].map(([item, list]) => ({ item, qty: list.length, step: 'tank-order', for: list.map((t) => `${t.side} ${t.use}`).join(', ') })),
      { item: 'tank-fittings', qty: tanks.length, step: 'tanks', for: 'hose barbs, vent and clamps per tank' },
      { item: 'tank-pad', qty: Math.max(1, Math.ceil((footprint * 1.3) / (24 * 144))), step: 'tanks', for: `${Math.round((footprint / 144) * 10) / 10} sq ft of pad` },
      // one M8 rivnut and bolt per cleat end; the carcass or inboard cleat needs none (it is screwed to the end cleats)
      { item: 'rivnut-m8', qty: anchors.length, step: 'tanks', for: 'end cleats to the pillars' },
      { item: 'tank-monitor', qty: 1, step: 'tanks', for: 'panel and two sensor strips' },
      { item: 'tank-sensor', qty: tanks.length - 2, step: 'tanks', for: 'sensor strips past the two in the kit' },
    ].filter((l) => l.qty > 0);
    const parts: PartRow[] = [
      ...tanks.map((t) => ({ id: t.part, group: 'Water tanks', name: `${t.side === 'driver' ? 'Driver' : 'Passenger'} tank, ${t.use}`, stock: t.model.name, qty: 1, size: `${t.model.l}" x ${t.model.depth}" x ${t.model.h}"`, step: 'tank-order', note: `${gal(t.model.gal)}, ready-made.` })),
      ...cleatRows,
      ...strapRows,
    ];
    if (shimArea > 0) {
      // the foam under the ledger comes out of the same pad stock as the floor pad
      const pad = bom.find((l) => l.item === 'tank-pad');
      if (pad) {
        pad.qty = Math.max(1, Math.ceil(((footprint + shimArea) * 1.3) / (24 * 144)));
        pad.for = `${Math.round(((footprint + shimArea) / 144) * 10) / 10} sq ft of pad, with the strips under the ledger`;
      }
    }

    const tankIds = tanks.map((t) => t.part);
    const levels = fixtures.filter((f) => f.id.endsWith('-level')).map((f) => f.id);
    const ends = fixtures.filter((f) => ['tank', 'tank-2', 'tank-fill', 'grey-tank', 'grey-tank-2'].includes(f.id)).map((f) => f.id);
    const strapText = tanks.every(makerStraps)
      ? 'Put the maker\'s two straps over each tank and tighten them just snug.'
      : 'Put two coil straps over each tank: across the top, down the inboard face and down the outboard face, three #10 x 1 1/2" screws at each end. (The maker\'s own straps replace these where the tank comes with them.)';
    const models = [...new Set(tanks.map((t) => t.model.name))].join(' and ');

    return {
      solids: b.out,
      fixtures,
      parts,
      bom,
      checks,
      facts: { freshGal, greyGal },
      loads: [],
      anchors,
      // the bed module declares this one too; only add it when there is no bed
      anchorTypes: bed ? [] : [{ type: 'rivnut-m8', label: 'M8 rivnut', note: 'In a pillar, for a tank end cleat bolt.', color: '--a-wall' }],
      extend: [{
        step: 'layout',
        how: [{ text: `Tape the ${tanks.length === 1 ? 'tank' : 'two tanks'} over the wheel wells: ${tanks.map((t) => `${t.side} ${t.use}, ${fmtIn(t.outer.d0)} to ${fmtIn(t.outer.d1)} forward of the doors`).join('; ')}, reaching ${fmtIn(tanks[0].model.depth)} in from the wall. Nothing else goes in that footprint.`, show: ['mark-tank'], view: 'top' }],
      }],
      steps: [
        {
          id: 'tank-order', phase: 'prep', order: 26, view: 'rear', hours: 1, needs: ['layout'],
          title: 'Check the tank fit and order the tanks',
          why: 'Measure the wheel wells while the shell is bare, so the tank you order is sure to sit over the tub.',
          how: [
            { text: `Measure each steel wheel tub: its length, its height above the floor, and how far it sticks out from the wall. Compare with the arch under ${models}.`, show: ['wheel-tub', 'mark-tank'] },
            { text: `Order ${tanks.length === 1 ? 'the tank' : 'both tanks'}: ${tanks.map((t) => `${t.model.name} on the ${t.side} side`).join(', ')}. Check the port thread (NPT or BSPT) before buying fittings.`, show: tankIds.length ? ['mark-tank'] : [] },
          ],
          check: 'The tub fits under the tank arch with room to spare all round.',
          tools: ['tape-measure'],
        },
        {
          id: 'tanks', phase: 'furniture', order: 5, view: 'rear', hours: 4, needs: ['wells', 'wall-panels', 'tank-order', 'ledgers'],
          title: 'Set and box in the water tanks',
          why: 'A full tank is the heaviest thing in the back. In a crash it must not move at all, so it is boxed in by solid wood and steel, not held by straps.',
          how: [
            { text: 'Cut 1/2" closed-cell foam to the footprint and glue it to the floor with a few dabs.', show: ['tank-pad'] },
            { text: 'Lower each tank over its wheel tub, back against the wall, before the carcass and the bed.', show: tankIds },
            { text: `Box each tank in. Outboard, the wall stops it. Inboard, ${underbed ? 'the side of the under-bed carcass stops it' : 'screw a 2x4 cleat on edge along its inboard face, between the end cleats'}.${bed ? ' Above, the bed ledger stops it from lifting: pack any gap under the ledger with a strip of the foam.' : ''}`, show: ['tank-cleat', 'tank-shim'] },
            { text: 'At each end of each tank, set a 2x4 cleat on edge across the tank, from the wall to the tank\'s inboard face. Bolt it through into the M8 rivnut in the nearest pillar. If the pillar is not quite beside the cleat, pack the cleat out with a block of 2x4 so the bolt reaches the pillar.', show: ['tank-cleat'] },
            { text: `${strapText} The straps only keep the tank seated; the stops above hold it.`, show: ['tank-strap'] },
            { text: `Fittings: thread in the hose barbs with PTFE tape.${fresh.length === 2 ? ' Link the two fresh tanks low with a hose under the floor, so they fill and drain together.' : ''} Run the vent hose up beside the fill hose, higher than the fill port.`, show: ends },
            { text: 'Stick a level sensor strip on the front end of each tank, clean and dry, and connect the wire left there in the rough-in.', show: levels },
            { text: 'Leak test: fill each tank to the top and leave it 24 hours on dry paper towels.', show: [...tankIds, ...ends] },
          ],
          check: 'Dry towels after 24 hours. Full, a hard shove at the top does not move the tank at all, and every cleat bolt is tight in its pillar.',
          tools: ['drill', 'ptfe-tape', 'utility-knife'],
        },
      ],
      info: {
        ...Object.fromEntries(tanks.map((t) => [t.part, { name: `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`, note: `${t.model.name}, ${gal(t.model.gal)}, ${Math.round(t.fullLb)} lb full.`, items: [t.model.item, 'tank-fittings'] }])),
        'tank-pad': { name: 'Foam pad', note: '1/2" closed-cell foam under the tank.', items: ['tank-pad'] },
        'tank-strap': { name: 'Tank strap', note: 'Keeps the tank seated, nothing more. The maker\'s two straps, or galvanized coil strap with three screws at each end.', items: tanks.every(makerStraps) ? [] : ['tank-strap'] },
        'tank-cleat': { name: 'Tank cleat', note: '2x4 on edge. One at each end of the tank, bolted to an M8 rivnut in the nearest pillar; with no carcass beside the tank, one more along its inboard face.', items: ['lumber-2x4', 'rivnut-m8'] },
        'tank-shim': { name: 'Foam shim', note: 'Foam under the wall ledger, so the ledger stops the tank from lifting.', items: ['tank-pad'] },
        'mark-tank': { name: 'Water tank', note: 'Where a tank goes over the wheel well.' },
      },
    };
  },
});
