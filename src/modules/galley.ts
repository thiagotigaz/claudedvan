import { boxes } from '../engine/geom';
import { defineModule } from '../engine/types';
import { fmtIn } from '../model/format';

/**
 * A galley built later. Phase 1 only reserves its footprint and runs the wires and
 * water it will need, so the walls never have to open again.
 */
export const GALLEY_LATER = defineModule({
  id: 'galley-later',
  slot: 'galley',
  name: 'Galley, built later',
  blurb: 'Reserves a counter on the driver side ahead of the bed, and asks for its fridge, pump, socket and sink lines now, before the walls close.',
  params: {
    length: { value: 36, source: 'design', label: 'Counter length', step: 1 },
    depth: { value: 22, source: 'design', label: 'Counter depth', step: 1 },
    height: { value: 36, source: 'design', label: 'Counter height', step: 0.5 },
    gapToSeat: { value: 3, source: 'design', label: 'Gap to the bench behind the driver', step: 0.5 },
  },
  build: ({ p, g }, v) => {
    const d1 = g.shell.length - v.gapToSeat;
    const d0 = d1 - v.length;
    const x0 = -p.widthLow / 2;
    const x1 = x0 + v.depth;
    const b = boxes('layout');
    b.add('galley', 'future', x0, x1, 0, v.height, d0, d1);
    const wall = (h: number) => -(g.halfAt(h) - 0.25);
    const sinkX = x0 + v.depth / 2;
    return {
      solids: b.out,
      fixtures: [
        { id: 'fridge', label: 'Fridge', system: 'dc', cable: 'wire-10-2', fitting: 'socket-12v', step: 'layout', x: wall(6), h: 6, d: d0 + 10 },
        { id: 'pump', label: 'Water pump', system: 'dc', cable: 'wire-10-2', step: 'layout', x: wall(4), h: 4, d: d1 - 8 },
        { id: 'usb-galley', label: 'USB, galley', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d0 + 6 },
        { id: 'usb-bench', label: 'USB, bench', note: 'For the kids while driving.', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', step: 'layout', x: wall(30), h: 30, d: g.shell.length - 2 },
        { id: 'ac-galley', label: '120V outlet, galley', system: 'ac', cable: 'wire-12-3', fitting: 'ac-outlet', step: 'layout', x: wall(v.height + 6), h: v.height + 6, d: d1 - 6 },
        { id: 'sink-cold', label: 'Sink cold line', system: 'cold', step: 'layout', x: sinkX, h: v.height - 10, d: (d0 + d1) / 2 },
        { id: 'sink-hot', label: 'Sink hot line', note: 'Capped until there is a water heater.', system: 'hot', step: 'layout', x: sinkX + 1, h: v.height - 10, d: (d0 + d1) / 2 },
        { id: 'tank', label: 'Fresh water tank', note: 'Under the counter. Every water line starts here.', system: 'cold', step: 'layout', x: x0 + 8, h: 8, d: d0 + 18 },
      ],
      loads: [{ id: 'fridge', label: 'Fridge', watts: 45, hoursPerDay: 10 }, { id: 'pump', label: 'Water pump', watts: 50, hoursPerDay: 0.25 }, { id: 'usb-galley', label: 'USB charging', watts: 10, hoursPerDay: 2 }],
      bom: [
        { item: 'fresh-tank', qty: 1, step: 'galley', later: true },
        { item: 'grey-tank', qty: 1, step: 'galley', later: true },
      ],
      extend: [{ step: 'layout', how: [{ text: `Tape the galley footprint on the driver side: ${fmtIn(v.length)} long, ${fmtIn(v.depth)} deep, ending ${fmtIn(v.gapToSeat)} behind the bench. Mark the sink center: the drain hole goes under it.`, show: ['galley'], view: 'top' }] }],
      steps: [
        {
          id: 'galley', phase: 'finish', order: 50, view: 'aisle', hours: 0, needs: ['wall-panels'],
          title: 'Galley, later',
          why: 'Not built in this phase. Its wires and water lines are already in the walls, so it bolts in without opening anything.',
          how: [
            { text: `Counter ${fmtIn(v.length)} long, ${fmtIn(v.depth)} deep, ${fmtIn(v.height)} high on the driver side, ending ${fmtIn(v.gapToSeat)} behind the bench.`, show: ['galley'] },
            { text: 'Fresh tank and pump underneath, sink over the drain stub, fridge at the rear end.', show: ['tank', 'pump', 'drain', 'fridge'] },
          ],
        },
      ],
      info: { galley: { name: 'Galley, later', note: 'Space reserved. The wires and water lines it needs are run now.' } },
    };
  },
});
