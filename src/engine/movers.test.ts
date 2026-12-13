import { describe, expect, it } from 'vitest';
import { builtMovers, easeToward, fraction, isTap, moverKind, moverProblems, placed, setAllMovers, smooth, TAP_SLOP, toggleMover } from './movers';
import { describe as describePart } from './describe';
import { compose, withModule } from './compose';
import { RECIPES } from '../recipes';
import type { Recipe } from './types';
import type { Mover, Solid } from './types';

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

describe('tap to slide', () => {
  const movers = [mover({ id: 'a', step: 's1' }), mover({ id: 'b', step: 's1' }), mover({ id: 'late', step: 's3' })];
  const built = (step: string) => ['s1', 's2'].includes(step);

  it('a click whose pointer travelled more than the slop is not a tap', () => {
    expect(isTap(0)).toBe(true);
    expect(isTap(TAP_SLOP)).toBe(true);
    expect(isTap(TAP_SLOP + 0.5)).toBe(false);
    expect(isTap(40)).toBe(false);
  });

  it('a tap toggles exactly one mover, and a second tap closes it', () => {
    const one = toggleMover({}, movers, 'a', built);
    expect(one?.state).toBe('open');
    expect(one?.fractions).toEqual({ a: 1 });
    const two = toggleMover(one!.fractions, movers, 'a', built);
    expect(two?.state).toBe('closed');
    expect(two?.fractions).toEqual({ a: 0 });
    const other = toggleMover({ a: 1 }, movers, 'b', built);
    expect(other?.fractions).toEqual({ a: 1, b: 1 });
  });

  it('a mover whose step is later than the current step can not be toggled', () => {
    expect(toggleMover({}, movers, 'late', built)).toBeUndefined();
    expect(toggleMover({}, movers, 'nope', built)).toBeUndefined();
  });

  it('"Open all" opens every built mover and leaves the later ones out', () => {
    expect(builtMovers(movers, built).map((m) => m.id)).toEqual(['a', 'b']);
    const all = setAllMovers({}, movers, built, 1);
    expect(all.fractions).toEqual({ a: 1, b: 1 });
    expect(all.changed.map((m) => m.id)).toEqual(['a', 'b']);
    expect('late' in all.fractions).toBe(false);
    // already open ones don't count as changed; "Close all" brings every built one back
    const again = setAllMovers({ a: 1 }, movers, built, 1);
    expect(again.changed.map((m) => m.id)).toEqual(['b']);
    expect(setAllMovers(all.fractions, movers, built, 0).fractions).toEqual({ a: 0, b: 0 });
  });

  it('only the slab is a slab; drawers and the fridge tray are drawers', () => {
    expect(moverKind({ id: 'slab' })).toBe('slab');
    expect(moverKind({ id: 'underbed-drawer-driver' })).toBe('drawer');
    expect(moverKind({ id: 'bank-drawer-rear-0' })).toBe('drawer');
    expect(moverKind({ id: 'galley-fridge' })).toBe('drawer');
  });
});

describe('easeToward', () => {
  it('takes the given time for the whole trip, and never overshoots', () => {
    let f = 0;
    for (let i = 0; i < 20; i++) f = easeToward(f, 1, 0.01, 0.4);
    expect(f).toBeCloseTo(0.5, 9);
    for (let i = 0; i < 30; i++) f = easeToward(f, 1, 0.01, 0.4);
    expect(f).toBe(1);
    expect(easeToward(1, 0, 10, 0.4)).toBe(0);
    expect(easeToward(0.3, 0.3, 1, 0.4)).toBe(0.3);
  });
  it('smooth runs 0 to 1', () => {
    expect(smooth(0)).toBe(0);
    expect(smooth(1)).toBe(1);
    expect(smooth(0.5)).toBe(0.5);
  });
});

describe('the part panel line for a moving part', () => {
  const slab: Recipe = {
    ...withModule(RECIPES[0], 'underbed', 'slab-drawers'),
    values: { ...RECIPES[0].values, 'lifepo4-12v.place': 'bay', 'slab-drawers.aisle': 'drawers' },
  };
  it('gives the travel and its source for a drawer and the slab, and nothing for a fixed part', () => {
    const p = compose(slab);
    const drawer = describePart(p, 'drawer');
    expect(drawer?.slide).toBe('Slides out 22" (design: Locking 22" slides)');
    expect(describePart(p, 'slab')?.slide).toMatch(/^Slides out \d+( \d\/\d)?" \(design: Locking \d+( \d\/\d)?" slides\)$/);
    expect(describePart(p, 'partition')?.slide).toBeUndefined();
  });
});
