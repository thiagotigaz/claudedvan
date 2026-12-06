import { boxes } from '../engine/geom';
import { defineModule } from '../engine/types';
import { fmtIn } from '../model/format';

const HOLE = 14;

/** A roof fan in a 14" square hole. Cut before the ceiling goes in. */
export const MAXXFAN = defineModule({
  id: 'maxxfan',
  slot: 'vent',
  name: 'MaxxFan Deluxe',
  blurb: 'A 14" roof fan with a rain cover, so it can run in the rain and while you drive. Cut the hole before anything goes on the ceiling.',
  params: {
    at: { value: 68, source: 'design', label: 'Fan near, from the rear doors', note: 'Moves to the middle of the nearest gap between roof bows that fits the hole.', step: 1 },
  },
  build: ({ p, g }, v) => {
    const top = g.shell.roof + 2.5;
    // the hole must sit between two roof bows, never through one
    const { pillars, pillarW, length } = g.shell;
    const gaps = pillars.map((d, i) => [d + pillarW / 2, (pillars[i + 1] ?? length) - pillarW / 2]).filter(([a, b]) => b - a >= HOLE + 2);
    const gap = gaps.sort((x, y) => Math.abs((x[0] + x[1]) / 2 - v.at) - Math.abs((y[0] + y[1]) / 2 - v.at))[0];
    const at = gap ? (gap[0] + gap[1]) / 2 : v.at;
    const b = boxes('fan');
    b.add('fan', 'metal', -HOLE / 2, HOLE / 2, p.interiorHeight - 0.5, top, at - HOLE / 2, at + HOLE / 2);
    b.add('fan', 'metal', -9, 9, top, top + 4, at - 10, at + 9);
    return {
      solids: b.out,
      loads: [{ id: 'fan', label: 'Roof fan', watts: 18, hoursPerDay: 8, step: 'fan' }],
      fixtures: [{ id: 'fan-power', label: 'Roof fan power', system: 'dc', cable: 'wire-14-2', draw: { amps: 1.5, source: 'estimate', note: 'The 18 W the energy budget uses, at 12 V; the catalog row gives no peak current.', drop: 3 }, step: 'layout', x: HOLE / 2, h: p.interiorHeight, d: at }],
      checks: [{ id: 'fan-gap', label: 'Fan hole between roof bows', value: gap ? `${fmtIn(gap[1] - gap[0])} gap` : 'no gap', status: gap ? 'ok' : 'fail', detail: `The ${fmtIn(HOLE)} hole needs a gap between bows at least ${fmtIn(HOLE + 2)} wide.` }],
      steps: [
        {
          id: 'fan', phase: 'prep', order: 35, view: 'top', hours: 4, needs: ['layout'],
          title: 'Cut the fan hole and fit the fan',
          why: 'Cutting it later means cutting through a finished ceiling.',
          how: [
            { text: `Mark a ${fmtIn(HOLE)} square centered ${fmtIn(at)} from the rear doors, in the gap between two roof bows. Check from inside that no bow or wire is under it.`, show: ['fan'] },
            { text: 'Drill the corners from inside, then cut with a jigsaw and a metal blade, from the roof.', show: ['fan'] },
            { text: 'File the edge, paint it with primer, let it dry.', show: ['fan'] },
            { text: 'Butyl tape under the flange, screws, then self-leveling lap sealant over every screw and the flange edge.', show: ['fan'] },
          ],
          check: 'Hose test it before the ceiling goes in.',
          tools: ['drill', 'step-drill', 'jigsaw', 'metal-blades', 'deburr', 'caulk-gun', 'ladder'],
        },
      ],
      bom: [
        { item: 'maxxfan', qty: 1, step: 'fan' },
        { item: 'butyl-tape', qty: 1, step: 'fan' },
        { item: 'dicor', qty: 2, step: 'fan' },
        { item: 'step-drill', qty: 1, step: 'fan', for: 'fan corners, rivnuts and wire holes' },
      ],
      info: { fan: { name: 'MaxxFan Deluxe', note: 'Roof fan with a rain cover.', items: ['maxxfan', 'butyl-tape', 'dicor'] } },
    };
  },
});
