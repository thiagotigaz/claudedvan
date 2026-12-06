import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { shellEnd } from './shellEnd';

const family = RECIPES[0];

describe('shellEnd', () => {
  it('reaches past the shell for the family build (rack and bench overhang it)', () => {
    const p = compose(family);
    expect(shellEnd(p.g.shell.length, p.solids)).toBeGreaterThanOrEqual(131);
    expect(shellEnd(p.g.shell.length, p.solids)).toBeGreaterThan(p.g.shell.length);
  });

  it('is the shell length when every box ends inside it', () => {
    const p = compose(family);
    const inside = p.solids.filter((s) => s.d1 <= p.g.shell.length);
    expect(shellEnd(p.g.shell.length, inside)).toBe(p.g.shell.length);
  });

  it('takes the furthest d1, never less than the shell', () => {
    expect(shellEnd(100, [{ d1: 90 }, { d1: 120 }, { d1: 110 }])).toBe(120);
    expect(shellEnd(100, [{ d1: 90 }])).toBe(100);
    expect(shellEnd(100, [])).toBe(100);
  });
});
