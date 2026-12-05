import { boxes, SIDES } from '../engine/geom';
import { defineModule, type BomLine, type Check, type Ctx, type Fixture, type PartRow, type Solid } from '../engine/types';
import { fmtIn } from '../model/format';
import { WELL_SIDE } from '../model/params';

export const WATER_LB = 8.34;
/** Closed-cell foam the tank stands on. */
export const TANK_PAD = 0.5;
/** Gap to the wall panel and under the bed. */
const CLEAR = 0.25;
/**
 * Straps over each tank keep it from lifting off the pad and rattling. They end in floor
 * plywood and wall furring, so nothing here counts on them to hold the tank in a crash: the
 * stops do that (ADR-0021).
 */
const STRAPS_PER_TANK = 2;
const STRAP_W = 1.25;
const STRAP_T = 0.08;
/** An end cleat is a 2x4 laid flat on the wall: 1.5" out from it and 3.5" along the van. */
const CLEAT_T = 1.5;
const CLEAT_W = 3.5;
/** The farthest a cleat may run along the van to reach a pillar. */
const CLEAT_MAX = 24;
/** The carcass side counts as the inboard stop if it stands this close to the tank. */
const CARCASS_REACH = 1;
/** The inboard cleat, when there is no carcass: a 2x4 on edge on the floor. */
const FLOOR_CLEAT_H = 3.5;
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
 * published and must be measured before buying. `strapsIncluded` is how many straps the maker
 * ships with each tank: the catalog lists two for the NW Conversions tank and none for the rest.
 */
export const TANK_MODELS = {
  'nwc-24': { item: 'tank-transit-nwc-c24', name: 'NW Conversions 24 gal Transit wheel well tank', l: 44.5, depth: 12.5, h: 16, gal: 24, strapsIncluded: 2, arch: { l: 37, h: 12, depth: 9, estimate: true } },
  'torva-20': { item: 'tank-torva-20', name: 'TORVA 20 gal wheel well tank', l: 47, depth: 11, h: 16, gal: 20, strapsIncluded: 0, arch: { l: 38, h: 12, depth: 9, estimate: true } },
  'torva-33': { item: 'tank-torva-33', name: 'TORVA 33 gal wheel well tank', l: 48, depth: 12.5, h: 20, gal: 33, strapsIncluded: 0, arch: { l: 39, h: 12.75, depth: 9.25, estimate: false } },
  'rect-20': { item: 'tank-rect-classa-t2000', name: 'Class A Customs 20 gal rectangular tank, ahead of the wheel well', l: 32.5, depth: 11.75, h: 11.75, gal: 20, strapsIncluded: 0, arch: undefined },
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
    type T = (typeof tanks)[number];
    const idOf = (t: T) => (t.use === 'fresh' ? (fresh.indexOf(t) === 0 ? 'tank' : 'tank-2') : grey.indexOf(t) === 0 ? 'grey-tank' : 'grey-tank-2');
    const nameOf = (t: T) => `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`;
    /** Coil straps to buy for one tank: none when the maker ships its own. */
    const coilStraps = (t: T) => Math.max(0, STRAPS_PER_TANK - t.model.strapsIncluded);
    const gal = (n: number) => `${Math.round(n * 10) / 10} gal`;

    // ---- the stops that hold each tank: wall, carcass or cleat, ledger, and a cleat at each end ----
    const along = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0);
    const pillars: number[] = g.shell.pillars;
    const stopsOf = (t: T) => {
      const o = t.outer;
      const sameSide = (x: Solid) => Math.sign(x.x0 + x.x1) === t.s;
      const carcass = ctx.solids.find((x) => x.part === 'carcass' && sameSide(x)
        && Math.abs((t.s > 0 ? x.x1 : x.x0) - t.s * t.xi) <= CARCASS_REACH && x.h1 >= t.top / 2 && along(x.d0, x.d1, o.d0, o.d1) >= 12);
      const ledger = ctx.solids.find((x) => x.part === 'ledger' && sameSide(x) && x.h0 >= t.top - 0.01 && along(x.d0, x.d1, o.d0, o.d1) >= 12);
      // an end cleat reaches from the tank end to the nearest pillar beyond it, and takes a rivnut there
      const endCleat = (end: 'back' | 'front') => {
        const beyond = end === 'back' ? pillars.filter((p) => p <= o.d0 - 0.25) : pillars.filter((p) => p >= o.d1 + 0.25);
        if (!beyond.length) return undefined;
        const pillar = end === 'back' ? Math.max(...beyond) : Math.min(...beyond);
        const [d0, d1] = end === 'back'
          ? [Math.min(o.d0 - CLEAT_W, pillar - CLEAT_W / 2), o.d0]
          : [o.d1, Math.max(o.d1 + CLEAT_W, pillar + CLEAT_W / 2)];
        return d1 - d0 <= CLEAT_MAX ? { end, pillar, d0, d1, len: d1 - d0 } : undefined;
      };
      const back = endCleat('back');
      const front = endCleat('front');
      return { carcass, ledger, shim: ledger ? Math.max(0, ledger.h0 - t.top) : 0, back, front, cleats: [back, front].filter((c): c is NonNullable<typeof c> => !!c) };
    };
    const stops = new Map(tanks.map((t) => [t, stopsOf(t)] as const));
    /** The inboard cleat: a 2x4 on edge on the floor against the tank, where no carcass side stands. */
    const floorCleat = (t: T) => (stops.get(t)!.carcass ? undefined : { len: t.outer.d1 - t.outer.d0 });

    const b = boxes('layout');
    const steel = -g.floor.top;
    const fixtures: Fixture[] = [];
    const strapRows: PartRow[] = [];
    const cleatRows: PartRow[] = [];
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

      // ---- end cleats: 2x4s flat on the wall at each end, bolted to a rivnut in the nearest pillar ----
      const st = stops.get(t)!;
      for (const c of st.cleats) {
        const q = toX({ x0: t.xo + CLEAR - CLEAT_T, x1: t.xo + CLEAR, h0: 0, h1: t.top, d0: c.d0, d1: c.d1 });
        b.add('tank-cleat', 'lumber', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
        cleatRows.push({ id: 'tank-cleat', group: 'Water tanks', name: `Tank end cleat, ${t.side} side, ${c.end}`, stock: '2x4', item: 'lumber-2x4', step: 'tanks', qty: 1, size: fmtIn(c.len), len: c.len, note: `Flat on the wall against the ${c.end === 'back' ? 'rear' : 'front'} end of the tank, one M8 bolt into a rivnut in the pillar at ${fmtIn(c.pillar)}.` });
      }
      // ---- the inboard cleat, where no carcass side stands against the tank ----
      const fc = floorCleat(t);
      if (fc) {
        const q = toX({ x0: t.xi - CLEAT_T, x1: t.xi, h0: 0, h1: FLOOR_CLEAT_H, d0: outer.d0, d1: outer.d1 });
        b.add('tank-cleat', 'lumber', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
        cleatRows.push({ id: 'tank-cleat', group: 'Water tanks', name: `Tank inboard cleat, ${t.side} side`, stock: '2x4', item: 'lumber-2x4', step: 'tanks', qty: 1, size: fmtIn(fc.len), len: fc.len, note: 'On edge on the floor plywood against the inboard face of the tank. Screwed down; it ends in the floor plywood, so it keeps the tank from creeping in and carries no crash load.' });
      }

      // ---- the straps over the top: the maker's, or two coil straps, to keep the tank seated ----
      const n = STRAPS_PER_TANK;
      for (let i = 0; i < n; i++) {
        const c = outer.d0 + ((outer.d1 - outer.d0) * (i + 0.5)) / n;
        const add = (u0: number, u1: number, h0: number, h1: number) => {
          const q = toX({ x0: u0, x1: u1, h0, h1, d0: c - STRAP_W / 2, d1: c + STRAP_W / 2 });
          b.add('tank-strap', 'metal', q.x0, q.x1, q.h0, q.h1, q.d0, q.d1);
        };
        add(t.xi - STRAP_T, t.xo, t.top, t.top + STRAP_T);
        add(t.xi - STRAP_T, t.xi, 0, t.top);
        add(t.xi - 1.5, t.xi, 0, STRAP_T);
      }
      const strapLen = (t.top + STRAP_T) * 2 + (t.xo - t.xi) + 1.5;
      if (coilStraps(t)) {
        strapRows.push({ id: 'tank-strap', group: 'Water tanks', name: `Tank straps, ${t.side} side`, stock: '1 1/4" x 16 ga galvanized coil strap', item: 'tank-strap', step: 'tanks', qty: coilStraps(t), size: fmtIn(strapLen), len: strapLen, note: 'Over the top, down the inboard face to the floor plywood, and down the outboard face into the wall furring. Three #10 x 1 1/2" screws at each end. They keep the tank seated; the cleats and the wall hold it in a crash.' });
      } else {
        strapRows.push({ id: 'tank-strap', group: 'Water tanks', name: `Tank straps, ${t.side} side (the maker's)`, stock: t.model.name, qty: n, size: 'as supplied', step: 'tank-order', note: 'Come with the tank. Over the top and screwed down to the floor plywood inboard and the wall furring outboard. They keep the tank seated; the cleats and the wall hold it in a crash.' });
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
      fixtures.push({ id: `${id}-level`, label: `${id.startsWith('grey') ? 'Grey' : 'Fresh'} tank level sensor${id.endsWith('-2') ? ', second tank' : ''}`, note: `${name}: a ${fmtIn(SENSOR)} strip stuck on the front end.`, system: 'dc', cable: 'wire-14-2', step: 'layout', x: s * (t.xo - CLEAT_T - 1.5), h: Math.max(TANK_PAD + SENSOR / 2, t.top - SENSOR / 2), d: end });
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
      const freshGal = fresh.reduce((a, t) => a + t.model.gal, 0);
      checks.push({ id: 'tank-fresh', label: 'Fresh water', value: gal(freshGal), status: freshGal >= 10 ? 'ok' : 'warn', detail: `About ${Math.round((freshGal / 8) * 10) / 10} days for four at 2 gal each a day.` });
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
    // every tank is held by a stop in each direction (ADR-0021). Nothing here counts a crash load
    // on a fixing that ends in the floor plywood: the inboard floor cleat and the straps only
    // keep the tank seated.
    const stopList = (t: T) => {
      const st = stops.get(t)!;
      return [
        { dir: 'outboard', stop: 'the wall' },
        { dir: 'inboard', stop: st.carcass ? 'the carcass side' : 'an inboard 2x4 cleat on the floor (seats the tank, carries no crash load)' },
        { dir: 'up', stop: st.ledger ? `the bed ledger${st.shim > 0.05 ? `, with a ${fmtIn(st.shim)} foam shim in the gap` : ''}` : undefined },
        { dir: 'back', stop: st.back ? `a 2x4 end cleat on the rivnut in the pillar at ${fmtIn(st.back.pillar)}` : undefined },
        { dir: 'front', stop: st.front ? `a 2x4 end cleat on the rivnut in the pillar at ${fmtIn(st.front.pillar)}` : undefined },
      ];
    };
    const missing = tanks.flatMap((t) => stopList(t).filter((x) => !x.stop).map((x) => `${t.side} tank, ${x.dir}`));
    const strapNote = tanks.some((t) => coilStraps(t))
      ? "Two straps over each tank keep it seated: the maker's where they come with the tank, otherwise coil strap from the shopping list."
      : "The maker's two straps on each tank keep it seated.";
    checks.push({
      id: 'tank-restraint', label: 'Tank restraint',
      value: missing.length ? `no stop: ${missing.join('; ')}` : `${tanks.length} ${tanks.length === 1 ? 'tank' : 'tanks'} boxed in`,
      status: missing.length ? 'fail' : 'ok',
      detail: `${tanks.map((t) => `${t.side[0].toUpperCase()}${t.side.slice(1)}: ${stopList(t).map((x) => `${x.dir} ${x.stop ?? 'NOTHING'}`).join('; ')}`).join('. ')}. ${strapNote}${missing.length ? ' Add a stop in each direction named NOTHING: a bed ledger above, an end cleat near a pillar.' : ''}`,
    });

    // ---- what to buy: each side's tank, by model ----
    const byItem = new Map<string, T[]>();
    for (const t of tanks) byItem.set(t.model.item, [...(byItem.get(t.model.item) ?? []), t]);
    const footprint = tanks.reduce((a, t) => a + (t.xo - t.xi) * (t.outer.d1 - t.outer.d0), 0);
    // the cleat lumber is bought through the cut list (cleatRows); only the rivnuts need a line
    const endRivnuts = tanks.reduce((a, t) => a + stops.get(t)!.cleats.length, 0);
    const bom: BomLine[] = [
      ...[...byItem].map(([item, list]) => ({ item, qty: list.length, step: 'tank-order', for: list.map((t) => `${t.side} ${t.use}`).join(', ') })),
      { item: 'rivnut-m8', qty: endRivnuts + 2, step: 'rivnuts', for: `${endRivnuts} for the tank end cleats plus spares` },
      { item: 'tank-fittings', qty: tanks.length, step: 'tanks', for: 'hose barbs, vent and clamps per tank' },
      { item: 'tank-pad', qty: Math.max(1, Math.ceil((footprint * 1.3) / (24 * 144))), step: 'tanks', for: `${Math.round((footprint / 144) * 10) / 10} sq ft of pad` },
      { item: 'tank-monitor', qty: 1, step: 'tanks', for: 'panel and two sensor strips' },
      { item: 'tank-sensor', qty: tanks.length - 2, step: 'tanks', for: 'sensor strips past the two in the kit' },
    ].filter((l) => l.qty > 0);
    const parts: PartRow[] = [
      ...tanks.map((t) => ({ id: t.part, group: 'Water tanks', name: `${t.side === 'driver' ? 'Driver' : 'Passenger'} tank, ${t.use}`, stock: t.model.name, qty: 1, size: `${t.model.l}" x ${t.model.depth}" x ${t.model.h}"`, step: 'tank-order', note: `${gal(t.model.gal)}, ready-made.` })),
      ...cleatRows,
      ...strapRows,
    ];
    // one M8 rivnut in the pillar behind each end cleat, set in the rough-in with the ledger rivnuts
    const anchors = tanks.flatMap((t) => stops.get(t)!.cleats.map((c) => ({ type: 'rivnut-m8', step: 'rivnuts', x: t.s * g.shell.pillarAt(t.top / 2), h: t.top / 2, d: c.pillar })));

    const tankIds = tanks.map((t) => t.part);
    const levels = fixtures.filter((f) => f.id.endsWith('-level')).map((f) => f.id);
    const ends = fixtures.filter((f) => ['tank', 'tank-2', 'tank-fill', 'grey-tank', 'grey-tank-2'].includes(f.id)).map((f) => f.id);
    const strapList = tanks.some((t) => coilStraps(t))
      ? "Two straps over each tank: the maker's where they come with the tank, coil strap where they do not"
      : "The maker's two straps over each tank";
    const shims = tanks.filter((t) => stops.get(t)!.shim > 0.05);
    const floorCleats = tanks.filter((t) => floorCleat(t));
    const models = [...new Set(tanks.map((t) => t.model.name))].join(' and ');

    return {
      solids: b.out,
      fixtures,
      parts,
      bom,
      anchors,
      checks,
      loads: [],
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
          id: 'tanks', phase: 'furniture', order: 5, view: 'rear', hours: 4, needs: ['wells', 'wall-panels', 'tank-order', 'rivnuts', 'ledgers'],
          title: 'Set and box in the water tanks',
          why: 'A full tank is the heaviest thing in the back. In a crash it must not move at all, so it is boxed in on every side by parts fixed to the van\'s steel.',
          how: [
            { text: 'Cut 1/2" closed-cell foam to the footprint and glue it to the floor with a few dabs.', show: ['tank-pad'] },
            { text: 'Lower each tank over its wheel tub, back against the wall, before the carcass and the bed.', show: tankIds },
            { text: 'Cleats: lay a 2x4 flat on the wall panel hard against each end of each tank, as long as the cut list says, and bolt it to the rivnut in the pillar with an M8 bolt. With the wall outboard, the carcass or a cleat inboard and the ledger above, they box each tank in so it cannot move in any direction.', show: ['tank-cleat', '@anchors:rivnut-m8'] },
            ...(floorCleats.length ? [{ text: `Where no under-bed side stands beside a tank, screw a 2x4 on edge to the floor plywood against its inboard face (${floorCleats.map((t) => t.side).join(' and ')} side). It only keeps the tank from creeping in: it ends in the floor plywood, so it is not counted on in a crash.`, show: ['tank-cleat'] }] : []),
            ...(shims.length ? [{ text: `Glue a strip of closed-cell foam on top of the ${shims.map((t) => `${t.side} tank, ${fmtIn(stops.get(t)!.shim)} thick`).join(' and the ')}, to fill the gap to the bed ledger, so the ledger rests on the tank with no rattle.`, show: ['tank-pad'] }] : []),
            { text: `${strapList}. Each one runs across the top, down the inboard face to the floor plywood, and down the outboard face into the wall furring, with three #10 x 1 1/2" screws at each end. They keep the tank seated; the stops hold it.`, show: ['tank-strap'] },
            { text: `Fittings: thread in the hose barbs with PTFE tape.${fresh.length === 2 ? ' Link the two fresh tanks low with a hose under the floor, so they fill and drain together.' : ''} Run the vent hose up beside the fill hose, higher than the fill port.`, show: ends },
            { text: 'Stick a level sensor strip on the front end of each tank, clean and dry, and connect the wire left there in the rough-in.', show: levels },
            { text: 'Leak test: fill each tank to the top and leave it 24 hours on dry paper towels.', show: [...tankIds, ...ends] },
          ],
          check: 'Dry towels after 24 hours. Full, a hard shove at the top does not move the tank at all.',
          tools: ['drill', 'ptfe-tape', 'utility-knife', 'tape-measure'],
        },
      ],
      info: {
        ...Object.fromEntries(tanks.map((t) => [t.part, { name: `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`, note: `${t.model.name}, ${gal(t.model.gal)}, ${Math.round(t.fullLb)} lb full.`, items: [t.model.item, 'tank-fittings'] }])),
        'tank-pad': { name: 'Foam pad', note: '1/2" closed-cell foam under the tank.', items: ['tank-pad'] },
        'tank-cleat': { name: 'Tank cleat', note: '2x4 against a tank end, bolted to an M8 rivnut in the pillar; or on edge on the floor inboard of the tank.', items: ['lumber-2x4', 'rivnut-m8'] },
        'tank-strap': { name: 'Tank strap', note: "The maker's strap, or galvanized steel coil strap with three screws at each end. It keeps the tank seated.", items: ['tank-strap'] },
        'mark-tank': { name: 'Water tank', note: 'Where a tank goes over the wheel well.' },
      },
    };
  },
});
