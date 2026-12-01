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
      // a stub on the passenger side: down to the floor here, across under the floor, up the far wall
      if (f.x > 0) return r.to(0.5).done();
      return r.to(f.h).end([f.x, f.h, f.d]);
    };
    const runs: Run[] = [];
    // water never crosses the aisle in the open or over the ceiling: it crosses in a rib valley under the floor
    const valley = -g.floor.top + g.floor.rib / 2;
    const wallX = (s: number, h: number) => s * (g.shell.pillarAt(h) + 0.4);
    const crossings: Fixture[] = [];
    for (const f of targets) {
      const dh = f.system === 'hot' ? 1 : 0;
      const kind = f.system === 'hot' ? 'Hot' : 'Cold';
      runs.push({ id: `run-${f.id}`, system: f.system, label: `${kind} PEX to ${f.label.toLowerCase()}`, from: 'Fresh tank', to: f.label, step: 'plumbing', item: 'pex', pts: route(f, dh) });
      if (f.x <= 0) continue;
      crossings.push(f);
      const d = f.d + dh;
      runs.push({ id: `run-${f.id}-floor`, system: f.system, label: `${kind} PEX under the floor to ${f.label.toLowerCase()}`, from: 'Driver wall', to: 'Passenger wall', step: 'floor-pex', item: 'pex', pts: [[wallX(-1, 0), 0.5, d], [wallX(-1, 0), valley, d], [wallX(1, 0), valley, d], [wallX(1, 0), 0.5, d]] });
      runs.push({ id: `run-${f.id}-riser`, system: f.system, label: `${kind} PEX up to ${f.label.toLowerCase()}`, from: 'Floor', to: f.label, step: 'plumbing', item: 'pex', pts: [[wallX(1, 0), 0.5, d], [wallX(1, f.h), f.h, d], [f.x, f.h, f.d]] });
    }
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
        ...(crossings.length
          ? [{
              id: 'floor-pex', phase: 'floor' as const, order: 18, view: 'top' as const, hours: 2, needs: ['layout', 'drain-hole'],
              title: 'Water lines across the floor',
              why: 'The bathroom is on the other side of the aisle. The only hidden way across is under the floor, and the floor goes down next.',
              how: [
                { text: `Lay ${crossings.length === 1 ? 'a PEX line' : `${crossings.length} PEX lines`} across the van in a rib valley at ${crossings.map((f) => fmtIn(f.d)).join(' and ')} forward of the doors, up into each wall cavity.`, show: crossings.map((f) => `run-${f.id}-floor`) },
                { text: 'Sleeve them in foam pipe insulation, cap both ends, and pressure test before the foam goes over them. A leak found later means lifting the floor.', show: crossings.map((f) => `run-${f.id}-floor`) },
                'Mark the line on the wall at both ends so no screw ever finds it.',
              ],
            }]
          : []),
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
