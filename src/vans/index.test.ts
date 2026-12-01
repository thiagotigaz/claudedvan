import { describe, expect, it } from 'vitest';
import { VANS, vanGroups } from '.';

describe('van picker fields', () => {
  it('every van has a make, a roof and a positive wheelbase', () => {
    for (const v of VANS) {
      expect(v.make.trim(), v.id).not.toBe('');
      expect(v.roof.trim(), v.id).not.toBe('');
      expect(v.wheelbase, v.id).toBeGreaterThan(0);
    }
  });

  it('no two vans share make, wheelbase and roof', () => {
    const keys = VANS.map((v) => `${v.make}|${v.wheelbase}|${v.roof}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('vanGroups', () => {
  const groups = vanGroups();

  it('lists every van exactly once', () => {
    const ids = groups.flatMap((m) => m.wheelbases.flatMap((w) => w.vans.map((v) => v.id)));
    expect([...ids].sort()).toEqual(VANS.map((v) => v.id).sort());
  });

  it('groups Ford by wheelbase, roofs low to high', () => {
    const ford = groups.find((m) => m.make === 'Ford');
    expect(ford?.wheelbases.map((w) => w.wheelbase)).toEqual([130, 148]);
    const w148 = ford?.wheelbases.find((w) => w.wheelbase === 148);
    expect(w148?.vans.map((v) => v.roof)).toEqual(['Low roof', 'High roof', 'Extended high roof']);
  });

  it('puts the ProMaster under Ram', () => {
    const ram = groups.find((m) => m.make === 'Ram');
    expect(ram?.wheelbases.map((w) => w.wheelbase)).toEqual([136, 159]);
  });
});
