import { boxes, sheetsFor } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Check, type Ctx, type Fixture, type How, type Mover, type PartRow, type Solid, type Step } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { COOKTOP, FRIDGE_AIR, fridgeFor, SINK, SLIDE_T, slideFor, TANK } from './hardware';

/** Which wall the galley stands against. Shared by both galley modules. */
const SIDE = {
  kind: 'choice' as const,
  value: 'driver',
  label: 'Side',
  choices: [
    { id: 'driver', label: 'Driver side' },
    { id: 'passenger', label: 'Passenger side' },
  ],
  note: 'The sliding door is on the passenger side, so a passenger-side galley has to end before it.',
};

const PLY_T = 0.75;
const TOP_T = 1.5;
/** The tank cupboard's wall cleat sits this far above the tank top: nothing rests on the tank. */
const TANK_CLEAR = 0.5;
/** The wall cleat under the tank cupboard's shelf is 3/4\" thick. */
const CUP_CLEAT = 0.75;
/** Room left in the cupboard above the shelf, at least, for it to be worth having. */
const CUP_UPPER_MIN = 14;
/** Past the tank's front end: its 3/4\" end cleat and a hand's width to reach the fittings. */
const CUP_FRONT = 3;
/** Parts of the water module that stand on the floor under the tank cupboard. */
const TANK_BODY = new Set(['tank-driver', 'tank-passenger']);
const TANK_PARTS = new Set([...TANK_BODY, 'tank-pad', 'tank-cleat', 'tank-strap', 'tank-shim']);
/** The highest a tank may stand under a counter of this height and still leave the cupboard above its shelf. */
const tankCap = (height: number) => height - TOP_T - PLY_T - CUP_UPPER_MIN - PLY_T - CUP_CLEAT - TANK_CLEAR;

/**
 * Where a counter of this size sits: against one wall, ending `gapToSeat` behind the bench.
 * `s` is -1 on the driver side and 1 on the passenger side. `X(n)` is the x of a point n inches
 * out from that wall, below the curve. With `overTank`, the counter may start over a water tank:
 * its solids under the cupboard shelf are not a clash, unless the tank is too tall for the shelf.
 */
export function galleyAt(ctx: Ctx, side: string, length: number, depth: number, height: number, gapToSeat: number, overTank = false) {
  const { g, p } = ctx;
  const s = side === 'passenger' ? 1 : -1;
  const d1 = g.shell.length - gapToSeat;
  const d0 = d1 - length;
  const X = (n: number) => s * (p.widthLow / 2 - n);
  const [x0, x1] = [Math.min(X(0), X(depth)), Math.max(X(0), X(depth))];
  /** a point on the finished wall face at height h, a hair inside it */
  const wall = (h: number) => s * (g.halfAt(h) - 0.25);
  const sideName = s < 0 ? 'driver' : 'passenger';

  // what is already built where the counter goes: the bed, the wheel well boxes, anything else
  const inside = (q: Solid) => q.kind !== 'mark' && !q.layer && q.h1 > 0.05 && q.h0 < height && q.x1 > x0 + 0.01 && q.x0 < x1 - 0.01 && q.d1 > d0 + 0.01 && q.d0 < d1 - 0.01;
  const hits = ctx.solids.filter(inside);
  const wellHits = hits.filter((q) => q.part === 'well' || q.part === 'wheel-tub');
  // a water tank under the counter: the cupboard's wall cleat goes 1/2" above its top, so the tank and
  // what sits on it (pad, cleats, straps) are no clash, if the tank is not too tall for the shelf
  const tank = hits.filter((q) => TANK_BODY.has(q.part));
  const tankTop = tank.length ? Math.max(...tank.map((q) => q.h1)) : 0;
  const tankEnd = tank.length ? Math.max(...tank.map((q) => q.d1)) : 0;
  const cleatBottom = tankTop + TANK_CLEAR;
  const room = overTank && tank.length > 0 && tankTop <= tankCap(height) + 1e-6;
  // the tank arches over the wheel tub, so with the cupboard over the tank the tub is no concern of the counter
  const wells = room ? [] : wellHits;
  const underShelf = (q: Solid) => room && TANK_PARTS.has(q.part) && q.h1 <= cleatBottom + 1e-6;
  const others = [...new Set(hits.filter((q) => !wellHits.includes(q) && !underShelf(q)).map((q) => q.part))];
  const tooTall = overTank && tank.length > 0 && !room && tankTop > tankCap(height) + 1e-6;
  const wellEnd = wells.length ? Math.max(...wells.map((q) => q.d1)) : 0;
  // the aisle: from the counter's edge to whatever stands across from it, low down
  const across = ctx.solids.filter((q) => q.kind !== 'mark' && !q.layer && q.h1 > 0.05 && q.h0 < 30 && Math.sign(q.x0 + q.x1) === -s && q.d1 > d0 && q.d0 < d1);
  // the edge of the nearest thing across, measured toward this wall
  const farEdge = across.length ? (s < 0 ? Math.min(...across.map((q) => q.x0)) : Math.max(...across.map((q) => q.x1))) : -s * (p.widthLow / 2);
  const aisle = s * (X(depth) - farEdge);
  const { slider } = g.shell;
  const onDoor = s > 0 && d1 > slider.d0 && d0 < slider.d1;

  const checks: Check[] = [
    {
      id: 'galley-slider',
      label: 'Galley clear of the sliding door',
      value: s < 0 ? 'other side' : onDoor ? `${fmtIn(d1 - slider.d0)} across it` : `${fmtIn(slider.d0 - d1)} to spare`,
      status: onDoor ? 'fail' : 'ok',
      detail: s < 0
        ? 'The counter is on the driver side; the sliding door opens across the aisle from it.'
        : onDoor
          ? `The counter runs from ${fmtIn(d0)} to ${fmtIn(d1)}; the door opening starts at ${fmtIn(slider.d0)}. Shorten it, move it back with a bigger gap to the bench, or put it on the driver side.`
          : `Ends ${fmtIn(d1)} from the rear doors; the sliding door opening starts at ${fmtIn(slider.d0)}. Measure the door on your van.`,
    },
    {
      id: 'galley-clear',
      label: 'Galley footprint is free',
      value: others.length ? 'blocked' : wells.length ? 'over a wheel well' : 'clear',
      status: others.length ? 'fail' : wells.length ? 'warn' : 'ok',
      detail: others.length
        ? `From ${fmtIn(d0)} to ${fmtIn(d1)} on the ${sideName} side the counter runs into: ${others.join(', ')}. Shorten it or give it more gap to the bench.${tooTall ? ` The tank is ${fmtIn(tankTop)} tall; a cupboard over it only works up to ${fmtIn(tankCap(height))}, so pick a shorter tank or start the counter after it.` : ''}`
        : room
          ? `The ${sideName} tank stands under the rear cupboard, ${fmtIn(TANK_CLEAR)} below the shelf cleat. Nothing else stands between ${fmtIn(d0)} and ${fmtIn(d1)}.`
          : wells.length
          ? `The rear ${fmtIn(wellEnd - d0)} sits over the wheel well box. Notch the end panel and the bottom around it, or shorten the counter.`
          : `Nothing else stands between ${fmtIn(d0)} and ${fmtIn(d1)} on the ${sideName} side.`,
    },
    {
      id: 'galley-aisle',
      label: 'Aisle beside the galley',
      value: fmtIn(aisle),
      status: aisle >= 22 ? 'ok' : aisle >= 18 ? 'warn' : 'fail',
      detail: 'From the counter edge to the wall or furniture across from it. 22" walks easily, 18" is a squeeze. A bathroom added on the other side is checked by the bathroom.',
    },
  ];
  if (s > 0 && ctx.has('bathroom')) {
    checks.push({
      id: 'galley-bath',
      label: 'Galley and bathroom on the same side',
      value: 'check the overlap',
      status: 'warn',
      detail: `The bathroom also goes on the passenger side, starting right in front of the bed. Make sure it ends before the counter starts, ${fmtIn(d0)} from the rear doors.`,
    });
  }
  return { s, d0, d1, x0, x1, X, wall, sideName, checks, wells, tank, tankTop, tankEnd, room };
}

/**
 * A galley built later. Phase 1 only reserves its footprint and runs the wires and
 * water it will need, so the walls never have to open again.
 */
export const GALLEY_LATER = defineModule({
  id: 'galley-later',
  slot: 'galley',
  name: 'Galley, built later',
  blurb: 'Reserves a counter ahead of the bed, and asks for its fridge, pump, socket and sink lines now, before the walls close.',
  params: {
    side: SIDE,
    length: { value: 36, source: 'design', label: 'Counter length', step: 1 },
    depth: { value: 22, source: 'design', label: 'Counter depth', step: 1 },
    height: { value: 36, source: 'design', label: 'Counter height', step: 0.5 },
    gapToSeat: { value: 3, source: 'design', label: 'Gap to the bench behind the driver', step: 0.5 },
  },
  build: (ctx, v) => {
    const at = galleyAt(ctx, v.side, v.length, v.depth, v.height, v.gapToSeat);
    const { d0, d1, wall, X } = at;
    const b = boxes('layout');
    b.add('galley', 'future', at.x0, at.x1, 0, v.height, d0, d1);
    const sinkX = X(v.depth / 2);
    return {
      solids: b.out,
      fixtures: [
        { id: 'fridge', label: 'Fridge', system: 'dc', cable: 'wire-10-2', fitting: 'socket-12v', draw: { amps: 8, source: 'estimate', note: 'A 12V compressor fridge running flat out; the catalog rows give no current.', drop: 3 }, step: 'layout', x: wall(6), h: 6, d: d0 + 10 },
        { id: 'pump', label: 'Water pump', system: 'dc', cable: 'wire-10-2', draw: { amps: 7, source: 'estimate', note: 'A 12V diaphragm pump under load; the catalog row gives no current.', drop: 3 }, step: 'layout', x: wall(4), h: 4, d: d1 - 8 },
        { id: 'usb-galley', label: 'USB, galley', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d0 + 6 },
        // a seats module owns the bench USB; without one it goes on the galley's own wall, beside the galley
        ...(ctx.has('seats') ? [] : [{ id: 'usb-bench', label: 'USB, bench', note: 'For the kids while driving.', system: 'dc' as const, cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 } as const, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: (d0 + d1) / 2 }]),
        { id: 'ac-galley', label: '120V outlet, galley', system: 'ac', cable: 'wire-12-3', fitting: 'gfci', draw: { amps: 20, fuse: 20, source: 'spec', ref: 'Valterra DG20TVP 20 A receptacle: https://pplmotorhomes.com/parts/electrical-plumbing-lp-gas/rv-electrical-systems-and-accessories/switches-receptacles/speed-box-dcor-receptacle-wcover-20a-white_55-2598', note: 'A spare outlet, judged at its socket rating.', drop: 3 }, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d1 - 6 },
        { id: 'sink-cold', label: 'Sink cold line', system: 'cold', step: 'layout', x: sinkX, h: v.height - 10, d: (d0 + d1) / 2 },
        { id: 'sink-hot', label: 'Sink hot line', note: 'Capped until there is a water heater.', system: 'hot', step: 'layout', x: sinkX - at.s, h: v.height - 10, d: (d0 + d1) / 2 },
        // a water module may already hold the tank
        ...(ctx.fixtures.some((f) => f.id === 'tank') ? [] : [{ id: 'tank', label: 'Fresh water tank', note: 'Under the counter. Every water line starts here.', system: 'cold' as const, step: 'layout', x: X(8), h: 8, d: d0 + 18 }]),
      ],
      checks: at.checks,
      loads: [{ id: 'fridge', label: 'Fridge', watts: 45, hoursPerDay: 10 }, { id: 'pump', label: 'Water pump', watts: 50, hoursPerDay: 0.25 }, { id: 'usb-galley', label: 'USB charging', watts: 10, hoursPerDay: 2 }],
      bom: [
        ...(ctx.fixtures.some((f) => f.id === 'tank') ? [] : [{ item: 'fresh-tank', qty: 1, step: 'galley', later: true }]),
        { item: 'grey-tank', qty: 1, step: 'galley', later: true },
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the galley footprint on the ${at.sideName} side: ${fmtIn(v.length)} long, ${fmtIn(v.depth)} deep, ending ${fmtIn(v.gapToSeat)} behind the bench. Mark the sink center: the drain hole goes under it.`, show: ['galley'], view: 'top' }] }],
      steps: [
        {
          id: 'galley', phase: 'finish', order: 50, view: 'aisle', hours: 0, needs: ['wall-panels'],
          tools: ['tape-measure'],
          title: 'Galley, later',
          why: 'Not built in this phase. Its wires and water lines are already in the walls, so it bolts in without opening anything.',
          how: [
            { text: `Counter ${fmtIn(v.length)} long, ${fmtIn(v.depth)} deep, ${fmtIn(v.height)} high on the ${at.sideName} side, ending ${fmtIn(v.gapToSeat)} behind the bench.`, show: ['galley'] },
            { text: 'Fresh tank and pump underneath, sink over the drain stub, fridge at the rear end.', show: ['tank', 'pump', 'drain', 'fridge'] },
          ],
        },
      ],
      info: { galley: { name: 'Galley, later', note: 'Space reserved. The wires and water lines it needs are run now.' } },
    };
  },
});

/** height of the recessed kick under the cabinet, and how far it is set back */
const KICK = { h: 3.5, back: 3 };

type Bay = { d0: number; d1: number; kind: 'drawers' | 'doors'; sink: boolean };

/**
 * A counter built now: a 3/4" birch carcass against one wall, a butcher block top, a sink with
 * the fresh tank and pump under it, a 12V fridge, a stove, and drawers or doors underneath.
 */
export const GALLEY_BUILD = defineModule({
  id: 'galley-build',
  slot: 'galley',
  name: 'Galley counter, built now',
  blurb: 'A plywood counter against one wall with a butcher block top, sink, 12V fridge and stove, and drawers or doors underneath. Fresh tank and pump under the sink. Pick the side, the size and what goes in it.',
  params: {
    side: SIDE,
    start: {
      kind: 'choice', value: 'after', label: 'Where the counter starts',
      choices: [
        { id: 'after', label: 'After the tank' },
        { id: 'over', label: 'Over the tank, at the bed' },
      ],
      note: 'After the tank, 47" fits between the wheel well tank and the bench. Over the tank, the counter reaches back to the bed, and the tank stands in a cupboard at its rear end under a shelf that rests on the wall and the cupboard, never on the tank. Make it about 56" long.',
    },
    length: { value: 47, min: 24, max: 96, source: 'design', label: 'Counter length', note: 'In a Transit with the bunk bed, 47" fits between the wheel well and the bench when it starts after the tank. Longer reaches over the wheel well.', step: 1 },
    depth: { value: 22, min: 14, max: 30, source: 'design', label: 'Counter depth, wall to front edge', note: 'The top overhangs the doors and drawer fronts by 1".', step: 0.5 },
    height: { value: 36, min: 28, max: 40, source: 'design', label: 'Counter height', step: 0.5 },
    gapToSeat: { value: 1, source: 'design', label: 'Gap to the bench behind the driver', step: 0.5 },
    sink: {
      kind: 'choice', value: 'front', label: 'Sink',
      choices: [
        { id: 'front', label: 'Yes, at the front end' },
        { id: 'middle', label: 'Yes, in the middle' },
        { id: 'rear', label: 'Yes, at the rear end' },
        { id: 'none', label: 'No sink' },
      ],
      note: 'The fresh tank and pump go in the cabinet under the sink, behind doors. The fridge goes at the other end.',
    },
    fridge: {
      kind: 'choice', value: 'chest', label: 'Fridge',
      choices: [
        { id: 'chest', label: '12V chest fridge on a slide' },
        { id: 'upright', label: '12V upright fridge, front door' },
        { id: 'none', label: 'No fridge' },
      ],
      note: 'A chest fridge holds the cold better and costs less, but you pull it out to open it. An upright one opens like a house fridge and needs a deeper counter.',
    },
    fridgeSize: { value: 45, min: 20, max: 100, source: 'design', label: 'Fridge size, liters', note: 'Picks the smallest fridge that holds this much. 45 L is about 60 cans.', step: 5 },
    stove: {
      kind: 'choice', value: 'portable', label: 'Stove',
      choices: [
        { id: 'portable', label: 'Portable two-burner, used on the counter' },
        { id: 'built-in', label: 'Built-in two-burner cooktop' },
        { id: 'none', label: 'No stove' },
      ],
      note: 'A portable stove stows in a drawer and can cook outside too. A built-in propane cooktop needs a sealed propane locker and a gas alarm.',
    },
    storage: {
      kind: 'choice', value: 'mix', label: 'Under the counter',
      choices: [
        { id: 'drawers', label: 'Drawers' },
        { id: 'doors', label: 'Doors with a shelf' },
        { id: 'mix', label: 'A mix: drawers and doors in turn' },
      ],
      note: 'The bay under the sink always gets doors: the tank, pump and drain live there.',
    },
    bays: { value: 1, min: 1, max: 4, source: 'design', label: 'Cabinet bays beside the fridge', step: 1 },
    drawersPerBay: { value: 3, min: 1, max: 5, source: 'design', label: 'Drawers stacked in a drawer bay', step: 1 },
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const at = galleyAt(ctx, v.side, v.length, v.depth, v.height, v.gapToSeat, v.start === 'over');
    const { s, d0, d1, X, wall } = at;
    const hasSink = v.sink !== 'none';
    const water = hasSink || !!ctx.has('plumbing');
    // a water module may already hold the fresh tank, over the wheel wells; then only the pump lives here
    const ownTank = water && !ctx.fixtures.some((f) => f.id === 'tank');
    const carcD = v.depth - 1 - PLY_T; // carcass, wall to the back of the fronts
    const frontX = carcD; // fronts from here to carcD + 3/4"
    const topBottom = v.height - TOP_T;
    const railBottom = topBottom - PLY_T; // a rail under the top, over the drawers
    const floorTop = KICK.h + PLY_T; // top of the cabinet bottom, on the kick

    // ---- along the van: end panels, the fridge bay at one end, cabinet bays in the rest ----
    // over a water tank: a cupboard at the rear end, as long as the tank reaches into the counter and a hand past it
    const cup = at.room ? { d0, d1: Math.min(at.tankEnd + CUP_FRONT, d1 - 2 * PLY_T - 6) } : undefined;
    /** underside of the cupboard shelf: on a wall cleat 1/2" over the tank top */
    const cupShelf = at.tankTop + TANK_CLEAR + CUP_CLEAT;
    const a = cup ? cup.d1 + PLY_T : d0 + PLY_T;
    const z = d1 - PLY_T;
    const fridge = v.fridge === 'none' ? undefined : fridgeFor(v.fridge as 'chest' | 'upright', v.fridgeSize);
    const fridgeAtRear = v.sink !== 'rear';
    const fridgeLen = fridge ? fridge.model.l + 2 * FRIDGE_AIR : 0;
    const fridgeBay = fridge ? (fridgeAtRear ? { d0: a, d1: a + fridgeLen } : { d0: z - fridgeLen, d1: z }) : undefined;
    const store = fridgeBay ? (fridgeAtRear ? { d0: fridgeBay.d1 + PLY_T, d1: z } : { d0: a, d1: fridgeBay.d0 - PLY_T }) : { d0: a, d1: z };
    const n = Math.max(1, Math.round(v.bays));
    const bayLen = (store.d1 - store.d0 - (n - 1) * PLY_T) / n;
    const sinkD = v.sink === 'rear' ? store.d0 + Math.max(bayLen, SINK.l) / 2 : v.sink === 'front' ? store.d1 - Math.max(bayLen, SINK.l) / 2 : (store.d0 + store.d1) / 2;
    let drawerTurn = 0;
    const bays: Bay[] = Array.from({ length: n }, (_, i) => {
      const b0 = store.d0 + i * (bayLen + PLY_T);
      const sink = hasSink && sinkD >= b0 - PLY_T / 2 && sinkD <= b0 + bayLen + PLY_T / 2;
      const kind: Bay['kind'] = sink ? 'doors' : v.storage === 'drawers' ? 'drawers' : v.storage === 'doors' ? 'doors' : drawerTurn++ % 2 === 0 ? 'drawers' : 'doors';
      return { d0: b0, d1: b0 + bayLen, kind, sink };
    });
    // the first bay that holds the sink, so a sink over a divider still has one cabinet under it
    if (hasSink && !bays.some((x) => x.sink)) {
      const near = bays.reduce((q, c) => (Math.abs((c.d0 + c.d1) / 2 - sinkD) < Math.abs((q.d0 + q.d1) / 2 - sinkD) ? c : q));
      near.sink = true;
      near.kind = 'doors';
    }
    const sinkBay = bays.find((x) => x.sink);
    // the tank goes under the sink if it fits, else in another door bay
    const doorBays = bays.filter((x) => x.kind === 'doors');
    const tankBay = (sinkBay && sinkBay.d1 - sinkBay.d0 >= TANK.l ? sinkBay : undefined) ?? doorBays.find((x) => x.d1 - x.d0 >= TANK.l) ?? sinkBay ?? doorBays[0] ?? bays[0];

    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-galley', 'mark', at.x0, at.x1, -g.floor.top, -g.floor.top + 0.06, d0, d1);

    // ---- carcass ----
    b.at('galley-carcass');
    b.as({ finish: 'cabinet-boxes' });
    const panels: [number, number][] = [];
    const panel = (w: number, l: number) => panels.push([w, l]);
    // over the tank the rear end panel stops at the shelf, and a full-height panel closes the cupboard in front
    const endPanels: [number, number][] = cup ? [[cup.d1, a], [z, d1]] : [[d0, a], [z, d1]];
    for (const [e0, e1] of endPanels) {
      b.add('galley-carcass', 'ply', X(0), X(carcD), 0, topBottom, e0, e1);
      panel(carcD, topBottom);
    }
    if (cup) {
      const tankSpan = Math.min(at.tankEnd, cup.d1) - cup.d0;
      b.add('galley-carcass', 'ply', X(0), X(carcD), cupShelf + PLY_T, topBottom, d0, d0 + PLY_T);
      panel(carcD, topBottom - cupShelf - PLY_T);
      // the tank stands on its own pad: the shelf rides on the wall cleat and on an inboard panel on the floor
      b.as({});
      b.add('galley-cleat', 'lumber', X(0), X(1.5), cupShelf - CUP_CLEAT, cupShelf, cup.d0, cup.d1);
      b.as({ finish: 'cabinet-boxes' });
      b.add('galley-carcass', 'ply', X(carcD - PLY_T), X(carcD), 0, cupShelf, cup.d0, cup.d0 + tankSpan);
      panel(cupShelf, tankSpan);
      b.add('galley-shelf', 'ply', X(0), X(carcD), cupShelf, cupShelf + PLY_T, cup.d0, cup.d1);
      panel(carcD, cup.d1 - cup.d0);
      b.add('galley-carcass', 'ply', X(carcD - 4), X(carcD), railBottom, topBottom, cup.d0, cup.d1);
      panel(4, cup.d1 - cup.d0);
    }
    const dividers = [...(fridgeBay ? [fridgeAtRear ? fridgeBay.d1 : fridgeBay.d0 - PLY_T] : []), ...bays.slice(1).map((x) => x.d0 - PLY_T)];
    for (const dv of dividers) {
      b.add('galley-carcass', 'ply', X(0), X(carcD), 0, topBottom, dv, dv + PLY_T);
      panel(carcD, topBottom);
    }
    // bottom and kick under the cabinet bays only: the fridge stands on the floor
    b.add('galley-carcass', 'ply', X(0), X(carcD), KICK.h, floorTop, store.d0, store.d1);
    b.add('galley-carcass', 'ply', X(carcD - KICK.back - PLY_T), X(carcD - KICK.back), 0, KICK.h, store.d0, store.d1);
    b.add('galley-carcass', 'ply', X(carcD - 4), X(carcD), railBottom, topBottom, a, z);
    panel(carcD, store.d1 - store.d0);
    panel(KICK.h, store.d1 - store.d0);
    panel(4, z - a);

    // ---- fronts: drawers and doors ----
    const ply12: [number, number][] = [];
    const drawerRows: { h0: number; h1: number; bay: Bay; i: number }[] = [];
    let doors = 0;
    let shelves = 0;
    const slide = slideFor(carcD - 1, 'bb');
    const boxLen = slide ? slide.len : carcD - 1;
    const per = Math.max(1, Math.round(v.drawersPerBay));
    for (const bay of bays) {
      const w = bay.d1 - bay.d0;
      if (bay.kind === 'drawers') {
        const fh = (railBottom - floorTop) / per;
        for (let i = 0; i < per; i++) drawerRows.push({ h0: floorTop + i * fh, h1: floorTop + (i + 1) * fh, bay, i });
      } else {
        const k = w > 20 ? 2 : 1;
        doors += k;
        b.at('galley-fronts');
        b.as({ finish: 'cabinet-fronts' });
        for (let j = 0; j < k; j++) {
          const q0 = bay.d0 + (j * w) / k;
          b.add('galley-door', 'ply', X(frontX), X(frontX + PLY_T), floorTop + 0.125, railBottom - 0.125, q0 + 0.0625, q0 + w / k - 0.0625);
          panel(w / k, railBottom - floorTop);
        }
        if (!bay.sink && !(ownTank && bay === tankBay)) {
          shelves++;
          b.at('galley-carcass');
          b.as({ finish: 'cabinet-boxes' });
          const sh = (floorTop + railBottom) / 2;
          b.add('galley-shelf', 'ply', X(0), X(carcD - 1), sh, sh + PLY_T, bay.d0, bay.d1);
          panel(carcD - 1, w);
        }
      }
    }
    // the tank cupboard has one tall door, so the tank's front-end fittings can be reached
    const cupDoor = cup ? 1 : 0;
    if (cup) {
      b.at('galley-fronts');
      b.as({ finish: 'cabinet-fronts' });
      b.add('galley-door', 'ply', X(frontX), X(frontX + PLY_T), 0.125, railBottom - 0.125, cup.d0 + 0.0625, cup.d1 - 0.0625);
      panel(cup.d1 - cup.d0, railBottom);
    }
    b.at('galley-fronts');
    const movers: Omit<Mover, 'module'>[] = [];
    for (const r of drawerRows) {
      const w = r.bay.d1 - r.bay.d0;
      const boxW = w - 2 * SLIDE_T.bb;
      const boxH = r.h1 - r.h0 - 1.5;
      // drawn closed; the mover carries it across the van towards the aisle
      const bayNo = bays.indexOf(r.bay);
      const moverId = `galley-drawer-${bayNo}-${r.i}`;
      movers.push({
        id: moverId,
        label: `Galley drawer ${r.i + 1}${n > 1 ? `, bay ${bayNo + 1}` : ''}`,
        step: 'galley-fronts',
        travel: { x: X(frontX + boxLen) - X(frontX) },
        source: slide ? 'design' : 'estimate',
        note: slide ? `Full-extension ${fmtIn(slide.len)} slides (${slide.item}); the drawer comes out its own length.` : 'No stock slide fits this cabinet depth; the travel is the drawer box length.',
      });
      b.as({ mover: moverId });
      b.add('galley-drawer', 'drawer', X(frontX - boxLen), X(frontX), r.h0 + 0.75, r.h0 + 0.75 + boxH, r.bay.d0 + SLIDE_T.bb, r.bay.d1 - SLIDE_T.bb);
      b.as({ finish: 'cabinet-fronts', mover: moverId });
      b.add('galley-front', 'ply', X(frontX), X(frontX + PLY_T), r.h0 + 0.0625, r.h1 - 0.0625, r.bay.d0 + 0.0625, r.bay.d1 - 0.0625);
      panel(w, r.h1 - r.h0);
      ply12.push([boxLen, boxH], [boxLen, boxH], [boxW, boxH], [boxW, boxH], [boxW, boxLen]);
    }

    // ---- countertop, sink, stove ----
    b.at('galley-top');
    b.as({ finish: 'counters' });
    b.add('countertop', 'lumber', X(0), X(v.depth), topBottom, v.height, d0, d1);
    b.as({});
    const sinkX = X(v.depth / 2);
    const sinkRim = { d0: sinkD - SINK.l / 2, d1: sinkD + SINK.l / 2 };
    if (hasSink) {
      b.add('sink', 'metal', X(v.depth / 2 - SINK.w / 2), X(v.depth / 2 + SINK.w / 2), v.height - SINK.bowl, v.height + 0.125, sinkRim.d0, sinkRim.d1);
      b.add('faucet', 'metal', X(1.5), X(3.5), v.height, v.height + 10, sinkD - 1, sinkD + 1);
    }
    // the stove goes at the end away from the sink, or the rear end with no sink
    const stoveAtFront = v.sink === 'rear';
    const stoveD = stoveAtFront ? d1 - 2 - COOKTOP.l / 2 : d0 + 2 + COOKTOP.l / 2;
    const stove = { d0: stoveD - COOKTOP.l / 2, d1: stoveD + COOKTOP.l / 2 };
    if (v.stove === 'built-in') b.add('cooktop', 'metal', X(v.depth / 2 - COOKTOP.w / 2), X(v.depth / 2 + COOKTOP.w / 2), v.height - COOKTOP.below, v.height + 0.5, stove.d0, stove.d1);
    if (v.stove === 'portable') b.add('cooktop', 'metal', X(v.depth / 2 - COOKTOP.w / 2), X(v.depth / 2 + COOKTOP.w / 2), v.height, v.height + 4.5, stove.d0, stove.d1);

    // ---- fridge, tank ----
    b.at('galley-appliances');
    const fm = fridge?.model;
    // a chest fridge rides a plywood tray on locking slides and pulls out sideways into the aisle
    const fridgeSlide = v.fridge === 'chest' ? slideFor(carcD, 'lock') : undefined;
    const fridgeBase = v.fridge === 'chest' ? 2.5 : 0;
    const fridgeOut = fridgeSlide?.len ?? 0;
    const fridgeOnWell = !!fridgeBay && at.wells.some((q) => q.d1 > fridgeBay.d0 && q.d0 < fridgeBay.d1);
    if (fm && fridgeBay) {
      const fd0 = (fridgeBay.d0 + fridgeBay.d1) / 2 - fm.l / 2;
      // a chest fridge on its slide is a mover: drawn closed, it comes out sideways into the aisle
      const tray = v.fridge === 'chest' && fridgeSlide;
      if (tray) {
        movers.push({
          id: 'galley-fridge',
          label: 'Fridge tray',
          step: 'galley-appliances',
          travel: { x: X(0.5 + fridgeOut) - X(0.5) },
          source: 'design',
          note: `Locking ${fmtIn(fridgeSlide.len)} slides (${fridgeSlide.item}); the tray comes out its own length so the lid clears the counter.`,
        });
        b.as({ mover: 'galley-fridge' });
      }
      if (v.fridge === 'chest') b.add('fridge-tray', 'ply', X(0.5), X(carcD - 0.5), 0.5, fridgeBase, fridgeBay.d0 + SLIDE_T.lock, fridgeBay.d1 - SLIDE_T.lock);
      b.add('fridge-unit', 'metal', X(FRIDGE_AIR), X(FRIDGE_AIR + fm.w), fridgeBase, fridgeBase + fm.h, fd0, fd0 + fm.l);
      if (tray) b.as({});
    }
    const tankFits = tankBay.kind === 'doors' && tankBay.d1 - tankBay.d0 >= TANK.l && carcD - 0.5 >= TANK.w && railBottom - floorTop >= TANK.h;
    const tankD = (tankBay.d0 + tankBay.d1) / 2;
    if (ownTank && tankFits) b.add('fresh-tank', 'drawer', X(0.5), X(0.5 + TANK.w), floorTop, floorTop + TANK.h, tankD - TANK.l / 2, tankD + TANK.l / 2);

    // ---- fixtures: the same ids the wiring and plumbing reach, on this side ----
    const sinkH = v.height - SINK.bowl - 3;
    const pumpH = ownTank ? floorTop + TANK.h + 3 : floorTop + 4;
    const pumpD = ownTank ? tankD : sinkBay ? (sinkBay.d0 + sinkBay.d1) / 2 : (store.d0 + store.d1) / 2;
    const fixtures: Fixture[] = [
      ...(fm && fridgeBay ? [{ id: 'fridge', label: 'Fridge', system: 'dc' as const, cable: 'wire-10-2', fitting: 'socket-12v', draw: { amps: 8, source: 'estimate', note: 'A 12V compressor fridge running flat out; the catalog rows give no current.', drop: 3 } as const, step: 'layout', x: wall(6), h: 6, d: (fridgeBay.d0 + fridgeBay.d1) / 2 }] : []),
      ...(water ? [{ id: 'pump', label: 'Water pump', system: 'dc' as const, cable: 'wire-10-2', draw: { amps: 7, source: 'estimate', note: 'A 12V diaphragm pump under load; the catalog row gives no current.', drop: 3 } as const, step: 'layout', x: wall(pumpH), h: pumpH, d: pumpD }] : []),
      { id: 'usb-galley', label: 'USB, galley', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 }, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d0 + 6 },
      // a seats module owns the bench USB; without one it goes on the galley's own wall, beside the galley
      ...(ctx.has('seats') ? [] : [{ id: 'usb-bench', label: 'USB, bench', note: 'For the kids while driving.', system: 'dc' as const, cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 } as const, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: (d0 + d1) / 2 }]),
      { id: 'ac-galley', label: '120V outlet, galley', system: 'ac', cable: 'wire-12-3', fitting: 'gfci', draw: { amps: 20, fuse: 20, source: 'spec', ref: 'Valterra DG20TVP 20 A receptacle: https://pplmotorhomes.com/parts/electrical-plumbing-lp-gas/rv-electrical-systems-and-accessories/switches-receptacles/speed-box-dcor-receptacle-wcover-20a-white_55-2598', note: 'A spare outlet, judged at its socket rating.', drop: 3 }, step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d1 - 6 },
      ...(hasSink
        ? [
            { id: 'sink-cold', label: 'Sink cold line', system: 'cold' as const, step: 'layout', x: sinkX, h: sinkH, d: sinkD },
            { id: 'sink-hot', label: 'Sink hot line', note: 'Capped until there is a water heater.', system: 'hot' as const, step: 'layout', x: sinkX - s, h: sinkH, d: sinkD },
          ]
        : []),
      ...(ownTank ? [{ id: 'tank', label: 'Fresh water tank', note: 'Under the counter. Every water line starts here.', system: 'cold' as const, step: 'layout', x: X(0.5 + TANK.w / 2), h: floorTop + TANK.h / 2, d: tankD }] : []),
    ];

    // ---- fastening: through the end panels and dividers into the wall furring, brackets to the floor ----
    const rows = ctx.solids.filter((q) => q.part === 'furring' && q.layer === 'wall' && Math.sign(q.x0) === s && q.h1 < topBottom && q.h0 > 2);
    const rowHs = [...new Set(rows.map((q) => (q.h0 + q.h1) / 2))];
    const anchors: Anchor[] = [];
    for (const d of [cup ? cup.d1 + PLY_T / 2 : d0 + PLY_T / 2, ...dividers.map((dv) => dv + PLY_T / 2), z + PLY_T / 2]) {
      for (const h of rowHs) if (rows.some((q) => (q.h0 + q.h1) / 2 === h && q.d0 <= d && q.d1 >= d)) anchors.push({ type: 'galley-wall', step: 'galley-carcass', x: wall(h), h, d });
      anchors.push({ type: 'galley-floor', step: 'galley-carcass', x: X(carcD - KICK.back - 1), h: 0.5, d });
    }

    // ---- checks ----
    const checks: Check[] = [...at.checks];
    if (fm && fridge) {
      const deep = v.fridge === 'chest' ? fm.w + 2 * FRIDGE_AIR : fm.w + FRIDGE_AIR;
      const clearTop = topBottom - (fridgeBase + fm.h);
      const lidClear = v.fridge !== 'chest' || FRIDGE_AIR + fridgeOut >= v.depth - 1;
      const fits = deep <= carcD + PLY_T && clearTop >= 1 && !fridgeOnWell && lidClear;
      checks.push({
        id: 'galley-fridge',
        label: 'Fridge fits under the counter',
        value: `${fm.liters} L, ${fmtIn(clearTop)} over it`,
        status: !fits ? 'fail' : !fridge.enough ? 'warn' : 'ok',
        detail: !fits
          ? fridgeOnWell
            ? `The fridge bay sits over the wheel well box. Put the sink at the ${fridgeAtRear ? 'rear' : 'front'} end so the fridge goes to the other end, or shorten the counter.`
            : !lidClear
              ? `On ${fridgeSlide ? fmtIn(fridgeSlide.len) : 'no'} slides the fridge does not come out far enough for its lid to clear the ${fmtIn(v.depth)} counter.`
              : deep > carcD + PLY_T
            ? `The fridge needs ${fmtIn(deep)} of depth with air around it; the cabinet is ${fmtIn(carcD + PLY_T)}. Make the counter deeper or pick the chest fridge.`
            : `The fridge stands ${fmtIn(fridgeBase + fm.h)} tall under a top at ${fmtIn(topBottom)}. Raise the counter or pick a smaller fridge.`
          : !fridge.enough
            ? `The biggest ${v.fridge} fridge in the catalog holds ${fm.liters} L, less than the ${v.fridgeSize} L asked.`
            : v.fridge === 'chest'
              ? `${fmtIn(fm.l)} long, it pulls out ${fmtIn(fridgeOut)} on locking slides, far enough for the lid to open clear of the counter.`
              : `${fmtIn(fm.l)} wide behind its own door, with ${fmtIn(FRIDGE_AIR)} of air at the back.`,
      });
    }
    if (v.start === 'over') {
      const upper = cup ? railBottom - (cupShelf + PLY_T) : 0;
      checks.push({
        id: 'galley-tank-cupboard',
        label: 'Tank cupboard under the counter',
        value: cup ? `${fmtIn(cup.d1 - cup.d0)} long, tank ${fmtIn(TANK_CLEAR)} under the cleat` : at.tank.length ? 'tank too tall' : 'no tank here',
        status: cup ? 'ok' : at.tank.length ? 'fail' : 'warn',
        detail: cup
          ? `The ${at.sideName} tank, ${fmtIn(at.tankTop)} tall, stands on its own pad under a shelf carried by a wall cleat and a floor panel on its inboard side; nothing rests on it. ${fmtIn(upper)} of cupboard is left above the shelf. The door opens onto the tank's front end, where the outlet, the level sensor and the fill hose are.`
          : at.tank.length
            ? `The tank is ${fmtIn(at.tankTop)} tall and the shelf needs it under ${fmtIn(tankCap(v.height))}. Pick a shorter tank, or start the counter after it.`
            : `No water tank stands under the counter on the ${at.sideName} side, so there is nothing for a cupboard to cover. The counter starts ${fmtIn(d0)} from the rear doors.`,
      });
    }
    if (store.d1 - store.d0 < 6) {
      checks.push({ id: 'galley-room', label: 'Room for cabinets beside the fridge', value: fmtIn(Math.max(0, store.d1 - store.d0)), status: 'fail', detail: `The fridge takes ${fmtIn(fridgeLen + PLY_T)} of the ${fmtIn(v.length)} counter. Make the counter longer or the fridge smaller.` });
    }
    if (hasSink && sinkBay) {
      const w = sinkBay.d1 - sinkBay.d0;
      checks.push({
        id: 'galley-sink',
        label: 'Cabinet under the sink',
        value: fmtIn(w),
        status: w >= SINK.bowlL + 2 ? 'ok' : w >= SINK.bowlL ? 'warn' : 'fail',
        detail: `The sink bowl, ${fmtIn(SINK.bowlL)} across, drops into a bay ${fmtIn(w)} wide, with the faucet and drain lines beside it. Fewer bays make it wider.`,
      });
    }
    if (ownTank) {
      checks.push({
        id: 'galley-tank',
        label: 'Fresh tank fits under the counter',
        value: tankFits ? (tankBay.sink ? 'under the sink' : 'beside the sink') : 'does not fit',
        status: tankFits ? 'ok' : 'warn',
        detail: tankFits
          ? `${fmtIn(TANK.l)} x ${fmtIn(TANK.w)} x ${fmtIn(TANK.h)} tank, about 20 gal, in a bay ${fmtIn(tankBay.d1 - tankBay.d0)} wide.`
          : `A ${fmtIn(TANK.l)} long tank needs a door bay at least that wide; the widest is ${fmtIn(Math.max(0, ...doorBays.map((x) => x.d1 - x.d0)))}. Use fewer bays, a longer counter, or a smaller or under-van tank.`,
      });
    }
    if (v.stove !== 'none') {
      const gap = hasSink ? (stoveAtFront ? stove.d0 - sinkRim.d1 : sinkRim.d0 - stove.d1) : Math.max(stove.d0 - d0, d1 - stove.d1) - 2;
      checks.push({
        id: 'galley-stove',
        label: hasSink ? 'Counter space between sink and stove' : 'Counter space beside the stove',
        value: fmtIn(Math.max(0, gap)),
        status: gap >= 12 ? 'ok' : gap >= 4 ? 'warn' : 'fail',
        detail: gap < 0 ? 'The stove and the sink overlap. Make the counter longer or drop one.' : '12" or more gives you somewhere to put a cutting board.',
      });
      checks.push(
        v.stove === 'built-in'
          ? { id: 'galley-gas', label: 'Propane for the cooktop', value: 'locker and alarm', status: 'warn', detail: 'A built-in propane cooktop needs the bottle in a sealed locker vented through the floor, a regulator, a leak test, and a propane and CO alarm low on the wall (priced here). Have the gas line checked by an RV tech.' }
          : { id: 'galley-gas', label: 'Cooking with a portable stove', value: 'fan on', status: 'ok', detail: 'Cook with the roof fan pulling air and a window cracked, or outside. Stow it in a drawer for driving.' },
      );
    }
    if (drawerRows.length) {
      checks.push({
        id: 'galley-slides',
        label: 'Drawer slides fit the cabinet depth',
        value: slide ? `${fmtIn(slide.len)} slides` : 'too shallow',
        status: slide ? 'ok' : 'fail',
        detail: slide ? `The cabinet is ${fmtIn(carcD)} deep inside, so the drawers take ${fmtIn(slide.len)} full-extension slides.` : `The cabinet is only ${fmtIn(carcD)} deep. The shortest slide in the catalog is 14".`,
      });
      const narrow = Math.min(...drawerRows.map((r) => r.bay.d1 - r.bay.d0)) - 2 * SLIDE_T.bb;
      if (narrow < 8) checks.push({ id: 'galley-narrow', label: 'Drawer width', value: fmtIn(narrow), status: narrow >= 5 ? 'warn' : 'fail', detail: 'Drawers this narrow only hold utensils. Use fewer bays.' });
    }

    // ---- what to buy ----
    const top = [48, 72, 96].find((l) => l >= v.length) ?? 96;
    const sheets34 = sheetsFor(panels);
    const sheets12 = ply12.length ? sheetsFor(ply12) : { sheets: 0, split: false };
    const latches = drawerRows.length + doors + cupDoor;
    const bom: BomLine[] = [
      { item: 'ply-birch-3-4', qty: sheets34.sheets, step: 'galley-carcass', for: `galley carcass, shelves and fronts, ${panels.length} panels` },
      { item: 'l-brackets', qty: 1, step: 'galley-carcass', for: 'galley to the floor plywood' },
      { item: 'screws-glue', qty: 1, step: 'galley-carcass', for: 'galley carcass' },
      { item: `countertop-${top / 12}ft`, qty: 1, step: 'galley-top', for: `cut to ${fmtIn(v.length)} x ${fmtIn(v.depth)}` },
      { item: 'edge-banding', qty: 1, step: 'galley-fronts', for: 'plywood edges on the fronts and shelves' },
    ];
    if (latches) bom.push({ item: 'push-latch', qty: latches, step: 'galley-fronts', for: `${latches} drawers and doors stay shut on the road` });
    if (doors + cupDoor) bom.push({ item: 'hinge-concealed', qty: Math.ceil(((doors + cupDoor) * 2) / 10), step: 'galley-fronts', for: `${(doors + cupDoor) * 2} hinges for ${doors + cupDoor} doors` });
    if (cup) bom.push({ item: 'lumber-2x4', qty: 1, step: 'galley-carcass', for: 'rip to a 3/4\" x 1 1/2\" cleat under the tank cupboard shelf' });
    if (drawerRows.length && slide) {
      bom.push({ item: slide.item, qty: drawerRows.length, step: 'galley-fronts', for: `${drawerRows.length} galley drawers` });
      bom.push({ item: 'ply-half', qty: sheets12.sheets, step: 'galley-fronts', for: 'galley drawer boxes' });
    }
    if (hasSink) bom.push({ item: 'sink-bar', qty: 1, step: 'galley-top' }, { item: 'faucet-bar', qty: 1, step: 'galley-top' }, { item: 'sink-strainer', qty: 1, step: 'galley-top' });
    if (v.stove === 'built-in') bom.push({ item: 'cooktop-2', qty: 1, step: 'galley-top' }, { item: 'lp-co-alarm', qty: 1, step: 'galley-top' });
    if (v.stove === 'portable') bom.push({ item: 'stove-portable', qty: 1, step: 'galley-top' });
    if (fm) bom.push({ item: fm.item, qty: 1, step: 'galley-appliances', for: `${fm.liters} L` });
    if (fridgeSlide) bom.push({ item: fridgeSlide.item, qty: 1, step: 'galley-appliances', for: 'fridge tray, pulls out sideways' });
    if (ownTank) bom.push({ item: 'fresh-tank', qty: 1, step: 'galley-appliances', for: 'tank and pump under the counter' });
    if (hasSink) bom.push({ item: 'grey-tank', qty: 1, step: 'galley-appliances', for: 'hangs under the floor at the drain' });

    // ---- cut list ----
    const L = fmtIn;
    const G = 'Galley';
    const parts: PartRow[] = [
      { id: 'galley-carcass', group: G, name: 'End panels and dividers', stock: '3/4 birch ply', qty: 2 + dividers.length, size: `${L(carcD)} x ${L(topBottom)}`, step: 'galley-carcass', note: 'Notch the back edge around the wall furring if it sticks out.' },
      { id: 'galley-carcass', group: G, name: 'Bottom', stock: '3/4 birch ply', qty: 1, size: `${L(carcD)} x ${L(store.d1 - store.d0)}`, step: 'galley-carcass', note: `On a ${L(KICK.h)} kick set back ${L(KICK.back)}.` },
      { id: 'galley-carcass', group: G, name: 'Kick and top rail', stock: '3/4 birch ply', qty: 2, size: `${L(KICK.h)} and 4" x ${L(z - a)}`, step: 'galley-carcass' },
      ...(shelves ? [{ id: 'galley-shelf', group: G, name: 'Shelves behind the doors', stock: '3/4 birch ply', qty: shelves, size: `${L(carcD - 1)} x ${L(bayLen)}`, step: 'galley-carcass' }] : []),
      ...(cup
        ? [
            { id: 'galley-carcass', group: G, name: 'Tank cupboard: inboard panel', stock: '3/4 birch ply', qty: 1, size: `${L(cupShelf)} x ${L(Math.min(at.tankEnd, cup.d1) - cup.d0)}`, step: 'galley-carcass', note: 'Stands on the floor beside the tank, flush with the door fronts. Carries the shelf.' },
            { id: 'galley-carcass', group: G, name: 'Tank cupboard: rear end above the shelf', stock: '3/4 birch ply', qty: 1, size: `${L(carcD)} x ${L(topBottom - cupShelf - PLY_T)}`, step: 'galley-carcass', note: 'The tank runs on under the bed, so this panel starts at the shelf.' },
            { id: 'galley-cleat', group: G, name: 'Tank cupboard: wall cleat', stock: '2x4 ripped to 3/4\" x 1 1/2\"', qty: 1, size: L(cup.d1 - cup.d0), step: 'galley-carcass', note: `Screwed to the wall furring with its bottom ${L(TANK_CLEAR)} above the tank top. The shelf lies on it.` },
            { id: 'galley-shelf', group: G, name: 'Tank cupboard: shelf', stock: '3/4 birch ply', qty: 1, size: `${L(carcD)} x ${L(cup.d1 - cup.d0)}`, step: 'galley-carcass', note: 'Lies on the cleat and the inboard panel, screwed down into both. It does not touch the tank.' },
            { id: 'galley-door', group: G, name: 'Tank cupboard: door', stock: '3/4 birch ply', qty: 1, size: `about ${L(cup.d1 - cup.d0 - 0.125)} x ${L(railBottom - 0.25)}`, step: 'galley-fronts', note: 'Two concealed hinges and a push latch. Opens onto the tank fittings.' },
          ]
        : []),
      ...(doors ? [{ id: 'galley-door', group: G, name: 'Doors', stock: '3/4 birch ply', qty: doors, size: `about ${L(bayLen / (bayLen > 20 ? 2 : 1) - 0.125)} x ${L(railBottom - floorTop - 0.25)}`, step: 'galley-fronts', note: 'Two concealed hinges and a push latch each.' }] : []),
      ...(drawerRows.length
        ? [
            { id: 'galley-front', group: G, name: 'Drawer fronts', stock: '3/4 birch ply', qty: drawerRows.length, size: `${L(bayLen - 0.125)} x ${L((railBottom - floorTop) / per - 0.125)}`, step: 'galley-fronts' },
            { id: 'galley-drawer', group: G, name: 'Drawer boxes', stock: '1/2 ply', qty: drawerRows.length, size: `${L(bayLen - 2 * SLIDE_T.bb)} wide x ${L(boxLen)} deep x ${L((railBottom - floorTop) / per - 1.5)} tall`, step: 'galley-fronts', note: slide ? `${L(slide.len)} full-extension slides.` : 'No slide fits.' },
          ]
        : []),
      { id: 'countertop', group: G, name: 'Countertop', stock: `${top / 12} ft butcher block`, qty: 1, size: `${L(v.length)} x ${L(v.depth)}`, step: 'galley-top', note: hasSink ? `Sink cutout centered ${L(sinkD - d0)} from the rear end, ${L(v.depth / 2)} from the wall.` : undefined },
    ];

    // ---- steps ----
    const sideName = at.sideName;
    const doorShow = doors + cupDoor ? ['galley-door'] : [];
    const frontShow = [...doorShow, ...(drawerRows.length ? ['galley-drawer', 'galley-front'] : [])];
    const fronts: How[] = [];
    if (drawerRows.length) {
      fronts.push({ text: `${numWord(drawerRows.length, true)} drawer boxes in 1/2" plywood, ${L(bayLen - 2 * SLIDE_T.bb)} wide and ${L(boxLen)} deep, pocket screwed and glued.`, show: ['galley-drawer'] });
      fronts.push({ text: `Mount them on ${slide ? L(slide.len) : ''} full-extension slides, then screw the 3/4" fronts on with a 1/16" gap all round.`, show: ['galley-drawer', 'galley-front'] });
    }
    if (doors + cupDoor) fronts.push({ text: `${numWord(doors + cupDoor, true)} doors on concealed hinges, two each.${hasSink ? ' The sink cabinet always gets doors.' : ''}${cup ? ' The tank cupboard door is tall and opens onto the tank fittings.' : ''}`, show: ['galley-door'] });
    if (frontShow.length) fronts.push({ text: 'A push-button latch on every drawer and door, so nothing opens on a hard turn.', show: frontShow });
    const steps: Step[] = [
      {
        id: 'galley-carcass', phase: 'furniture', order: 45, view: 'aisle', hours: 8, needs: ['wall-panels', 'floor-vinyl'],
        tools: ['track-saw', 'drill', 'impact-driver', 'clamps', 'level'],
        title: 'Galley carcass',
        why: 'Built on the finished floor and screwed to the furring behind the wall panels, like the bed.',
        how: [
          { text: `Cut ${numWord(2 + dividers.length)} 3/4" birch panels ${L(carcD)} deep and ${L(topBottom)} tall: two ends and ${numWord(dividers.length)} divider${dividers.length === 1 ? '' : 's'}.`, show: ['galley-carcass'] },
          { text: `Stand them against the ${sideName} wall from ${L(d0)} to ${L(d1)} forward of the rear doors. ${fm ? `Leave the ${fridgeAtRear ? 'rear' : 'front'} bay ${L(fridgeLen)} wide for the fridge, with no bottom.` : ''}`, show: ['galley-carcass'] },
          ...(cup ? [{ text: `Tank cupboard at the rear end, over the ${sideName} tank, which is already in. Screw the 3/4\" x 1 1/2\" cleat to the wall furring with its bottom ${L(TANK_CLEAR)} above the tank top, stand the inboard panel on the floor beside the tank, and lay the shelf on both. Nothing rests on the tank. The panel in front of the cupboard goes full height.`, show: ['galley-carcass', 'galley-cleat', 'galley-shelf'] }] : []),
          { text: `Bottom on a ${L(KICK.h)} kick under the cabinet bays, a 4" rail across the front under the top.${shelves ? ' A shelf halfway up each door bay that does not hold the tank.' : ''}`, show: shelves ? ['galley-carcass', 'galley-shelf'] : ['galley-carcass'] },
          { text: 'Screw each panel through the wall panel into the furring rows behind it, and bracket the ends and the kick to the floor plywood. Nothing into the steel.', show: ['@anchors:galley-wall', '@anchors:galley-floor'] },
        ],
        check: 'Level along the front and both ways on top. Shim under the kick, not under the ends.',
      },
      {
        id: 'galley-fronts', phase: 'furniture', order: 46, view: 'aisle', hours: 3 + drawerRows.length * 1.5 + doors * 0.5, needs: ['galley-carcass'],
        tools: ['drill', 'hinge-jig'],
        title: drawerRows.length && doors ? 'Galley drawers and doors' : drawerRows.length ? 'Galley drawers' : 'Galley doors',
        how: fronts.length ? fronts : [{ text: 'Open shelves, nothing to hang.', show: ['galley-carcass'] }],
      },
      {
        id: 'galley-top', phase: 'furniture', order: 47, view: 'aisle', hours: 5, needs: ['galley-carcass'],
        tools: ['track-saw', 'jigsaw', 'sander', 'drill', 'caulk-gun'],
        title: 'Countertop, sink and stove',
        how: [
          { text: `Cut the ${top / 12} ft butcher block to ${L(v.length)} x ${L(v.depth)}. Screw it on from below through the top rail, with slotted holes so the wood can move.`, show: ['countertop'] },
          ...(hasSink ? [{ text: `Cut the sink hole from the template, centered ${L(sinkD - d0)} from the rear end. Seal the cut edge twice, then set the sink and faucet in sealant.`, show: ['sink', 'faucet', 'countertop'] }] : []),
          ...(v.stove === 'built-in' ? [{ text: 'Cut the cooktop hole from its template. The gas line, the propane locker and the leak test are a job for an RV tech. Fit the propane and CO alarm low on the wall, propane sinks.', show: ['cooktop'] }] : []),
          ...(v.stove === 'portable' ? [{ text: 'The camp stove cooks on the counter at the end away from the sink, under the roof fan, and stows in a drawer for driving.', show: ['cooktop'] }] : []),
        ],
      },
      {
        id: 'galley-appliances', phase: 'finish', order: 30, view: 'aisle', hours: 4, needs: ['galley-top', 'galley-fronts'],
        tools: ['pex-cutter', 'ptfe-tape', 'drill'],
        title: ownTank ? 'Water, tank and fridge' : water ? 'Water and fridge' : 'Fridge',
        how: [
          ...(water
            ? [
                ownTank
                  ? tankFits
                    ? { text: `Set the fresh tank in the cabinet ${tankBay.sink ? 'under the sink' : 'beside the sink'} and strap it to the floor. Fit the pump on the wall above it.`, show: ['fresh-tank', 'tank', 'pump'] }
                    : { text: `The ${fmtIn(TANK.l)} long tank does not fit under this counter (see the checks). Strap it where it fits, under the bed or over a wheel well, and fit the pump low in the sink cabinet.`, show: ['tank', 'pump'] }
                  : { text: 'Fit the pump on the wall low in the sink cabinet and connect it to the line from the fresh tank.', show: ['pump', 'tank'] },
                ...(hasSink ? [{ text: 'Connect the capped water stubs to the faucet and the drain to the through-floor fitting. Hang the grey tank under it.', show: ['sink-cold', 'sink-hot', 'sink', 'drain'] }] : []),
                { text: 'Fill the tank, run the pump, and check every joint for drips with paper towel.', show: ownTank && tankFits ? ['fresh-tank', 'pump'] : ['tank', 'pump'] },
              ]
            : []),
          ...(fm
            ? [v.fridge === 'chest'
                ? { text: `Screw a pair of ${fridgeSlide ? fmtIn(fridgeSlide.len) : ''} locking slides to the bay sides, a 3/4" plywood tray on them, and strap the ${fm.liters} L fridge to the tray. It pulls out sideways into the aisle to open. Plug it into the 12V socket on the wall.`, show: ['fridge-tray', 'fridge-unit', 'fridge'] }
                : { text: `Slide the ${fm.liters} L fridge into its bay with ${L(FRIDGE_AIR)} of air behind it, screw its flange to the carcass, and plug it into the 12V socket.`, show: ['fridge-unit', 'fridge'] }]
            : []),
        ],
        check: water ? 'No drips after an hour with the pump on.' : undefined,
      },
    ];

    return {
      solids: b.out,
      movers,
      fixtures,
      anchors,
      loads: [
        ...(fridge ? [{ id: 'fridge', label: 'Fridge', watts: 45, hoursPerDay: 10 }] : []),
        ...(v.sink !== 'none' ? [{ id: 'pump', label: 'Water pump', watts: 50, hoursPerDay: 0.25 }] : []),
        { id: 'usb-galley', label: 'USB charging', watts: 10, hoursPerDay: 2 },
      ],
      anchorTypes: [
        { type: 'galley-wall', label: 'Galley to wall furring', note: 'Screws through the end panels and dividers into the furring rows.', color: '--a-top' },
        { type: 'galley-floor', label: 'Galley to floor', note: 'Angle brackets into the floor plywood.', color: '--a-carcass' },
      ],
      checks,
      bom,
      parts,
      extend: [{ step: 'layout', how: [{ text: `Tape the galley on the ${sideName} side: ${L(v.length)} long, ${L(v.depth)} deep, ending ${L(v.gapToSeat)} behind the bench.${hasSink ? ' Mark the sink center: the drain hole goes under it.' : ''}`, show: ['mark-galley'], view: 'top' }] }],
      steps,
      info: {
        'mark-galley': { name: 'Galley outline', note: 'Tape on the floor.' },
        'galley-carcass': { name: 'Galley carcass', note: '3/4" birch plywood, screwed to the wall furring and bracketed to the floor.', items: ['ply-birch-3-4', 'l-brackets'] },
        'galley-shelf': { name: 'Galley shelf', items: ['ply-birch-3-4'] },
        'galley-cleat': { name: 'Tank cupboard cleat', note: 'Ripped 2x4 on the wall furring, 1/2\" over the tank top, carrying the shelf.', items: ['lumber-2x4'] },
        'galley-door': { name: 'Galley door', items: ['ply-birch-3-4', 'hinge-concealed', 'push-latch'] },
        'galley-drawer': { name: 'Galley drawer box', note: slide ? `${fmtIn(slide.len)} full-extension slides.` : undefined, items: ['ply-half', ...(slide ? [slide.item] : []), 'push-latch'] },
        'galley-front': { name: 'Drawer front', items: ['ply-birch-3-4', 'edge-banding'] },
        countertop: { name: 'Countertop', note: 'Butcher block, sealed on every face.', items: [`countertop-${top / 12}ft`, 'finish'] },
        sink: { name: 'Sink', items: ['sink-bar', 'sink-strainer'] },
        faucet: { name: 'Faucet', items: ['faucet-bar'] },
        cooktop: v.stove === 'built-in' ? { name: 'Two-burner cooktop', note: 'Propane, built into the counter.', items: ['cooktop-2', 'lp-co-alarm'] } : { name: 'Camp stove', note: 'Portable, used on the counter, stowed in a drawer.', items: ['stove-portable'] },
        'fridge-unit': { name: fm ? `${fm.liters} L 12V ${v.fridge} fridge` : 'Fridge', items: fm ? [fm.item] : [] },
        'fridge-tray': { name: 'Fridge tray', note: '3/4" plywood on locking slides. Pulls out sideways so the lid opens.', items: ['ply-birch-3-4', ...(fridgeSlide ? [fridgeSlide.item] : [])] },
        'fresh-tank': { name: 'Fresh water tank', note: `About 20 gal, ${fmtIn(TANK.l)} x ${fmtIn(TANK.w)} x ${fmtIn(TANK.h)}. The pump comes with it.`, items: ['fresh-tank'] },
      },
    };
  },
});

/** Parts of the galley an overhead cabinet must clear: the counter top and anything on it. */
export const GALLEY_PARTS = new Set(['galley', 'countertop', 'faucet', 'cooktop']);
