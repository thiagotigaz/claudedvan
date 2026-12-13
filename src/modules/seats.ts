import { boxes } from '../engine/geom';
import { CITES, defineModule, type FloorHole } from '../engine/types';
import { fmtIn } from '../model/format';

/** Two-seat bench, inches: width across the van, seat height, seat depth, back height above the floor. */
const BENCH = { w: 42, seat: 18, depth: 18, back: 40 };

/**
 * A two-seat bench with its belts in its own frame, whose back folds flat into a bed. It replaces the
 * van's 2nd-row bench in the same place, behind the front seats, on the driver side.
 */
export const BENCH_FOLD = defineModule({
  id: 'bench-fold',
  slot: 'seats',
  name: 'Folding bench, two belted seats',
  // two in front and two on the bench, as its belted-seats check says
  seats: 4,
  blurb: 'A two-seat bench with shoulder belts in its own frame, in place of the factory bench. The back folds down flat into a bed or a lounge, so the front of the van works by day and sleeps one more at night.',
  params: {
    anchors: {
      kind: 'choice', value: 'factory', label: 'What it bolts to',
      choices: [{ id: 'factory', label: 'Ford\'s 2nd-row seat anchors (crew and passenger vans)' }, { id: 'drill', label: 'New holes through the floor, with backing plates' }],
      note: 'A crew or passenger van has Ford\'s 2nd-row seat anchors: use them if the new bench fits. A cargo van has none: drill new holes with steel backing plates, and look underneath before each one, as for the post feet.',
    },
    folded: { value: 72, min: BENCH.depth, source: 'estimate', label: 'Folded length, front of the seat to the end of the bed', step: 1, note: 'Guess: take it from the maker\'s drawing before you buy. Set it to the seat depth for a back that only folds down onto the seat, as a table.' },
  },
  build: (ctx, v) => {
    const { g } = ctx;
    const L = g.shell.length;
    const x0 = -g.shell.pillarAt(0) + 2;
    const x1 = x0 + BENCH.w;
    const d0 = L + 2;
    const d1 = d0 + BENCH.depth;
    const b = boxes('bench');
    for (const x of [x0 + 2, x1 - 3]) b.add('bench-frame', 'metal', x, x + 1, 0, BENCH.seat - 4, d0 + 1, d1 - 1);
    b.add('bench', 'mattress', x0, x1, BENCH.seat - 4, BENCH.seat, d0, d1);
    b.add('bench', 'mattress', x0, x1, BENCH.seat, BENCH.back, d0, d0 + 4);

    // folded flat, the back lies down toward the rear of the van at seat height: anything taller
    // in that strip is in the way. Judged once every module has placed its parts.
    const fold = { x0, x1, d0: d1 - v.folded, d1 };

    const drill = v.anchors === 'drill';
    const holes: FloorHole[] = drill
      ? [x0 + 2.5, x1 - 2.5].flatMap((x) => [d0 + 2, d1 - 2].map((d, i) => ({ id: `bench-bolt-${x}-${i}`, label: 'Bench bolts', step: 'bench-holes', x, d })))
      : [];
    const showBolts = drill ? ['bench-frame'] : [];

    // the bench USB, for the kids while driving: on the driver wall beside the seat, a belted arm's
    // reach above the cushion. The galley modules only publish one when there is no seats module.
    const usbH = BENCH.seat + 8;
    const usb = { id: 'usb-bench', label: 'USB, bench', note: 'For the kids while driving.', system: 'dc' as const, cable: 'wire-14-2', fitting: 'usb-socket', draw: { amps: 3, source: 'estimate', note: 'A dual fast-charge USB socket at about 36 W; the catalog row gives no input current.', drop: 3 } as const, step: 'layout', x: -(g.halfAt(usbH) - 0.25), h: usbH, d: (d0 + d1) / 2 };

    return {
      solids: b.out,
      fixtures: [usb],
      holes,
      checks: [
        {
          id: 'belted-seats', group: 'safety', sources: [CITES['F-207'], CITES['F-208'], CITES['F-209'], CITES['F-210']],
          label: 'Belted seats', value: '4', status: 'ok', detail: 'Two in front and two on the bench, each with a shoulder belt in the bench frame.',
        },
        {
          id: 'bench-crash', group: 'safety', sources: [CITES['F-207'], CITES['F-209'], CITES['F-210'], CITES['F-225']],
          label: 'Bench crash test', value: 'ask the maker', status: 'warn',
          detail: 'The listing names no crash test. Before buying, ask for its test documents for the seat, the belts and their anchors (FMVSS 207, 209 and 210 in the US), and check car seats fit: a belt that locks, or LATCH anchors.',
        },
      ],
      settle: ({ solids }) => {
        const inWay = [...new Set(solids.filter((s) => s.part !== 'bench' && s.part !== 'bench-frame' && s.kind !== 'mark' && !s.layer && !s.move && s.x1 > fold.x0 && s.x0 < fold.x1 && s.d1 > fold.d0 && s.d0 < fold.d1 && s.h1 > BENCH.seat - 1 && s.h0 < BENCH.seat + 6).map((s) => s.part))];
        return {
          checks: [{
            id: 'bench-fold-room', label: 'Room to fold the bench flat', value: inWay.length ? 'blocked' : 'clear', status: inWay.length ? 'warn' : 'ok',
            detail: inWay.length
              ? `Folded flat it reaches back to ${fmtIn(Math.max(0, fold.d0))} from the rear doors, over: ${inWay.join(', ')}. Fold it only partly (a lounge, or a table), or keep that strip clear.`
              : `Folded flat it reaches back to ${fmtIn(Math.max(0, fold.d0))} from the rear doors, clear of everything there.`,
          }],
        };
      },
      bom: [
        { item: 'bench-fold-2', qty: 1, step: 'bench' },
        ...(drill ? [{ item: 'bench-hardware', qty: 1, step: 'bench-holes', for: 'eight bolts and four backing plates' }] : []),
      ],
      info: {
        bench: { name: 'Folding 2nd-row bench', note: 'Two belted seats; the back folds flat into a bed.', items: ['bench-fold-2'] },
        'bench-frame': { name: 'Bench frame', note: drill ? 'Bolted through the floor to steel plates.' : 'Bolted to Ford\'s 2nd-row seat anchors.' },
      },
      extend: [{ step: 'layout', how: [{ text: `Mark the bench: ${fmtIn(BENCH.w)} wide from ${fmtIn(2)} off the driver wall, its back ${fmtIn(2)} ahead of the build area, and its folded length back to ${fmtIn(Math.max(0, fold.d0))} from the rear doors. Keep that strip clear of anything taller than the seat.`, show: ['bench'], view: 'top' }] }],
      steps: [
        ...(drill
          ? [{
              id: 'bench-holes', phase: 'floor' as const, order: 11, view: 'under' as const, hours: 2, needs: ['layout'],
              tools: ['drill', 'step-drill', 'socket-set'],
              title: 'Holes for the bench feet',
              how: [
                { text: 'Set the bench\'s base plates on the floor where the layout marks put them, or use the maker\'s template.', show: showBolts },
                { text: 'Drill a 1/8" pilot at each hole from inside. Push a wire through and find it from underneath before opening it up.', show: showBolts },
                { text: 'Open each hole to the bolt size, deburr, and prime the bare edge. Steel backing plates go underneath, as for the post feet.', show: showBolts },
                { text: 'The passenger-side holes sit within an inch of Ford\'s precautionary zone over the fuel tank (the "Floor holes clear of the fuel tank" check gives the numbers). Look underneath for the tank, its straps, lines and wiring before opening each hole.', show: showBolts },
              ],
            }]
          : []),
        {
          id: 'bench', phase: 'furniture', order: 5, view: 'aisle', hours: 3, needs: ['floor-vinyl', ...(drill ? ['bench-holes'] : [])],
          tools: ['socket-set', 'torque-wrench', 'helper'],
          title: 'Fit the folding bench',
          how: [
            { text: 'Unbolt the old bench and keep its bolts.', show: ['bench'] },
            { text: drill ? 'Bolt the new bench through the floor to its backing plates, with the maker\'s bolts.' : 'Bolt the new bench to Ford\'s 2nd-row seat anchors with the maker\'s bolts or Ford\'s own.', show: ['bench', 'bench-frame'] },
            { text: 'Torque every bolt to the maker\'s figure, and mark each with paint so you see if one turns.', show: ['bench-frame'] },
            { text: 'Buckle and pull every belt hard. Fold the bench flat and back three times: it must latch upright on its own.', show: ['bench'] },
          ],
          check: 'Every belt locks when yanked, and the back latches upright without help.',
        },
      ],
    };
  },
});
