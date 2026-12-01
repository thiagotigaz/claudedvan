import { describe, expect, it } from 'vitest';
import { VANS } from '../vans';
import { vanSources } from './vanSources';

describe('vanSources', () => {
  const all = vanSources(VANS);

  it('lists every van exactly once, in the same order as VANS', () => {
    expect(all.map((s) => s.van.id)).toEqual(VANS.map((v) => v.id));
    expect(new Set(all.map((s) => s.van.id)).size).toBe(VANS.length);
  });

  it('rows only hold parameters that have a ref', () => {
    for (const s of all) {
      const withRef = Object.entries(s.van.params).filter(([, d]) => d.ref && d.ref.trim() !== '').map(([k]) => k);
      expect(s.rows.map((r) => r.key), s.van.id).toEqual(withRef);
      for (const r of s.rows) expect(r.ref.trim(), `${s.van.id}.${r.key}`).not.toBe('');
    }
  });

  it('counts estimates directly from the profile, linked or not', () => {
    for (const s of all) {
      expect(s.estimates, s.van.id).toBe(Object.values(s.van.params).filter((d) => d.source === 'estimate').length);
      expect(s.total, s.van.id).toBe(Object.values(s.van.params).length);
      expect(s.estimates).toBeLessThanOrEqual(s.total);
    }
  });

  it('copies no value: row fields equal the profile', () => {
    for (const s of all) {
      for (const r of s.rows) {
        const d = s.van.params[r.key];
        expect(r.value, `${s.van.id}.${r.key}`).toBe(d.value);
        expect(r.source).toBe(d.source);
        expect(r.label).toBe(d.label);
        expect(r.ref).toBe(d.ref);
      }
    }
  });

  it('keeps an estimate that carries a ref in both the rows and the count', () => {
    const fake = {
      id: 'x',
      name: 'X',
      make: 'M',
      wheelbase: 1,
      roof: 'R',
      blurb: '',
      params: {
        heightBare: { value: 1, source: 'estimate', label: 'H', ref: 'https://example.com/a' },
        widthLowBare: { value: 2, source: 'estimate', label: 'W' },
        slideRear: { value: 3, source: 'spec', label: 'S', ref: '  ' },
      },
    } as unknown as (typeof VANS)[number];
    const [s] = vanSources([fake]);
    expect(s.rows.map((r) => r.key)).toEqual(['heightBare']);
    expect(s.estimates).toBe(2);
    expect(s.total).toBe(3);
  });
});
