import { boxes } from '../engine/geom';
import { CITES, defineModule, type Check, type Contribution, type Ctx, type Fixture } from '../engine/types';
import { fmtIn } from '../model/format';
import { exhaustCheck, fallback, findSpot, KEEP_NOTE, places, type Box3, type Region } from './heat';

/** Where the water heater may go, and the place hot water should reach first. */
const WHERE = {
  kind: 'choice' as const,
  value: 'auto',
  label: 'Water heater goes',
  choices: [
    { id: 'auto', label: 'First place it fits' },
    { id: 'sink', label: 'Under the galley sink' },
    { id: 'bay', label: 'In another galley cabinet' },
    { id: 'cupboard', label: 'In the cupboard over the tank' },
    { id: 'galley', label: 'Inside the galley base' },
    { id: 'bed', label: 'Under the bed' },
  ],
  note: 'First place it fits tries under the sink, then the galley\'s other cabinets, then the cupboard over the tank, then under the bed. Under the sink keeps the hot line short. Under the bed has more room.',
};

/** The propane heater's choices: a wall cutout only goes in the galley base or under the bed. */
const WHERE_WALL = {
  ...WHERE,
  choices: WHERE.choices.filter((c) => ['auto', 'galley', 'bed'].includes(c.id)),
  note: 'Inside the galley keeps the hot line short. Under the bed has more room.',
};

/** What a water heater in the galley waits for: the built galley's fronts and fixtures are in first. */
const galleyNeeds = (r?: Region) => (r?.id === 'galley' ? ['galley'] : r && ['sink', 'bay', 'cupboard'].includes(r.id) ? ['galley-appliances'] : []);

/** Nothing to add when the heat module already heats water: one water heater per van. */
function taken(ctx: Ctx): Contribution | undefined {
  if (!ctx.fixtures.some((f) => f.id === 'water-heater')) return undefined;
  return {
    checks: [{ id: 'wh-fit', label: 'Water heater', value: 'two water heaters', status: 'fail', detail: 'The diesel combi in Heat already heats water. Leave Hot water empty.' }],
  };
}

/** The spot, and the hot outlet, cold inlet and power tail that every water heater leaves. */
function placeHeater(ctx: Ctx, where: string, size: { w: number; l: number; h: number }, opts: { wall?: boolean; ok?: (b: Box3) => boolean } = {}) {
  // a wall cutout is not drawn into a cabinet bay or the tank cupboard: it goes where it always has
  const all = places(ctx).filter((r) => !opts.wall || r.id === 'galley' || r.id === 'bed');
  const regions = all.filter((r) => where === 'auto' || r.id === where);
  const sink = ctx.fixtures.find((f) => f.id === 'sink-hot') ?? ctx.fixtures.find((f) => f.id === 'tank');
  // a water heater stands on its base: findSpot may turn it on the floor, never on its side
  const spot = findSpot(ctx, size, regions, { ...opts, upright: true, near: sink ? [sink.x, sink.d] : undefined });
  const box = spot.box ?? fallback(ctx, size, regions);
  const cx = (box.x0 + box.x1) / 2;
  const cd = (box.d0 + box.d1) / 2;
  const side = Math.sign(cx) || -1;
  const top = box.h1 - 1;
  const water: Fixture[] = [
    { id: 'water-heater', label: 'Water heater, hot out', note: 'Every hot line starts here.', system: 'hot', step: 'layout', x: cx + 1.5, h: top, d: cd },
    { id: 'water-heater-cold', label: 'Water heater, cold in', system: 'cold', step: 'layout', x: cx - 1.5, h: top, d: cd },
  ];
  return { where, wall: !!opts.wall, all, regions, region: spot.region, box, cx, cd, side, top, water, hasBed: ctx.has('bed') };
}

type Placed = ReturnType<typeof placeHeater>;

/** Why nothing fits, place by place, and what the build lacks. */
function noRoom(at: Placed): string {
  const bits: string[] = at.regions.map((r: Region) => (r.clear !== undefined ? `${r.name} has ${fmtIn(r.clear)} clear above its shelf, and it is built that way` : `nothing is free ${r.name}`));
  const asked = WHERE.choices.find((c) => c.id === at.where)?.label.toLowerCase() ?? at.where;
  if (at.where !== 'auto' && !at.regions.length) bits.push(`this build has no place for "${asked}"`);
  if (!at.wall && (at.where === 'auto' || at.where === 'sink') && !at.all.some((r: Region) => r.id === 'sink')) bits.push('the galley has no sink with cabinet doors under it');
  if ((at.where === 'auto' || at.where === 'bed') && !at.hasBed) bits.push('there is no bed module to go under');
  return bits.join('; ');
}

function fitCheck(at: Placed, dims: string, extra = '', weight = ''): Check {
  return {
    id: 'wh-fit',
    label: 'Room for the water heater',
    value: at.region ? at.region.name : 'no room',
    status: at.region ? 'ok' : 'fail',
    detail: at.region
      ? `${dims}, ${at.region.name}, ${fmtIn(at.box.d0)} to ${fmtIn(at.box.d1)} from the rear doors${at.box.h0 > 0.5 ? `, on a shelf ${fmtIn(at.box.h0)} up` : ''}.${weight ? ` ${weight}` : ''}`
      : `Needs ${dims}${extra}. No room: ${noRoom(at)}. Make room: a longer galley, a smaller fridge, or an open garage under the bed. ${KEEP_NOTE}`,
  };
}

/** Bosch Tronic 3000 T ES2.5: 13 3/4" wide, 10 3/4" deep, 13 3/4" tall, plus 3" for the pipes on top. */
const BOSCH = { w: 13.75, l: 10.75, h: 16.75 };

/** 2.7 gal actual capacity and 15.5 lb empty (Bosch manual), 8.34 lb a gallon: an estimate of what the shelf carries. */
const FULL_LB = Math.round(2.7 * 8.34 + 15.5);
const FULL_WEIGHT = `Full, about ${FULL_LB} lb (estimate: 2.7 gal x 8.34 + 15.5).`;

/** The expansion tank bought by default: a catalog row Id (Home Depot, 2 gal; the manual wants 0.5 gal or more). */
const EXPANSION_TANK = 'wh-expansion-g5w';

/**
 * A 2.5 gal electric tank. Cheap, simple, no flame and no holes in the body, but it only heats
 * on shore power or through a big inverter.
 */
export const WATER_HEATER_120V = defineModule({
  id: 'water-heater-120v',
  slot: 'hotwater',
  name: '120V mini tank, 2.5 gal',
  blurb: 'Bosch Tronic 3000 T, about $150. Plugs into a 120V outlet: hot water on shore power, or off the battery through a 2,000 W inverter at about 37 Ah a tankful. Nothing burns, nothing to vent.',
  requires: ['electrical', 'plumbing'],
  params: {
    where: WHERE,
    tanks: { value: 1, min: 0.5, max: 3, step: 0.5, source: 'design' as const, label: 'Tanks heated a day' },
  },
  build: (ctx, v) => {
    const done = taken(ctx);
    if (done) return done;
    const { g } = ctx;
    const at = placeHeater(ctx, v.where, BOSCH);
    const { box, cd, side, top } = at;
    const steel = -g.floor.top;
    const rx = side < 0 ? box.x0 + 1 : box.x1 - 1;
    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-water-heater', 'mark', box.x0, box.x1, steel, steel + 0.06, box.d0, box.d1);
    b.at('hot-water');
    b.as({});
    b.add('water-heater-body', 'drawer', box.x0, box.x1, box.h0, box.h1 - 3, box.d0, box.d1);
    b.add('wh-relief', 'metal', rx - 0.35, rx + 0.35, steel - 3, box.h1 - 5, box.d1 + 0.5, box.d1 + 1.2);
    const powerH = Math.min(top + 4, (at.region?.top ?? top + 4) - 1);
    const fixtures: Fixture[] = [
      ...at.water,
      {
        id: 'water-heater-power', label: '120V outlet, water heater', note: 'Its own 15 A circuit. Live on shore power, or with the inverter on.', system: 'ac', cable: 'wire-12-3', fitting: 'gfci',
        draw: { amps: 12, source: 'spec', ref: 'Bosch Tronic 3000 T ES2.5, 120V 1440 W 12 A (catalog row bosch-es25): https://www.walmart.com/ip/5701546716', note: 'The default water heater; no breaker size is named in the row, so no fuse is set here.', drop: 3 },
        step: 'layout',
        x: side * (g.halfAt(powerH) - 0.25), h: powerH, d: cd,
      },
    ];
    const dims = `${fmtIn(BOSCH.w)} x ${fmtIn(BOSCH.l)}, ${fmtIn(BOSCH.h)} tall with its pipes`;
    const where = at.region?.name ?? 'where you make room';
    return {
      solids: b.out,
      fixtures,
      holes: [{ id: 'wh-relief', label: 'Water heater relief line', step: 'wh-relief-hole', x: rx, d: box.d1 + 0.85 }],
      checks: [
        fitCheck(at, dims, '', FULL_WEIGHT),
        { id: 'wh-freeze', label: 'Freezing', value: 'drain it', status: 'warn', detail: 'Drain it below freezing, through the bypass and its drain: the tank holds water that splits it, and Bosch\'s warranty does not cover frost damage.' },
      ],
      // 1,440 W for about 20 minutes a tank (Bosch Tronic 3000 T manual); 0.9 is the inverter's efficiency, so the battery gives 1,600 W
      loads: [{ id: 'wh-heat', label: 'Water heater', watts: 1440 / 0.9, hoursPerDay: v.tanks * 0.3, acW: 1440, step: 'hot-water' }],
      bom: [
        { item: 'bosch-es25', qty: 1, step: 'hot-water', later: true },
        { item: 'wh-bypass', qty: 1, step: 'hot-water', later: true },
        { item: 'wh-relief-line', qty: 1, step: 'hot-water', later: true },
        // on the cold side: a van pump with a check valve makes a closed system, which the manual wants 0.5 gal or more on
        { item: EXPANSION_TANK, qty: 1, step: 'hot-water', later: true },
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the water heater ${where}, ${dims}, ${fmtIn(box.d0)} to ${fmtIn(box.d1)} from the rear doors. Mark its relief line hole beside it.`, show: ['mark-water-heater'], view: 'top' }] }],
      steps: [
        {
          id: 'wh-relief-hole', phase: 'floor', order: 13, view: 'under', hours: 1, needs: ['layout'],
          title: 'Hole for the water heater relief line',
          why: 'A water heater has a relief valve that must be able to dump scalding water outside. Its line leaves through the floor.',
          how: [
            { text: 'Check underneath first, as for the post holes: nothing within 1" of the spot.', show: ['mark-water-heater'] },
            { text: 'Drill a 3/4" hole at the back corner of the water heater spot. Prime the edge. Mark it on the wall: the new floor goes over it and you drill up through it later.', show: ['mark-water-heater'] },
          ],
          tools: ['drill', 'step-drill', 'deburr', 'jack-stands', 'headlamp'],
        },
        {
          id: 'hot-water', phase: 'finish', order: 52, view: 'aisle', hours: 4, needs: ['wall-panels', 'plumbing', 'wires', 'wh-relief-hole', ...galleyNeeds(at.region)],
          tools: ['pex-cutter', 'ptfe-tape', 'drill'],
          title: 'Install the water heater',
          how: [
            { text: `Stand it upright ${where}, never on its side, and strap it to the cabinet frame with two metal straps, not to the floor plywood: it is about ${FULL_LB} lb full, and that keeps going in a hard stop.`, show: ['water-heater-body'] },
            { text: 'Cold stub to its inlet, hot outlet to the hot line. A shutoff on each and a crossover valve between them, so it can be bypassed and drained for winter.', show: ['water-heater-cold', 'water-heater'] },
            { text: 'Expansion tank on the cold side, between the pump and the heater: a pump with a check valve makes a closed system, and the heater\'s expanding water has nowhere to go. The Bosch manual wants 0.5 gal or more.', show: ['water-heater-cold'] },
            { text: 'Relief valve: a line from it down through the floor hole, ending within 6\" above, or anywhere below, the structural floor, pointing down under the van. Never cap it or plug it.', show: ['wh-relief'] },
            { text: 'Fill it before you ever plug it in: a dry element burns out in seconds. Open a hot tap until water runs without air.', show: ['water-heater', 'water-heater-body'] },
            { text: 'Plug it straight into its own outlet: no power strip, no surge protector, nothing else on that circuit.', show: ['water-heater-power'] },
          ],
          check: 'No drips at any fitting after a night under pressure. Hot at the sink about 20 minutes after plugging in.',
        },
      ],
      info: {
        'mark-water-heater': { name: 'Water heater outline', note: 'Tape on the floor.' },
        'water-heater-body': { name: 'Water heater, 2.5 gal', note: '120V, 1,440 W.', items: ['bosch-es25'] },
        'wh-relief': { name: 'Relief valve line', note: 'Down through the floor. Never capped.', items: ['wh-relief-line'] },
      },
    };
  },
});

/** Camplux RS264: a 12 13/16" x 12 3/4" wall cutout and 19 3/4" of depth behind it, plus framing. */
const CAMPLUX = { cut: 12.8125, tall: 12.75, depth: 19.75, frame: 0.75 };

/**
 * An RV tankless propane heater set into the wall: endless hot showers off grid. The burner
 * breathes and exhausts through its outside door, but the van now carries propane.
 */
export const WATER_HEATER_PROPANE = defineModule({
  id: 'water-heater-propane',
  slot: 'hotwater',
  name: 'Propane on demand, through the wall',
  blurb: 'Camplux RS264, about $530. Hot water without limit off grid, from a 10 lb propane cylinder. Needs a 13" square hole in the wall, a sealed propane locker vented through the floor, and a propane and CO alarm.',
  requires: ['electrical', 'plumbing'],
  params: { where: WHERE_WALL },
  build: (ctx, v) => {
    const done = taken(ctx);
    if (done) return done;
    const { g, p } = ctx;
    const { pillars, pillarW, slider } = g.shell;
    const half = p.widthLow / 2;
    const inside = CAMPLUX.depth - g.shell.wallBuild - g.shell.cavity;
    const size = { w: inside, l: CAMPLUX.cut + 2 * CAMPLUX.frame, h: CAMPLUX.tall + 2 * CAMPLUX.frame };
    // the cutout sits between two pillars, and never across the sliding door
    const ok = (b: Box3) => {
      const c0 = b.d0 + CAMPLUX.frame;
      const c1 = b.d1 - CAMPLUX.frame;
      if (pillars.some((d) => c1 > d - pillarW / 2 && c0 < d + pillarW / 2)) return false;
      return !(b.x1 > 0 && b.d1 > slider.d0 - 12 && b.d0 < slider.d1 + 12);
    };
    const at = placeHeater(ctx, v.where, size, { wall: true, ok });
    const { box, cd, side } = at;
    const steel = -g.floor.top;
    const skinX = side * g.shell.skinAt(box.h0 + size.h / 2);
    const dh = box.h0 + size.h / 2;
    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-water-heater', 'mark', box.x0, box.x1, steel, steel + 0.06, box.d0, box.d1);
    b.at('wh-wall-hole');
    b.as({});
    // the door is 15 1/4" square, bigger than the cutout; it stops above the floor line
    const door0 = Math.max(0.25, dh - 7.6);
    b.add('wh-door', 'metal', skinX, skinX + side * 0.5, door0, door0 + 15.2, cd - 7.6, cd + 7.6);
    b.at('hot-water');
    b.add('water-heater-body', 'metal', box.x0, box.x1, box.h0, box.h1, box.d0, box.d1);

    // a propane and CO alarm, low on the wall where the family sleeps, above the wheel well: propane sinks
    const lpD = ctx.has('bed') ? g.zone.d1 + 4 : 40;
    const lpH = 18;
    const fixtures: Fixture[] = [
      ...at.water,
      { id: 'water-heater-power', label: 'Water heater 12V', note: 'Under 3 A, for the fan and igniter. Fuse 5 A at the bay.', system: 'dc', cable: 'wire-14-2', draw: { amps: 3, source: 'spec', ref: 'Camplux RS264B, 12V under 3 A (catalog row camplux-rs264): https://www.homedepot.com/p/CAMPLUX-Pro-10-65-000-BTU-Max-3-9-GPM-RV-Propane-Tankless-Water-Heater-with-Door-and-2-Years-Warranty-Black-RS264B/323312676', note: 'The row gives an upper bound ("under 3 A") and no maker fuse, so no fuse is set here.', drop: 3 }, step: 'layout', x: side * (g.halfAt(box.h1 + 2) - 0.25), h: box.h1 + 2, d: box.d1 + 2 },
      { id: 'lp-alarm', label: 'Propane and CO alarm', note: 'About 18" up: propane sinks.', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.1, source: 'estimate', note: 'A propane and CO alarm draws a fraction of an amp; no model is named in the catalog.', drop: 3 }, step: 'layout', x: -(g.halfAt(lpH) - 0.25), h: lpH, d: lpD },
    ];
    const dims = `a ${fmtIn(CAMPLUX.cut)} x ${fmtIn(CAMPLUX.tall)} cutout in the wall with ${fmtIn(inside)} of depth inside`;
    const where = at.region?.name ?? 'where you make room';
    const sideName = side < 0 ? 'driver' : 'passenger';
    const checks: Check[] = [
      fitCheck(at, dims, ', between two pillars, on a side wall,'),
      exhaustCheck(ctx, 'wh-exhaust', 'Water heater', side * half, cd),
      {
        id: 'propane-locker', group: 'safety', sources: [CITES['N-LPC']], label: 'Propane cylinder', value: 'not drawn yet', status: 'warn',
        detail: 'The 10 lb cylinder needs a sealed locker that vents through the floor, opened from outside or with its lid gasketed, or an underslung tank. Plan it with the galley, before the floor goes down.',
      },
      { id: 'lp-co-alarm', group: 'safety', sources: [CITES['N-LP'], CITES['M-LP']], label: 'Propane and CO alarm', value: 'in the shopping list', status: 'ok', detail: 'Hardwired 12V, low on the wall by the bed. It only works with the house battery on.' },
      { id: 'wh-freeze', label: 'Freezing', value: 'drain it', status: 'warn', detail: 'A tankless heater holds water in its coil and splits if it freezes. Drain it whenever the van sits below freezing.' },
    ];
    return {
      solids: b.out,
      fixtures,
      checks,
      bom: [
        { item: 'camplux-rs264', qty: 1, step: 'wh-wall-hole', for: 'bought first: the cutout follows it' },
        { item: 'butyl-tape', qty: 1, step: 'wh-wall-hole' },
        { item: 'sealant', qty: 1, step: 'wh-wall-hole' },
        { item: 'lp-co-alarm', qty: 1, step: 'hot-water', for: 'low on the wall by the bed' },
        { item: 'propane-cylinder', qty: 1, step: 'hot-water', later: true },
        { item: 'propane-regulator', qty: 1, step: 'hot-water', later: true },
        { item: 'propane-line', qty: 1, step: 'hot-water', later: true },
        { item: 'wh-bypass', qty: 1, step: 'hot-water', later: true },
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the water heater cutout on the ${sideName} wall, ${fmtIn(box.d0)} to ${fmtIn(box.d1)} from the rear doors, between two pillars. Mark the propane alarm low by the bed.`, show: ['mark-water-heater', 'lp-alarm'], view: 'top' }] }],
      steps: [
        {
          id: 'wh-wall-hole', phase: 'prep', order: 38, view: 'side', hours: 4, needs: ['layout'],
          title: 'Cut the water heater hole in the wall',
          why: 'The heater burns outside air and exhausts through its own door, so the flame never shares the van air. The hole goes in with the other body holes.',
          how: [
            { text: `Cut a ${fmtIn(CAMPLUX.cut)} x ${fmtIn(CAMPLUX.tall)} opening in the ${sideName} skin ${fmtIn(box.d0 + CAMPLUX.frame)} to ${fmtIn(box.d1 - CAMPLUX.frame)} from the rear doors, between two pillars. Look outside first: no fuel filler, no window, not the sliding door.`, show: ['wh-door'] },
            { text: 'Prime the bare edge. Frame the opening from inside with wood glued to the skin, so the heater screws to something solid.', show: ['wh-door'] },
            { text: 'Slide the heater in from outside on butyl, screw the flange, seal the screws.', show: ['wh-door'] },
          ],
          check: 'Hose test from outside before the insulation goes in.',
          tools: ['drill', 'step-drill', 'jigsaw', 'metal-blades', 'deburr', 'caulk-gun'],
        },
        {
          id: 'hot-water', phase: 'finish', order: 52, view: 'aisle', hours: 5, needs: ['wh-wall-hole', 'wall-panels', 'plumbing', 'wires'],
          tools: ['pex-cutter', 'ptfe-tape', 'wire-stripper', 'crimper'],
          title: 'Connect the water heater and the propane',
          how: [
            { text: `Box the back of the heater in ${where}. Cold stub to its inlet, hot outlet to the hot line, a shutoff on each and a crossover to bypass it.`, show: ['water-heater-body', 'water-heater-cold', 'water-heater'] },
            { text: 'Propane: cylinder in its sealed, floor-vented locker, the two-stage regulator, then the hose to the heater. Brush soapy water on every joint: no bubbles.', show: ['water-heater-body'] },
            { text: 'Connect the 12V tail, fused at the bay. It needs the pump running at full flow to light.', show: ['water-heater-power', 'run-water-heater-power'] },
            { text: 'Fit the propane and CO alarm low on the wall by the bed, wired to its tail, and press test.', show: ['lp-alarm'] },
          ],
          check: 'No propane smell, no bubbles at any joint, and the alarm sounds on test.',
        },
      ],
      info: {
        'mark-water-heater': { name: 'Water heater spot', note: 'Tape on the floor.' },
        'water-heater-body': { name: 'Propane water heater', note: 'Tankless, 65,000 BTU. Its door is outside.', items: ['camplux-rs264'] },
        'wh-door': { name: 'Water heater door', note: 'Outside the wall. Air in, exhaust out.', items: ['camplux-rs264'] },
      },
    };
  },
});
