import { boxes, sheetsFor, SIDES } from '../engine/geom';
import { defineModule, type Anchor, type BomLine, type Check, type Mover, type PartRow } from '../engine/types';
import { fmtIn, numWord } from '../model/format';
import { STOCK, STOVE } from '../model/params';
import { SLIDE_T, slideFor } from './hardware';

const SLAB_CHECKS = new Set(['drawer', 'cook', 'cubby']);
/** The aisle drawers run on 22" locking slides: how far each comes out, and the bom line it buys. */
const AISLE_SLIDE_LEN = 22;
const AISLE_SLIDE_ITEM = `slides-${AISLE_SLIDE_LEN}`;

/**
 * Rear half: one slide-out slab to cook on outside the rear doors, with an open shelf above.
 * Front half: two drawers that open into the aisle.
 */
export const SLAB_DRAWERS = defineModule({
  id: 'slab-drawers',
  slot: 'underbed',
  name: 'Kitchen slab and two drawers',
  blurb: 'A slide-out slab at the rear doors to cook on outside, with the stove stowed on it. Two drawers open into the aisle, or a cupboard with a hinged door on a side where a drawer would hit a cabinet. All in a plywood carcass between the wheel wells.',
  requires: ['bed'],
  params: {
    slabLength: { value: 26, source: 'design', label: 'Slab length, also how far it pulls out', note: 'Also sets where the middle bed beam lands.', step: 0.5 },
    slabTop: { value: 4.5, source: 'design', label: 'Slab top above the floor', note: 'Add the floor height above the ground for the cooking height.', step: 0.25 },
    stoveBay: { value: 7, source: 'design', label: 'Clear height above the slab', step: 0.25 },
    aisle: {
      kind: 'choice', value: 'drawers', label: 'Aisle openings',
      choices: [
        { id: 'drawers', label: 'Two drawers' },
        { id: 'passenger-cupboard', label: 'Passenger side a cupboard with a door' },
        { id: 'driver-cupboard', label: 'Driver side a cupboard with a door' },
        { id: 'both-cupboards', label: 'Both sides cupboards with doors' },
      ],
      note: 'A drawer pulled out into the aisle can hit the galley or the toilet cabinet. A cupboard with a hinged door has no drawer to pull out. A power cupboard under the bed always takes the driver side.',
    },
  },
  resolve: (v) => ({
    slabLength: v.slabLength,
    slabTop: v.slabTop,
    stoveBay: v.stoveBay,
    aisleCupboardDriver: v.aisle === 'driver-cupboard' || v.aisle === 'both-cupboards' ? 1 : 0,
    aisleCupboardPassenger: v.aisle === 'passenger-cupboard' || v.aisle === 'both-cupboards' ? 1 : 0,
  }),
  build: ({ g, has }) => {
    const { zone, lower, drawers, slab, shelf, partition } = g;
    const cT = drawers.carcassT;
    const b = boxes('layout');
    const steel = -g.floor.top;
    b.as({ until: 'floor-insulate' });
    for (const x of drawers.sideXs) b.add('mark-carcass', 'mark', x, x + cT, steel, steel + 0.06, zone.d0, zone.d1);

    b.at('carcass');
    b.as({ finish: 'cabinet-boxes' });
    for (const x of drawers.sideXs) b.add('carcass', 'ply', x, x + cT, 0, lower.beamBottom, zone.d0, zone.d1);
    b.add('partition', 'ply', -drawers.innerW / 2, drawers.innerW / 2, 0, lower.beamBottom, partition.d0, partition.d1);
    b.add('divider', 'ply', drawers.dividerX, drawers.dividerX + cT, 0, lower.beamBottom, partition.d1, zone.d1 - drawers.frontT);
    b.add('shelf', 'ply', -drawers.innerW / 2, drawers.innerW / 2, shelf.bottom, shelf.top, shelf.d0, shelf.d1);

    b.at('slab');
    // drawn closed; the 'slab' mover carries the slab, its fascia and the stove out past the rear doors
    const movers: Omit<Mover, 'module'>[] = [
      {
        id: 'slab',
        label: 'Kitchen slab',
        step: 'slab',
        travel: { d: -slab.travel },
        source: 'design',
        note: `Locking ${fmtIn(slab.travel)} slides (slides-26); the slab comes out its own length, past the rear doors.`,
      },
    ];
    b.as({ finish: 'counters', mover: 'slab' });
    b.add('slab', 'ply', slab.x0, slab.x0 + slab.w, slab.bottom, slab.top, slab.d0, slab.d1);
    b.as({ finish: 'cabinet-fronts', mover: 'slab' });
    b.add('slab-fascia', 'ply', -drawers.innerW / 2 + 0.125, drawers.innerW / 2 - 0.125, slab.fasciaBottom, slab.fasciaTop, zone.d0, zone.d0 + drawers.frontT);
    b.as({ mover: 'slab' });
    b.add('stove', 'metal', slab.x0 + 3, slab.x0 + 3 + STOVE.w, slab.top, slab.top + STOVE.h, slab.d0 + 1.5, slab.d0 + 1.5 + STOVE.d);

    // with a power cupboard, the driver-side aisle drawer space is the cupboard: no drawer there
    const cup = g.p.powerCupboard > 0;
    // the other aisle openings that are a cupboard with a hinged door because the build asks for it (the owner's pick, or a drawer that would hit a cabinet)
    const aisleDoor = [!cup && g.p.aisleCupboardDriver > 0, g.p.aisleCupboardPassenger > 0];
    const cups = drawers.cupboard;
    const nDrawers = cups.filter((c) => !c).length;
    const nDoors = cups.filter(Boolean).length;
    const sideName = ['driver', 'passenger'];
    b.at('drawers');
    const outIdx = [0, 1].find((i) => !cups[i]);
    drawers.boxXs.forEach((x, i) => {
      const fx = i === 0 ? -drawers.innerW / 2 : drawers.dividerX + cT;
      if (cups[i]) {
        if (aisleDoor[i]) {
          b.as({ finish: 'cabinet-fronts' });
          b.add('aisle-cupboard-door', 'ply', fx, fx + drawers.opening, 0.25, lower.beamBottom - 0.25, drawers.d1, drawers.d1 + drawers.frontT);
        }
        return;
      }
      // drawn closed; each aisle drawer is its own mover, out into the aisle on its slides
      const moverId = i === 0 ? 'underbed-drawer-driver' : 'underbed-drawer-passenger';
      movers.push({
        id: moverId,
        label: `Aisle drawer, ${sideName[i]} side`,
        step: 'drawers',
        travel: { d: AISLE_SLIDE_LEN },
        source: 'design',
        note: `Locking ${fmtIn(AISLE_SLIDE_LEN)} slides (${AISLE_SLIDE_ITEM}); the drawer comes out into the aisle.`,
      });
      b.as({ mover: moverId });
      b.add('drawer', 'drawer', x, x + drawers.boxW, drawers.boxBottom, drawers.boxTop, drawers.d0, drawers.d1);
      b.as({ finish: 'cabinet-fronts', mover: moverId });
      b.add('drawer-front', 'ply', fx, fx + drawers.opening, 0.25, lower.beamBottom - 0.25, drawers.d1, drawers.d1 + drawers.frontT);
    });
    if (cup) {
      b.as({ finish: 'cabinet-fronts' });
      b.add('cupboard-door', 'ply', -drawers.innerW / 2, drawers.dividerX, 0.25, lower.beamBottom - 0.25, drawers.d1, drawers.d1 + drawers.frontT);
      b.at('carcass');
      b.as({ finish: 'cabinet-boxes' });
      b.add('power-cupboard', 'future', drawers.sideXs[0] + cT, drawers.dividerX, 0, lower.beamBottom, drawers.d0, drawers.d1);
    }

    const anchors: Anchor[] = g.anchors.filter((a) => a.type === 'carcass').map((a) => ({ ...a, step: 'carcass' }));
    const parts: PartRow[] = g.parts
      .filter((x) => x.group === 'Under the bed')
      .map((x) => ({ ...x, step: ['slab', 'slab-fascia'].includes(x.id) ? 'slab' : ['drawer', 'drawer-front'].includes(x.id) ? 'drawers' : x.id === 'slides' ? 'slab' : 'carcass' }))
      .map((x) => (nDoors > 0 && (['drawer', 'drawer-front'].includes(x.id) || (x.id === 'slides' && x.name === 'Drawer slides')) ? { ...x, qty: Math.max(0, x.qty - nDoors) } : x))
      .filter((x) => x.qty > 0 || nDoors === 0);
    for (const i of [0, 1]) {
      if (aisleDoor[i]) parts.push({ id: 'aisle-cupboard-door', group: 'Under the bed', name: `Aisle cupboard door, ${sideName[i]} side`, stock: STOCK.carcassPly.name, qty: 1, size: `${fmtIn(drawers.opening)} x ${fmtIn(lower.beamBottom - 0.5)}`, step: 'drawers', note: 'Two hinges and a push latch.' });
    }
    if (cup) parts.push({ id: 'cupboard-door', group: 'Under the bed', name: 'Power cupboard door', stock: STOCK.carcassPly.name, qty: 1, size: `${fmtIn(drawers.opening)} x ${fmtIn(lower.beamBottom - 0.5)}`, step: 'drawers', note: 'Vented top and bottom, held shut by a push latch.' });
    // above the bed recess, where there is a wall panel to hold them; both on the passenger side, away from water
    const sockH = lower.flare.top + 3;
    const rearWall = (s: number) => s * (g.halfAt(sockH) - 0.25);

    return {
      solids: b.out,
      movers,
      anchors,
      anchorTypes: [{ type: 'carcass', label: 'Carcass to floor', note: 'Angle brackets into the floor plywood, sides screwed to the wheel well boxes.', color: '--a-carcass' }],
      fixtures: [
        { id: 'ac-rear', label: '120V outlet, rear doors', note: 'For cooking outside. Live once an inverter is in.', system: 'ac', cable: 'wire-12-3', fitting: 'gfci', draw: { amps: 20, fuse: 20, source: 'spec', ref: 'Valterra DG20TVP 20 A receptacle: https://pplmotorhomes.com/parts/electrical-plumbing-lp-gas/rv-electrical-systems-and-accessories/switches-receptacles/speed-box-dcor-receptacle-wcover-20a-white_55-2598', note: 'A spare outlet, judged at its socket rating.', drop: 3 }, step: 'layout', x: rearWall(1), h: sockH, d: 3 },
        { id: 'dc-rear', label: '12V socket, rear doors', system: 'dc', cable: 'wire-10-2', fitting: 'socket-12v', draw: { amps: 15, source: 'estimate', note: 'A spare 12V socket; the catalog row gives no rating, so 15 A is the usual size for one.', drop: 3 }, step: 'layout', x: rearWall(1), h: sockH, d: 8 },
      ],
      parts,
      checks: [
        ...g.checks.filter((c) => SLAB_CHECKS.has(c.id)),
        ...(nDrawers > 0
          ? [{
              id: 'drawer-slides',
              label: 'Drawer slides as long as the drawers',
              value: `${fmtIn(drawers.slideLen)} drawers`,
              status: drawers.slideLen <= 24 ? 'ok' : 'warn',
              detail: drawers.slideLen <= 24 ? 'The 22" slides fit these drawers.' : `The drawers are ${fmtIn(drawers.len)} long; swap the 22" slides for ${fmtIn(drawers.slideLen)} ones.`,
            } as Check]
          : []),
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the two sides of the under-bed carcass, ${fmtIn(g.under.half)} each side of the center line, against the wheel wells or the water tanks.`, show: ['mark-carcass'], view: 'top' }] }],
      bom: [
        { item: 'ply-birch-3-4', qty: 2, step: 'carcass', for: 'carcass sides, partition, divider, slab and fronts' },
        { item: 'kreg-jig', qty: 1, step: 'carcass' },
        { item: 'kreg-screws', qty: 1, step: 'carcass' },
        { item: 'l-brackets', qty: 1, step: 'carcass', for: 'carcass to the floor plywood' },
        { item: 'slides-26', qty: 1, step: 'slab', for: 'kitchen slab' },
        ...(nDrawers > 0 ? [{ item: AISLE_SLIDE_ITEM, qty: nDrawers, step: 'drawers', for: nDrawers === 1 ? `the ${sideName[outIdx ?? 1]}-side aisle drawer` : 'two aisle drawers' }] : []),
        { item: 'ply-half', qty: nDrawers === 2 ? 2 : 1, step: 'drawers', for: nDrawers === 2 ? 'drawer boxes and the rear shelf' : nDrawers === 1 ? 'the drawer box, the rear shelf and the cupboard lining' : 'the rear shelf and the cupboard lining' },
        { item: 'magnets', qty: 30, step: 'drawers', for: 'printed catches' },
        ...(nDoors > 0
          ? [
              { item: 'hinge-concealed', qty: Math.ceil((nDoors * 2) / 10), step: 'drawers', for: `${nDoors * 2} hinges for ${nDoors === 1 ? 'the cupboard door' : 'two cupboard doors'}` },
              { item: 'push-latch', qty: nDoors, step: 'drawers', for: nDoors === 1 ? (cup ? 'the power cupboard door' : 'the aisle cupboard door') : 'the cupboard doors' },
            ]
          : []),
      ],
      steps: [
        {
          id: 'carcass', phase: 'furniture', order: 10, view: 'rear', hours: 8, needs: ['floor-vinyl', 'wells', 'wall-panels'],
          tools: ['track-saw', 'drill', 'impact-driver', 'clamps', 'speed-square'],
          title: 'Carcass between the wheel wells',
          how: [
            { text: `Two 3/4" birch sides ${fmtIn(lower.beamBottom)} tall and ${fmtIn(g.p.zoneDepth)} deep, one against each wheel well box.`, show: ['carcass'] },
            { text: `A cross partition ${fmtIn(partition.d0)} from the rear doors. The middle bed beam sits on it, so its top must be exactly at ${fmtIn(lower.beamBottom)}.`, show: ['partition'] },
            { text: 'A center divider between the two front drawers, and the fixed shelf above the stove bay.', show: ['divider', 'shelf'] },
            { text: has('water') ? 'Angle brackets into the floor plywood. Nothing into the steel, and nothing through the water tanks beside it.' : 'Angle brackets into the floor plywood, screws into the wheel well boxes. Nothing into the steel.', show: ['@anchors:carcass'] },
          ],
          check: 'The partition top and both ledger tops are in one level plane.',
        },
        {
          id: 'slab', phase: 'furniture', order: 80, view: 'rear', hours: 5, needs: ['carcass', 'deck'],
          tools: ['track-saw', 'drill'],
          title: 'Kitchen slab',
          how: [
            { text: `Mount the ${fmtIn(slab.travel)} locking slides to the carcass sides, ${fmtIn(slab.bottom)} up.`, show: ['slab'] },
            { text: `Slab ${fmtIn(slab.w)} x ${fmtIn(slab.travel)} of 3/4" birch, sealed or laminated. Front panel fixed to it like a drawer front.`, show: ['slab', 'slab-fascia', 'stove'] },
            { text: 'Add a latch that locks it shut for driving.', show: ['slab-fascia'] },
          ],
          check: `Pulled out, the slab top is ${fmtIn(slab.cookHeight)} above the ground.`,
        },
        {
          id: 'drawers', phase: 'furniture', order: 85, view: 'aisle', hours: 8, needs: ['carcass', 'deck'],
          tools: ['track-saw', 'table-saw', 'pocket-hole-jig', 'clamps'],
          title: nDoors === 0 ? 'Two aisle drawers' : nDrawers === 0 ? 'Aisle cupboard doors' : cup && nDoors === 1 ? 'Aisle drawer and power cupboard door' : nDrawers === 1 ? 'Aisle drawer and cupboard door' : 'Aisle drawers and cupboard doors',
          how: [
            ...(nDrawers > 0
              ? [
                  { text: `${nDrawers === 1 ? 'One box' : 'Boxes'} ${fmtIn(drawers.boxW)} wide, ${fmtIn(drawers.len)} long, ${fmtIn(drawers.boxH)} tall in 1/2" plywood, pocket screwed and glued.`, show: ['drawer'] },
                  { text: 'Locking slides, so they stay shut on hills.', show: ['drawer'] },
                  { text: 'Fronts in 3/4" birch, flush with the carcass.', show: ['drawer-front'] },
                ]
              : []),
            ...[0, 1].filter((i) => aisleDoor[i]).map((i) => ({
              text: `The ${sideName[i]}-side opening has no drawer: it is a cupboard, ${fmtIn(drawers.opening)} wide and ${fmtIn(drawers.len)} deep, so a drawer pulled out there cannot hit a cabinet in the aisle. Hang a 3/4" birch door on it with two hinges and add a push latch so it stays shut on hills.`,
              show: ['aisle-cupboard-door'],
            })),
            ...(cup
              ? [{ text: `The driver-side opening has no drawer: it is the power cupboard, ${fmtIn(drawers.opening)} wide and ${fmtIn(drawers.len)} deep. Hang a 3/4" birch door on it with two hinges, drill a row of 1/2" vent holes along the top and the bottom edge, and add a push latch so it stays shut on hills.`, show: ['cupboard-door', 'power-cupboard'] }]
              : []),
          ],
        },
      ],
      info: {
        stove: { name: 'Camp stove', note: 'Rides on the slab, cooks outside at the rear doors.' },
        'mark-carcass': { name: 'Carcass side', note: 'Where each side of the under-bed box stands, against the wheel well.' },
        divider: { name: 'Center divider', note: 'Between the two front drawers.', items: ['ply-birch-3-4'] },
        carcass: { name: 'Carcass side', items: ['ply-birch-3-4', 'l-brackets'] },
        partition: { name: 'Cross partition', items: ['ply-birch-3-4'] },
        slab: { name: 'Kitchen slab', items: ['ply-birch-3-4', 'slides-26'] },
        drawer: { name: 'Drawer box', items: ['ply-half', 'slides-22'] },
        ...(aisleDoor[0] || aisleDoor[1]
          ? {
              'aisle-cupboard-door': {
                name: 'Aisle cupboard door',
                note: `Hinged, with a push latch. Opens into the aisle on the ${aisleDoor[0] && aisleDoor[1] ? 'driver and passenger sides' : aisleDoor[0] ? 'driver side' : 'passenger side'}.`,
                items: ['ply-birch-3-4', 'hinge-concealed', 'push-latch'],
              },
            }
          : {}),
        ...(cup
          ? {
              'cupboard-door': { name: 'Power cupboard door', note: 'Vented, with a push latch. Opens into the aisle on the driver side.', items: ['ply-birch-3-4', 'hinge-concealed', 'push-latch'] },
              'power-cupboard': { name: 'Power cupboard', note: 'The driver-side aisle drawer space: batteries, inverter and the main fuse and switch live here.' },
            }
          : {}),
      },
    };
  },
});

/**
 * No drawers: an open bay under the bed for bins, bikes and a cooler, reached from the rear doors.
 * Two legs hold up the middle of the middle beam.
 */
export const OPEN_GARAGE = defineModule({
  id: 'open-garage',
  slot: 'underbed',
  name: 'Open garage',
  blurb: 'No drawers. The whole space under the bed is open from the rear doors, for bins, bikes or a cooler. Two legs hold the middle beam. Cheapest and most flexible.',
  requires: ['bed'],
  params: {
    bins: { value: 4, source: 'design', label: 'Storage bins', step: 1 },
  },
  build: ({ g }, v) => {
    const { lower, zone } = g;
    const mid = lower.middle;
    const b = boxes('center-legs');
    b.as({ finish: 'bed-frame' });
    for (const x of [-g.under.half / 3, g.under.half / 3]) b.add('center-leg', 'lumber', x - 0.75, x + 0.75, 0, lower.beamBottom, mid.d0, mid.d0 + 3.5);
    b.at('garage');
    const trackLen = Math.floor((zone.d1 - zone.d0 - 4) / 12) * 12;
    for (const s of SIDES) b.add('l-track', 'metal', s * (g.under.half - 3), s * (g.under.half - 2), 0, 0.4, zone.d0 + 2, zone.d0 + 2 + trackLen);
    // bins in rows of two, front to back, skipping the legs under the middle beam
    const BIN = { w: 19, d: 13, h: 12 };
    const rows: number[] = [];
    for (let d = zone.d0 + 2; d + BIN.d <= zone.d1 - 1; ) {
      if (d < mid.d0 + 4 && d + BIN.d > mid.d0 - 0.5) d = mid.d0 + 4.5;
      else {
        rows.push(d);
        d += BIN.d + 0.5;
      }
    }
    const fit = Math.min(v.bins, rows.length * 2);
    for (let i = 0; i < fit; i++) {
      const x0 = i % 2 === 0 ? -BIN.w - 1 : 1;
      const d0 = rows[Math.floor(i / 2)];
      b.add('bin', 'drawer', x0, x0 + BIN.w, 0.4, 0.4 + BIN.h, d0, d0 + BIN.d);
    }
    const parts: PartRow[] = [{ id: 'center-leg', group: 'Under the bed', name: 'Center legs', stock: STOCK.post.name, item: 'lumber-2x4', step: 'center-legs', qty: 2, size: fmtIn(lower.beamBottom), len: lower.beamBottom, note: 'Under the middle beam, screwed to it and to the floor with angle brackets.' }];
    return {
      solids: b.out,
      parts,
      bom: [
        { item: 'l-brackets', qty: 1, step: 'center-legs', for: 'legs to the floor plywood' },
        { item: 'l-track', qty: 2 * Math.ceil(trackLen / 48), step: 'garage', for: `two runs of ${fmtIn(trackLen)}` },
        { item: 'bins', qty: fit, step: 'garage' },
      ],
      checks: [{ id: 'bins', label: 'Bins that fit', value: `${fit} of ${v.bins}`, status: fit >= v.bins ? 'ok' : 'warn', detail: `Room for ${rows.length * 2} bins of ${BIN.w} x ${BIN.d}" between the legs and the bed edge.` }],
      steps: [
        {
          id: 'center-legs', phase: 'furniture', order: 25, view: 'rear', hours: 2, needs: ['floor-vinyl'],
          tools: ['miter-saw', 'drill'],
          title: 'Two legs for the middle beam',
          how: [
            { text: `Two 2x4 legs ${fmtIn(lower.beamBottom)} long, a third of the way in from each wheel well.`, show: ['center-leg'] },
            { text: 'Angle brackets into the floor plywood. The middle beam screws to their tops.', show: ['center-leg'] },
          ],
        },
        {
          id: 'garage', phase: 'furniture', order: 80, view: 'rear', hours: 2, needs: ['deck'],
          tools: ['drill', 'impact-driver'],
          title: 'Tie-downs and bins',
          how: [{ text: 'Screw L-track to the floor plywood along each side of the bay.', show: ['l-track'] }, { text: 'Strap bins to it so nothing slides on a hard stop.', show: ['bin'] }],
        },
      ],
      info: {
        'center-leg': { name: 'Center leg', note: 'Holds up the middle of the middle beam.', items: ['lumber-2x4', 'l-brackets'] },
        'l-track': { name: 'L-track', note: 'Tie-down rail.', items: ['l-track'] },
        bin: { name: 'Storage bin', items: ['bins'] },
      },
    };
  },
});

/**
 * A bank of pull-out drawers under the bed, in place of the slab. One to three across, one row
 * that pulls out through the rear doors, or two rows: the rear row to the doors, the front row
 * into the aisle. The carcass sides, the dividers and the cross partition hold up the middle beam.
 */
export const DRAWER_BANK = defineModule({
  id: 'drawer-bank',
  slot: 'underbed',
  name: 'Bank of pull-out drawers',
  blurb: 'Big locking drawers under the bed in a plywood carcass between the wheel wells: one to three across, pulled out through the rear doors, or two rows with the front row opening into the aisle. No kitchen slab.',
  requires: ['bed'],
  params: {
    across: { value: 2, min: 1, max: 3, source: 'design', label: 'Drawers across the van', step: 1 },
    rows: {
      kind: 'choice', value: 'two', label: 'Rows',
      choices: [
        { id: 'two', label: 'Two rows: rear doors and aisle' },
        { id: 'one', label: 'One row, full depth, from the rear doors' },
      ],
      note: 'Full-depth drawers hold long things like chairs and a table, but are heavy to pull and need long slides.',
    },
    rearDepth: { value: 26, min: 14, source: 'design', label: 'Rear row depth, also where the middle bed beam lands', note: 'With one row the middle beam still lands here, on the dividers.', step: 0.5 },
    tiers: { value: 1, min: 1, max: 3, source: 'design', label: 'Drawers stacked in each column', note: 'One tall drawer, or two or three shallower ones.', step: 1 },
  },
  // the cross partition, and so the middle beam, sits where the slab would have ended
  resolve: (v) => ({ slabLength: v.rearDepth }),
  build: ({ g, has }, v) => {
    const { zone, lower, drawers: dr, partition } = g;
    const cT = dr.carcassT;
    const n = Math.max(1, Math.min(3, Math.round(v.across)));
    const tiers = Math.max(1, Math.min(3, Math.round(v.tiers)));
    const two = v.rows === 'two';
    const top = lower.beamBottom;
    const frontT = dr.frontT;
    const col = (dr.innerW - (n - 1) * cT) / n;
    const colX = Array.from({ length: n }, (_, i) => -dr.innerW / 2 + i * (col + cT));
    const dividerXs = colX.slice(1).map((x) => x - cT);
    // rows, rear first: where each drawer box can run and which way it pulls
    const rows = two
      ? [
          { name: 'rear', d0: zone.d0 + frontT, d1: partition.d0 - 0.5, dir: -1 },
          { name: 'front', d0: partition.d1 + 0.5, d1: zone.d1 - frontT, dir: 1 },
        ]
      : [{ name: 'rear', d0: zone.d0 + frontT, d1: zone.d1 - 1, dir: -1 }];
    const boxW = col - 2 * SLIDE_T.lock;
    // a power cupboard takes the driver-side column of the front row (aisle side); with one row there is no aisle row, so it falls back to the bay
    const cup = g.p.powerCupboard > 0 && two;
    const cupRow = rows[1];
    const inCup = (ri: number, ci: number) => cup && ri === 1 && ci === 0;
    /** drawers in a row */
    const cnt = (ri: number) => n * tiers - (cup && ri === 1 ? tiers : 0);
    const tierH = (top - 0.5) / tiers;
    const boxH = tierH - 1.5;
    const L = fmtIn;

    const b = boxes('layout');
    const steel = -g.floor.top;
    b.as({ until: 'floor-insulate' });
    for (const x of dr.sideXs) b.add('mark-carcass', 'mark', x, x + cT, steel, steel + 0.06, zone.d0, zone.d1);

    b.at('carcass');
    b.as({ finish: 'cabinet-boxes' });
    for (const x of dr.sideXs) b.add('carcass', 'ply', x, x + cT, 0, top, zone.d0, zone.d1);
    for (const x of dividerXs) {
      if (two) for (const r of rows) b.add('bank-divider', 'ply', x, x + cT, 0, top, r.dir < 0 ? r.d0 : partition.d1, r.dir < 0 ? partition.d0 : r.d1);
      else b.add('bank-divider', 'ply', x, x + cT, 0, top, zone.d0 + frontT, zone.d1 - 0.5);
    }
    if (two) b.add('partition', 'ply', -dr.innerW / 2, dr.innerW / 2, 0, top, partition.d0, partition.d1);
    else b.add('bank-back', 'ply', -dr.innerW / 2, dr.innerW / 2, 0, top, zone.d1 - 0.5, zone.d1);

    b.at('drawers');
    const slides = rows.map((r) => slideFor(r.d1 - r.d0, 'lock'));
    const lenOf = (ri: number) => slides[ri]?.len ?? rows[ri].d1 - rows[ri].d0;
    // every drawer is drawn closed and is its own mover: out through the rear doors (dir -1) or into the aisle (dir 1)
    const movers: Omit<Mover, 'module'>[] = [];
    const colWord = (ci: number) => (n === 1 ? '' : n === 2 ? (ci === 0 ? ', driver-side column' : ', passenger-side column') : ci === 0 ? ', driver-side column' : ci === 1 ? ', middle column' : ', passenger-side column');
    const tierWord = (t: number) => (tiers === 1 ? '' : tiers === 2 ? (t === 0 ? ', bottom' : ', top') : t === 0 ? ', bottom' : t === 1 ? ', middle' : ', top');
    rows.forEach((r, ri) => {
      const len = lenOf(ri);
      colX.forEach((x, ci) => {
        if (inCup(ri, ci)) return;
        for (let t = 0; t < tiers; t++) {
          const h0 = 0.25 + t * tierH;
          const face = r.dir < 0 ? r.d0 : r.d1;
          const [b0, b1] = r.dir < 0 ? [face, face + len] : [face - len, face];
          const moverId = `bank-drawer-${r.name}-${ci}-${t}`;
          const sl = slides[ri];
          movers.push({
            id: moverId,
            label: `Drawer at the ${r.name === 'rear' ? 'rear doors' : 'aisle'}${colWord(ci)}${tierWord(t)}`,
            step: 'drawers',
            travel: { d: r.dir * len },
            source: sl ? 'design' : 'estimate',
            note: sl ? `Locking ${L(sl.len)} slides (${sl.item}); the drawer comes out its own length.` : 'No stock slide fits this length; the travel is the row length.',
          });
          b.as({ mover: moverId });
          b.add('bank-drawer', 'drawer', x + SLIDE_T.lock, x + col - SLIDE_T.lock, h0 + 0.5, h0 + 0.5 + boxH, b0, b1);
          const [f0, f1] = r.dir < 0 ? [face - frontT, face] : [face, face + frontT];
          b.as({ finish: 'cabinet-fronts', mover: moverId });
          b.add('bank-front', 'ply', x + 0.0625, x + col - 0.0625, h0, h0 + tierH - 0.125, f0, f1);
        }
      });
    });

    if (cup) {
      b.as({ finish: 'cabinet-fronts' });
      b.add('cupboard-door', 'ply', colX[0] + 0.0625, colX[0] + col - 0.0625, 0.25, top - 0.25, cupRow.d1, cupRow.d1 + frontT);
      b.at('carcass');
      b.as({ finish: 'cabinet-boxes' });
      b.add('power-cupboard', 'future', colX[0], colX[0] + col, 0, top, cupRow.d0, cupRow.d1);
    }

    // ---- the middle beam: what holds it, and how far it spans between supports ----
    const supports = [...dr.sideXs, ...dividerXs].map((x) => x + cT / 2).sort((p, q) => p - q);
    const span = Math.max(...supports.slice(1).map((x, i) => x - supports[i]));
    const beamOk = two || span <= 30;

    // ---- cut list and sheets ----
    const nBoxes = rows.reduce((s, _, ri) => s + cnt(ri), 0);
    const dividerLens = two ? rows.map((r) => (r.dir < 0 ? partition.d0 - r.d0 : r.d1 - partition.d1)) : [zone.d1 - 0.5 - zone.d0 - frontT];
    const carcPanels: [number, number][] = [
      ...dr.sideXs.map((): [number, number] => [top, g.p.zoneDepth]),
      ...dividerXs.flatMap(() => dividerLens.map((l): [number, number] => [top, l])),
      ...(two ? [[top, dr.innerW] as [number, number]] : []),
      ...Array.from({ length: nBoxes }, (): [number, number] => [col, tierH]),
      ...(cup ? [[col, top - 0.5] as [number, number]] : []),
    ];
    const boxPanels: [number, number][] = rows.flatMap((_, ri) => {
      const len = lenOf(ri);
      return Array.from({ length: cnt(ri) }, () => [[len, boxH], [len, boxH], [boxW, boxH], [boxW, boxH], [boxW, len]] as [number, number][]).flat();
    });
    if (!two) boxPanels.push([top, dr.innerW]);
    const s34 = sheetsFor(carcPanels);
    const s12 = sheetsFor(boxPanels);
    const parts: PartRow[] = [
      { id: 'carcass', group: 'Under the bed', name: 'Carcass sides', stock: STOCK.carcassPly.name, qty: 2, size: `${L(top)} x ${L(g.p.zoneDepth)}`, step: 'carcass', note: 'Against the wheel well boxes, bracketed to the floor plywood.' },
      ...(dividerXs.length ? [{ id: 'bank-divider', group: 'Under the bed', name: 'Dividers between the drawers', stock: STOCK.carcassPly.name, qty: dividerXs.length * dividerLens.length, size: dividerLens.map((l) => `${L(top)} x ${L(l)}`).join(' and '), step: 'carcass', note: 'Their tops hold the middle bed beam.' }] : []),
      two
        ? { id: 'partition', group: 'Under the bed', name: 'Cross partition', stock: STOCK.carcassPly.name, qty: 1, size: `${L(top)} x ${L(dr.innerW)}`, step: 'carcass', note: 'Splits the rear row from the front row. The middle bed beam sits on it.' }
        : { id: 'bank-back', group: 'Under the bed', name: 'Back panel', stock: STOCK.drawerPly.name, qty: 1, size: `${L(top)} x ${L(dr.innerW)}`, step: 'carcass', note: 'Closes the front end, so nothing falls out into the aisle.' },
      ...rows.flatMap((r, ri) => (cnt(ri) ? [{ id: 'bank-drawer', group: 'Under the bed', name: `Drawer boxes, ${r.name} row`, stock: STOCK.drawerPly.name, qty: cnt(ri), size: `${L(boxW)} wide x ${L(lenOf(ri))} long x ${L(boxH)} tall`, step: 'drawers', note: slides[ri] ? `${L(lenOf(ri))} locking slides.` : 'No slide in the catalog is this short.' }] : [])),
      ...(nBoxes ? [{ id: 'bank-front', group: 'Under the bed', name: 'Drawer fronts', stock: STOCK.carcassPly.name, qty: nBoxes, size: `${L(col - 0.125)} x ${L(tierH - 0.125)}`, step: 'drawers' }] : []),
      ...(cup ? [{ id: 'cupboard-door', group: 'Under the bed', name: 'Power cupboard door', stock: STOCK.carcassPly.name, qty: 1, size: `${L(col - 0.125)} x ${L(top - 0.5)}`, step: 'drawers', note: 'Vented top and bottom, held shut by a push latch.' }] : []),
    ];
    const bom: BomLine[] = [
      { item: 'ply-birch-3-4', qty: s34.sheets, step: 'carcass', for: 'carcass sides, dividers, partition and drawer fronts' },
      { item: 'kreg-jig', qty: 1, step: 'carcass' },
      { item: 'kreg-screws', qty: 1, step: 'carcass' },
      { item: 'l-brackets', qty: 1, step: 'carcass', for: 'carcass and dividers to the floor plywood' },
      { item: 'ply-half', qty: s12.sheets, step: 'drawers', for: `${nBoxes} drawer boxes` },
      { item: 'push-latch', qty: nBoxes + (cup ? 1 : 0), step: 'drawers', for: cup ? 'a second catch on every drawer, beside the slide locks, and one for the power cupboard door' : 'a second catch on every drawer, beside the slide locks' },
    ];
    rows.forEach((r, ri) => {
      const sl = slides[ri];
      if (sl && cnt(ri)) bom.push({ item: sl.item, qty: cnt(ri), step: 'drawers', for: `${cnt(ri)} ${r.name} drawers` });
    });

    const pulls = two ? 'the rear row pulls out through the rear doors, the front row into the aisle' : 'they pull out through the rear doors';
    const checks: Check[] = [
      {
        id: 'bank-beam',
        label: 'Middle bed beam held up',
        value: two ? 'on the partition' : `${L(span)} between supports`,
        status: beamOk ? 'ok' : 'warn',
        detail: two
          ? `The cross partition, ${L(partition.d0)} from the rear doors, carries the middle beam across its whole width.`
          : beamOk
            ? `The middle beam sits on the carcass sides and ${numWord(dividerXs.length)} divider${dividerXs.length > 1 ? 's' : ''}, never more than ${L(span)} apart.`
            : `One drawer across leaves the middle beam spanning ${L(span)} between the carcass sides. Pick two across, or two rows.`,
      },
      ...rows.map((r, ri): Check => {
        const room = r.d1 - r.d0;
        const sl = slides[ri];
        return {
          id: `bank-slides-${r.name}`,
          label: `Slides for the ${r.name} drawers`,
          value: sl ? `${L(sl.len)} in ${L(room)}` : 'none fits',
          status: !sl ? 'fail' : room - sl.len > 4 ? 'warn' : 'ok',
          detail: !sl
            ? `The row is only ${L(room)} deep; the shortest locking slide is 18".`
            : room - sl.len > 4
              ? `The row is ${L(room)} deep but the longest slide that fits is ${L(sl.len)}, so ${L(room - sl.len)} at the back goes unused. Change the rear row depth.`
              : `Locking 500 lb slides, ${L(sl.len)} long, so a full drawer stays shut on a hill.`,
        };
      }),
      { id: 'bank-size', label: 'Drawer size', value: `${L(boxW)} wide, ${L(boxH)} tall`, status: boxW >= 12 && boxH >= 5 ? 'ok' : 'warn', detail: `${numWord(nBoxes, true)} drawers; ${pulls}.` },
    ];

    return {
      solids: b.out,
      movers,
      anchors: g.anchors.filter((a) => a.type === 'carcass').map((a) => ({ ...a, step: 'carcass' })),
      anchorTypes: [{ type: 'carcass', label: 'Carcass to floor', note: 'Angle brackets into the floor plywood, sides screwed to the wheel well boxes.', color: '--a-carcass' }],
      parts,
      bom,
      checks,
      extend: [{ step: 'layout', how: [{ text: `Mark the two sides of the under-bed carcass, ${L(g.under.half)} each side of the center line, against the wheel wells or the water tanks.`, show: ['mark-carcass'], view: 'top' }] }],
      steps: [
        {
          id: 'carcass', phase: 'furniture', order: 10, view: 'rear', hours: 6 + dividerXs.length, needs: ['floor-vinyl', 'wells', 'wall-panels'],
          tools: ['track-saw', 'drill', 'impact-driver', 'clamps', 'speed-square'],
          title: 'Drawer carcass between the wheel wells',
          how: [
            { text: `Two 3/4" birch sides ${L(top)} tall and ${L(g.p.zoneDepth)} deep, one against each wheel well box.`, show: ['carcass'] },
            two
              ? { text: `A cross partition ${L(partition.d0)} from the rear doors. The middle bed beam sits on it, so its top must be exactly at ${L(top)}.`, show: ['partition'] }
              : { text: 'A 1/2" back across the front end, so nothing slides out into the aisle.', show: ['bank-back'] },
            ...(dividerXs.length ? [{ text: `${numWord(dividerXs.length, true)} divider${dividerXs.length > 1 ? 's' : ''} between the drawer columns, ${L(col)} apart, the same height.${two ? '' : ' The middle beam rests on their tops.'}`, show: ['bank-divider'] }] : []),
            { text: has('water') ? 'Angle brackets into the floor plywood. Nothing into the steel, and nothing through the water tanks beside it.' : 'Angle brackets into the floor plywood, screws into the wheel well boxes. Nothing into the steel.', show: ['@anchors:carcass'] },
          ],
          check: `Every top is at ${L(top)}, in one level plane with both ledgers.`,
        },
        {
          id: 'drawers', phase: 'furniture', order: 85, view: 'rear', hours: 2 * nBoxes, needs: ['carcass', 'deck'],
          tools: ['track-saw', 'table-saw', 'pocket-hole-jig', 'clamps'],
          title: `${numWord(nBoxes, true)} under-bed drawers`,
          how: [
            { text: `Boxes ${L(boxW)} wide and ${L(boxH)} tall in 1/2" plywood, pocket screwed and glued, as long as their slides.`, show: ['bank-drawer'] },
            { text: `Locking slides on the carcass sides and dividers: ${rows.map((r, ri) => `${slides[ri] ? L(lenOf(ri)) : 'no'} slides for the ${r.name} row`).join(', ')}. ${pulls[0].toUpperCase()}${pulls.slice(1)}.`, show: ['bank-drawer', 'carcass'] },
            { text: 'Fronts in 3/4" birch, 1/16" apart, and a push latch on each as a second catch.', show: ['bank-front'] },
            ...(cup
              ? [{ text: `The driver-side column of the front row has no drawers: it is the power cupboard, ${L(col)} wide and ${L(cupRow.d1 - cupRow.d0)} deep. Hang a 3/4" birch door on it with two hinges, drill a row of 1/2" vent holes along the top and the bottom edge, and add a push latch so it stays shut on hills.`, show: ['cupboard-door', 'power-cupboard'] }]
              : []),
          ],
          check: 'Load every drawer, drive round the block, and see that none crept open.',
        },
      ],
      info: {
        'mark-carcass': { name: 'Carcass side', note: 'Where each side of the under-bed box stands, against the wheel well.' },
        carcass: { name: 'Carcass side', items: ['ply-birch-3-4', 'l-brackets'] },
        partition: { name: 'Cross partition', note: 'Holds up the middle bed beam.', items: ['ply-birch-3-4'] },
        'bank-divider': { name: 'Divider', note: 'Between two drawer columns. Its top holds up the middle bed beam.', items: ['ply-birch-3-4'] },
        'bank-back': { name: 'Back panel', items: ['ply-half'] },
        'bank-drawer': { name: 'Drawer box', items: ['ply-half', ...new Set(slides.flatMap((x) => (x ? [x.item] : [])))] },
        'bank-front': { name: 'Drawer front', items: ['ply-birch-3-4', 'push-latch'] },
        ...(cup
          ? {
              'cupboard-door': { name: 'Power cupboard door', note: 'Vented, with a push latch. Opens into the aisle on the driver side.', items: ['ply-birch-3-4', 'push-latch'] },
              'power-cupboard': { name: 'Power cupboard', note: 'The driver-side aisle drawer space: batteries, inverter and the main fuse and switch live here.' },
            }
          : {}),
      },
    };
  },
});
