import { describe, expect, it } from 'vitest';
import { compose, type Project } from './compose';
import { elevation } from './elevation';
import { layout } from './layout';
import { RECIPES } from '../recipes';
import type { Mover, Solid } from './types';

const family = RECIPES[0];
const withUnderbed = (id: string) => compose({ ...family, modules: { ...family.modules, underbed: id } });
const area = (p: Project, id: string, open: Parameters<typeof elevation>[2] = 0) => elevation(p, 'rear', open).areas.find((a) => a.id === id)!;

/** The family build with one solid of the under-bed made to slide, by `travel`. */
function withMover(travel: Mover['travel'], pick: (p: Project) => Solid) {
  const p = compose(family);
  const target = pick(p);
  const module = p.modules.find((m) => m.slot === 'underbed')!.def.id;
  const solids = p.solids.map((s) => (s === target ? { ...s, mover: 'slab' } : s));
  const movers: Mover[] = [{ id: 'slab', label: 'Slab', module, step: target.step, travel, source: 'estimate' }];
  return { p: { ...p, solids, movers } as Project, target };
}
const underbedBox = (p: Project) => p.solids.find((s) => s.module === p.modules.find((m) => m.slot === 'underbed')!.def.id && (s.kind === 'ply' || s.kind === 'drawer') && s.h0 < 30)!;

describe('elevation from the rear', () => {
  it('every sample has a shell, an area, and nothing wider than the van', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      const e = elevation(p, 'rear');
      // the walls lean out above the floor, so the widest point of the shell is not widthLow
      const half = Math.max(...e.shell.outline.map(([x]) => Math.abs(x)));
      expect(half, r.id).toBeGreaterThanOrEqual(p.p.widthLow / 2);
      expect(e.shell.outline.length, r.id).toBeGreaterThan(2);
      expect(e.areas.length, r.id).toBeGreaterThan(0);
      expect(e.shell.tubs).toHaveLength(2);
      // The model builds the bed frame and its rails up to 1.75" past the floor-level wall line
      // (into the wall build-up), so the width test allows 2" and no more.
      const slack = 2;
      for (const a of e.areas) {
        for (const b of a.boxes) {
          expect(Math.abs(b.x0), `${r.id} ${a.id}`).toBeLessThanOrEqual(half + slack);
          expect(Math.abs(b.x1), `${r.id} ${a.id}`).toBeLessThanOrEqual(half + slack);
        }
      }
    }
  });

  it('the outline goes up the driver wall and down the passenger wall', () => {
    const p = compose(family);
    const { outline } = elevation(p, 'rear').shell;
    expect(outline[0]).toEqual([-p.g.halfAt(0), 0]);
    expect(outline.some(([x, h]) => h === p.p.interiorHeight && x < 0)).toBe(true);
    expect(outline.some(([x, h]) => h === p.p.curveStart && x > 0)).toBe(true);
    expect(outline[outline.length - 1]).toEqual([p.g.halfAt(0), 0]);
    const tubs = elevation(p, 'rear').shell.tubs;
    expect(tubs[0]).toEqual({ x0: -p.g.well.x1, x1: -p.g.well.x0, h0: 0, h1: p.g.well.tubTop });
    expect(tubs[1]).toEqual({ x0: p.g.well.x0, x1: p.g.well.x1, h0: 0, h1: p.g.well.tubTop });
  });

  it('the three under-bed builds look different from behind', () => {
    const areas = ['slab-drawers', 'drawer-bank', 'open-garage'].map((id) => area(withUnderbed(id), 'underbed'));
    for (const a of areas) expect(a.boxes.length).toBeGreaterThan(0);
    expect(new Set(areas.map((a) => JSON.stringify(a.boxes))).size).toBe(3);
  });

  it('has the same ids and kinds as layout()', () => {
    const builds = [...RECIPES.slice(0, 4).map((r) => compose(r)), withUnderbed('drawer-bank')];
    for (const p of builds) {
      const map = new Map(layout(p).map((f) => [f.id, f.kind]));
      const e = elevation(p, 'rear');
      for (const a of e.areas) {
        expect(map.has(a.id), a.id).toBe(true);
        expect(a.kind, a.id).toBe(map.get(a.id));
      }
      expect(e.areas.some((a) => a.id.startsWith('well-') || a.id === 'slider')).toBe(false);
    }
    const p = compose(family);
    const ids = elevation(p, 'rear').areas.map((a) => a.id);
    const mapIds = layout(p).map((f) => f.id);
    for (const id of ['bed', 'underbed', 'galley', 'bathroom', 'bay']) {
      expect(ids, id).toContain(id);
      expect(mapIds, id).toContain(id);
    }
  });

  it('a slab that slides out comes in front of the carcass face, and sorts last', () => {
    const { p, target } = withMover({ d: 0 }, underbedBox);
    const travel = { d: -(target.d1 - p.g.zone.d0 + 10) };
    const q = { ...p, movers: [{ ...p.movers[0], travel }] } as Project;
    const closed = area(q, 'underbed', 0);
    const open = area(q, 'underbed', 1);
    const slab = open.boxes.filter((b) => b.mover === 'slab');
    expect(slab).toHaveLength(1);
    expect(slab[0].d0).toBeLessThan(p.g.zone.d0);
    expect(open.boxes[open.boxes.length - 1]).toBe(slab[0]);
    // closed, it is where the solid is
    expect(closed.boxes.find((b) => b.mover === 'slab')!.d0).toBeCloseTo(target.d0);
    expect(JSON.stringify(area(q, 'underbed', { slab: 0 }))).toBe(JSON.stringify(closed));
  });

  it('a box with x travel moves sideways by its travel', () => {
    const { p } = withMover({ x: 5 }, underbedBox);
    const closed = area(p, 'underbed', 0).boxes.find((b) => b.mover === 'slab')!;
    const open = area(p, 'underbed', 1).boxes.find((b) => b.mover === 'slab')!;
    expect(open.x0 - closed.x0).toBeCloseTo(5);
    expect(open.x1 - closed.x1).toBeCloseTo(5);
    const half = area(p, 'underbed', { slab: 0.5 }).boxes.find((b) => b.mover === 'slab')!;
    expect(half.x0 - closed.x0).toBeCloseTo(2.5);
    expect(half.h0).toBeCloseTo(closed.h0);
  });

  it('boxes come furthest first in every area', () => {
    for (const r of RECIPES) {
      for (const a of elevation(compose(r), 'rear').areas) {
        const ds = a.boxes.map((b) => b.d0);
        expect(ds, `${r.id} ${a.id}`).toEqual([...ds].sort((x, y) => y - x));
      }
    }
  });

  it('only boxes starting above 40 inches are outlines', () => {
    let high = 0;
    for (const r of RECIPES) {
      for (const a of elevation(compose(r), 'rear').areas) {
        for (const b of a.boxes) {
          expect(b.outline === true, `${r.id} ${a.id}`).toBe(b.h0 > 40);
          if (b.h0 > 40) high++;
        }
      }
    }
    expect(high).toBeGreaterThan(0);
    expect(area(compose(family), 'bed').boxes.some((b) => b.outline === true)).toBe(true);
  });
});
