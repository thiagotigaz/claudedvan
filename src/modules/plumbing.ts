import { boxes, runFeet } from '../engine/geom';
import { defineModule, type Fixture, type Run } from '../engine/types';
import { fmtIn } from '../model/format';
import { router, sideName } from './route';

/**
 * PEX from the galley tank to every water fixture, run low in the tank's wall and over the
 * wheel well, capped. A stub across the aisle gets its line under the floor, in a rib valley.
 * Hot lines start at a fixture with id `water-heater` when a module adds one, otherwise at the
 * tank, capped. A through-floor drain under the sink and a fill port in the body.
 */
export const PEX_ROUGHIN = defineModule({
  id: 'pex-roughin',
  slot: 'plumbing',
  name: 'PEX rough-in',
  blurb: 'Cold and hot PEX from the galley tank, low in the wall on the tank side, to the sink and a rinse valve at the rear doors. Drain hole and fill port cut now. Everything capped until the galley goes in.',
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
    const heater = ctx.fixtures.find((f) => f.id === 'water-heater');
    // which wall a point belongs to: the sign of x, driver side when it sits on the center line
    const sideOf = (x: number) => (x > 0 ? 1 : -1);
    const ts = sideOf(tank.x);
    const own: Fixture[] = [];
    if (v.rinse === 'yes') own.push({ id: 'rinse', label: 'Rinse valve at the rear doors', system: 'cold', step: 'layout', x: ts * (g.halfAt(34) - 0.25), h: 34, d: 3 });
    const notStub = new Set(['tank', 'tank-2', 'water-heater', 'grey-tank']);
    const targets = [...ctx.fixtures.filter((f) => (f.system === 'cold' || f.system === 'hot') && !notStub.has(f.id)), ...own];

    const { well } = g;
    const over = well.h + 2;
    // along the wall, water runs at `low`, except beside the wheel tub, where it runs over it
    const [wellRear, wellFront] = [well.d0 - 3, well.d1 + 3];
    const besideWell = (d: number) => d > wellRear && d < wellFront;
    const level = (d: number) => (besideWell(d) ? over : v.low);
    /** Along the wall from `from` to `to`, rising over the wheel tub and dropping back down past it. */
    const lowAlong = (r: ReturnType<typeof router>, from: number, to: number, dh: number) => {
      const dir = Math.sign(to - from);
      const edges = [wellRear, wellFront].filter((e) => (e - from) * dir >= 0 && (to - e) * dir > 0).sort((a, b) => (a - b) * dir);
      for (const e of edges) r.along(e).to(level(e + dir * 0.01) + dh);
      return r.along(to);
    };
    // where a line can drop to the floor: anywhere but beside the wheel tub, which fills the wall down there
    const dropAt = (d: number) => (!besideWell(d) ? d : d - wellRear < wellFront - d ? wellRear : wellFront);
    const runs: Run[] = [];
    // water never crosses the aisle in the open or over the ceiling: it crosses in a rib valley under the floor
    const valley = -g.floor.top + g.floor.rib / 2;
    const wallX = (s: number, h: number) => s * (g.shell.pillarAt(h) + 0.4);
    const crossings: number[] = [];
    /**
     * One water line from a source (tank or heater) to a fixture: low along the source's wall and
     * up to it. A fixture across the aisle gets three runs: down to the floor, across under it in a
     * rib valley, and up the far wall.
     */
    const lay = (src: Fixture, srcName: string, f: Fixture, id: string, label: string) => {
      const dh = f.system === 'hot' ? 1 : 0;
      const kind = f.system === 'hot' ? 'Hot' : 'Cold';
      const s = sideOf(src.x);
      const r = router(g, p.interiorHeight).start(s, level(src.d) + dh, src.d, [src.x, src.h + dh, src.d]);
      if (sideOf(f.x) === s) {
        runs.push({ id, system: f.system, label: `${kind} PEX to ${label}`, from: srcName, to: f.label, step: 'plumbing', item: 'pex', pts: lowAlong(r, src.d, f.d, dh).to(f.h).end([f.x, f.h, f.d]) });
        return;
      }
      const d = dropAt(f.d) + dh;
      crossings.push(d);
      runs.push({ id, system: f.system, label: `${kind} PEX to ${label}`, from: srcName, to: f.label, step: 'plumbing', item: 'pex', pts: lowAlong(r, src.d, d, dh).to(0.5).done() });
      runs.push({ id: `${id}-floor`, system: f.system, label: `${kind} PEX under the floor to ${label}`, from: `${sideName(s)} wall`, to: `${sideName(-s)} wall`, step: 'floor-pex', item: 'pex', pts: [[wallX(s, 0), 0.5, d], [wallX(s, 0), valley, d], [wallX(-s, 0), valley, d], [wallX(-s, 0), 0.5, d]] });
      const up = router(g, p.interiorHeight).start(-s, 0.5, d).to(level(d) + dh);
      runs.push({ id: `${id}-riser`, system: f.system, label: `${kind} PEX up to ${label}`, from: 'Floor', to: f.label, step: 'plumbing', item: 'pex', pts: lowAlong(up, d, f.d, dh).to(f.h).end([f.x, f.h, f.d]) });
    };
    // a second tank on the other wheel well is joined to the first under the floor
    const tank2 = ctx.fixtures.find((f) => f.id === 'tank-2');
    if (tank2) lay(tank, 'Fresh tank', { ...tank2, system: 'cold' }, 'run-tank-crossover', 'the second tank');
    // the pump pulls from the tank: it gets a feed line when the tank is not right beside it
    const pump = ctx.fixtures.find((f) => f.id === 'pump');
    if (pump && (sideOf(pump.x) !== ts || Math.abs(pump.d - tank.d) > 36)) lay(tank, 'Fresh tank', { ...pump, system: 'cold' }, 'run-pump-feed', 'the water pump');
    // the heater gets its cold feed from the tank, then every hot line starts at the heater
    if (heater) lay(tank, 'Fresh tank', { ...heater, system: 'cold' }, 'run-heater-feed', 'the water heater');
    for (const f of targets) {
      const src = f.system === 'hot' && heater ? heater : tank;
      lay(src, src === heater ? 'Water heater' : 'Fresh tank', f, `run-${f.id}`, f.label.toLowerCase());
    }
    const fill: Fixture = { id: 'fill', label: 'Fill port', note: `In the ${sideName(ts)}-side body, above the tank.`, system: 'fill', step: 'layout', x: ts * g.shell.skinAt(26), h: 26, d: tank.d };
    runs.push({ id: 'run-fill', system: 'fill', label: 'Fill hose', from: fill.label, to: 'Fresh tank', step: 'plumbing', item: 'fill-port', pts: [[fill.x, fill.h, fill.d], [ts * (g.halfAt(20) + 1), 20, tank.d], [tank.x, tank.h + 3, tank.d]] });

    const b = boxes('drain-hole');
    if (sink) b.add('drain', 'metal', sink.x - 1, sink.x + 1, -g.floor.top - 3, 0.5, sink.d - 1, sink.d + 1);
    const pexFt = runs.filter((r) => r.item === 'pex').reduce((s, r) => s + runFeet(r), 0);

    return {
      solids: b.out,
      fixtures: [...own, fill],
      holes: sink ? [{ id: 'drain', label: 'Sink drain', step: 'drain-hole', x: sink.x, d: sink.d }] : [],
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
              tools: ['pex-cutter', 'tape-measure'],
              title: 'Water lines across the floor',
              why: 'Some water stubs are on the other side of the aisle from the water. The only hidden way across is under the floor, and the floor goes down next.',
              how: [
                { text: `Lay ${crossings.length === 1 ? 'a PEX line' : `${crossings.length} PEX lines`} across the van in a rib valley at ${[...new Set(crossings)].map((d) => fmtIn(d)).join(' and ')} forward of the doors, up into each wall cavity.`, show: runs.filter((r) => r.step === 'floor-pex').map((r) => r.id) },
                { text: 'Sleeve them in foam pipe insulation, cap both ends, and pressure test before the foam goes over them. A leak found later means lifting the floor.', show: runs.filter((r) => r.step === 'floor-pex').map((r) => r.id) },
                'Mark the line on the wall at both ends so no screw ever finds it.',
              ],
            }]
          : []),
        {
          id: 'drain-hole', phase: 'floor', order: 12, view: 'under', hours: 2, needs: ['layout'],
          tools: ['drill', 'hole-saw', 'jack-stands', 'headlamp', 'caulk-gun'],
          title: 'Drain hole under the sink',
          how: [
            { text: 'Check underneath first, as for the post holes.', show: ['drain'] },
            { text: 'Hole-saw the floor under the future sink for the drain fitting. Paint the edge.', show: ['drain'] },
            { text: 'Fit the fitting with sealant and cap it. The grey tank and valve hang under it later.', show: ['drain'] },
          ],
        },
        {
          id: 'plumbing', phase: 'rough', order: 50, view: 'side', hours: 5, needs: ['insulate', 'wells', 'drain-hole'],
          tools: ['pex-cutter', 'drill', 'hole-saw', 'caulk-gun'],
          title: 'Water lines and fill port',
          why: 'Water runs low and wires run high, so a leak never drips on a connection.',
          how: [
            { text: `Cold (blue) and hot (red) PEX from the ${heater ? 'tank and the water heater' : 'tank spot'}, in the ${sideName(ts)} wall at ${fmtIn(v.low)}, rising over the wheel well.${heater ? ' The heater gets a cold feed, and every hot line starts at it.' : ''}`, show: ['@runs:cold', '@runs:hot'] },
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
