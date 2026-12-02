import { describe, expect, it } from 'vitest';
import { SLOTS } from '../engine/types';
import { GROUPS, groupOf, groupSlots } from './slotGroups';

describe('Setup sections', () => {
  it('puts every slot the engine has in a named section, none in Other', () => {
    for (const s of SLOTS) expect(groupOf(s.id), s.id).not.toBe('other');
  });
  it('keeps every section short', () => {
    for (const g of groupSlots()) expect(g.slots.length, g.name).toBeLessThanOrEqual(4);
  });
  it('lists each slot once', () => {
    const ids = groupSlots().flatMap((g) => g.slots.map((s) => s.id));
    expect(new Set(ids).size).toBe(SLOTS.length);
    expect(GROUPS.at(-1)?.id).toBe('other');
  });
});
