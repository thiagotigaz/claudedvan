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
    const fordWheelbases = ford?.wheelbases.map((w) => w.wheelbase) ?? [];
    expect(fordWheelbases).toContain(148);
    expect(fordWheelbases).toEqual([...fordWheelbases].sort((a, b) => a - b));
    const w148 = ford?.wheelbases.find((w) => w.wheelbase === 148);
    // Roofs run low to high; the exact list grows as vans are added.
    const order = ['Low roof', 'Standard roof', 'Medium roof', 'High roof', 'Extended high roof'];
    const roofs = w148?.vans.map((v) => v.roof) ?? [];
    expect(roofs).toContain('High roof');
    const rank = (r: string) => (order.includes(r) ? order.indexOf(r) : order.length); // unknown roofs sort last, like vanGroups
    expect(roofs.map(rank)).toEqual([...roofs.map(rank)].sort((a, b) => a - b));
  });

  it('puts the ProMaster under Ram', () => {
    const ram = groups.find((m) => m.make === 'Ram');
    expect(ram?.wheelbases.map((w) => w.wheelbase)).toContain(159);
  });
});
