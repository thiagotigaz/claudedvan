import { boxes } from '../engine/geom';
import { defineModule, type BomLine, type Check, type Ctx, type Fixture, type How, type Solid, type Step } from '../engine/types';
import { fmtIn } from '../model/format';
import { sideName } from './route';

/** Where the bathroom goes: which wall, and where along the van. Shared by both bathroom modules. */
const SIDE = {
  kind: 'choice' as const,
  value: 'passenger',
  label: 'Side',
  choices: [
    { id: 'passenger', label: 'Passenger side' },
    { id: 'driver', label: 'Driver side' },
  ],
  note: 'The sliding door is on the passenger side, and nothing can stand in its opening.',
};
const POSITION = {
  kind: 'choice' as const,
  value: 'bed',
  label: 'Where along the van',
  choices: [
    { id: 'bed', label: 'Right ahead of the bed' },
    { id: 'front', label: 'At the front, behind the bench' },
  ],
  note: 'At the front it sits against the back of the 2nd-row bench. On the passenger side it stops 1/2\" short of the sliding door opening instead, right behind the door.',
};

/** Kinds of box that take floor space: furniture and reserved footprints, not the shell or the floor. */
const FLOOR_KINDS = new Set<Solid['kind']>(['future', 'ply', 'lumber', 'drawer', 'metal', 'mattress']);

/**
 * Where the bathroom sits: against one wall, right ahead of the bed or at the front by the bench.
 * It must stay out of the sliding door opening, leave an aisle beside whatever is across from it,
 * and not stand on anything already on its own side, like the galley.
 */
function place(ctx: Ctx, length: number, depth: number, sideId: string, position: string) {
  const { g, p } = ctx;
  const side = sideId === 'driver' ? -1 : 1;
  // ahead of the bed, but never on top of the wheel well (or the water tank over it)
  // ahead of the bed, past the wheel well and any water tank over it on this side
  const tankEnds = ctx.solids.filter((s) => s.part.startsWith('tank-') && Math.sign(s.x0 + s.x1) === side).map((s) => s.d1);
  const behind = Math.max(ctx.has('bed') ? g.zone.d1 : 20, g.well.d1, ...tankEnds) + 1;
  // at the front it ends against the bench; on the passenger side that is the sliding door, so it stops just behind it
  const frontEnd = side > 0 ? g.shell.slider.d0 - 0.5 : g.shell.length - 1;
  const d0 = position === 'front' ? frontEnd - length : behind;
  const d1 = d0 + length;
  const outer = (side * p.widthLow) / 2;
  const inner = outer - side * depth;
  const [x0, x1] = [Math.min(inner, outer), Math.max(inner, outer)];
  const atFloor = (s: Solid) => s.h0 > -0.5 && s.h0 < 30 && s.d1 > d0 && s.d0 < d1 && !s.layer;
  // the aisle is what is left between this and anything on the other side at the same depth
  const across = ctx.solids.filter((s) => atFloor(s) && s.kind !== 'mark' && (side > 0 ? s.x1 < 0 : s.x0 > 0));
  const edge = across.length ? (side > 0 ? Math.max(...across.map((s) => s.x1)) : Math.min(...across.map((s) => s.x0))) : -outer;
  const aisle = side > 0 ? x0 - edge : edge - x1;
  const clash = [...new Set(ctx.solids.filter((s) => atFloor(s) && FLOOR_KINDS.has(s.kind) && s.x1 > x0 && s.x0 < x1).map((s) => s.part))];
  const door = g.shell.slider;
  const inDoor = side > 0 && d0 < door.d1 && d1 > door.d0;
  const name = sideName(side);
  const checks: Check[] = [
    {
      id: 'bath-slider',
      label: 'Bathroom clear of the sliding door',
      value: side < 0 ? 'across the aisle' : inDoor ? `${fmtIn(Math.min(d1, door.d1) - Math.max(d0, door.d0))} in the opening` : d1 <= door.d0 ? `${fmtIn(door.d0 - d1)} to spare` : `${fmtIn(d0 - door.d1)} past it`,
      status: inDoor ? 'fail' : 'ok',
      detail:
        side < 0
          ? 'On the driver side, across from the sliding door. Keep the aisle in front of the door clear.'
          : `Runs ${fmtIn(d0)} to ${fmtIn(d1)} from the rear doors; the sliding door opening is ${fmtIn(door.d0)} to ${fmtIn(door.d1)}. Measure the door on your van.`,
    },
    {
      id: 'bath-aisle',
      label: 'Aisle beside the bathroom',
      value: fmtIn(aisle),
      status: aisle >= 22 ? 'ok' : aisle >= 18 ? 'warn' : 'fail',
      detail: 'Between the bathroom and the galley or wall across from it. 22" walks easily, 18" is a squeeze.',
    },
    {
      id: 'bath-room',
      label: 'Floor space for the bathroom',
      value: clash.length ? `overlaps ${clash.join(', ')}` : 'clear',
      status: clash.length ? 'fail' : 'ok',
      detail: clash.length
        ? `Something on the ${name} side already stands where the bathroom goes, ${fmtIn(d0)} to ${fmtIn(d1)} from the rear doors. Move one of them: the other side, the other position, or a shorter galley.`
        : `Nothing else on the ${name} side between ${fmtIn(d0)} and ${fmtIn(d1)} from the rear doors.`,
    },
  ];
  return { side, name, d0, d1, x0, x1, inner, outer, aisle, checks };
}

/** Toilet choice shared by both bathroom modules. */
const TOILET = {
  kind: 'choice' as const,
  value: 'cassette',
  label: 'Toilet',
  choices: [
    { id: 'cassette', label: 'Portable cassette (Porta Potti 565E)' },
    { id: 'composting', label: "Composting (Nature's Head)" },
  ],
  note: 'A cassette is cheap and empties at any toilet. A composting toilet goes weeks between emptyings but needs a vent through the wall and 12V.',
};

/** What the toilet adds: the item, and for a composting toilet its vent hole and fan wire. */
function toilet(ctx: Ctx, kind: string, side: number, x: number, d: number) {
  const fixtures: Fixture[] = [];
  const bom: BomLine[] = [];
  const steps: Step[] = [];
  if (kind === 'composting') {
    fixtures.push({ id: 'toilet-fan', label: 'Composting toilet fan', system: 'dc', cable: 'wire-14-2', draw: { amps: 0.25, source: 'estimate', note: 'The catalog row says about 1.7 Ah a day; no peak is published. 0.25 A is above the 2 W the energy budget uses.', drop: 3 }, step: 'layout', x: side * (ctx.g.halfAt(10) - 0.25), h: 10, d });
    bom.push({ item: 'natures-head', qty: 1, step: 'bathroom' }, { item: 'toilet-vent', qty: 1, step: 'toilet-vent' });
    steps.push({
      id: 'toilet-vent', phase: 'prep', order: 37, view: 'side', hours: 2, needs: ['layout'],
      title: 'Cut the toilet vent hole',
      how: [{ text: `Drill a 2" hole low in the ${sideName(side)} wall skin behind the toilet, between two pillars. Paint the edge, fit the shell vent with butyl.`, show: ['toilet'] }],
    });
  } else bom.push({ item: 'porta-potti-565e', qty: 1, step: 'bathroom' });
  return { fixtures, bom, steps, x };
}

/**
 * A cabinet that holds the toilet and doubles as a seat, with a curtain on a ceiling track for
 * privacy. The smallest bathroom that works for a family.
 */
export const TOILET_CABINET = defineModule({
  id: 'toilet-cabinet',
  slot: 'bathroom',
  name: 'Toilet cabinet with a curtain',
  blurb: 'A plywood cabinet that hides the toilet and doubles as a seat, beside the bed or at the front by the bench. A curtain on a ceiling track closes it off. Shower outside at the rear doors.',
  params: {
    side: SIDE,
    position: POSITION,
    toilet: TOILET,
    length: { value: 24, min: 18, source: 'design', label: 'Cabinet length, front to back', step: 0.5 },
    depth: { value: 20, min: 16, source: 'design', label: 'Cabinet depth from the wall', step: 0.5 },
    height: { value: 19, min: 16, source: 'design', label: 'Cabinet height, also a seat', step: 0.5 },
  },
  build: (ctx, v) => {
    const at = place(ctx, v.length, v.depth, v.side, v.position);
    const s = at.side;
    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-bath', 'mark', at.x0, at.x1, -ctx.g.floor.top, -ctx.g.floor.top + 0.06, at.d0, at.d1);
    b.at('bathroom');
    b.as({ finish: 'cabinet-boxes' });
    b.add('toilet-cabinet', 'ply', at.x0, at.x1, 0, v.height, at.d0, at.d1);
    b.as({});
    // the toilet slides out into the aisle, so it sits at the inboard face
    b.add('toilet', 'drawer', at.inner + s * 2, at.inner + s * 17, 0.5, v.height - 1, at.d0 + 3, at.d0 + 18.5);
    b.add('curtain', 'future', at.inner - s * 0.5, at.inner, 0, ctx.p.interiorHeight - 1, at.d0, at.d1);
    const t = toilet(ctx, v.toilet, s, at.inner, (at.d0 + at.d1) / 2);
    return {
      solids: b.out,
      fixtures: t.fixtures,
      loads: t.fixtures.filter((f) => f.id === 'toilet-fan').map((f) => ({ id: f.id, label: 'Toilet fan', watts: 2, hoursPerDay: 24 })),
      checks: at.checks,
      bom: [
        ...t.bom,
        { item: 'ply-birch-3-4', qty: 1, step: 'bathroom', for: 'toilet cabinet' },
        { item: 'privacy-curtain', qty: 1, step: 'bathroom' },
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the toilet cabinet on the ${at.name} side, ${fmtIn(at.d0)} to ${fmtIn(at.d1)} forward of the doors, ${fmtIn(v.depth)} out from the wall.`, show: ['mark-bath'], view: 'top' }] }],
      steps: [
        ...t.steps,
        {
          id: 'bathroom', phase: 'furniture', order: 88, view: 'aisle', hours: 6, needs: ['wall-panels', 'floor-vinyl'],
          tools: ['track-saw', 'drill', 'impact-driver'],
          title: 'Toilet cabinet and curtain',
          how: [
            { text: `Build a 3/4" plywood box ${fmtIn(v.length)} long, ${fmtIn(v.depth)} deep and ${fmtIn(v.height)} tall against the ${at.name} wall. A hinged lid makes it a seat.`, show: ['toilet-cabinet'] },
            { text: 'Put the toilet on a pull-out tray so it slides into the aisle to use. A strap holds it for driving.', show: ['toilet'] },
            { text: 'Screw a curtain track to the ceiling around the cabinet and across the aisle.', show: ['curtain'] },
          ],
        },
      ],
      info: {
        'mark-bath': { name: 'Bathroom outline', note: 'Tape on the floor.' },
        'toilet-cabinet': { name: 'Toilet cabinet', note: 'Hides the toilet; the lid is a seat.', items: ['ply-birch-3-4'] },
        toilet: { name: v.toilet === 'composting' ? "Nature's Head composting toilet" : 'Porta Potti 565E', items: [v.toilet === 'composting' ? 'natures-head' : 'porta-potti-565e'] },
        curtain: { name: 'Privacy curtain', note: 'On a ceiling track.', items: ['privacy-curtain'] },
      },
    };
  },
});

/**
 * A small wet bath: shower pan, waterproof walls, toilet inside, door curtain. When it is across
 * the aisle from the water tank, its pipes cross under the floor before the floor goes down.
 */
export const WET_BATH = defineModule({
  id: 'wet-bath',
  slot: 'bathroom',
  name: 'Wet bath with shower',
  blurb: 'A small room against one wall with a shower pan, waterproof walls and the toilet inside. Showers indoors, but takes a lot of floor and narrows the aisle. Hot water needs a water heater later.',
  requires: ['plumbing'],
  params: {
    side: SIDE,
    position: POSITION,
    toilet: TOILET,
    length: { value: 30, min: 24, source: 'design', label: 'Room length, front to back', step: 0.5 },
    depth: { value: 30, min: 24, source: 'design', label: 'Room depth from the wall', step: 0.5 },
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const H = p.interiorHeight;
    const at = place(ctx, v.length, v.depth, v.side, v.position);
    const s = at.side;
    const mid = (at.d0 + at.d1) / 2;
    const b = boxes('layout');
    b.as({ until: 'floor-insulate' });
    b.add('mark-bath', 'mark', at.x0, at.x1, -g.floor.top, -g.floor.top + 0.06, at.d0, at.d1);
    b.at('shower-drain');
    b.as({});
    b.add('shower-drain', 'metal', (at.x0 + at.x1) / 2 - 1, (at.x0 + at.x1) / 2 + 1, -g.floor.top - 3, 0.5, mid - 1, mid + 1);
    b.at('bathroom');
    b.add('shower-pan', 'drawer', at.x0, at.x1, 0, 3.5, at.d0, at.d1);
    b.as({ finish: 'cabinet-boxes' });
    b.add('bath-wall', 'ply', at.x0, at.x1, 0, H - 1, at.d0 - 0.75, at.d0);
    b.add('bath-wall', 'ply', at.x0, at.x1, 0, H - 1, at.d1, at.d1 + 0.75);
    b.as({});
    b.add('curtain', 'future', at.inner - s * 0.5, at.inner, 3.5, H - 1, at.d0, at.d1);
    b.add('toilet', 'drawer', at.outer - s * 17, at.outer - s * 2, 3.5, 21, at.d1 - 18, at.d1 - 2);
    const t = toilet(ctx, v.toilet, s, at.inner, at.d1 - 10);
    const wallX = s * (g.halfAt(60) - 0.25);
    const fixtures: Fixture[] = [
      ...t.fixtures,
      { id: 'shower-cold', label: 'Shower, cold', system: 'cold', step: 'layout', x: wallX, h: 48, d: at.d0 + 6 },
      { id: 'shower-hot', label: 'Shower, hot', note: 'Capped until there is a water heater.', system: 'hot', step: 'layout', x: wallX, h: 48, d: at.d0 + 7 },
      { id: 'bath-fan', label: 'Bathroom exhaust fan', system: 'dc', cable: 'wire-14-2', draw: { amps: 1.7, source: 'estimate', note: 'The 20 W the energy budget uses, at 12 V. No fan is named, so there is no sheet to cite.', drop: 3 }, step: 'layout', x: s * (g.halfAt(H - 6) - 0.25), h: H - 6, d: mid },
    ];
    const how: How[] = [
      { text: 'Set the shower pan in a bed of sealant over the drain fitting, level both ways.', show: ['shower-pan', 'shower-drain'] },
      { text: 'Frame the two end walls in 3/4" plywood, then skin every wall inside the room with FRP panels. Silicone every seam and corner.', show: ['bath-wall'] },
      { text: 'Fit the mixer valve and hand shower on the water stubs, and the exhaust fan high on the wall.', show: ['shower-cold', 'shower-hot', 'bath-fan'] },
      { text: 'Put the toilet in the forward corner and hang a shower curtain across the opening.', show: ['toilet', 'curtain'] },
    ];
    return {
      solids: b.out,
      fixtures,
      holes: [{ id: 'shower-drain', label: 'Shower drain', step: 'shower-drain', x: (at.x0 + at.x1) / 2, d: mid }],
      loads: [...t.fixtures.filter((f) => f.id === 'toilet-fan').map((f) => ({ id: f.id, label: 'Toilet fan', watts: 2, hoursPerDay: 24 })), { id: 'bath-fan', label: 'Bathroom fan', watts: 20, hoursPerDay: 0.5 }],
      checks: [
        ...at.checks,
        ctx.has('hotwater') || ctx.has('heat') === 'diesel-combi'
          ? { id: 'hot-water', label: 'Hot water for the shower', value: 'from the water heater', status: 'ok', detail: 'The hot line starts at the water heater.' }
          : { id: 'hot-water', label: 'Hot water for the shower', value: 'none yet', status: 'warn', detail: 'The hot line is capped. Pick a water heater under Hot water, or the diesel combi under Heat.' },
      ],
      bom: [
        ...t.bom,
        { item: 'shower-pan', qty: 1, step: 'bathroom' },
        { item: 'frp-panel', qty: 2, step: 'bathroom', for: 'room walls' },
        { item: 'ply-birch-3-4', qty: 1, step: 'bathroom', for: 'end walls' },
        { item: 'shower-mixer', qty: 1, step: 'bathroom' },
        { item: 'shower-drain', qty: 1, step: 'shower-drain' },
        { item: 'bath-fan', qty: 1, step: 'bathroom' },
        { item: 'privacy-curtain', qty: 1, step: 'bathroom', for: 'shower curtain' },
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the wet bath on the ${at.name} side, ${fmtIn(at.d0)} to ${fmtIn(at.d1)} forward of the doors, ${fmtIn(v.depth)} out from the wall. Mark the drain at its center.`, show: ['mark-bath'], view: 'top' }] }],
      steps: [
        ...t.steps,
        {
          id: 'shower-drain', phase: 'floor', order: 13, view: 'under', hours: 2, needs: ['layout'],
          tools: ['drill', 'hole-saw', 'jack-stands', 'headlamp', 'caulk-gun'],
          title: 'Shower drain hole',
          how: [
            { text: 'Check underneath, as for the post holes. Hole-saw the floor at the center of the shower, paint the edge, fit the drain fitting with sealant and cap it.', show: ['shower-drain'] },
            'The grey tank hangs under it later.',
          ],
        },
        {
          id: 'bathroom', phase: 'furniture', order: 88, view: 'aisle', hours: 14, needs: ['wall-panels', 'floor-vinyl', 'plumbing'],
          tools: ['track-saw', 'level', 'caulk-gun', 'drill', 'utility-knife'],
          title: 'Build the wet bath',
          how,
        },
      ],
      info: {
        'mark-bath': { name: 'Bathroom outline', note: 'Tape on the floor.' },
        'shower-pan': { name: 'Shower pan', items: ['shower-pan'] },
        'shower-drain': { name: 'Shower drain', note: 'Through the floor, waterless trap.', items: ['shower-drain'] },
        'bath-wall': { name: 'Wet bath wall', note: '3/4" plywood skinned in FRP.', items: ['ply-birch-3-4', 'frp-panel'] },
        toilet: { name: v.toilet === 'composting' ? "Nature's Head composting toilet" : 'Porta Potti 565E', items: [v.toilet === 'composting' ? 'natures-head' : 'porta-potti-565e'] },
        curtain: { name: 'Shower curtain', items: ['privacy-curtain'] },
      },
    };
  },
});
