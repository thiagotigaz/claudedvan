import { describe, expect, it } from 'vitest';
import { fraction, moverProblems, placed } from './movers';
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
