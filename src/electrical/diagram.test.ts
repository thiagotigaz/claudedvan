import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import type { PowerPart, Fixture, Run } from '../engine/types';
import { RECIPES, recipeById } from '../recipes';
import { circuits, type CircuitsInput, type OneLine } from './circuits';
import { branchStatus } from './status';
import { BOX_PAD, CHAR_EM, layoutWiring, MARK_W, MIN_BOX_W, wiringGraph, type Layout, type WiringGraph } from './diagram';

const family = RECIPES[0];
const shoreRecipe = JSON.parse(readFileSync('scripts/shots-shore.json', 'utf8'))['camper-workbench.builds'].builds[0].recipe as typeof family;

const builds: { name: string; recipe: typeof family }[] = [
  { name: 'family', recipe: family },
  { name: 'couple-transit', recipe: recipeById('couple-transit')! },
  { name: 'shore', recipe: shoreRecipe },
  { name: 'power station', recipe: withModule(family, 'power', 'power-station') },
];

// ---- synthetic inputs, as circuits.test.ts builds them ----
const run = (id: string, system: Run['system'], item: string, ft: number): Run => ({ id, system, label: id, from: 'a', to: 'b', step: 'wire', pts: [], item, ft });
const fixture = (id: string, system: Fixture['system'], amps: number): Fixture => ({ id, label: id, system, step: 'wire', x: 0, h: 0, d: 0, draw: { amps, source: 'spec', drop: 3 } });
const input = (over: Partial<CircuitsInput>): CircuitsInput => ({ runs: [], fixtures: [], power: [], van: {}, loads: [], ...over });

const noBattery = () => {
  const o = circuits(input({ runs: [run('run-fan', 'dc', 'wire-10-2', 10)], fixtures: [fixture('fan', 'dc', 2)] }));
  return { oneLine: o, power: [] as PowerPart[] };
};
const noSource = () => {
  const o = circuits(input({ runs: [run('run-outlet', 'ac', 'wire-10-3', 10)], fixtures: [fixture('outlet', 'ac', 5)] }));
  return { oneLine: o, power: [] as PowerPart[] };
};
const noTransfer = () => {
  const power: PowerPart[] = [
    { kind: 'shore-charger', id: 'charger', label: 'Shore charger', amps: 30 },
    { kind: 'inverter', id: 'inverter', label: 'Inverter', watts: 1000 },
  ];
  const o = circuits(input({ fixtures: [fixture('shore', 'ac', 30)], power }));
  return { oneLine: o, power };
};

const sets: { name: string; oneLine: OneLine; power: PowerPart[] }[] = [
  ...builds.map((b) => {
    const p = compose(b.recipe);
    return { name: b.name, oneLine: p.circuits, power: p.power };
  }),
  { name: 'no battery', ...noBattery() },
  { name: 'no 120 V source', ...noSource() },
  { name: 'shore and an inverter, no transfer', ...noTransfer() },
];

describe('wiringGraph on the four builds', () => {
  for (const b of builds) {
    describe(b.name, () => {
      const p = compose(b.recipe);
      const c = p.circuits;
      const g = wiringGraph(c, p.power);
      const ids = g.nodes.map((n) => n.id);
      const station = p.power.some((x) => x.kind === 'station');

      it('has the nodes the build has, and not the ones it lacks', () => {
        expect(ids.includes('battery')).toBe(!!c.battery);
        expect(ids.includes('station')).toBe(!c.battery && station);
        expect(ids.includes('no-battery')).toBe(!c.battery && !station);
        expect(ids.includes('busbar')).toBe(!(!c.battery && station));
        expect(ids.includes('alternator')).toBe(!!c.charging.alternator);
        expect(ids.includes('shore')).toBe(!!c.charging.shore);
        expect(ids.includes('dcdc')).toBe(p.power.some((x) => x.kind === 'dcdc') || c.feeders.some((f) => f.to === 'dcdc'));
        expect(ids.includes('mppt')).toBe(p.power.some((x) => x.kind === 'solar-controller') || c.feeders.some((f) => f.to === 'mppt'));
        expect(ids.includes('fuse-block')).toBe(c.dc.length > 0);
        expect(ids.includes('ac-panel')).toBe(!!c.ac && (c.ac.panel || c.ac.branches.length > 0));
        expect(ids.includes('transfer')).toBe(!!c.charging.shore && c.ac?.source === 'inverter');
        for (const f of c.feeders) if (f.to !== 'dcdc' && f.to !== 'mppt') expect(ids, f.id).toContain(f.to === 'cupboard' ? 'cupboard' : f.to === 'fuse-block' || f.to === 'inverter' ? f.to : f.id);
      });

      it('has unique node ids and edges between nodes', () => {
        expect(new Set(ids).size).toBe(ids.length);
        for (const e of g.edges) {
          expect(ids, `${e.from}→${e.to}`).toContain(e.from);
          expect(ids).toContain(e.to);
        }
      });

      it("counts the fuse block's circuits and opens their cards", () => {
        const fb = g.nodes.find((n) => n.id === 'fuse-block');
        if (!fb) return expect(c.dc.length).toBe(0);
        expect(fb.sub).toContain(String(c.dc.length));
        expect(fb.runs).toEqual(c.dc.map((x) => x.id));
      });

      it("gives each feeder edge its branch's fuse and gauge", () => {
        for (const f of c.feeders) {
          const e = g.edges.find((x) => x.run === f.id);
          expect(e, f.id).toBeDefined();
          expect(e!.fuse).toBe(f.fuse);
          expect(e!.gauge).toBe(f.gauge);
          expect(e!.system).toBe(f.system);
        }
      });
    });
  }

  it('draws the power station in the battery place, with no busbar', () => {
    const p = compose(builds[3].recipe);
    const ids = wiringGraph(p.circuits, p.power).nodes.map((n) => n.id);
    expect(ids).toContain('station');
    expect(ids).not.toContain('busbar');
    expect(ids).not.toContain('battery');
  });

  it('draws the family build from the alternator to the battery and busbar', () => {
    const p = compose(family);
    const g = wiringGraph(p.circuits, p.power);
    for (const id of ['alternator', 'dcdc', 'battery', 'busbar', 'fuse-block']) expect(g.nodes.map((n) => n.id)).toContain(id);
    const line = g.edges.find((e) => e.from === 'battery' && e.to === 'busbar');
    expect(line?.fuse).toBe(p.circuits.battery!.mainFuse);
    expect(line?.marks).toEqual(['switch', 'shunt']);
  });

  it('puts the cupboard behind the busbar in the cupboard build', () => {
    const p = compose({ ...family, values: { ...family.values, 'lifepo4-12v.place': 'cupboard' } });
    const g = wiringGraph(p.circuits, p.power);
    const e = g.edges.find((x) => x.run === 'run-cupboard');
    expect(e).toMatchObject({ from: 'busbar', to: 'cupboard' });
  });
});

describe('wiringGraph on the odd cases', () => {
  it('draws a dashed "No battery picked yet" box, with the fuse block still wired', () => {
    const { oneLine, power } = noBattery();
    const g = wiringGraph(oneLine, power);
    const nb = g.nodes.find((n) => n.id === 'no-battery');
    expect(nb?.dashed).toBe(true);
    expect(nb?.label).toBe('No battery picked yet');
    expect(g.nodes.map((n) => n.id)).toContain('fuse-block');
    expect(g.edges.some((e) => e.to === 'fuse-block')).toBe(true);
  });

  it('says a 120 V panel with no source is spare', () => {
    const { oneLine, power } = noSource();
    const panel = wiringGraph(oneLine, power).nodes.find((n) => n.id === 'ac-panel');
    expect(oneLine.ac?.source).toBe('none');
    expect(panel?.sub).toContain('spare until an inverter or shore power is added');
  });

  it('fails a transfer box for shore power and a separate inverter with no switch', () => {
    const { oneLine, power } = noTransfer();
    const g = wiringGraph(oneLine, power);
    const t = g.nodes.find((n) => n.id === 'transfer');
    expect(oneLine.ac?.transfer).toBe('none');
    expect(t?.status).toBe('fail');
    expect(t?.sub).toContain('nothing to keep them apart');
  });

  it('takes a group status from the worst of its branches', () => {
    const p = compose(family);
    const g = wiringGraph(p.circuits, p.power);
    const fb = g.nodes.find((n) => n.id === 'fuse-block')!;
    const order = { ok: 0, warn: 1, fail: 2 } as const;
    const statuses = p.circuits.dc.map((b) => branchStatus(b).status);
    expect(Math.max(...statuses.map((s) => order[s]))).toBe(order[fb.status]);
  });
});

// ---- geometry helpers ----
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const hit = (a: Rect, b: Rect, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const seg = (p: [number, number], q: [number, number]): Rect => ({ x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]) });
const segments = (l: Layout['lines'][number]) => l.points.slice(1).map((p, i) => seg(l.points[i], p));

function check(g: WiringGraph, lay: Layout, width: number) {
  // every node once, every edge once
  expect(lay.boxes.map((b) => b.id).sort()).toEqual(g.nodes.map((n) => n.id).sort());
  expect(lay.lines.map((l) => l.edge).sort((a, b) => a - b)).toEqual(g.edges.map((_, i) => i));
  for (const l of lay.lines) {
    expect(l.from).toBe(g.edges[l.edge].from);
    expect(l.to).toBe(g.edges[l.edge].to);
  }
  // boxes inside the width, none over another, none under the minimum width
  for (const b of lay.boxes) {
    expect(b.x, b.id).toBeGreaterThanOrEqual(0);
    expect(b.x + b.w, b.id).toBeLessThanOrEqual(width + 1e-6);
    expect(b.y, b.id).toBeGreaterThanOrEqual(0);
    expect(b.y + b.h, b.id).toBeLessThanOrEqual(lay.height + 1e-6);
    expect(b.labelSize).toBeGreaterThanOrEqual(12);
    expect(b.subSize).toBeGreaterThanOrEqual(12);
    for (const [lines, size] of [[b.label, b.labelSize], [b.sub, b.subSize]] as const) {
      for (const t of lines) expect(t.length * CHAR_EM * size, `${b.id}: ${t}`).toBeLessThanOrEqual(b.w - 2 * BOX_PAD - MARK_W + 1e-6);
    }
  }
  const stacked = lay.boxes.length > 1 && new Set(lay.boxes.map((b) => b.y)).size === lay.boxes.length;
  for (const b of lay.boxes) if (!stacked) expect(b.w, b.id).toBeGreaterThanOrEqual(Math.min(MIN_BOX_W, width) - 1e-6);
  for (let i = 0; i < lay.boxes.length; i++) {
    for (let j = i + 1; j < lay.boxes.length; j++) expect(hit(lay.boxes[i], lay.boxes[j]), `${lay.boxes[i].id} / ${lay.boxes[j].id}`).toBe(false);
  }
  // lines: from the bottom of one box to the top of another, never through a box
  for (const l of lay.lines) {
    const a = lay.boxes.find((b) => b.id === l.from)!;
    const b = lay.boxes.find((x) => x.id === l.to)!;
    expect(l.points[0][1]).toBeCloseTo(a.y + a.h, 5);
    expect(l.points[l.points.length - 1][1]).toBeCloseTo(b.y, 5);
    for (const s of segments(l)) for (const box of lay.boxes) expect(hit(s, box), `${l.from}→${l.to} through ${box.id}`).toBe(false);
  }
  // labels: not on a box, a line or another label, and inside the width
  const labelled = lay.lines.filter((l) => l.label);
  for (const l of labelled) {
    const r = l.label!;
    expect(r.size).toBeGreaterThanOrEqual(12);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.w).toBeLessThanOrEqual(width + 1e-6);
    for (const box of lay.boxes) expect(hit(r, box), `label ${r.text} on ${box.id}`).toBe(false);
    for (const other of lay.lines) for (const s of segments(other)) expect(hit(r, s, 1), `label ${r.text} on a line`).toBe(false);
  }
  for (let i = 0; i < labelled.length; i++) {
    for (let j = i + 1; j < labelled.length; j++) expect(hit(labelled[i].label!, labelled[j].label!), 'labels').toBe(false);
  }
}

describe('layoutWiring', () => {
  for (const width of [358, 720]) {
    for (const s of sets) {
      it(`lays out ${s.name} at ${width} px`, () => {
        const g = wiringGraph(s.oneLine, s.power);
        const lay = layoutWiring(g, width);
        expect(lay.width).toBe(width);
        check(g, lay, width);
      });
    }
  }

  it('is empty for an empty graph', () => {
    expect(layoutWiring({ nodes: [], edges: [] }, 358)).toMatchObject({ boxes: [], lines: [], height: 0 });
  });

  it('puts the label text of a feeder on its line', () => {
    const p = compose(family);
    const g = wiringGraph(p.circuits, p.power);
    const lay = layoutWiring(g, 720);
    const i = g.edges.findIndex((e) => e.run === 'run-main');
    const f = p.circuits.feeders.find((b) => b.id === 'run-main')!;
    expect(lay.lines[i].label?.text).toBe(`${f.fuse} A · ${f.gauge}`);
  });
});
