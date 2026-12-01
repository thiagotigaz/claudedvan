import { boxes, runFeet } from '../engine/geom';
import { defineModule, type Fixture, type Pt, type Run } from '../engine/types';
import { fmtIn } from '../model/format';
import { router } from './route';

/**
 * PEX from the galley tank to every water fixture, run low in the driver wall and over the
 * wheel well, capped. A through-floor drain under the sink and a fill port in the body.
 */
export const PEX_ROUGHIN = defineModule({
  id: 'pex-roughin',
  slot: 'plumbing',
  name: 'PEX rough-in',
  blurb: 'Cold and hot PEX from the galley tank, low in the driver wall, to the sink and a rinse valve at the rear doors. Drain hole and fill port cut now. Everything capped until the galley goes in.',
  requires: ['galley'],
  params: {
    rinse: { kind: 'choice', value: 'no', label: 'Rinse valve at the rear doors', choices: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }], note: 'Water at the kitchen slab. Its line passes behind the electrical bay: sleeve it and keep every fitting out of that bay.' },
    low: { value: 8, source: 'design', label: 'Height of the water lines in the wall', step: 0.5 },
  },
  build: (ctx, v) => {
    const { g, p } = ctx;
    const tank = ctx.fixtures.find((f) => f.id === 'tank');
    if (!tank) return {};
    const sink = ctx.fixtures.find((f) => f.id === 'sink-cold');
    const own: Fixture[] = [];
    if (v.rinse === 'yes') own.push({ id: 'rinse', label: 'Rinse valve at the rear doors', system: 'cold', step: 'layout', x: -(g.halfAt(34) - 0.25), h: 34, d: 3 });
    const targets = [...ctx.fixtures.filter((f) => (f.system === 'cold' || f.system === 'hot') && f.id !== 'tank'), ...own];

    const { well } = g;
    const over = well.h + 2;
    const route = (f: Fixture, dh: number): Pt[] => {
      const r = router(g, p.interiorHeight).start(-1, v.low + dh, tank.d, [tank.x, tank.h + dh, tank.d]);
      const goingBack = f.d < tank.d;
      const crosses = goingBack ? tank.d > well.d0 && f.d < well.d1 : false;
      if (crosses) {
        r.along(well.d1 + 3).to(over + dh).along(Math.max(f.d, well.d0 - 3));
        if (f.d < well.d0 - 3) r.to(v.low + dh).along(f.d);
      } else r.along(f.d);
      return r.to(f.h).end([f.x, f.h, f.d]);
    };
    const runs: Run[] = targets.map((f) => ({
      id: `run-${f.id}`, system: f.system, label: `${f.system === 'hot' ? 'Hot' : 'Cold'} PEX to ${f.label.toLowerCase()}`, from: 'Fresh tank', to: f.label, step: 'plumbing', item: 'pex',
      pts: route(f, f.system === 'hot' ? 1 : 0),
    }));
    const fill: Fixture = { id: 'fill', label: 'Fill port', note: 'In the driver-side body, above the tank.', system: 'fill', step: 'layout', x: -g.shell.skinAt(26), h: 26, d: tank.d };
    runs.push({ id: 'run-fill', system: 'fill', label: 'Fill hose', from: fill.label, to: 'Fresh tank', step: 'plumbing', item: 'fill-port', pts: [[fill.x, fill.h, fill.d], [-(g.halfAt(20) + 1), 20, tank.d], [tank.x, tank.h + 3, tank.d]] });

    const b = boxes('drain-hole');
    if (sink) b.add('drain', 'metal', sink.x - 1, sink.x + 1, -g.floor.top - 3, 0.5, sink.d - 1, sink.d + 1);
    const pexFt = runs.filter((r) => r.item === 'pex').reduce((s, r) => s + runFeet(r), 0);

    return {
      solids: b.out,
      fixtures: [...own, fill],
      runs,
      bom: [
        { item: 'drain-fitting', qty: 1, step: 'drain-hole' },
        { item: 'pex', qty: 1, step: 'plumbing', for: `${pexFt} ft of 200 ft` },
        { item: 'sharkbite', qty: 1, step: 'plumbing', for: 'elbows, caps and shutoffs' },
        { item: 'pex-cutter', qty: 1, step: 'plumbing' },
        { item: 'pipe-insulation', qty: Math.ceil(pexFt / 6), step: 'plumbing', for: '6 ft sticks' },
        { item: 'fill-port', qty: 1, step: 'plumbing' },
      ],
      steps: [
        {
          id: 'drain-hole', phase: 'floor', order: 12, view: 'under', hours: 2, needs: ['layout'],
          title: 'Drain hole under the sink',
          how: [
            { text: 'Check underneath first, as for the post holes.', show: ['drain'] },
            { text: 'Hole-saw the floor under the future sink for the drain fitting. Paint the edge.', show: ['drain'] },
            { text: 'Fit the fitting with sealant and cap it. The grey tank and valve hang under it later.', show: ['drain'] },
          ],
        },
        {
          id: 'plumbing', phase: 'rough', order: 50, view: 'side', hours: 5, needs: ['insulate', 'wells', 'drain-hole'],
          title: 'Water lines and fill port',
          why: 'Water runs low and wires run high, so a leak never drips on a connection.',
          how: [
            { text: `Cold (blue) and hot (red) PEX from the tank spot, in the driver wall at ${fmtIn(v.low)}, rising over the wheel well.`, show: ['@runs:cold', '@runs:hot'] },
            { text: `Stubs at: ${targets.map((f) => f.label.toLowerCase()).join(', ')}. Cap every stub.`, show: ['@runs:cold', '@runs:hot'] },
            { text: 'Foam pipe insulation on every run, clipped to the pillars every 16".', show: ['@runs:cold', '@runs:hot'] },
            { text: 'Cut the fill port hole in the body above the tank, fit the port with butyl and sealant, and run the hose down to the tank spot.', show: ['run-fill', 'fill'] },
          ],
          check: 'Pressure test passes in the test step before closing.',
        },
      ],
      info: { drain: { name: 'Drain fitting', note: 'Through the floor under the sink. Grey tank hangs below later.', items: ['drain-fitting'] } },
    };
  },
});
