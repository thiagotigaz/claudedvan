import { describe, expect, it } from 'vitest';
import type { CalendarSettings } from '../engine/types';
import { addDays, isRealDate, isSaturday, saturdayOf } from './dates';
import { DEFAULTS, cleanCalendar, pruneWeekends, withSetting } from './settings';

// 2027-01-02 is a Saturday; 2026-12-13 (today in these tests' plans) is a Sunday.
const SAT = '2027-01-02';

const good: CalendarSettings = { start: '2027-01-02', hours: 10, onlineDays: 21, target: '2027-10-02', weekends: { '2027-01-09': 0, '2027-01-16': 4.5 } };

describe('dates', () => {
  it('knows a real date from one that only looks like it', () => {
    expect(isRealDate('2027-01-02')).toBe(true);
    expect(isRealDate('2028-02-29')).toBe(true);
    expect(isRealDate('2026-02-30')).toBe(false);
    expect(isRealDate('2027-02-29')).toBe(false);
    expect(isRealDate('2027-13-01')).toBe(false);
    expect(isRealDate('2027-1-2')).toBe(false);
    expect(isRealDate('2027-01-02T00:00')).toBe(false);
    expect(isRealDate(20270102 as unknown as string)).toBe(false);
  });

  it('knows a Saturday', () => {
    expect(isSaturday(SAT)).toBe(true);
    expect(isSaturday('2027-01-03')).toBe(false);
    expect(isSaturday('2027-02-30')).toBe(false);
  });

  it('finds the weekend of a date', () => {
    expect(saturdayOf('2027-01-02')).toBe(SAT); // Saturday
    expect(saturdayOf('2027-01-03')).toBe(SAT); // Sunday: the day before
    expect(saturdayOf('2027-01-04')).toBe('2027-01-09'); // Monday: the next one
    expect(saturdayOf('2027-01-08')).toBe('2027-01-09'); // Friday
    expect(saturdayOf('2026-12-13')).toBe('2026-12-12');
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-30', 5)).toBe('2027-01-04');
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
    expect(addDays('2027-01-02', -2)).toBe('2026-12-31');
  });
});

describe('cleanCalendar', () => {
  it('keeps a good calendar as it is', () => {
    expect(cleanCalendar(good)).toEqual(good);
  });

  it.each([[undefined], [null], [5], ['text'], [true], [[]], [[good]]])('gives nothing for %j', (raw) => {
    expect(cleanCalendar(raw)).toBeUndefined();
  });

  it('gives nothing when no field is left', () => {
    expect(cleanCalendar({})).toBeUndefined();
    expect(cleanCalendar({ hours: 99, start: 'soon', extra: 1 })).toBeUndefined();
  });

  it.each<[string, unknown]>([
    ['start', '2026-02-30'],
    ['start', 'tomorrow'],
    ['start', 20270102],
    ['target', '2027-13-01'],
    ['target', null],
    ['hours', 0.5],
    ['hours', '8'],
    ['hours', NaN],
    ['hours', Infinity],
    ['onlineDays', -1],
    ['onlineDays', 91],
    ['onlineDays', 14.5],
    ['weekends', []],
    ['weekends', 'x'],
    ['weekends', { '2027-01-03': 8 }],
  ])('drops a bad %s (%j) alone and keeps the rest', (field, value) => {
    const { [field as keyof CalendarSettings]: _gone, ...rest } = good;
    expect(cleanCalendar({ ...good, [field]: value })).toEqual(rest);
  });

  it('keeps hours in halves from 1 to 40 and drops the rest', () => {
    expect(cleanCalendar({ hours: 7.5 })).toEqual({ hours: 7.5 });
    expect(cleanCalendar({ hours: 1 })).toEqual({ hours: 1 });
    expect(cleanCalendar({ hours: 40 })).toEqual({ hours: 40 });
    expect(cleanCalendar({ hours: 7.3 })).toBeUndefined();
    expect(cleanCalendar({ hours: 41 })).toBeUndefined();
    expect(cleanCalendar({ hours: 0 })).toBeUndefined();
  });

  it('keeps onlineDays from 0 to 90 in whole days', () => {
    expect(cleanCalendar({ onlineDays: 0 })).toEqual({ onlineDays: 0 });
    expect(cleanCalendar({ onlineDays: 90 })).toEqual({ onlineDays: 90 });
  });

  it('drops a weekends key that is not a Saturday, and a bad weekend value, one by one', () => {
    const raw = { weekends: { '2027-01-02': 8, '2027-01-03': 8, '2027-02-30': 8, '2027-01-09': 41, '2027-01-16': 7.3, '2027-01-23': 0, '2027-01-30': '8' } };
    expect(cleanCalendar(raw)).toEqual({ weekends: { '2027-01-02': 8, '2027-01-23': 0 } });
  });

  it('leaves out weekends when none is good', () => {
    expect(cleanCalendar({ hours: 6, weekends: { '2027-01-03': 8 } })).toEqual({ hours: 6 });
  });

  it('keeps 104 weekends and drops the 105th and later', () => {
    const weekends: Record<string, number> = {};
    for (let i = 0; i < 110; i++) weekends[addDays(SAT, 7 * i)] = 8;
    const out = cleanCalendar({ weekends })!.weekends!;
    const keys = Object.keys(out);
    expect(keys).toHaveLength(104);
    expect(keys[103]).toBe(addDays(SAT, 7 * 103));
    expect(addDays(SAT, 7 * 104) in out).toBe(false);
  });

  it('counts only good entries towards the 104', () => {
    const weekends: Record<string, number> = { '2027-01-03': 8 };
    for (let i = 0; i < 104; i++) weekends[addDays(SAT, 7 * i)] = 8;
    expect(Object.keys(cleanCalendar({ weekends })!.weekends!)).toHaveLength(104);
  });

  it('drops __proto__, constructor and prototype inside weekends, and pollutes nothing', () => {
    const raw = JSON.parse('{"weekends":{"__proto__":{"x":1},"constructor":8,"prototype":8,"2027-01-02":8}}');
    expect(Object.keys(raw.weekends)).toContain('__proto__');
    const cleaned = cleanCalendar(raw)!;
    expect(cleaned).toEqual({ weekends: { '2027-01-02': 8 } });
    expect(Object.prototype.hasOwnProperty.call(cleaned.weekends, '__proto__')).toBe(false);
    expect(Object.getPrototypeOf(cleaned.weekends)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it('copies into a new object and does not change its input', () => {
    const raw = JSON.parse(JSON.stringify({ ...good, hours: 99 }));
    const before = JSON.stringify(raw);
    const cleaned = cleanCalendar(raw)!;
    expect(JSON.stringify(raw)).toBe(before);
    expect(cleaned.weekends).not.toBe(raw.weekends);
  });
});

describe('pruneWeekends', () => {
  const today = '2027-01-06'; // a Wednesday; this weekend is 2027-01-09

  it("drops last month's weekends and keeps this one and later", () => {
    const settings: CalendarSettings = { hours: 6, weekends: { '2026-12-05': 4, '2026-12-26': 0, '2027-01-02': 3, '2027-01-09': 10, '2027-01-16': 0 } };
    expect(pruneWeekends(settings, today)).toEqual({ hours: 6, weekends: { '2027-01-09': 10, '2027-01-16': 0 } });
  });

  it('keeps the Saturday just gone on the Sunday after, since the weekend is not over', () => {
    expect(pruneWeekends({ weekends: { '2027-01-02': 5 } }, '2027-01-03')).toEqual({ weekends: { '2027-01-02': 5 } });
    expect(pruneWeekends({ weekends: { '2027-01-02': 5 } }, '2027-01-04')).toEqual({});
  });

  it('removes weekends when none is left, and leaves settings without weekends alone', () => {
    expect(pruneWeekends({ hours: 6, weekends: { '2026-12-05': 4 } }, today)).toEqual({ hours: 6 });
    expect(pruneWeekends({ hours: 6 }, today)).toEqual({ hours: 6 });
  });
});

describe('withSetting', () => {
  const today = '2027-01-06';

  it('starts a calendar from nothing', () => {
    expect(withSetting(undefined, { hours: 10 }, today)).toEqual({ hours: 10 });
  });

  it('adds to the settings and changes one field', () => {
    expect(withSetting({ hours: 10 }, { onlineDays: 7 }, today)).toEqual({ hours: 10, onlineDays: 7 });
    expect(withSetting({ hours: 10, onlineDays: 7 }, { hours: 12 }, today)).toEqual({ hours: 12, onlineDays: 7 });
  });

  it('leaves defaults out', () => {
    expect(withSetting({ hours: 10 }, { onlineDays: DEFAULTS.onlineDays }, today)).toEqual({ hours: 10 });
    expect(withSetting({ onlineDays: 7 }, { hours: DEFAULTS.hours }, today)).toEqual({ onlineDays: 7 });
  });

  it('gives undefined when everything is back to the defaults', () => {
    expect(withSetting({ hours: 10 }, { hours: 8 }, today)).toBeUndefined();
    expect(withSetting({ hours: 10, onlineDays: 7 }, { hours: 8, onlineDays: 14 }, today)).toBeUndefined();
    expect(withSetting({ hours: 10 }, { hours: undefined }, today)).toBeUndefined();
    expect(withSetting(undefined, { hours: 8, weekends: {} }, today)).toBeUndefined();
  });

  it('clears a field set to undefined and keeps the others', () => {
    expect(withSetting(good, { target: undefined }, '2026-12-01')).toEqual({ start: good.start, hours: 10, onlineDays: 21, weekends: good.weekends });
  });

  it('prunes weekends as it goes, and drops an empty map', () => {
    expect(withSetting({ hours: 10, weekends: { '2026-12-05': 4, '2027-01-09': 2 } }, { onlineDays: 7 }, today)).toEqual({ hours: 10, onlineDays: 7, weekends: { '2027-01-09': 2 } });
    expect(withSetting({ weekends: { '2026-12-05': 4 } }, {}, today)).toBeUndefined();
  });

  it('does not change the settings it was given', () => {
    const before = structuredClone(good);
    withSetting(good, { hours: 12, weekends: {} }, '2030-01-01');
    expect(good).toEqual(before);
  });
});
