import { budget, energyChecks, inverterLoads, LFP_USABLE, VOLTS } from '../engine/energy';
import { boxes } from '../engine/geom';
import { defineModule, type Anchor, type BayItem, type BomLine, type Check, type Ctx, type Fixture, type Load, type PowerPart, type Pt, type Run, type Solid } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { bayOf } from './electrical';

/** 12V LiFePO4 batteries per size: length, width, height in inches and the BMS's continuous amps, for the default item of each size. */
export const BATTERY: Record<string, { ah: number; size: [number, number, number]; bms: number; item: string }> = {
  // LiTime 12V 100Ah
  '100': { ah: 100, size: [13.0, 6.77, 8.43], bms: 100, item: 'lifepo4-100' },
  // LiTime 12V 200Ah Plus
  '200': { ah: 200, size: [21.0, 8.2, 8.5], bms: 200, item: 'lifepo4-200' },
  // LiTime 12V 280Ah Plus
  '280': { ah: 280, size: [20.6, 9.4, 8.6], bms: 200, item: 'lifepo4-280' },
  // Renogy Core Mini 300Ah: narrow enough to stand in a Transit's bay
  '300': { ah: 300, size: [15.12, 7.64, 9.96], bms: 200, item: 'lifepo4-300' },
};

/** Outside size of each box in the bay, inches: along the wall, tall, out from the wall. */
export const SIZE: Record<string, [number, number, number]> = {
  'dcdc-20': [8.3, 6.9, 2.7],
  'dcdc-30': [7.3, 5.1, 3.2],
  'dcdc-50': [5.4, 4.85, 1.86],
  'inverter-1000': [14.2, 9.1, 4.6],
  'inverter-2000': [17.8, 8.6, 4.0],
  'inverter-3000': [18.9, 9.0, 4.0],
  'invcharger-2000': [19.9, 9.29, 5.79],
  'invcharger-3000': [22.75, 10.9, 5.82],
  'charger-30': [9.25, 4.25, 2.55],
  smartshunt: [4.72, 2.13, 1.81],
  'fuse-block': [6.47, 3.31, 2.5],
  'class-t': [7.0, 2.0, 2.3],
  'battery-switch': [2.95, 2.95, 3.32],
  busbar: [7.0, 2.0, 2.0],
  'alt-charger': [9.5, 7.6, 1.4],
};
/** Idle draw of each inverter while it is switched on, watts. The Renogy 3,000 W is a guess. */
const IDLE: Record<string, number> = { 'inverter-1000': 7, 'inverter-2000': 20, 'inverter-3000': 25, 'invcharger-2000': 11, 'invcharger-3000': 13 };

/** What each inverter carries continuously at 25 C, watts at 120V. Same keys as IDLE. */
const RATED: Record<string, number> = {
  // Victron Phoenix 12/1200: 1200 VA, 1000 W continuous at 25 C (Victron Phoenix VE.Direct manual; catalog row inverter-1000)
  'inverter-1000': 1000,
  // Renogy 2000 W, catalog row inverter-2000
  'inverter-2000': 2000,
  // Renogy 3000 W, catalog row inverter-3000
  'inverter-3000': 3000,
  // Victron MultiPlus 12/2000: 1600 W continuous at 25 C (Victron datasheet, spec section 6.1)
  'invcharger-2000': 1600,
  // Victron MultiPlus-II 12/3000/120: 3000 VA, 2400 W continuous at 25 C (Victron MultiPlus-II 120V technical specifications)
  'invcharger-3000': 2400,
};

/** The inverter sizes a builder can pick, in watts as named in the choice. */
const INVERTER_SIZES = [1000, 2000, 3000];
const watts = (n: number) => `${n.toLocaleString('en-US')} W`;

/** Portable power stations: watt-hours, solar input limit in watts, AC output in watts, outside size (length, width, height). */
export const STATION: Record<string, { wh: number; solarMax: number; acW: number; size: [number, number, number]; item: string; name: string }> = {
  // AC 1800W in catalog row station-1kwh
  '1': { wh: 1024, solarMax: 500, acW: 1800, size: [15.7, 8.3, 11.1], item: 'station-1kwh', name: 'EcoFlow DELTA 2' },
  // AC 2400W in catalog row station-2kwh
  '2': { wh: 2048, solarMax: 1000, acW: 2400, size: [19.6, 9.5, 12.0], item: 'station-2kwh', name: 'EcoFlow DELTA 2 Max' },
};

/** Thickness of the plywood board the chargers hang on, and of the battery tray floor. */
const BOARD = 0.5;
const TRAY = 0.75;
const GAP = 0.5;

export interface BayBox {
  x0: number;
  x1: number;
  d0: number;
  d1: number;
  top: number;
}
export interface Placed extends BayItem {
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  d0: number;
  d1: number;
}
export interface Packing {
  placed: Placed[];
  /** inches the bay is missing in each direction; all zero when everything fits */
  short: { length: number; width: number; height: number };
  /** from the rear of the bay to the far end of the last box */
  used: number;
}

/**
 * Pack the bay: batteries stand in a row on a tray on the floor, everything else hangs on a
 * plywood board on the wall, above the batteries or beside them. Bottom-left skyline packing on the
 * board, each box tried both ways up. When it does not fit, the bay is grown until it does, so the
 * boxes are still drawn where they would go and the shortfall can be reported.
 */
export function packBay(bay: BayBox, batteries: BayItem[], items: BayItem[]): Packing {
  const width = bay.x1 - bay.x0 - BOARD;
  // batteries: the shortest way along the van that still fits the width
  const cells = batteries.map((b) => {
    const [l, w, h] = b.size;
    const ways = [[l, w], [w, l]].filter(([, across]) => across <= width + 1e-9);
    const [along, across] = ways.length ? ways.sort((a, c) => a[0] - c[0])[0] : [Math.max(l, w), Math.min(l, w)];
    return { b, along, across, tall: h };
  });
  const short = {
    width: Math.max(0, ...cells.map((c) => c.across - width), ...items.map((i) => Math.min(...i.size) - width)),
    height: Math.max(0, ...cells.map((c) => TRAY + c.tall - bay.top), ...items.map((i) => Math.min(i.size[0], i.size[1]) + 1 - bay.top)),
    length: 0,
  };
  const top = bay.top + short.height;

  // orders to try the wall boxes in, and whether to fill low first or keep the stack short
  const orders: ((a: BayItem, b: BayItem) => number)[] = [
    (a, b) => Math.max(b.size[0], b.size[1]) - Math.max(a.size[0], a.size[1]),
    (a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1],
    (a, b) => Math.min(b.size[0], b.size[1]) - Math.min(a.size[0], a.size[1]),
  ];
  const attempt = (end: number, order: (typeof orders)[number], lowTop: boolean): Placed[] | null => {
    const out: Placed[] = [];
    let d = bay.d0;
    // skyline over the board: [from, to, height of the floor there]
    let sky: [number, number, number][] = [[bay.d0, Infinity, 1]];
    const raise = (a: number, b: number, h: number) => {
      const next: [number, number, number][] = [];
      for (const [s, e, f] of sky) {
        if (e <= a || s >= b) next.push([s, e, f]);
        else {
          if (s < a) next.push([s, a, f]);
          next.push([Math.max(s, a), Math.min(e, b), Math.max(f, h)]);
          if (e > b) next.push([b, e, f]);
        }
      }
      sky = next;
    };
    for (const c of cells) {
      if (d + c.along > end + 1e-9) return null;
      out.push({ ...c.b, x0: bay.x0 + BOARD, x1: bay.x0 + BOARD + c.across, h0: TRAY, h1: TRAY + c.tall, d0: d, d1: d + c.along });
      raise(d - GAP / 2, d + c.along + GAP / 2, TRAY + c.tall + GAP);
      d += c.along + GAP;
    }
    const floorAt = (a: number, b: number) => Math.max(...sky.filter(([s, e]) => e > a && s < b).map(([, , f]) => f));
    for (const it of [...items].sort(order)) {
      const [l, t, deep] = it.size;
      let best: { d: number; base: number; l: number; t: number } | undefined;
      const key = (x: { base: number; t: number }) => (lowTop ? x.base + x.t : x.base);
      for (const [ll, tt] of [[l, t], [t, l]]) {
        for (const start of [...new Set(sky.flatMap(([s, e]) => [s, e]))].filter((x) => Number.isFinite(x))) {
          if (start + ll > end + 1e-9) continue;
          const base = floorAt(start, start + ll);
          if (base + tt > top + 1e-9) continue;
          const c = { d: start, base, l: ll, t: tt };
          if (!best || key(c) < key(best) - 1e-9 || (Math.abs(key(c) - key(best)) < 1e-9 && start < best.d)) best = c;
        }
      }
      if (!best) return null;
      out.push({ ...it, x0: bay.x0 + BOARD, x1: bay.x0 + BOARD + deep, h0: best.base, h1: best.base + best.t, d0: best.d, d1: best.d + best.l });
      raise(best.d, best.d + best.l + GAP, best.base + best.t + GAP);
    }
    return out;
  };
  const any = (end: number) => {
    for (const order of orders) for (const lowTop of [false, true]) {
      const out = attempt(end, order, lowTop);
      if (out) return out;
    }
    return null;
  };
  let placed = any(bay.d1);
  if (!placed) {
    // the least extra length, to the nearest 1/2", that fits everything
    let [lo, hi] = [0, 800];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (any(bay.d1 + mid / 2)) hi = mid;
      else lo = mid;
    }
    short.length = hi / 2;
    placed = any(bay.d1 + short.length) ?? [];
  }
  return { placed, short, used: Math.max(0, ...placed.map((p) => p.d1 - bay.d0)) };
}

/** The bay-fit check, in plain words. */
export function bayCheck(bay: BayBox, pack: Packing, what: string, hint: string, place = 'behind the driver-side wheel well', plural?: boolean): Check {
  const { short } = pack;
  const L = bay.d1 - bay.d0;
  const W = bay.x1 - bay.x0;
  const fits = short.length === 0 && short.width === 0 && short.height === 0;
  const many = plural ?? what.includes(' and ');
  const missing = [
    short.length && `${fmtIn(short.length)} more length (needs ${fmtIn(L + short.length)}, the bay is ${fmtIn(L)})`,
    short.width && `${fmtIn(short.width)} more width (the bay is ${fmtIn(W)} from the wall to the wheel well line)`,
    short.height && `${fmtIn(short.height)} more height (the bay is ${fmtIn(bay.top)} tall under the bed)`,
  ].filter(Boolean);
  return {
    id: 'bay-fit',
    group: 'electrical',
    label: 'Batteries and chargers fit the electrical bay',
    value: fits ? `${fmtIn(pack.used)} of ${fmtIn(L)}` : 'too big',
    status: fits ? 'ok' : 'warn',
    detail: fits
      ? `${what} ${many ? 'fit' : 'fits'} the ${fmtIn(W)} x ${fmtIn(L)} x ${fmtIn(bay.top)} ${place.startsWith('in ') ? 'space' : 'bay'} ${place}.`
      : `${what} ${many ? 'need' : 'needs'} ${missing.join(', ')}. ${hint}`,
  };
}

const later = (v: { buy: string }) => v.buy === 'later';
const BUY = {
  kind: 'choice' as const,
  value: 'now',
  label: 'Buy it',
  choices: [
    { id: 'now', label: 'Now' },
    { id: 'later', label: 'Later: run the wires and keep the space now' },
  ],
  note: 'Later moves its price to "Bought later". The tray, the board and every wire still go in now.',
};
const SUN = { value: 4.5, min: 0, max: 12, step: 0.5, source: 'design' as const, label: 'Full-sun hours a day, for solar', note: 'About 2 in a northern winter, 6 in a southwestern summer.' };
const DRIVE = { value: 1.5, min: 0, max: 12, step: 0.5, source: 'design' as const, label: 'Hours of driving a day', note: 'For the energy budget: the alternator charges while you drive.' };

/** M6 rivnuts in the bay pillar for the electronics board and the battery straps. */
function bayRivnuts(ctx: Ctx, top: number): Anchor[] {
  const bay = bayOf(ctx);
  return [3, Math.max(5, top - 3)].map((h) => ({ type: 'rivnut', step: 'rivnuts', x: -ctx.g.shell.pillarAt(h), h, d: bay.riser }));
}

/** Where the wall bay is, in words: behind the wheel well on the side the electrical module put it. */
const bayPlace = (ctx: Ctx) => `behind the ${ctx.g.p.baySide > 0 ? 'passenger' : 'driver'}-side wheel well`;

/**
 * The power cupboard: the driver-side aisle drawer space under the bed, which the under-bed module
 * gives up when `powerCupboard` is set and publishes as a `power-cupboard` solid. Same layout as
 * the wall bay: the wall is the carcass side, the board hangs on it, the batteries stand on a tray.
 * Undefined when there is no such space (no under-bed module, an open garage, one row of drawers).
 */
export function cupboardOf(ctx: Pick<Ctx, 'solids'>): BayBox | undefined {
  const s = ctx.solids.find((x) => x.part === 'power-cupboard');
  // 1/4" of clearance under the beams
  return s ? { x0: s.x0, x1: s.x1, d0: s.d0, d1: s.d1, top: s.h1 - 0.25 } : undefined;
}

/** M6 rivnuts' counterpart in the cupboard: screws through the carcass side for the board and the battery straps. */
function cupboardAnchors(cup: BayBox): Anchor[] {
  const mid = (cup.d0 + cup.d1) / 2;
  return [cup.d0 + 2, mid, cup.d1 - 2].flatMap((d) => [3, Math.max(5, cup.top - 3)].map((h) => ({ type: 'carcass', step: 'carcass', x: cup.x0, h, d })));
}

/**
 * 12V LiFePO4 batteries, a DC-DC charger off the alternator, an inverter and a shore charger, all
 * in the electrical bay behind the driver-side wheel well, or with the batteries and inverter in a
 * cupboard under the bed. Every 12V wire the electrical module pulled ends at its fuse block.
 */
export const LIFEPO4_12V = defineModule({
  id: 'lifepo4-12v',
  slot: 'power',
  name: '12V lithium battery bank',
  blurb: 'LiFePO4 batteries in the electrical bay, charged by the alternator while you drive, by solar and at campgrounds. Pick the size and the chargers; the checks show how many days it lasts and whether it fits the bay.',
  requires: ['electrical'],
  params: {
    size: {
      kind: 'choice', value: '300', label: 'Battery size, each',
      choices: [{ id: '100', label: '100 Ah' }, { id: '200', label: '200 Ah' }, { id: '280', label: '280 Ah' }, { id: '300', label: '300 Ah' }],
      note: 'LiFePO4 at 12.8 V. 100 Ah stores about 1.3 kWh.',
    },
    count: { value: 1, min: 1, max: 4, step: 1, source: 'design', label: 'Number of batteries', note: 'Same size and brand, wired in parallel.' },
    dcdc: {
      kind: 'choice', value: '30', label: 'Charging from the alternator',
      choices: [{ id: '0', label: 'None' }, { id: '20', label: '20 A DC-DC charger' }, { id: '30', label: '30 A DC-DC charger' }, { id: '50', label: '50 A DC-DC charger' }],
      note: 'A DC-DC charger is needed with the smart alternator in newer vans. It uses the 2 AWG pair to the starter battery.',
    },
    inverter: {
      kind: 'choice', value: '0', label: 'Inverter for the 120V outlets',
      choices: [{ id: '0', label: 'None, 12V only' }, { id: '1000', label: '1,000 W' }, { id: '2000', label: '2,000 W' }, { id: '3000', label: '3,000 W' }],
      note: 'A laptop needs 100 W, a hair dryer or an induction plate 1,500 W.',
    },
    shore: {
      kind: 'choice', value: 'no', label: 'Charging from shore power',
      choices: [{ id: 'no', label: 'No' }, { id: 'yes', label: 'Yes, with an inlet' }],
      note: 'With an inverter of 2,000 W or more, one inverter-charger does both and switches the outlets to shore power.',
    },
    place: {
      kind: 'choice', value: 'bay', label: 'Batteries and inverter go',
      choices: [{ id: 'bay', label: 'In the bay behind the wheel well' }, { id: 'cupboard', label: 'In a cupboard under the bed' }],
      note: 'The cupboard takes the driver-side aisle drawer space under the bed, so there is one drawer fewer. The chargers and the fuse block stay in the wall bay. Without an under-bed drawer unit it falls back to the bay.',
    },
    buy: BUY,
    sunHours: SUN,
    driveHours: DRIVE,
  },
  resolve: (v) => ({ powerCupboard: v.place === 'cupboard' ? 1 : 0 }),
  build: (ctx, v) => {
    const bay = bayOf(ctx);
    const wantCup = v.place === 'cupboard';
    const cup = wantCup ? cupboardOf(ctx) : undefined;
    const late = later(v);
    const batt = BATTERY[v.size] ?? BATTERY['300'];
    const n = Math.max(1, Math.round(v.count));
    const dcdcA = Number(v.dcdc);
    const invW = Number(v.inverter);
    const shore = v.shore === 'yes';
    const combined = shore && invW >= 2000;
    const inverter = invW ? (combined ? `invcharger-${invW}` : `inverter-${invW}`) : undefined;
    const charger = shore && !combined ? 'charger-30' : undefined;
    const usableAh = batt.ah * n * LFP_USABLE;

    // what hangs on the board, each with its catalog item. `cupboard` marks what goes in the
    // power cupboard, when there is one: the batteries' own fuse, switch, shunt and busbars, and
    // the inverter. The fuse block and the chargers stay on the wall in the bay.
    const kit: { part: string; label: string; item: string; size?: string; cupboard?: boolean }[] = [
      { part: 'class-t', label: 'Class T fuse, 300 A', item: 'class-t', cupboard: true },
      { part: 'battery-switch', label: 'Battery switch', item: 'battery-switch', cupboard: true },
      { part: 'shunt', label: 'Battery monitor shunt', item: 'smartshunt', size: 'smartshunt', cupboard: true },
      { part: 'busbar', label: 'Positive busbar', item: 'busbar', cupboard: true },
      { part: 'busbar', label: 'Negative busbar', item: 'busbar', cupboard: true },
      { part: 'fuse-block', label: 'Fuse block for the 12V circuits', item: 'fuse-block' },
      ...(dcdcA ? [{ part: 'dcdc', label: `DC-DC charger, ${dcdcA} A`, item: `dcdc-${dcdcA}` }] : []),
      ...(inverter ? [{ part: 'inverter', label: combined ? `Inverter-charger, ${invW.toLocaleString('en-US')} W` : `Inverter, ${invW.toLocaleString('en-US')} W`, item: inverter, cupboard: true }] : []),
      ...(charger ? [{ part: 'charger', label: 'Shore charger, 30 A', item: charger }] : []),
      // with a cupboard, a small busbar pair in the bay takes the 2/0 pair from the cupboard and feeds the fuse block and the chargers
      ...(cup
        ? [
            { part: 'busbar', label: 'Positive busbar in the bay', item: 'busbar' },
            { part: 'busbar', label: 'Negative busbar in the bay', item: 'busbar' },
          ]
        : []),
    ];
    const step = 'power-connect';
    const asItem = (k: (typeof kit)[number]): BayItem => ({ part: k.part, label: k.label, step, later: late, size: SIZE[k.size ?? k.item] });
    const own: BayItem[] = kit.filter((k) => !cup || !k.cupboard).map(asItem);
    const cupOwn: BayItem[] = kit.filter((k) => cup && k.cupboard).map(asItem);
    const cells: BayItem[] = Array.from({ length: n }, () => ({ part: 'battery', label: `${batt.ah} Ah battery`, step, later: late, size: batt.size }));

    // the 2/0 pair from the bay busbars to the cupboard busbars, under the bed deck between the beams, never under the floor
    const runs: Run[] = [];
    let cupFeet = 0;
    if (cup && ctx.has('electrical')) {
      const h = Math.max(4, Math.min(cup.top, bay.top) - 1.5);
      const bx = (bay.x0 + bay.x1) / 2;
      const cx = (cup.x0 + cup.x1) / 2;
      const pts: Pt[] = [[bx, h, bay.d0 + 3], [cx, h, bay.d0 + 3], [cx, h, (cup.d0 + cup.d1) / 2]];
      const len = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1], q[2] - pts[i][2]), 0);
      cupFeet = len / 12;
      runs.push({ id: 'run-cupboard', system: 'main', label: 'Fused 2/0 pair, bay to cupboard', from: 'Electrical bay', to: 'Power cupboard', step: 'wires', pts, item: 'cable-2-0' });
    }

    const bom: BomLine[] = [
      { item: batt.item, qty: n, step, later: late, for: `${n} x ${batt.ah} Ah, ${Math.round(batt.ah * n * VOLTS / 100) / 10} kWh` },
      ...[...new Set(kit.map((k) => k.item))].map((item) => {
        const of = kit.filter((k) => k.item === item);
        return { item, qty: of.length, step, later: late, for: of.map((k) => k.label.toLowerCase()).join(', ') };
      }),
      { item: 'cable-2-0', qty: 1, step, later: late, for: cup ? 'battery, fuse, switch, busbars and inverter, all in the cupboard' : 'battery, fuse, switch and busbars' },
      // the pair is sold as a 3 ft set, lugged both ends: one set per 3 ft of the run between the bay and the cupboard
      ...(cup ? [{ item: 'cable-2-0', qty: Math.max(1, Math.ceil(cupFeet / 3)), step, later: late, for: `fused pair from the bay busbars to the cupboard, about ${Math.round(cupFeet * 10) / 10} ft` }] : []),
      ...(cup ? [{ item: 'fuse-anl-150', qty: 1, step, later: late, for: '150 A ANL fuse and holder on the 2/0 pair, at the cupboard (battery) end' }] : []),
      { item: 'battery-strap', qty: n, step: 'power-mount', for: 'two straps per battery' },
      ...(dcdcA ? [{ item: 'fuse-anl', qty: 1, step, later: late, for: 'DC-DC input, at the starter battery' }] : []),
    ];
    const fixtures: Fixture[] = [];
    if (shore && !ctx.fixtures.some((f) => f.id === 'shore')) {
      fixtures.push({ id: 'shore', label: 'Shore power inlet', note: 'Driver side, low, near the electrical bay.', system: 'ac', cable: 'wire-10-3', fitting: 'shore-inlet', draw: { amps: 30, fuse: 30, source: 'estimate', note: 'The inlet in the catalog is rated 30 A; the row links to a search page, not a maker sheet.', drop: 3 }, step: 'layout', x: -(ctx.g.halfAt(12) - 0.25), h: 12, d: Math.max(4, ctx.g.well.d0 - 6) });
    }
    const loads: Load[] = inverter ? [{ id: 'inverter-idle', label: 'Inverter idle', watts: IDLE[inverter] ?? 15, hoursPerDay: 4, step }] : [];
    const acOutlets = ctx.fixtures.filter((f) => f.system === 'ac' && f.id !== 'shore');
    // what keeps the wiring safe (wiring-and-safety §11.1): the fuses at the battery side of the inverter and the
    // fuse block, the 120V breaker panel when there are branches and a source, and the transfer switch when shore
    // power and a separate inverter both feed that panel. An inverter-charger has its own transfer switch inside.
    const inlet = shore || ctx.fixtures.some((f) => f.id === 'shore');
    const panel = acOutlets.length > 0 && (invW > 0 || inlet);
    const ats = inlet && invW > 0 && !combined;
    const safety: BomLine[] = [
      // with a cupboard, the 150 A ANL fuse on the 2/0 pair (above) is the inverter's fuse
      ...(inverter && !cup ? [{ item: 'inverter-fuse', qty: 1, step, later: late, for: '150 A ANL fuse and holder on the inverter\'s positive cable, next to the busbar' }] : []),
      { item: 'fuse-feed', qty: 1, step, later: late, for: '100 A feed fuse between the positive busbar and the fuse block' },
      ...(panel ? [{ item: 'ac-panel', qty: 1, step, later: late, for: '120V breaker panel for the outlets, fed by the inverter or shore power' }] : []),
      ...(ats ? [{ item: 'ats-30', qty: 1, step, later: late, for: 'transfer switch, so shore power and the inverter never feed the panel together' }] : []),
    ];
    const what = n > 1 ? `${n} x ${batt.ah} Ah batteries` : `The ${batt.ah} Ah battery`;

    // the parts and their ratings, for circuits() (wiring-and-safety §5.3). The class T fuse is 300 A, from the kit above;
    // the DC-DC input fuse follows the catalog row of fuse-anl: 60 A up to a 30 A charger, 80 A for 50 A.
    const parts: PowerPart[] = [
      { kind: 'battery', id: 'battery', label: `${n} x ${batt.ah} Ah battery`, item: batt.item, ah: batt.ah * n, bmsAmps: batt.bms * n },
      { kind: 'main-fuse', id: 'class-t', label: 'Class T fuse, 300 A', item: 'class-t', amps: 300, fuse: 300 },
      { kind: 'switch', id: 'battery-switch', label: 'Battery switch', item: 'battery-switch' },
      { kind: 'shunt', id: 'shunt', label: 'Battery monitor shunt', item: 'smartshunt' },
      ...kit.filter((k) => k.part === 'busbar').map((k, i): PowerPart => ({ kind: 'busbar', id: `busbar-${i + 1}`, label: k.label, item: k.item })),
      { kind: 'fuse-block', id: 'fuse-block', label: 'Fuse block for the 12V circuits', item: 'fuse-block', fuse: 100 },
      { kind: 'feeder', id: 'fuse-feed', label: 'Fuse block feed fuse, 100 A', item: 'fuse-feed', fuse: 100 },
      ...(cup ? [{ kind: 'feeder' as const, id: 'cupboard-fuse', label: 'Cupboard 2/0 fuse, 150 A', item: 'fuse-anl-150', fuse: 150, wire: 'cable-2-0' }] : []),
      ...(dcdcA ? [{ kind: 'dcdc' as const, id: 'dcdc', label: `DC-DC charger, ${dcdcA} A`, item: `dcdc-${dcdcA}`, amps: dcdcA, fuse: dcdcA >= 50 ? 80 : 60, wire: 'wire-2awg' }] : []),
      ...(inverter ? [{ kind: combined ? ('inverter-charger' as const) : ('inverter' as const), id: 'inverter', label: combined ? `Inverter-charger, ${invW.toLocaleString('en-US')} W` : `Inverter, ${invW.toLocaleString('en-US')} W`, item: inverter, watts: RATED[inverter] ?? invW }] : []),
      ...(charger ? [{ kind: 'shore-charger' as const, id: 'charger', label: 'Shore charger, 30 A', item: charger, amps: 30 }] : []),
      ...(panel ? [{ kind: 'ac-panel' as const, id: 'ac-panel', label: '120V breaker panel', item: 'ac-panel' }] : []),
      ...(ats ? [{ kind: 'transfer' as const, id: 'ats', label: 'Transfer switch, 30 A', item: 'ats-30' }] : []),
    ];

    return {
      bom: [...bom, ...safety],
      power: parts,
      fixtures,
      loads,
      anchors: [...bayRivnuts(ctx, bay.top), ...(cup ? cupboardAnchors(cup) : [])],
      runs,
      checks: [
        ...(wantCup && !cup
          ? [{ id: 'power-cupboard', label: 'Power cupboard under the bed', value: 'in the bay', status: 'warn' as const, detail: 'There is no driver-side aisle drawer space under the bed to turn into a cupboard (it needs the drawer unit with an aisle row), so the batteries and inverter go in the wall bay instead.' }]
          : []),
        ...(acOutlets.length && !invW
          ? [{ id: 'inverter-outlets', group: 'electrical' as const, label: '120V outlets without an inverter', value: `${acOutlets.length} outlets`, status: 'warn' as const, detail: `${acOutlets.map((f) => f.label).join(', ')} only work on shore power${shore ? '' : ', and nothing brings shore power in'}. Pick an inverter, or leave them as spare wires.` }]
          : []),
        // `inverter-current` (E-DC6) is made by `electricalChecks` in src/electrical/checks.ts
      ],
      extend: [{ step: 'rivnuts', how: [{ text: `At the electrical bay, set two more M6 rivnuts in the pillar ${fmtIn(bay.riser)} from the rear doors: one low and one near the top, for the electronics board and the battery straps.`, show: ['bay', '@anchors:rivnut'] }] }],
      steps: [
        {
          id: 'power-mount', phase: 'furniture', order: 35, view: 'side', hours: 3, needs: ['wall-panels', 'floor-vinyl', 'wires'],
          title: 'Battery tray and electronics board',
          why: 'Batteries are heavy and must not move in a crash. They sit in a tray screwed to the floor plywood and strapped down. The chargers and fuses hang on a board on the wall.',
          how: [
            { text: `Cut a 3/4" plywood tray as long as the battery row with a 1 1/2" lip all round. Screw it down into the floor plywood only, never through the steel floor.${cup ? ' It goes inside the power cupboard under the bed.' : ''}`, show: ['battery-tray'] },
            cup
              ? { text: `Screw a 1/2" plywood board, ${fmtIn(cup.d1 - cup.d0)} long and ${fmtIn(cup.top - 1)} tall, to the carcass side wall inside the cupboard, with screws through the side into the board, not just the floor. Then, at the wall bay, screw a second 1/2" board to the pillar for the fuse block and the chargers, bolted into the two rivnuts.`, show: ['power-board'] }
              : { text: `Screw a 1/2" plywood board, ${fmtIn(bay.d1 - bay.d0)} long and ${fmtIn(bay.top - 1)} tall, to the wall at the bay, bolted into the two rivnuts in the pillar.`, show: ['power-board'] },
            { text: `Cut slots in the tray for two cam-buckle straps per battery${cup ? ", and screw each strap's anchor into the carcass side wall as well as the tray" : ''}. Paint the board and tray before anything goes on them.`, show: ['battery-tray'] },
          ],
          tools: ['track-saw', 'jigsaw', 'drill', 'socket-set'],
        },
        {
          id: 'power-connect', phase: 'finish', order: 30, view: 'side', hours: 6, needs: ['power-mount', 'wires', 'boxes'],
          title: late ? 'Batteries and chargers, later' : 'Fit the batteries and chargers, and connect them',
          why: late ? 'Bought later. The tray, the board and every wire are ready, so it is a day of work with nothing to open.' : 'Connected last, once every wire is in, labeled and tested for shorts.',
          how: [
            { text: n > 1 ? `Set the ${numWord(n)} ${batt.ah} Ah batteries side by side in the tray, terminals toward the aisle, and strap them down. Wire them in parallel with equal-length cables.` : `Set the ${batt.ah} Ah battery in the tray, terminals toward the aisle, and strap it down.`, show: ['battery', 'battery-tray'] },
            { text: `Battery plus to the 300 A class T fuse, as close to the battery as it gets, then the battery switch, then the positive busbar. Battery minus to the shunt, then the negative busbar. 2/0 cable, every lug crimped and torqued.${cup ? ' All of this stays inside the cupboard.' : ''}`, show: ['class-t', 'battery-switch', 'busbar', 'shunt'] },
            ...(cup ? [{ text: 'Run a fused 2/0 pair from the cupboard busbars to the small busbar pair on the wall bay, under the bed deck between the beams, never under the floor. Pass it through a rubber grommet in each carcass wall it crosses. Put the 150 A ANL fuse and holder in the positive cable at the cupboard end, on the cupboard positive busbar, before the cable leaves the cupboard. The fuse block and the chargers take their power from the bay busbars.', show: ['run-cupboard', 'busbar'] }] : []),
            ...(dcdcA ? [{ text: `Mount the ${dcdcA} A DC-DC charger. Its input is the 2 AWG pair from the starter battery, with a fuse at the starter end; its output goes to the busbars.`, show: ['dcdc', 'run-main', 'starter'] }] : []),
            ...(inverter ? [{ text: `Mount the ${invW.toLocaleString('en-US')} W ${combined ? 'inverter-charger' : 'inverter'} on the board with its own 150 A ANL fuse in the positive cable, next to the busbar${cup ? ' (the one at the cupboard end of the 2/0 pair)' : ''}. Its 120V output feeds the outlet runs${combined ? ', and the shore inlet feeds its input' : ''}.`, show: ['inverter', ...(combined ? ['shore'] : [])] }] : []),
            ...(ats ? [{ text: 'Mount the 30 A transfer switch next to the inverter. The shore inlet and the inverter output both land on it, and its single output feeds the breaker panel, so the two can never feed the panel at once.', show: ['inverter', 'shore'] }] : []),
            ...(panel ? [{ text: `Mount the 120V breaker panel on the wall bay. ${inlet || combined ? 'Shore power' : 'The inverter output'}${ats || combined ? ' (through the transfer switch)' : ''} feeds it, and each outlet run lands on its own breaker, sized for its wire. The outlets are GFCI receptacles.`, show: ['shore'] }] : []),
            ...(charger ? [{ text: 'Mount the shore charger. Its 120V lead comes from the shore inlet, its output goes to the busbars.', show: ['charger', 'shore'] }] : []),
            { text: 'Feed the fuse block from the positive busbar through its 100 A feed fuse. Land every labeled 12V tail on its own fuse, sized for its wire.', show: ['fuse-block', '@runs:dc'] },
          ],
          check: 'Before switching on: every lug tight, every fuse out. The battery monitor reads 13 V or more. Then one fuse at a time, checking each socket and light.',
          tools: ['lug-crimper', 'crimper', 'wire-stripper', 'heat-gun', 'torque-wrench', 'multimeter'],
        },
      ],
      info: {
        battery: { name: `${batt.ah} Ah LiFePO4 battery`, note: `${n} in the ${cup ? 'cupboard under the bed' : 'bay'}, strapped in the tray.`, items: [batt.item] },
        'battery-tray': { name: 'Battery tray', note: '3/4" plywood with a lip, screwed to the floor plywood.', items: ['battery-strap'] },
        'power-board': { name: 'Electronics board', note: cup ? '1/2" plywood screwed to the cupboard side wall, and another bolted to the bay pillar.' : '1/2" plywood bolted to the bay pillar.' },
        ...(cup ? { 'run-cupboard': { name: 'Fused 2/0 pair', note: 'From the bay busbars to the cupboard busbars, under the bed deck between the beams. A 150 A ANL fuse sits in the positive cable at the cupboard end.', items: ['cable-2-0', 'fuse-anl-150'] } } : {}),
        'class-t': { name: 'Class T fuse', note: 'Right at the battery plus terminal.', items: ['class-t'] },
        'battery-switch': { name: 'Battery switch', items: ['battery-switch'] },
        shunt: { name: 'Battery monitor shunt', note: 'Every amp in or out passes it, so the app on your phone shows the charge.', items: ['smartshunt'] },
        busbar: { name: 'Busbars', note: 'Positive and negative. Everything connects here, not on the battery posts.', items: ['busbar'] },
        'fuse-block': { name: '12V fuse block', note: 'One fuse per wire the electrical module pulled.', items: ['fuse-block'] },
        ...(dcdcA ? { dcdc: { name: `DC-DC charger, ${dcdcA} A`, note: 'Charges the house battery from the alternator.', items: [`dcdc-${dcdcA}`] } } : {}),
        ...(inverter ? { inverter: { name: combined ? 'Inverter-charger' : 'Inverter', items: [inverter] } } : {}),
        ...(charger ? { charger: { name: 'Shore charger', items: [charger] } } : {}),
      },
      settle: (all) => {
        // the batteries stand in the cupboard when there is one, else in the bay; the rest of the bay's parts hang on the wall
        const pack = packBay(bay, cup ? [] : cells, [...own, ...all.bay]);
        const cupPack = cup ? packBay(cup, cells, cupOwn) : undefined;
        const solids = [...bayBoxes(pack, bay, late), ...(cup && cupPack ? bayBoxes(cupPack, cup, late) : [])];
        // loads that go through the inverter count only when this one can carry them
        const sizes = INVERTER_SIZES.map((w) => ({ label: `a ${watts(w)} inverter`, ratedW: RATED[shore && w >= 2000 ? `invcharger-${w}` : `inverter-${w}`] }));
        const { runs, checks: invChecks } = inverterLoads(all.loads, inverter ? RATED[inverter] : undefined, sizes);
        const b = budget({ loads: runs, charges: all.charges, usableAh, sunHours: v.sunHours, driveHours: v.driveHours, alternatorAmps: dcdcA });
        const hint = `Pick fewer or smaller batteries${inverter ? ' or a smaller inverter' : ''}, or plan a second spot under the bed for the chargers and keep the cables short.`;
        const fit: Check = cup && cupPack
          ? (() => {
              const inCup = bayCheck(cup, cupPack, `${what} and ${cupPack.placed.length - n} other parts`, `Pick fewer or smaller batteries${inverter ? ' or a smaller inverter' : ''}, or put them in the wall bay instead.`, 'in the cupboard under the bed');
              const inBay = bayCheck(bay, pack, `The ${pack.placed.length} parts on the wall`, 'Pick fewer chargers, or move the other bay items elsewhere.', bayPlace(ctx), true);
              return {
                ...inCup,
                value: inCup.status === 'ok' && inBay.status === 'ok' ? `${fmtIn(cupPack.used)} of ${fmtIn(cup.d1 - cup.d0)} in the cupboard, ${fmtIn(pack.used)} of ${fmtIn(bay.d1 - bay.d0)} in the bay` : 'too big',
                status: inCup.status === 'ok' && inBay.status === 'ok' ? 'ok' : 'warn',
                detail: `${inCup.detail}\n${inBay.detail}`,
              };
            })()
          : bayCheck(bay, pack, `${what} and ${pack.placed.length - n} other parts`, hint, bayPlace(ctx));
        return {
          solids,
          facts: { powerDays: b.days, usableWh: usableAh * VOLTS },
          checks: [
            fit,
            ...energyChecks(b, runs, { battery: `${n > 1 ? `${n} x ${batt.ah} Ah` : `One ${batt.ah} Ah battery`} of LiFePO4, at ${Math.round(LFP_USABLE * 100)}%,`, sunHours: v.sunHours, driveHours: v.driveHours, alternator: `${dcdcA} A DC-DC` }),
            ...invChecks,
          ],
        };
      },
    };
  },
});

/** The tray, the board and every packed box, as solids. Bought-later boxes are drawn as reserved space. */
function bayBoxes(pack: Packing, bay: BayBox, late: boolean): Solid[] {
  const b = boxes('power-mount');
  const cells = pack.placed.filter((p) => p.part === 'battery');
  const end = Math.max(bay.d1, ...pack.placed.map((p) => p.d1));
  b.add('power-board', 'ply', bay.x0, bay.x0 + BOARD, 1, Math.max(bay.top, ...pack.placed.map((p) => p.h1)), bay.d0, end);
  if (cells.length) b.add('battery-tray', 'ply', bay.x0 + BOARD, Math.max(...cells.map((c) => c.x1)) + 0.75, 0, TRAY, cells[0].d0 - 0.75, cells[cells.length - 1].d1 + 0.75);
  const out = [...b.out];
  for (const p of pack.placed) out.push({ part: p.part, kind: late || p.later ? 'future' : 'metal', step: p.step, x0: p.x0, x1: p.x1, h0: p.h0, h1: p.h1, d0: p.d0, d1: p.d1 });
  return out;
}

/**
 * A portable power station: battery, inverter, chargers and outlets in one box. Nothing to wire
 * beyond a small fuse block for the 12V runs, and an optional alternator charger.
 */
export const POWER_STATION = defineModule({
  id: 'power-station',
  slot: 'power',
  name: 'Portable power station',
  blurb: 'Battery, inverter and chargers in one box you can carry out of the van. The cheapest, simplest power: charge it from the 12V socket or an alternator charger while you drive, and from solar. Too small for an air conditioner.',
  params: {
    size: {
      kind: 'choice', value: '2', label: 'Size',
      choices: [{ id: '1', label: 'About 1 kWh (EcoFlow DELTA 2 class)' }, { id: '2', label: 'About 2 kWh (EcoFlow DELTA 2 Max class)' }],
    },
    drive: {
      kind: 'choice', value: 'socket', label: 'Charging while you drive',
      choices: [{ id: 'socket', label: '12V socket, about 100 W' }, { id: 'alternator', label: '800 W alternator charger' }],
      note: 'The alternator charger uses the 2 AWG pair to the starter battery, if the electrical module pulled one.',
    },
    buy: BUY,
    sunHours: SUN,
    driveHours: DRIVE,
  },
  build: (ctx, v) => {
    const bay = bayOf(ctx);
    const late = later(v);
    const st = STATION[v.size] ?? STATION['2'];
    const alt = v.drive === 'alternator';
    const step = 'station';
    const wired = !!ctx.has('electrical');
    const own: BayItem[] = [
      ...(alt ? [{ part: 'alt-charger', label: 'Alternator charger', step, later: late, size: SIZE['alt-charger'] }] : []),
      ...(wired ? [{ part: 'fuse-block', label: 'Fuse block for the 12V circuits', step, later: late, size: SIZE['fuse-block'] }] : []),
    ];
    const unit: BayItem = { part: 'station', label: st.name, step, later: late, size: st.size };
    const driveW = alt ? 800 : 100;
    const usableAh = (st.wh * 0.85) / VOLTS;
    return {
      bom: [
        { item: st.item, qty: 1, step, later: late, for: `${st.wh.toLocaleString('en-US')} Wh` },
        ...(alt ? [{ item: 'station-alt-charger', qty: 1, step, later: late }] : []),
        ...(wired ? [{ item: 'fuse-block', qty: 1, step, for: '12V circuits, fed from the station' }] : []),
        { item: 'battery-strap', qty: 2, step },
      ],
      charges: [{ id: 'drive', label: alt ? 'Alternator charger' : '12V socket', kind: 'alternator', watts: driveW }],
      // the station stands in the battery's place; its 12V port feeds the fuse block at about 10 A (see the steps below)
      power: [
        { kind: 'station', id: 'station', label: st.name, item: st.item, watts: st.acW, ah: Math.round((st.wh * 0.85) / VOLTS), amps: 10 },
        ...(wired ? [{ kind: 'fuse-block' as const, id: 'fuse-block', label: 'Fuse block for the 12V circuits', item: 'fuse-block' }] : []),
        ...(alt ? [{ kind: 'dcdc' as const, id: 'alt-charger', label: 'Alternator charger, 800 W', item: 'station-alt-charger', watts: 800, wire: 'wire-2awg' }] : []),
      ],
      steps: [
        {
          id: step, phase: 'finish', order: 30, view: 'side', hours: alt ? 4 : 1, needs: ['wires'],
          tools: ['drill', 'track-saw', ...(wired ? ['wire-stripper', 'crimper'] : [])],
          title: late ? 'Power station, later' : 'Strap in the power station',
          how: [
            { text: `Set the ${st.name} in the electrical bay on a 1/2" plywood pad and strap it to two rivnuts in the pillar, so it cannot slide in a hard stop.`, show: ['station'] },
            ...(wired ? [{ text: 'Mount a small fuse block on the wall and feed it from the station\'s 12V output. Land each labeled 12V tail on its own fuse. That port gives about 10 A, enough for lights, USB and a fridge.', show: ['fuse-block', '@runs:dc'] }] : []),
            ...(alt ? [{ text: `Mount the alternator charger beside it. Its input is ${wired ? 'the 2 AWG pair from the starter battery' : 'its own cable to the starter battery'}, its output goes to the station.`, show: ['alt-charger', ...(wired ? ['run-main', 'starter'] : [])] }] : []),
          ],
        },
      ],
      anchors: bayRivnuts(ctx, bay.top),
      info: {
        station: { name: st.name, note: `${st.wh.toLocaleString('en-US')} Wh, takes up to ${st.solarMax} W of solar.`, items: [st.item] },
        ...(alt ? { 'alt-charger': { name: 'Alternator charger', items: ['station-alt-charger'] } } : {}),
        ...(wired ? { 'fuse-block': { name: '12V fuse block', items: ['fuse-block'] } } : {}),
      },
      settle: (all) => {
        const pack = packBay(bay, [unit], [...own, ...all.bay]);
        const solids = pack.placed.map((p): Solid => ({ part: p.part, kind: late || p.later ? 'future' : 'metal', step: p.step, x0: p.x0, x1: p.x1, h0: p.h0, h1: p.h1, d0: p.d0, d1: p.d1 }));
        // the station's own AC outlets carry 120V loads up to its rating; the choices are the two stations
        const { runs, checks: invChecks } = inverterLoads(all.loads, st.acW, Object.values(STATION).map((s) => ({ label: `the ${s.name}, ${watts(s.acW)} of AC`, ratedW: s.acW })));
        const b = budget({ loads: runs, charges: all.charges, usableAh, sunHours: v.sunHours, driveHours: v.driveHours, alternatorAmps: 0 });
        const solarW = all.charges.filter((c) => c.kind === 'solar').reduce((s, c) => s + c.watts, 0);
        const ac = all.loads.find((l) => l.id === 'ac');
        const checks: Check[] = [
          bayCheck(bay, pack, `The ${st.name}`, 'It is portable: strap it down under the bed or behind the bench instead, and run its 12V lead to the fuse block.', bayPlace(ctx)),
          ...energyChecks(b, runs, { battery: `The ${st.name}, at 85% after conversion losses,`, sunHours: v.sunHours, driveHours: v.driveHours, alternator: `${driveW} W` }),
          ...invChecks,
        ];
        if (solarW) checks.push({ id: 'station-solar', group: 'electrical', label: 'Solar the station can take', value: `${solarW} of ${st.solarMax} W`, status: solarW <= st.solarMax ? 'ok' : 'warn', detail: `Its built-in charge controller takes up to ${st.solarMax} W. Wire the panels to match its input voltage.` });
        if (ac) checks.push({ id: 'station-ac', group: 'electrical', label: 'Air conditioner on a power station', value: 'not enough', status: 'warn', detail: `A 12V air conditioner draws about ${Math.round(ac.watts / VOLTS)} A through a 4 AWG cable. A power station's 12V port gives about 10 A. Pick the lithium battery bank instead.` });
        return { solids, checks, facts: { powerDays: b.days, usableWh: usableAh * VOLTS } };
      },
    };
  },
});
