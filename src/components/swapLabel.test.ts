import { describe, expect, it } from 'vitest';
import { swapLabel } from './Buy';

const a = { name: 'Kilmat 80 mil', price: 70, unit: 'kit' };

describe('swapLabel', () => {
  it('reads name first with the unit on a wide screen', () => {
    expect(swapLabel(a, false, false)).toBe('Kilmat 80 mil · $70/kit');
    expect(swapLabel(a, true, false)).toBe('Kilmat 80 mil · $70/kit (default)');
  });
  it('reads price first on a phone', () => {
    expect(swapLabel(a, false, true)).toBe('$70 · Kilmat 80 mil');
    expect(swapLabel(a, true, true)).toBe('$70 · Kilmat 80 mil (default)');
  });
});
