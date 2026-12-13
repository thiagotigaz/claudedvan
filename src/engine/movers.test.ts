import { describe, expect, it } from 'vitest';
import { fraction, moverProblems, openChecks, placed } from './movers';
import { compose } from './compose';
import { RECIPES } from '../recipes';
import type { Mover, Recipe, Solid } from './types';

const solid = (over: Partial<Solid> = {}): Solid => ({
  part: 'Door', kind: 'ply', step: 's1', x0: 1, x1: 2, h0: 10, h1: 20, d0: 30, d1: 40, ...over,
});
const mover = (over: Partial<Mover> = {}): Mover => ({
  id: 'door', label: 'Door', module: 'm', step: 's1', travel: { x: 10, h: 20, d: 40 }, source: 'design', ...over,
});
const project = { movers: [mover(), mover({ id: 'half', travel: { x: 4 } })] };

describe('fraction', () => {
  it('applies a number to every mover', () => {
    expect(fraction(0.5, 'a')).toBe(0.5);
    expect(fraction(0.5, 'b')).toBe(0.5);
  });
  it('reads a map by id, and a missing id is closed', () => {
    expect(fraction({ a: 0.25 }, 'a')).toBe(0.25);
    expect(fraction({ a: 0.25 }, 'b')).toBe(0);
  });
  it('clamps to 0..1', () => {
    expect(fraction(-1, 'a')).toBe(0);
    expect(fraction(2, 'a')).toBe(1);
    expect(fraction({ a: 5 }, 'a')).toBe(1);
    expect(fraction({ a: -5 }, 'a')).toBe(0);
  });
  it('treats NaN as closed', () => {
    expect(fraction(NaN, 'a')).toBe(0);
  });
});

describe('placed', () => {
  it('never moves a solid with no mover', () => {
    const s = solid();
    for (const f of [0, 0.5, 1]) {
      expect(placed(s, project, f)).toBe(s);
      expect(placed(s, project, { door: f })).toBe(s);
    }
  });

  it('moves by fraction × travel on x, h and d, both ends', () => {
    const s = solid({ mover: 'door' });
    expect(placed(s, project, 0)).toMatchObject({ x0: 1, x1: 2, h0: 10, h1: 20, d0: 30, d1: 40 });
    expect(placed(s, project, 0.5)).toMatchObject({ x0: 6, x1: 7, h0: 20, h1: 30, d0: 50, d1: 60 });
    expect(placed(s, project, 1)).toMatchObject({ x0: 11, x1: 12, h0: 30, h1: 40, d0: 70, d1: 80 });
  });

  it('keeps an axis the travel omits where it is', () => {
    const s = solid({ mover: 'half' });
    expect(placed(s, project, 1)).toMatchObject({ x0: 5, x1: 6, h0: 10, h1: 20, d0: 30, d1: 40 });
  });

  it('does not change the input', () => {
    const s = solid({ mover: 'door' });
    placed(s, project, 1);
    expect(s.x0).toBe(1);
  });

  it('moves only the ids in a map; a missing id stays closed', () => {
    const a = solid({ mover: 'door' });
    const b = solid({ mover: 'half' });
    const open = { door: 1 };
    expect(placed(a, project, open).x0).toBe(11);
    expect(placed(b, project, open)).toMatchObject({ x0: 1, x1: 2 });
  });

  it('clamps fractions outside 0..1', () => {
    const s = solid({ mover: 'door' });
    expect(placed(s, project, -1).x0).toBe(1);
    expect(placed(s, project, 2).x0).toBe(11);
  });

  it('throws on an unknown mover id', () => {
    expect(() => placed(solid({ mover: 'nope' }), project, 1)).toThrow('Unknown mover "nope"');
  });
});

describe('moverProblems', () => {
  const steps = new Set(['s1', 's2']);
  it('is empty for a clean list', () => {
    expect(moverProblems([mover()], [solid({ mover: 'door' })], steps)).toEqual([]);
    expect(moverProblems([], [solid()], steps)).toEqual([]);
  });
  it('flags a duplicate id once', () => {
    const out = moverProblems([mover(), mover()], [solid({ mover: 'door' })], steps);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('door');
  });
  it('flags a mover whose step is not in the build', () => {
    const out = moverProblems([mover({ step: 'gone' })], [solid({ mover: 'door' })], steps);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('gone');
  });
  it('flags a solid naming an undeclared mover', () => {
    const out = moverProblems([], [solid({ part: 'Lid', mover: 'ghost' })], steps);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('Lid');
    expect(out[0]).toContain('ghost');
  });
  it('flags a mover with no solid', () => {
    const out = moverProblems([mover()], [solid()], steps);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('door');
  });
});

describe('openChecks', () => {
  const steps = new Set(['s1']);
  // a drawer on the driver side (x < 0) that slides 20" towards the cab: d 10..30 closed, 30..50 open
  const drawer = mover({ id: 'dr', label: 'Drawer, driver side', travel: { d: 20 } });
  const box = solid({ part: 'drawer', mover: 'dr', x0: -20, x1: -10, h0: 5, h1: 15, d0: 10, d1: 30 });
  // a carcass beside the aisle that the open drawer reaches 4" into (d 46..50)
  const wall = (over: Partial<Solid> = {}) => solid({ part: 'galley-carcass', module: 'galley', x0: -22, x1: -5, h0: 0, h1: 36, d0: 46, d1: 60, ...over });
  const run = (solids: Solid[], movers = [drawer], halfAt?: (h: number) => number) => openChecks(movers, solids, steps, halfAt);
  const open = (solids: Solid[]) => run(solids).find((c) => c.id === 'open-dr')!;

  it('makes one check per mover, with its id, label and group', () => {
    const out = run([box]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: 'open-dr', label: 'Drawer, driver side opens clear', status: 'ok', value: 'clear', group: 'fit' });
  });

  it('fails when the open drawer hits furniture, naming it and how far', () => {
    const c = open([box, wall()]);
    expect(c.status).toBe('fail');
    expect(c.value).toContain('galley-carcass');
    expect(c.detail).toContain('galley-carcass by 4"');
  });

  it('is ok when the furniture is clear of the open drawer', () => {
    expect(open([box, wall({ d0: 51 })]).status).toBe('ok');
    expect(open([box, wall({ x0: 0, x1: 20 })]).status).toBe('ok');
  });

  it('ignores a curtain in the way', () => {
    expect(open([box, wall({ part: 'curtain', kind: 'future' })]).status).toBe('ok');
  });

  it('ignores the carcass the drawer slides in, which it overlaps closed', () => {
    expect(open([box, wall({ part: 'carcass', h1: 20, d0: 20 })]).status).toBe('ok');
  });

  it('ignores boxes of other movers, solids built later, layers, the base and non-furniture', () => {
    expect(open([box, wall({ mover: 'other' })]).status).toBe('ok');
    expect(open([box, wall({ until: 's2' })]).status).toBe('ok');
    expect(open([box, wall({ layer: 'wall' })]).status).toBe('ok');
    expect(open([box, wall({ module: 'base' })]).status).toBe('ok');
    expect(open([box, wall({ kind: 'mark' })]).status).toBe('ok');
  });

  it('ignores an overlap of 1/16" or less', () => {
    expect(open([box, wall({ d0: 50 - 1 / 16 })]).status).toBe('ok');
    expect(open([box, wall({ d0: 50 - 1 / 8 })]).status).toBe('fail');
  });

  it('skips a mover with no box, or whose step is not in the build', () => {
    expect(run([solid()])).toEqual([]);
    expect(openChecks([mover({ ...drawer, step: 'gone' })], [box], steps)).toEqual([]);
  });

  describe('aisle', () => {
    const aisle = (solids: Solid[], halfAt?: (h: number) => number, movers = [drawer]) => run(solids, movers, halfAt).find((c) => c.id === 'aisle-dr');

    it('is the width from the open drawer across to the wall', () => {
      const c = aisle([box], () => 30)!;
      expect(c.value).toBe('40"'); // from x -10 to the passenger wall at 30
      expect(c.status).toBe('ok');
      expect(c.label).toContain('Aisle');
    });

    it('stops at the nearest furniture over the strip the open drawer takes', () => {
      // x 5..25 across the aisle, over d 30..50 and h 5..15: 15" from x -10
      expect(aisle([box, solid({ part: 'bench', x0: 5, x1: 25, h0: 0, h1: 30, d0: 40, d1: 60 })], () => 30)!.value).toBe('15"');
      // the same bench past the open drawer's end, or under its height, is not beside it
      expect(aisle([box, solid({ part: 'bench', x0: 5, x1: 25, h0: 0, h1: 30, d0: 50, d1: 60 })], () => 30)!.value).toBe('40"');
      expect(aisle([box, solid({ part: 'bench', x0: 5, x1: 25, h0: 15, h1: 30, d0: 40, d1: 60 })], () => 30)!.value).toBe('40"');
    });

    it('ignores a curtain and the mover itself, and takes the narrowest wall over its height', () => {
      expect(aisle([box, solid({ part: 'curtain', x0: 5, x1: 25, h0: 0, h1: 30, d0: 40, d1: 60 })], (h) => 40 - h)!.value).toBe('35"'); // half width 25 at h 15, from x -10
    });

    it('measures a part that opens sideways from its leading edge', () => {
      const tray = mover({ id: 'tray', label: 'Fridge tray', travel: { x: 12 } });
      const tb = solid({ part: 'fridge-tray', mover: 'tray', x0: 5, x1: 15, h0: 5, h1: 15, d0: 10, d1: 30 });
      expect(openChecks([tray], [tb], steps, () => 30).find((c) => c.id === 'aisle-tray')!.value).toBe('3"'); // open x 17..27, wall 30
    });

    it('is left out for a part that opens out the rear, and without a wall or furniture to measure to', () => {
      const slab = mover({ id: 'slab', label: 'Slab', travel: { d: -20 } });
      const sb = solid({ part: 'slab', mover: 'slab', x0: -20, x1: -10, h0: 5, h1: 15, d0: 10, d1: 30 });
      expect(openChecks([slab], [sb], steps, () => 30).map((c) => c.id)).toEqual(['open-slab']);
      expect(aisle([box])).toBeUndefined();
    });
  });

  describe('in the family build', () => {
    const family = RECIPES[0];
    // the driver aisle drawer (the power in a bay, the cupboard on the passenger side), a galley of this length
    const build = (length: number): Recipe => ({
      ...family,
      values: { ...family.values, 'lifepo4-12v.place': 'bay', 'slab-drawers.aisle': 'passenger-cupboard', 'galley-build.start': 'over', 'galley-build.length': length },
    });
    const drawerOf = (p: ReturnType<typeof compose>) => p.movers.find((m) => m.id.startsWith('underbed-drawer'))!;

    it('is ok with the galley 3" clear of where the drawer ends, and fails, naming the galley, 3" over', () => {
      const p = compose(build(56));
      const m = drawerOf(p);
      expect(m).toBeDefined();
      const openEnd = Math.max(...p.solids.filter((s) => s.mover === m.id).map((s) => placed(s, p, 1).d1));
      const galleyStart = Math.min(...p.solids.filter((s) => s.part === 'galley-carcass').map((s) => s.d0));
      // the counter ends at the same place whatever its length, so a longer one starts further back
      const startingAt = (d: number) => compose(build(56 + galleyStart - d));
      const clear = startingAt(openEnd + 3);
      expect(clear.checks.find((c) => c.id === `open-${m.id}`)?.status).toBe('ok');
      expect(clear.checks.find((c) => c.id === `aisle-${m.id}`)?.status).toBe('ok');
      const hit = startingAt(openEnd - 3).checks.find((c) => c.id === `open-${m.id}`)!;
      expect(hit.status).toBe('fail');
      expect(hit.detail).toContain('galley-carcass');
    });
  });
});
