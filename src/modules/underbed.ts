import { boxes, SIDES } from '../engine/geom';
import { defineModule, type Anchor, type PartRow } from '../engine/types';
import { fmtIn } from '../model/format';
import { STOCK, STOVE } from '../model/params';

const SLAB_CHECKS = new Set(['drawer', 'cook', 'cubby']);

/**
 * Rear half: one slide-out slab to cook on outside the rear doors, with an open shelf above.
 * Front half: two drawers that open into the aisle.
 */
export const SLAB_DRAWERS = defineModule({
  id: 'slab-drawers',
  slot: 'underbed',
  name: 'Kitchen slab and two drawers',
  blurb: 'A slide-out slab at the rear doors to cook on outside, with the stove stowed on it. Two drawers open into the aisle. All in a plywood carcass between the wheel wells.',
  requires: ['bed'],
  params: {
    slabLength: { value: 26, source: 'design', label: 'Slab length, also how far it pulls out', note: 'Also sets where the middle bed beam lands.', step: 0.5 },
    slabTop: { value: 4.5, source: 'design', label: 'Slab top above the floor', note: 'Add the floor height above the ground for the cooking height.', step: 0.25 },
    stoveBay: { value: 7, source: 'design', label: 'Clear height above the slab', step: 0.25 },
  },
  resolve: (v) => ({ ...v }),
  build: ({ g, open }) => {
    const { zone, lower, drawers, slab, shelf, partition } = g;
    const cT = drawers.carcassT;
    const b = boxes('layout');
    const steel = -g.floor.top;
    b.as({ until: 'floor-insulate' });
    for (const x of drawers.sideXs) b.add('mark-carcass', 'mark', x, x + cT, steel, steel + 0.06, zone.d0, zone.d1);

    b.at('carcass');
    for (const x of drawers.sideXs) b.add('carcass', 'ply', x, x + cT, 0, lower.beamBottom, zone.d0, zone.d1);
    b.add('partition', 'ply', -drawers.innerW / 2, drawers.innerW / 2, 0, lower.beamBottom, partition.d0, partition.d1);
    b.add('divider', 'ply', drawers.dividerX, drawers.dividerX + cT, 0, lower.beamBottom, partition.d1, zone.d1 - drawers.frontT);
    b.add('shelf', 'ply', -drawers.innerW / 2, drawers.innerW / 2, shelf.bottom, shelf.top, shelf.d0, shelf.d1);

    b.at('slab');
    const pull = open ? slab.travel : 0;
    b.add('slab', 'ply', slab.x0, slab.x0 + slab.w, slab.bottom, slab.top, slab.d0 - pull, slab.d1 - pull);
    b.add('slab-fascia', 'ply', -drawers.innerW / 2 + 0.125, drawers.innerW / 2 - 0.125, slab.fasciaBottom, slab.fasciaTop, zone.d0 - pull, zone.d0 + drawers.frontT - pull);
    b.add('stove', 'metal', slab.x0 + 3, slab.x0 + 3 + STOVE.w, slab.top, slab.top + STOVE.h, slab.d0 + 1.5 - pull, slab.d0 + 1.5 + STOVE.d - pull);

    b.at('drawers');
    const out = open ? drawers.len * 0.75 : 0;
    drawers.boxXs.forEach((x, i) => {
      const o = i === 0 ? out : 0; // only the driver-side drawer comes out, so both states show
      b.add('drawer', 'drawer', x, x + drawers.boxW, drawers.boxBottom, drawers.boxTop, drawers.d0 + o, drawers.d1 + o);
      const fx = i === 0 ? -drawers.innerW / 2 : drawers.dividerX + cT;
      b.add('drawer-front', 'ply', fx, fx + drawers.opening, 0.25, lower.beamBottom - 0.25, drawers.d1 + o, drawers.d1 + drawers.frontT + o);
    });

    const anchors: Anchor[] = g.anchors.filter((a) => a.type === 'carcass').map((a) => ({ ...a, step: 'carcass' }));
    const parts: PartRow[] = g.parts.filter((x) => x.group === 'Under the bed').map((x) => ({ ...x, step: ['slab', 'slab-fascia'].includes(x.id) ? 'slab' : ['drawer', 'drawer-front'].includes(x.id) ? 'drawers' : x.id === 'slides' ? 'slab' : 'carcass' }));
    // above the bed recess, where there is a wall panel to hold them; both on the passenger side, away from water
    const sockH = lower.flare.top + 3;
    const rearWall = (s: number) => s * (g.halfAt(sockH) - 0.25);

    return {
      solids: b.out,
      anchors,
      anchorTypes: [{ type: 'carcass', label: 'Carcass to floor', note: 'Angle brackets into the floor plywood, sides screwed to the wheel well boxes.', color: '--a-carcass' }],
      fixtures: [
        { id: 'ac-rear', label: '120V outlet, rear doors', note: 'For cooking outside. Live once an inverter is in.', system: 'ac', cable: 'wire-12-3', fitting: 'ac-outlet', step: 'layout', x: rearWall(1), h: sockH, d: 3 },
        { id: 'dc-rear', label: '12V socket, rear doors', system: 'dc', cable: 'wire-10-2', fitting: 'socket-12v', step: 'layout', x: rearWall(1), h: sockH, d: 8 },
      ],
      parts,
      checks: [
        ...g.checks.filter((c) => SLAB_CHECKS.has(c.id)),
        {
          id: 'drawer-slides',
          label: 'Drawer slides as long as the drawers',
          value: `${fmtIn(drawers.slideLen)} drawers`,
          status: drawers.slideLen <= 24 ? 'ok' : 'warn',
          detail: drawers.slideLen <= 24 ? 'The 22" slides fit these drawers.' : `The drawers are ${fmtIn(drawers.len)} long; swap the 22" slides for ${fmtIn(drawers.slideLen)} ones.`,
        },
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the two sides of the under-bed carcass, ${fmtIn(g.p.betweenWells / 2)} each side of the center line, against the wheel wells.`, show: ['mark-carcass'], view: 'top' }] }],
      bom: [
        { item: 'ply-birch-3-4', qty: 2, step: 'carcass', for: 'carcass sides, partition, divider, slab and fronts' },
        { item: 'kreg-jig', qty: 1, step: 'carcass' },
        { item: 'kreg-screws', qty: 1, step: 'carcass' },
        { item: 'l-brackets', qty: 1, step: 'carcass', for: 'carcass to the floor plywood' },
        { item: 'slides-26', qty: 1, step: 'slab', for: 'kitchen slab' },
        { item: 'slides-22', qty: 2, step: 'drawers', for: 'two aisle drawers' },
        { item: 'ply-half', qty: 2, step: 'drawers', for: 'drawer boxes and the rear shelf' },
        { item: 'magnets', qty: 30, step: 'drawers', for: 'printed catches' },
      ],
      steps: [
        {
          id: 'carcass', phase: 'furniture', order: 10, view: 'rear', hours: 8, needs: ['floor-vinyl', 'wells', 'wall-panels'],
          title: 'Carcass between the wheel wells',
          how: [
            { text: `Two 3/4" birch sides ${fmtIn(lower.beamBottom)} tall and ${fmtIn(g.p.zoneDepth)} deep, one against each wheel well box.`, show: ['carcass'] },
            { text: `A cross partition ${fmtIn(partition.d0)} from the rear doors. The middle bed beam sits on it, so its top must be exactly at ${fmtIn(lower.beamBottom)}.`, show: ['partition'] },
            { text: 'A center divider between the two front drawers, and the fixed shelf above the stove bay.', show: ['divider', 'shelf'] },
            { text: 'Angle brackets into the floor plywood, screws into the wheel well boxes. Nothing into the steel.', show: ['@anchors:carcass'] },
          ],
          check: 'The partition top and both ledger tops are in one level plane.',
        },
        {
          id: 'slab', phase: 'furniture', order: 80, view: 'rear', hours: 5, needs: ['carcass', 'deck'],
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
          title: 'Two aisle drawers',
          how: [
            { text: `Boxes ${fmtIn(drawers.boxW)} wide, ${fmtIn(drawers.len)} long, ${fmtIn(drawers.boxH)} tall in 1/2" plywood, pocket screwed and glued.`, show: ['drawer'] },
            { text: 'Locking slides, so they stay shut on hills.', show: ['drawer'] },
            { text: 'Fronts in 3/4" birch, flush with the carcass.', show: ['drawer-front'] },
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
    for (const x of [-g.p.betweenWells / 6, g.p.betweenWells / 6]) b.add('center-leg', 'lumber', x - 0.75, x + 0.75, 0, lower.beamBottom, mid.d0, mid.d0 + 3.5);
    b.at('garage');
    const trackLen = Math.floor((zone.d1 - zone.d0 - 4) / 12) * 12;
    for (const s of SIDES) b.add('l-track', 'metal', s * (g.p.betweenWells / 2 - 3), s * (g.p.betweenWells / 2 - 2), 0, 0.4, zone.d0 + 2, zone.d0 + 2 + trackLen);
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
          title: 'Two legs for the middle beam',
          how: [
            { text: `Two 2x4 legs ${fmtIn(lower.beamBottom)} long, a third of the way in from each wheel well.`, show: ['center-leg'] },
            { text: 'Angle brackets into the floor plywood. The middle beam screws to their tops.', show: ['center-leg'] },
          ],
        },
        {
          id: 'garage', phase: 'furniture', order: 80, view: 'rear', hours: 2, needs: ['deck'],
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
