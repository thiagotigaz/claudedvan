import { boxes, SIDES } from '../engine/geom';
import { defineModule, type BomLine, type Check, type Ctx, type Fixture, type How, type PartRow, type Solid } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { STOCK, WELL_LID, WELL_SIDE } from '../model/params';
import { bayOf } from './electrical';

/** Tank wall, all around. Also the thickest wall a stick-on level sensor reads through. */
export const TANK_WALL = 0.375;
/** Cubic inches in a US gallon. */
export const GALLON = 231;
export const WATER_LB = 8.34;
/** Polyethylene, pounds per cubic inch. */
const PE_LB = 0.0347;
/** The 2x4 frame the floor module glues flat on each tub. */
const FRAME = 1.5;
/** Closed-cell foam under the tank: the frame plus the pad make up the old box lid height. */
export const TANK_PAD = WELL_LID - FRAME;
/** Square pocket molded through the tank at each front post foot. */
export const POCKET = 4.5;
/** Gap to the wall panel, under the beams and around the ledgers. */
const CLEAR = 0.25;
/** Design load on the straps: this many times the full weight, for a hard crash. */
const CRASH_G = 20;
/** Three #10 screws at each end hold about 300 lb in shear, so one strap is good for about 600 lb. */
const STRAP_LB = 600;
const STRAP_W = 1.25;
const STRAP_T = 0.08;
/** End to end, the shortest SeeLevel sensor strip. */
const SENSOR = 9;

export interface Box { x0: number; x1: number; h0: number; h1: number; d0: number; d1: number }
const BIG = 1e4;
export const volume = (b: Box) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.h1 - b.h0) * Math.max(0, b.d1 - b.d0);
export const overlaps = (a: Box, b: Box, e = 0.01) =>
  a.x0 < b.x1 - e && b.x0 < a.x1 - e && a.h0 < b.h1 - e && b.h0 < a.h1 - e && a.d0 < b.d1 - e && b.d0 < a.d1 - e;
const grow = (b: Box, w: number): Box => ({ x0: b.x0 - w, x1: b.x1 + w, h0: b.h0 - w, h1: b.h1 + w, d0: b.d0 - w, d1: b.d1 + w });

/** A box minus a hole, as disjoint boxes. Split by height first, so a tank comes out as a top part and a leg under it. */
function cut(a: Box, hole: Box): Box[] {
  if (!overlaps(a, hole, 0)) return [a];
  const out: Box[] = [];
  const r = { ...a };
  if (hole.h1 < r.h1) { out.push({ ...r, h0: hole.h1 }); r.h1 = hole.h1; }
  if (hole.h0 > r.h0) { out.push({ ...r, h1: hole.h0 }); r.h0 = hole.h0; }
  if (hole.x0 > r.x0) { out.push({ ...r, x1: hole.x0 }); r.x0 = hole.x0; }
  if (hole.x1 < r.x1) { out.push({ ...r, x0: hole.x1 }); r.x1 = hole.x1; }
  if (hole.d0 > r.d0) { out.push({ ...r, d1: hole.d0 }); r.d0 = hole.d0; }
  if (hole.d1 < r.d1) { out.push({ ...r, d0: hole.d1 }); r.d1 = hole.d1; }
  return out.filter((b) => volume(b) > 1e-6);
}
export const minus = (list: Box[], holes: Box[]) => holes.reduce((acc, hole) => acc.flatMap((a) => cut(a, hole)), list);

type Use = 'fresh' | 'grey' | 'none';
const SIDE_NAME = { [-1]: 'driver', [1]: 'passenger' } as const;

export interface TankOpts {
  fit: string;
  height: number;
  front: number;
  rear: number;
}

/**
 * One tank over one wheel well: the box from the carcass side (or the inboard edge of the well) to
 * the wall, from the pad on the floor to its top, minus the steel tub and its frame, minus a notch
 * under the bed ledger and a pocket at each front post foot. Worked out with x positive outboard
 * (`u`), then mirrored onto the side.
 */
export function tankShape(ctx: Pick<Ctx, 'g' | 'p' | 'has' | 'solids'>, s: -1 | 1, o: TankOpts) {
  const { g, p } = ctx;
  const { well, lower } = g;
  const bed = !!ctx.has('bed');
  const posts = bed && p.beamInset > 0;
  // inboard face: against the carcass side when there is one, else the inboard edge of the well
  const carcass = ctx.solids.filter((x) => x.part === 'carcass' && Math.sign(x.x0 + x.x1) === s && x.d1 > well.d0 && x.d0 < well.d1);
  const xi = Math.max(well.x0, ...carcass.map((x) => Math.max(s * x.x0, s * x.x1)));
  const top = o.fit === 'beams' && bed ? lower.beamBottom - CLEAR : o.height;
  const xo = g.halfAt(top) - CLEAR;
  const outer: Box = { x0: xi, x1: xo, h0: TANK_PAD, h1: top, d0: well.d0 - o.rear, d1: well.d1 + o.front };

  // the steel tub and the frame on it: everything outboard of the old box side, up to the frame and pad
  const tub: Box = { x0: Math.max(xi, well.x0 + WELL_SIDE), x1: BIG, h0: -BIG, h1: well.h, d0: well.d0, d1: well.d1 };
  const holes: Box[] = [tub];
  // the bed ledger along the wall: the top outboard corner steps down under it
  const ledger = bed ? { x0: lower.ledger.x0 - CLEAR, x1: BIG, h0: lower.ledger.bottom - CLEAR, h1: BIG, d0: lower.ledger.d0 - CLEAR, d1: lower.ledger.d1 + CLEAR } : undefined;
  if (ledger && ledger.x0 < xo && ledger.h0 < top) holes.push(ledger);
  // a pocket right through the tank at each front post foot, so the post stands on the tub frame
  const fa = STOCK.footAngle;
  const pockets: Box[] = (posts ? g.feet.filter((f) => f.onWell && f.s === s) : []).map((f) => {
    const u = (g.post.inner - fa.leg + g.post.outer) / 2;
    return { x0: u - POCKET / 2, x1: u + POCKET / 2, h0: -BIG, h1: BIG, d0: f.d - POCKET / 2, d1: f.d + POCKET / 2 };
  });
  holes.push(...pockets);

  const shell = minus([outer], holes);
  const inside = minus([grow(outer, -TANK_WALL)], holes.map((h) => grow(h, TANK_WALL)));
  const cubic = inside.reduce((a, b) => a + volume(b), 0);
  const plastic = shell.reduce((a, b) => a + volume(b), 0) - cubic;
  const gal = cubic / GALLON;
  const tankLb = plastic * PE_LB;
  const fullLb = gal * WATER_LB + tankLb;

  const toX = (b: Box): Box => (s > 0 ? b : { ...b, x0: -b.x1, x1: -b.x0 });
  /** height of the tank's top at a point, under the ledger notch or not */
  const topAt = (d: number) => (ledger && holes.includes(ledger) && d > ledger.d0 && d < ledger.d1 ? ledger.h0 : top);
  return {
    s, xi, xo, top, outer, tub, ledger: ledger && holes.includes(ledger) ? ledger : undefined, pockets, holes,
    shell, inside, cubic, gal, tankLb, fullLb, toX, topAt,
    /** in van coordinates */
    boxes: shell.map(toX),
    pocketsX: pockets.map((b) => toX({ ...b, h0: well.tubTop, h1: top })),
  };
}
export type Tank = ReturnType<typeof tankShape>;

/** Spread n strap centers along the free stretches of a tank: inside the ledger, clear of the pockets. */
function strapSpots(t: Tank, n: number): number[] {
  const { outer } = t;
  let spans: [number, number][] = [[outer.d0 + 1.5, outer.d1 - 1.5]];
  const clip = (lo: number, hi: number) => (spans = spans.map(([a, b]) => [Math.max(a, lo), Math.min(b, hi)] as [number, number]).filter(([a, b]) => b - a > STRAP_W));
  const free = spans;
  if (t.ledger) clip(t.ledger.d0 + 1, t.ledger.d1 - 1);
  for (const pk of t.pockets) spans = spans.flatMap(([a, b]): [number, number][] => (pk.d1 + 1 <= a || pk.d0 - 1 >= b ? [[a, b]] : [[a, pk.d0 - 1], [pk.d1 + 1, b]])).filter(([a, b]) => b - a > STRAP_W);
  if (!spans.length) spans = free;
  const len = spans.reduce((s, [a, b]) => s + b - a, 0);
  return Array.from({ length: n }, (_, i) => {
    let at = (len * (i + 0.5)) / n;
    for (const [a, b] of spans) {
      if (at <= b - a) return a + at;
      at -= b - a;
    }
    return spans[spans.length - 1][1];
  });
}

const gal1 = (n: number) => `${Math.round(n * 10) / 10} gal`;

/**
 * Custom water tanks over the rear wheel wells, made to a template. Each one replaces the plywood
 * wheel well box: an upside-down L that hugs the steel tub, reaching up to just under the bed.
 */
export const WHEEL_WELL_TANKS = defineModule({
  id: 'wheel-well-tanks',
  slot: 'water',
  name: 'Custom tanks over the wheel wells',
  blurb: 'A polyethylene tank made to a template of each wheel well, in place of the plywood box: it hugs the steel tub and reaches up to just under the bed. A pocket through it lets the front bed post still stand on the tub. Fresh, grey or none on each side.',
  params: {
    driver: { kind: 'choice', value: 'fresh', label: 'Driver side tank', choices: [{ id: 'fresh', label: 'Fresh water' }, { id: 'grey', label: 'Grey water' }, { id: 'none', label: 'None' }], note: 'Two fresh tanks are linked low with a hose, so they fill and drain together.' },
    passenger: { kind: 'choice', value: 'fresh', label: 'Passenger side tank', choices: [{ id: 'fresh', label: 'Fresh water' }, { id: 'grey', label: 'Grey water' }, { id: 'none', label: 'None' }] },
    fit: { kind: 'choice', value: 'beams', label: 'Tank top', choices: [{ id: 'beams', label: 'Just under the bed beams' }, { id: 'set', label: 'A set height' }], note: 'Without a bed the tank always uses the set height.' },
    height: { value: 18, min: 12, max: 40, source: 'design', label: 'Tank top above the floor, at a set height', step: 0.5 },
    front: { value: 0, max: 24, source: 'design', label: 'Reach forward past the wheel tub', note: 'Full height ahead of the tub. Check the galley and the sliding door.', step: 0.5 },
    rearDriver: { value: 0, max: 24, source: 'design', label: 'Reach back past the tub, driver side', note: 'The electrical bay sits behind the driver-side wheel well.', step: 0.5 },
    rearPassenger: { value: 0, max: 24, source: 'design', label: 'Reach back past the tub, passenger side', note: 'Free space outboard of the carcass. Every inch adds about half a gallon, so keep the two sides close in weight.', step: 0.5 },
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const { well, lower } = g;
    const bed = !!ctx.has('bed');
    const posts = bed && p.beamInset > 0;
    const use = { [-1]: v.driver as Use, [1]: v.passenger as Use } as Record<-1 | 1, Use>;
    const tanks = SIDES.filter((s) => use[s] !== 'none').map((s) => ({
      use: use[s] as Exclude<Use, 'none'>,
      side: SIDE_NAME[s],
      part: `tank-${SIDE_NAME[s]}`,
      ...tankShape(ctx, s, { fit: v.fit, height: v.height, front: v.front, rear: s < 0 ? v.rearDriver : v.rearPassenger }),
    }));
    if (!tanks.length) return {};

    // ---- names: the first fresh tank is `tank`, every pipe starts there ----
    const fresh = tanks.filter((t) => t.use === 'fresh');
    const grey = tanks.filter((t) => t.use === 'grey');
    const idOf = (t: (typeof tanks)[number]) => (t.use === 'fresh' ? (fresh.indexOf(t) === 0 ? 'tank' : 'tank-2') : grey.indexOf(t) === 0 ? 'grey-tank' : 'grey-tank-2');
    const nameOf = (t: (typeof tanks)[number]) => `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`;
    const straps = (t: (typeof tanks)[number]) => Math.max(2, Math.ceil((t.fullLb * CRASH_G) / STRAP_LB));

    const b = boxes('layout');
    const steel = -g.floor.top;
    const fixtures: Fixture[] = [];
    const strapRows: PartRow[] = [];
    for (const t of tanks) {
      const { s, outer, toX } = t;
      // ---- layout: the footprint on the floor beside the tub, and on the tub ----
      b.at('layout');
      b.as({ until: 'floor-insulate' });
      const mk = 0.06;
      const f = toX(outer);
      for (const [d0, d1] of [[outer.d0, outer.d0 + 0.5], [outer.d1 - 0.5, outer.d1]]) b.add('mark-tank', 'mark', f.x0, f.x1, steel, steel + mk, d0, d1);
      const inb = toX({ ...outer, x1: outer.x0 + 0.5 });
      b.add('mark-tank', 'mark', inb.x0, inb.x1, steel, steel + mk, outer.d0, outer.d1);
      b.add('mark-tank', 'mark', inb.x0, inb.x1, well.tubTop, well.tubTop + mk * 2, well.d0, well.d1);

      // ---- the tank itself, and the foam pad it sits on ----
      b.at('tanks');
      b.as({});
      for (const x of t.boxes) b.add(t.part, t.use === 'fresh' ? 'drawer' : 'well', x.x0, x.x1, x.h0, x.h1, x.d0, x.d1);
      for (const x of t.shell) {
        const pad = x.h0 <= TANK_PAD + 1e-6 ? { h0: 0, h1: TANK_PAD } : Math.abs(x.h0 - well.h) < 1e-6 ? { h0: well.h - TANK_PAD, h1: well.h } : undefined;
        if (!pad) continue;
        const px = toX(x);
        b.add('tank-pad', 'foam', px.x0, px.x1, pad.h0, pad.h1, x.d0, x.d1);
      }
      // ---- steel straps: over the top, down the inboard face to the floor, out onto the ledger face or the wall ----
      const n = straps(t);
      const ends = t.ledger ? t.ledger.x0 : t.xo;
      for (const c of strapSpots(t, n)) {
        const d0 = c - STRAP_W / 2;
        const d1 = c + STRAP_W / 2;
        const h = t.topAt(c);
        const out = t.ledger && c > t.ledger.d0 && c < t.ledger.d1 ? ends : t.xo;
        const add = (u0: number, u1: number, h0: number, h1: number) => {
          const q = toX({ x0: u0, x1: u1, h0, h1, d0, d1 });
          b.add('tank-strap', 'metal', q.x0, q.x1, q.h0, q.h1, d0, d1);
        };
        add(t.xi - STRAP_T, out, h, h + STRAP_T);
        add(t.xi - STRAP_T, t.xi, TANK_PAD, h);
        add(t.xi - 1.5, t.xi, 0, STRAP_T);
        add(out, out + STRAP_T, h - 3, h + STRAP_T);
      }
      const strapLen = t.top - TANK_PAD + (ends - t.xi) + 1.5 + 3 + 1;
      strapRows.push({ id: 'tank-strap', group: 'Water tanks', name: `Tank straps, ${t.side} side`, stock: '1 1/4" x 16 ga galvanized coil strap', item: 'tank-strap', step: 'tanks', qty: n, size: fmtIn(strapLen), len: strapLen, note: 'Over the top, down the inboard face to the floor plywood. Three #10 x 1 1/2" screws at each end.' });

      // ---- fixtures: outlet low and inboard on the front end, fill and sensor beside it ----
      const decent = t.inside.filter((x) => x.x1 - x.x0 >= 1 && x.d1 - x.d0 >= 1);
      const low = decent.reduce((a, x) => (x.h0 < a.h0 - 0.01 || (Math.abs(x.h0 - a.h0) <= 0.01 && x.x0 < a.x0) ? x : a), decent[0] ?? t.inside[0]);
      const atFront = !low || low.d1 >= outer.d1 - TANK_WALL - 0.01 || low.d0 > outer.d0 + TANK_WALL + 0.01;
      const endD = atFront ? outer.d1 : outer.d0;
      const outlet = toX({ ...outer, x0: (low?.x0 ?? t.xi) + 0.75, x1: (low?.x0 ?? t.xi) + 0.75 });
      const id = idOf(t);
      const name = nameOf(t);
      if (t.use === 'fresh') {
        fixtures.push({
          id, label: id === 'tank' ? 'Fresh water tank' : 'Second fresh water tank',
          note: id === 'tank' ? `${name}, outlet low on its ${atFront ? 'front' : 'rear'} end. Every water line starts here.` : `${name}. Linked low to the first tank with a hose, so they fill and drain together.`,
          system: 'cold', step: 'layout', x: outlet.x0, h: (low?.h0 ?? well.h) + 0.75, d: endD,
        });
      } else {
        fixtures.push({ id, label: id === 'grey-tank' ? 'Grey water tank' : 'Second grey water tank', note: `${name}. Inlet high on its ${atFront ? 'front' : 'rear'} end, from the sink drain; dump valve low.`, system: 'fill', step: 'layout', x: toX({ ...outer, x0: t.xi + 1.5, x1: t.xi + 1.5 }).x0, h: t.top - 1.5, d: endD });
      }
      if (id === 'tank') {
        const d = outer.d1 - 3;
        fixtures.push({ id: 'tank-fill', label: 'Tank fill inlet', note: 'High on the outboard side of the fresh tank, near its front end. The fill hose from the port in the body comes down the wall to it. The vent goes beside it.', system: 'fill', step: 'layout', x: s * t.xo, h: t.topAt(d) - 1.5, d });
      }
      const sensorH = Math.max(TANK_PAD + SENSOR / 2, t.top - SENSOR / 2);
      fixtures.push({ id: `${id}-level`, label: `${id.startsWith('grey') ? 'Grey' : 'Fresh'} tank level sensor${id.endsWith('-2') ? ', second tank' : ''}`, note: `${name}: a ${fmtIn(SENSOR)} strip stuck on the ${atFront ? 'front' : 'rear'} end, its top at the top of the tank.`, system: 'dc', cable: 'wire-14-2', step: 'layout', x: s * (t.xo - 1.5), h: sensorH, d: endD });
    }

    // ---- a 1/2" plywood pad on the frame in each pocket: the post foot stands where the lid would have been ----
    const pocketsX = tanks.flatMap((t) => t.pocketsX);
    b.at('wells');
    b.as({});
    for (const pk of pocketsX) b.add('post-pad', 'ply', pk.x0 + 0.25, pk.x1 - 0.25, well.tubTop + FRAME, well.h, pk.d0 + 0.25, pk.d1 - 0.25);

    // ---- checks ----
    const tankSolids = (t: (typeof tanks)[number]) => t.boxes;
    const hits = (t: (typeof tanks)[number], list: Solid[]) => list.filter((x) => x.kind !== 'mark' && tankSolids(t).some((bx) => overlaps(bx, x)));
    const bedParts = new Set(['bed-beam', 'ledger', 'bed-deck']);
    const postParts = new Set(['post-front', 'post-rear', 'post-foot']);
    const checks: Check[] = [];
    for (const t of tanks) {
      const outside = `${fmtIn(t.outer.d1 - t.outer.d0)} long, ${fmtIn(t.xo - t.xi)} wide, ${fmtIn(t.top)} tall`;
      checks.push({
        id: `tank-${t.side}`,
        label: `${t.side === 'driver' ? 'Driver' : 'Passenger'} ${t.use} tank`,
        value: `${gal1(t.gal)}, ${Math.round(t.fullLb)} lb full`,
        status: t.gal >= 3 ? 'ok' : t.gal > 0 ? 'warn' : 'fail',
        detail: `Outside ${outside}, over the tub from ${fmtIn(well.h)} up. ${fmtIn(TANK_WALL)} walls${t.pockets.length ? ` and a ${fmtIn(POCKET)} square post pocket` : ''} leave ${gal1(t.gal)}. Empty about ${Math.round(t.tankLb)} lb, full ${Math.round(t.fullLb)} lb at ${WATER_LB} lb a gallon.`,
      });
    }
    const freshGal = fresh.reduce((a, t) => a + t.gal, 0);
    if (fresh.length) {
      const days = freshGal / 8;
      checks.push({ id: 'tank-fresh', label: 'Fresh water', value: gal1(freshGal), status: freshGal >= 10 ? 'ok' : 'warn', detail: `About ${Math.round(days * 10) / 10} days for four at 2 gal each a day.${freshGal < 10 ? ' Reach the tanks forward or back past the tubs for more.' : ''}` });
    }
    const lb = (s: -1 | 1) => tanks.find((t) => t.s === s)?.fullLb ?? 0;
    const diff = Math.abs(lb(-1) - lb(1));
    checks.push({
      id: 'tank-balance',
      label: 'Left to right balance, tanks full',
      value: `${Math.round(diff)} lb`,
      status: diff <= 50 ? 'ok' : 'warn',
      detail: `Driver ${Math.round(lb(-1))} lb, passenger ${Math.round(lb(1))} lb. Within 50 lb keeps the van level on its springs.${diff > 50 ? ' Make the tanks closer in size, or carry the heavy gear on the light side.' : ''}`,
    });
    if (bed) {
      const under = tanks.flatMap((t) => hits(t, ctx.solids.filter((x) => bedParts.has(x.part))));
      const gap = lower.beamBottom - Math.max(...tanks.map((t) => t.top));
      checks.push({
        id: 'tank-beams',
        label: 'Tanks under the bed beams and ledgers',
        value: under.length ? `hits ${[...new Set(under.map((x) => x.part))].join(', ')}` : `${fmtIn(gap)} under the beams`,
        status: under.length || gap < 0 ? 'fail' : 'ok',
        detail: under.length ? 'Lower the tank top.' : `The top steps down to ${fmtIn(lower.ledger.bottom - CLEAR)} under each wall ledger. The beams and deck go on after the tanks, so the tops must be level.`,
      });
    }
    const other = ctx.solids.filter((x) => x.h1 > TANK_PAD && !bedParts.has(x.part) && !postParts.has(x.part) && x.layer === undefined);
    const crash = tanks.flatMap((t) => hits(t, other).map((x) => x.part));
    const bay = ctx.has('electrical') ? bayOf(ctx) : undefined;
    const bayBox = bay && { x0: bay.x0, x1: bay.x1, h0: 0, h1: bay.top, d0: bay.d0, d1: bay.d1 };
    if (bayBox && tanks.some((t) => tankSolids(t).some((x) => overlaps(x, bayBox)))) crash.push('bay');
    const slider = g.shell.slider;
    if (tanks.some((t) => t.s > 0 && t.outer.d1 > slider.d0 && t.outer.d0 < slider.d1)) crash.push('sliding door opening');
    checks.push({
      id: 'tank-clear',
      label: 'Tanks clear of the furniture',
      value: crash.length ? [...new Set(crash)].join(', ') : 'clear',
      status: crash.length ? 'fail' : 'ok',
      detail: crash.length
        ? 'A tank runs into something built before it. Shorten its reach past the tub.'
        : `Inboard face ${ctx.solids.some((x) => x.part === 'carcass') ? 'against the carcass side' : 'on the inboard edge of the well'}, ${fmtIn(CLEAR)} off the wall panel${bay ? ', clear of the electrical bay' : ''}.`,
    });
    if (posts) {
      const inPocket = tanks.flatMap((t) => hits(t, ctx.solids.filter((x) => postParts.has(x.part))));
      checks.push({
        id: 'tank-pocket',
        label: 'Front posts stand on the tub',
        value: `${pocketsX.length} pockets, ${fmtIn(POCKET)} square`,
        status: inPocket.length ? 'fail' : 'ok',
        detail: inPocket.length ? 'A post or foot runs into a tank: the pocket is in the wrong place.' : `Each front post goes down through its pocket to a plywood pad on the tub frame, and bolts through the tub as before.`,
      });
    }
    const strapTotal = tanks.reduce((a, t) => a + straps(t), 0);
    checks.push({
      id: 'tank-straps',
      label: 'Tank straps',
      value: tanks.map((t) => `${straps(t)} ${t.side}`).join(', '),
      status: 'ok',
      detail: `${CRASH_G} times the full weight, ${STRAP_LB} lb a strap with three #10 screws at each end. ${strapTotal} straps in all.`,
    });

    // ---- what to buy ----
    const footprint = tanks.reduce((a, t) => a + t.shell.filter((x) => x.h0 <= TANK_PAD + 1e-6 || Math.abs(x.h0 - well.h) < 1e-6).reduce((s, x) => s + (x.x1 - x.x0) * (x.d1 - x.d0), 0), 0);
    const bom: BomLine[] = [
      { item: 'tank-custom', qty: tanks.length, step: 'tank-template', for: tanks.map((t) => `${t.side} ${t.use}, ${gal1(t.gal)}`).join('; ') },
      { item: 'tank-fittings', qty: tanks.length, step: 'tanks', for: 'hose barbs, vent and clamps per tank' },
      { item: 'tank-pad', qty: Math.max(1, Math.ceil((footprint * 1.3) / (24 * 144))), step: 'tanks', for: `${Math.round(footprint / 144 * 10) / 10} sq ft of pad` },
      { item: 'tank-monitor', qty: 1, step: 'tanks', for: 'panel and two sensor strips' },
      { item: 'tank-sensor', qty: tanks.length - 2, step: 'tanks', for: 'sensor strips past the two in the kit' },
    ].filter((l) => l.qty > 0);

    const parts: PartRow[] = [
      ...tanks.map((t) => ({ id: t.part, group: 'Water tanks', name: `${t.side === 'driver' ? 'Driver' : 'Passenger'} tank, ${t.use}`, stock: `custom polyethylene, ${fmtIn(TANK_WALL)} walls`, qty: 1, size: `${fmtIn(t.outer.d1 - t.outer.d0)} x ${fmtIn(t.xo - t.xi)} x ${fmtIn(t.top - TANK_PAD)}`, step: 'tank-template', note: `${gal1(t.gal)}. Upside-down L over the tub${t.pockets.length ? `, ${fmtIn(POCKET)} pocket at the front post` : ''}${t.ledger ? ', top outboard corner stepped down under the ledger' : ''}.` })),
      ...strapRows,
      ...(pocketsX.length ? [{ id: 'post-pad', group: 'Water tanks', name: 'Post pads', stock: '1/2" plywood', qty: pocketsX.length, size: `${fmtIn(POCKET - 0.5)} x ${fmtIn(POCKET - 0.5)}`, step: 'wells', note: 'Glued to the tub frame where each front post stands, in place of the box lid.' }] : []),
    ];

    // ---- what the template sends to the maker ----
    const t0 = tanks[0];
    const lengths = new Set(tanks.map((t) => t.outer.d1 - t.outer.d0)).size === 1
      ? `${tanks.length === 1 ? 'The tank is' : 'Each tank is'} ${fmtIn(t0.outer.d1 - t0.outer.d0)} long`
      : `The tanks are ${tanks.map((t) => `${fmtIn(t.outer.d1 - t.outer.d0)} long on the ${t.side} side`).join(' and ')}`;
    const tankIds = tanks.map((t) => t.part);
    const levels = fixtures.filter((f) => f.id.endsWith('-level')).map((f) => f.id);
    const ends = fixtures.filter((f) => f.id === 'tank' || f.id === 'tank-2' || f.id === 'tank-fill' || f.id.startsWith('grey-tank') && !f.id.endsWith('-level')).map((f) => f.id);
    const strapList = tanks.map((t, i) => `${numWord(straps(t), i === 0)} straps over the ${t.side} tank`).join(' and ');
    const strapHow: How = t0.ledger
      ? { text: `${strapList}. Each one runs across the top, down the inboard face to the floor plywood, and out onto the face of the bed ledger, which is bolted to the pillars. Three #10 x 1 1/2" screws at each end. That holds ${CRASH_G} times the weight of the full tank.`, show: ['tank-strap', 'ledger'] }
      : { text: `${strapList}. Each one runs across the top, down the inboard face to the floor plywood, and down the outboard face into the wall furring behind the panel. Three #10 x 1 1/2" screws at each end. That holds ${CRASH_G} times the weight of the full tank.`, show: ['tank-strap'] };

    return {
      solids: b.out,
      fixtures,
      parts,
      bom,
      checks,
      extend: [
        {
          step: 'layout',
          how: [{ text: `Tape the ${tanks.length === 1 ? 'tank' : 'two tanks'} over the wheel wells: ${tanks.map((t) => `${t.side} ${t.use}, ${fmtIn(t.outer.d0)} to ${fmtIn(t.outer.d1)} forward of the doors`).join('; ')}. Each one runs from ${fmtIn(t0.xi)} out from the center line to the wall.`, show: ['mark-tank'], view: 'top' }],
        },
        ...(pocketsX.length
          ? [{ step: 'wells', how: [{ text: `Where each front post lands, glue a ${fmtIn(POCKET - 0.5)} square of 1/2" plywood on the frame. The post foot stands on it, at the height the lid would have been, down through the pocket in the tank.`, show: ['post-pad'] }] }]
          : []),
      ],
      steps: [
        {
          id: 'tank-template', phase: 'prep', order: 26, view: 'rear', hours: 5, needs: ['layout'],
          title: 'Template the wheel wells and order the tanks',
          why: 'A custom tank takes weeks to make. Order it now, while the shell is bare and easy to measure, and it is here before the furniture.',
          how: [
            { text: 'Build a template of each wheel well from cardboard and hot glue, or foam board: the steel tub, the floor beside it, and the wall above it.', show: ['wheel-tub', 'mark-tank'] },
            { text: `The floor and walls are not in yet, so give the maker the numbers from here, not the cardboard alone. ${lengths}, ${fmtIn(t0.xo - t0.xi)} wide and ${fmtIn(t0.top - TANK_PAD)} tall. It is an upside-down L: a top part over the tub, its underside ${fmtIn(well.h - TANK_PAD)} up from the bottom of the tank, and a ${fmtIn(WELL_SIDE)} leg down the inboard side to the floor.`, show: ['mark-tank', 'wheel-tub'] },
            ...(t0.ledger ? [{ text: `Step the outboard ${fmtIn(t0.xo - t0.ledger.x0)} of the top down to ${fmtIn(t0.ledger.h0 - TANK_PAD)} tall, from ${fmtIn(Math.max(t0.outer.d0, t0.ledger.d0))} to ${fmtIn(Math.min(t0.outer.d1, t0.ledger.d1))} forward of the doors: the bed ledger runs there.`, show: ['mark-tank'] }] : []),
            ...(pocketsX.length ? [{ text: `Mold a ${fmtIn(POCKET)} square pocket right through each tank, centered ${fmtIn(Math.abs((pocketsX[0].x0 + pocketsX[0].x1) / 2))} out from the center line and ${fmtIn((pocketsX[0].d0 + pocketsX[0].d1) / 2)} forward of the doors. The front bed post goes down through it.`, show: ['mark-tank', 'mark-foot'] }] : []),
            { text: `Mark the fittings: outlet low on the end, inboard; 1 1/2" fill and 1/2" vent high on the outboard side; a flat ${fmtIn(SENSOR)} strip for the level sensor on the end. Ask for welded mounting tabs at the bottom of both ends.`, show: [...ends, ...levels] },
            { text: `Ask for food-grade polyethylene, ${fmtIn(TANK_WALL)} walls, and one quote for ${tanks.length === 1 ? 'the tank' : 'both tanks'}. Capacity should come back near ${tanks.map((t) => gal1(t.gal)).join(' and ')}.`, show: ['mark-tank', 'wheel-tub'] },
          ],
          check: 'The maker has confirmed the drawing, the pocket and the fittings in writing, with a delivery date.',
          tools: ['Cardboard', 'Hot glue gun', 'Tape measure'],
        },
        {
          id: 'tanks', phase: 'furniture', order: 5, view: 'rear', hours: 6, needs: ['wells', 'wall-panels', 'tank-template', 'ledgers'],
          title: 'Set and strap the water tanks',
          why: 'A full tank is the heaviest thing in the back. In a crash it must not move at all.',
          how: [
            { text: `Cut 1/2" closed-cell foam to the footprint: on the floor where the tank stands, and on the tub frame. Glue it down with a few dabs.`, show: ['tank-pad', 'well-frame'] },
            { text: `Lower each tank in from above, before the carcass and the bed${pocketsX.length ? '. Line each pocket up over its post pad: the front post goes down through it later' : ''}.`, show: [...tankIds, ...(pocketsX.length ? ['post-pad'] : [])] },
            { text: 'Screw the mounting tabs at each end to the floor plywood with #10 screws. They stop the tank sliding fore and aft.', show: tankIds },
            strapHow,
            { text: `Fittings: thread in the hose barbs with PTFE tape.${fresh.length === 2 ? ' Link the two fresh tanks low with a hose, so they fill and drain together.' : ''} Run the vent hose up beside the fill hose, higher than the fill port.`, show: ends },
            { text: 'Stick a level sensor strip on the end of each tank, clean and dry, and connect the wire left there in the rough-in.', show: levels },
            { text: 'Leak test, not a pressure test: the tanks are vented and never see pump pressure. Fill each one to the top through the fill hose and leave it 24 hours on dry paper towels.', show: [...tankIds, ...ends] },
          ],
          check: 'Dry towels after 24 hours. Full, a hard shove at the top does not move the tank at all.',
          tools: ['Drill', 'PTFE tape', 'Paper towels'],
        },
      ],
      info: {
        ...Object.fromEntries(tanks.map((t) => [t.part, { name: `${t.side === 'driver' ? 'Driver' : 'Passenger'}-side ${t.use} tank`, note: `${gal1(t.gal)}, ${Math.round(t.fullLb)} lb full. Custom polyethylene, made to a template of the wheel well. Sits on the tub frame and the floor.`, items: ['tank-custom', 'tank-fittings'] }])),
        'tank-pad': { name: 'Foam pad', note: '1/2" closed-cell foam under the tank, so it never rubs on wood or steel.', items: ['tank-pad'] },
        'tank-strap': { name: 'Tank strap', note: 'Galvanized steel coil strap, three screws at each end.', items: ['tank-strap'] },
        'mark-tank': { name: 'Water tank', note: 'Where a tank goes over the wheel well.' },
        'post-pad': { name: 'Post pad', note: '1/2" plywood on the tub frame, in the tank pocket. The front post foot stands on it.' },
      },
    };
  },
});
