import { boxes } from '../engine/geom';
import { defineModule, type Ctx } from '../engine/types';
import { VOLTS } from '../engine/energy';
import { fmtIn } from '../model/format';
import { bayOf } from './electrical';
import { sideName } from './route';

/** The middle of the gap between roof bows nearest to `want` that fits a hole and is clear of the roof fan. */
export function roofGap({ g, solids }: Pick<Ctx, 'g' | 'solids'>, want: number, hole: number) {
  const { pillars, pillarW, length } = g.shell;
  const fan = solids.filter((s) => s.part === 'fan');
  const taken = (a: number, b: number) => fan.some((s) => s.d1 > a && s.d0 < b);
  const gaps = pillars
    .map((d, i) => [d + pillarW / 2, (pillars[i + 1] ?? length) - pillarW / 2] as [number, number])
    .filter(([a, b]) => b - a >= hole + 2 && !taken(a, b));
  const gap = gaps.sort((x, y) => Math.abs((x[0] + x[1]) / 2 - want) - Math.abs((y[0] + y[1]) / 2 - want))[0];
  return { gap, at: gap ? (gap[0] + gap[1]) / 2 : want };
}

const HOLE = 14;

/**
 * A rooftop air conditioner that runs from the house battery. It needs its own hole in the
 * roof, cut with the fan's, and a short thick cable from the electrical bay, pulled with the
 * other wires. The battery to run it all night comes with the electrical system later.
 */
export const ROOF_AC_12V = defineModule({
  id: 'roof-ac-12v',
  slot: 'climate',
  name: '12V rooftop air conditioner',
  blurb: 'Runs off the house battery, so it cools while parked anywhere. Needs a big lithium battery and fast charging, both part of the electrical system later. Velit 2000R by default; swap for a Dometic RTX 2000 on the Budget page.',
  requires: ['electrical'],
  params: {
    at: { value: 84, source: 'design', label: 'Unit near, from the rear doors', note: 'Moves to the nearest gap between roof bows that the fan does not use.', step: 1 },
    amps: { value: 30, min: 5, source: 'estimate', label: 'Average draw while cooling, amps at 12V', note: 'Listings give 20 to 60 A. Depends on heat, insulation and the setting.', step: 1 },
    hours: { value: 8, min: 1, source: 'design', label: 'Hours you want it to run on battery', step: 1 },
  },
  build: (ctx, v) => {
    const { p, g } = ctx;
    const H = p.interiorHeight;
    const { gap, at } = roofGap(ctx, v.at, HOLE);
    const roofTop = g.shell.roof + 2.5;
    const b = boxes('ac-hole');
    b.add('roof-ac', 'metal', -15.75, 15.75, roofTop, roofTop + 7, at - 15.75, at + 15.75);
    b.at('ac-finish');
    b.add('ac-grille', 'metal', -11, 11, H - 2.5, H, at - 11, at + 11);
    const ah = Math.round(v.amps * v.hours);
    return {
      solids: b.out,
      fixtures: [{ id: 'ac-power', label: 'Air conditioner power', note: 'Pair of 4 AWG, fused at the battery.', system: 'main', cable: 'cable-4awg', draw: { amps: v.amps, source: 'estimate', note: 'The average draw you set above; listings give 20 to 60 A, so the peak may be higher.', drop: 3 }, step: 'layout', x: 0, h: H, d: at }],
      loads: [{ id: 'ac', label: 'Air conditioner', watts: v.amps * VOLTS, hoursPerDay: v.hours, step: 'ac-finish' }],
      // the 4 AWG pair's fuse is the 80 A `ac-fuse` in the bill of materials, at the battery
      power: [{ kind: 'feeder', id: 'ac-fuse', label: 'Air conditioner fuse, 80 A', item: 'ac-fuse', amps: v.amps, fuse: 80, wire: 'cable-4awg' }],
      checks: [
        { id: 'ac-gap', label: 'Air conditioner hole between roof bows', value: gap ? `${fmtIn(gap[1] - gap[0])} gap` : 'no gap', status: gap ? 'ok' : 'fail', detail: `Needs a gap at least ${fmtIn(HOLE + 2)} wide that the fan does not use.` },
        // with a battery bank picked, the energy budget checks this with the real numbers
        ...(ctx.has('power')
          ? []
          : [{
              id: 'ac-battery',
              label: 'Battery to run the air conditioner',
              value: `${ah} Ah`,
              status: 'warn' as const,
              detail: `${v.hours} h at ${v.amps} A. Plan a lithium bank of at least ${Math.ceil((ah * 1.25) / 100) * 100} Ah and alternator charging when the electrical system goes in.`,
            }]),
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the air conditioner hole on the ceiling, ${fmtIn(at)} forward of the doors, in a gap between roof bows away from the fan.`, show: ['roof-ac'], view: 'top' }] }],
      steps: [
        {
          id: 'ac-hole', phase: 'prep', order: 36, view: 'top', hours: 6, needs: ['layout', 'fan'],
          title: 'Cut the air conditioner hole and fit the roof unit',
          why: 'Like the fan, it goes in while the roof is bare. Two people: the unit is heavy and awkward on a high roof.',
          how: [
            { text: `Cut a ${fmtIn(HOLE)} square centered ${fmtIn(at)} from the rear doors, in the gap between two roof bows. Check from inside first.`, show: ['roof-ac'] },
            { text: 'Frame the opening from inside with wood glued to the roof skin, so the unit clamps onto something solid.', show: ['roof-ac'] },
            { text: 'Set the roof unit on its gasket, clamp it from inside, and seal every screw with lap sealant.', show: ['roof-ac'] },
          ],
          check: 'Hose test before the ceiling goes in.',
          tools: ['drill', 'step-drill', 'jigsaw', 'metal-blades', 'deburr', 'caulk-gun', 'ladder', 'helper'],
        },
        {
          id: 'ac-finish', phase: 'finish', order: 40, view: 'aisle', hours: 3, needs: ['ceiling-panels', 'wires'],
          tools: ['jigsaw', 'lug-crimper', 'heat-gun'],
          title: 'Fit the air conditioner grille and connect it',
          how: [
            { text: 'Cut the ceiling panel around the opening and fit the inside grille and controls.', show: ['ac-grille'] },
            { text: 'Connect the 4 AWG pair at the unit. At the bay it gets an 80 A fuse right at the battery, once the battery is in.', show: ['ac-power', 'run-ac-power'] },
          ],
        },
      ],
      bom: [
        { item: 'velit-2000r', qty: 1, step: 'ac-hole', for: 'roof unit and inside grille' },
        { item: 'butyl-tape', qty: 1, step: 'ac-hole' },
        { item: 'dicor', qty: 1, step: 'ac-hole' },
        { item: 'ac-fuse', qty: 1, step: 'ac-finish' },
      ],
      info: {
        'roof-ac': { name: 'Rooftop air conditioner', note: 'Roof unit over a 14" hole between roof bows.', items: ['velit-2000r'] },
        'ac-grille': { name: 'Air conditioner grille', note: 'Inside part, under the ceiling.', items: ['velit-2000r'] },
      },
    };
  },
});

/**
 * A regular RV rooftop air conditioner on 120V. Cheap and strong, but it only runs on shore
 * power or a generator, and it is tall.
 */
export const ROOF_AC_120V = defineModule({
  id: 'roof-ac-120v',
  slot: 'climate',
  name: '120V RV rooftop air conditioner',
  blurb: 'Much more cooling for much less money, but only on shore power or a generator: a battery cannot run it overnight. The roof unit stands about a foot tall.',
  requires: ['electrical'],
  params: {
    at: { value: 84, source: 'design', label: 'Unit near, from the rear doors', step: 1 },
  },
  build: (ctx, v) => {
    const { p, g } = ctx;
    const H = p.interiorHeight;
    const { gap, at } = roofGap(ctx, v.at, 14.25);
    const roofTop = g.shell.roof + 2.5;
    const bay = bayOf(ctx);
    const b = boxes('ac-hole');
    b.add('roof-ac', 'metal', -14, 14, roofTop, roofTop + 13, at - 20, at + 20);
    b.at('ac-finish');
    b.add('ac-grille', 'metal', -12, 12, H - 3, H, at - 14, at + 14);
    return {
      solids: b.out,
      fixtures: [
        { id: 'ac-power', label: 'Air conditioner power, 120V', note: 'Its own 15 A circuit from the inverter and shore power panel.', system: 'ac', cable: 'wire-12-3', draw: { amps: 13, source: 'estimate', note: 'The Dometic Brisk II row in the catalog says about 13 A at 120V; its link is a product-family page, not a spec sheet.', drop: 3 }, step: 'layout', x: 0, h: H, d: at },
        { id: 'shore', label: 'Shore power inlet', note: `${sideName(bay.side)[0].toUpperCase()}${sideName(bay.side).slice(1)} side, low, near the electrical bay.`, system: 'ac', cable: 'wire-10-3', fitting: 'shore-inlet', draw: { amps: 30, fuse: 30, source: 'estimate', note: 'The inlet in the catalog is rated 30 A; the row links to a search page, not a maker sheet.', drop: 3 }, step: 'layout', x: bay.side * (g.halfAt(12) - 0.25), h: 12, d: Math.max(4, g.well.d0 - 6) },
      ],
      checks: [
        { id: 'ac-gap', label: 'Air conditioner hole between roof bows', value: gap ? `${fmtIn(gap[1] - gap[0])} gap` : 'no gap', status: gap ? 'ok' : 'fail', detail: 'Needs a 16 1/4" gap between bows that the fan does not use.' },
        { id: 'ac-power-source', label: 'Air conditioner power', value: 'shore or generator', status: 'warn', detail: 'About 13 A at 120V. Plan campgrounds with hookups or a 2,500 W generator.' },
      ],
      extend: [{ step: 'layout', how: [{ text: `Mark the air conditioner hole on the ceiling, ${fmtIn(at)} forward of the doors, between roof bows. Mark the shore power inlet low on the ${sideName(bay.side)} side.`, show: ['roof-ac', 'shore'], view: 'top' }] }],
      steps: [
        {
          id: 'ac-hole', phase: 'prep', order: 36, view: 'top', hours: 6, needs: ['layout', 'fan'],
          tools: ['drill', 'step-drill', 'jigsaw', 'metal-blades', 'deburr', 'caulk-gun', 'ladder', 'helper'],
          title: 'Cut the air conditioner hole and fit the roof unit',
          how: [
            { text: `Cut a 14 1/4" square centered ${fmtIn(at)} from the rear doors, between two roof bows.`, show: ['roof-ac'] },
            { text: 'Frame the opening from inside, set the unit on its gasket, clamp it, and seal every screw.', show: ['roof-ac'] },
            { text: `Cut the shore power inlet hole low on the ${sideName(bay.side)} side and fit the inlet with butyl.`, show: ['shore'] },
          ],
          check: 'Hose test before the ceiling goes in. Measure the van height for parking garages.',
        },
        {
          id: 'ac-finish', phase: 'finish', order: 40, view: 'aisle', hours: 2, needs: ['ceiling-panels', 'wires'],
          tools: ['jigsaw'],
          title: 'Fit the air conditioner ceiling unit',
          how: [{ text: 'Cut the ceiling panel around the opening, fit the ceiling assembly and connect the 120V lead.', show: ['ac-grille', 'ac-power'] }],
        },
      ],
      bom: [
        { item: 'dometic-brisk2', qty: 1, step: 'ac-hole' },
        { item: 'butyl-tape', qty: 1, step: 'ac-hole' },
        { item: 'dicor', qty: 1, step: 'ac-hole' },
      ],
      info: {
        'roof-ac': { name: 'Rooftop air conditioner, 120V', note: 'Stands about 13" above the roof.', items: ['dometic-brisk2'] },
        'ac-grille': { name: 'Air conditioner ceiling unit', items: ['dometic-brisk2'] },
      },
    };
  },
});
