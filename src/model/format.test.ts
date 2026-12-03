import { describe, expect, it } from 'vitest';
import { ago } from './format';

describe('ago', () => {
  const now = new Date('2026-12-03T15:00:00Z');
  const before = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();

  it('says how long ago, short', () => {
    expect(ago(before(0), now)).toBe('just now');
    expect(ago(before(5), now)).toBe('5 min ago');
    expect(ago(before(180), now)).toBe('3 h ago');
    expect(ago(before(30 * 60), now)).toBe('yesterday');
  });

  it('gives a date after two days, with the year only when it differs', () => {
    expect(ago('2026-11-20T12:00:00Z', now)).toBe('Nov 20');
    expect(ago('2025-06-01T12:00:00Z', now)).toBe('Jun 1, 2025');
  });

  it('is empty for a date it can’t read', () => {
    expect(ago('not a date', now)).toBe('');
  });
});
