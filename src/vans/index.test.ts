import { describe, expect, it } from 'vitest';
import { VANS, vanGroups } from '.';
import type { Paint } from '../engine/types';
import { FORD_TRANSIT_PAINTS, MERCEDES_SPRINTER_PAINTS } from './paints';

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

describe('van paints', () => {
  const lists: [string, Paint[]][] = [
    ['FORD_TRANSIT_PAINTS', FORD_TRANSIT_PAINTS],
    ['MERCEDES_SPRINTER_PAINTS', MERCEDES_SPRINTER_PAINTS],
    ...VANS.filter((v) => v.paints).map((v): [string, Paint[]] => [v.id, v.paints ?? []]),
  ];

  it.each(lists)('%s: every paint has a code, name, https source, years and an estimated hex', (id, paints) => {
    for (const p of paints) {
      const at = `${id} ${p.code}`;
      expect(p.code.trim(), at).not.toBe('');
      expect(p.name.trim(), at).not.toBe('');
      expect(p.ref.startsWith('https://'), at).toBe(true);
      expect(p.years[0], at).toBeLessThanOrEqual(p.years[1]);
      expect(p.hex, at).toMatch(/^#[0-9a-f]{6}$/i);
      expect(p.hexSource, at).toBe('estimate');
    }
  });

  it.each(lists)('%s: paint codes are unique', (id, paints) => {
    const codes = paints.map((p) => p.code);
    expect(new Set(codes).size, id).toBe(codes.length);
  });

  it('the Ford Transit list has 17 colours, Oxford White first', () => {
    expect(FORD_TRANSIT_PAINTS).toHaveLength(17);
    expect(FORD_TRANSIT_PAINTS[0].code).toBe('YZ');
  });

  it('every Ford van uses the Transit list', () => {
    for (const v of VANS.filter((v) => v.make === 'Ford')) {
      expect(v.paints, v.id).toEqual(FORD_TRANSIT_PAINTS);
    }
  });

  it('the Mercedes-Benz Sprinter list has 23 colours, Arctic White first', () => {
    expect(MERCEDES_SPRINTER_PAINTS).toHaveLength(23);
    expect(MERCEDES_SPRINTER_PAINTS[0].code).toBe('9147');
    expect(MERCEDES_SPRINTER_PAINTS[0].name).toBe('Arctic White');
  });

  it('every Mercedes-Benz van uses the Sprinter list', () => {
    const sprinters = VANS.filter((v) => v.make === 'Mercedes-Benz');
    expect(sprinters.length).toBeGreaterThan(0);
    for (const v of sprinters) {
      expect(v.paints, v.id).toEqual(MERCEDES_SPRINTER_PAINTS);
    }
  });

  it('Ram vans have no paint list until a Ram document with codes and years is read', () => {
    for (const v of VANS.filter((v) => v.make === 'Ram')) {
      expect(v.paints, v.id).toBeUndefined();
    }
  });

});
