import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isRealDate, isSaturday, saturdayOf, today } from './dates';

describe('today', () => {
  it('formats the local date', () => {
    expect(today(new Date(2026, 11, 9))).toBe('2026-12-09');
    expect(today(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
});

describe('isRealDate', () => {
  it('accepts real dates, leap days included', () => {
    expect(isRealDate('2026-12-09')).toBe(true);
    expect(isRealDate('2028-02-29')).toBe(true);
  });
  it('rejects dates that do not exist', () => {
    expect(isRealDate('2027-02-29')).toBe(false);
    expect(isRealDate('2027-13-01')).toBe(false);
    expect(isRealDate('2027-04-31')).toBe(false);
    expect(isRealDate('2027-00-10')).toBe(false);
  });
  it('rejects malformed strings', () => {
    expect(isRealDate('2027-2-3')).toBe(false);
    expect(isRealDate('2027/02/03')).toBe(false);
    expect(isRealDate('')).toBe(false);
    expect(isRealDate('tomorrow')).toBe(false);
    expect(isRealDate('2027-02-03T00:00')).toBe(false);
  });
});

describe('isSaturday', () => {
  it('is true only for Saturdays', () => {
    expect(isSaturday('2026-12-12')).toBe(true);
    expect(isSaturday('2026-12-11')).toBe(false);
    expect(isSaturday('2026-12-13')).toBe(false);
  });
});

describe('addDays', () => {
  it('crosses a month end', () => {
    expect(addDays('2026-12-30', 1)).toBe('2026-12-31');
    expect(addDays('2027-01-30', 3)).toBe('2027-02-02');
  });
  it('crosses a year end', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
  it('does not skip or repeat a day over a DST change', () => {
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15');
    expect(addDays('2026-10-31', 2)).toBe('2026-11-02');
    expect(addDays('2027-03-14', -1)).toBe('2027-03-13');
  });
  it('adds nothing for 0 and handles leap days', () => {
    expect(addDays('2026-12-09', 0)).toBe('2026-12-09');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
});

describe('saturdayOf', () => {
  it('is the next Saturday from a Wednesday', () => {
    expect(saturdayOf('2026-12-09')).toBe('2026-12-12');
  });
  it('is the same day on a Saturday', () => {
    expect(saturdayOf('2026-12-12')).toBe('2026-12-12');
  });
  it('is the day before on a Sunday', () => {
    expect(saturdayOf('2026-12-13')).toBe('2026-12-12');
  });
  it('is the next Saturday from a Monday and a Friday', () => {
    expect(saturdayOf('2026-12-07')).toBe('2026-12-12');
    expect(saturdayOf('2026-12-11')).toBe('2026-12-12');
  });
  it('always gives a Saturday', () => {
    for (let i = 0; i < 14; i++) expect(isSaturday(saturdayOf(addDays('2027-03-08', i)))).toBe(true);
  });
});

describe('daysBetween', () => {
  it('is positive when b is later', () => {
    expect(daysBetween('2026-12-12', '2026-12-26')).toBe(14);
  });
  it('is negative when b is earlier', () => {
    expect(daysBetween('2026-12-26', '2026-12-12')).toBe(-14);
  });
  it('is 0 for the same day', () => {
    expect(daysBetween('2026-12-12', '2026-12-12')).toBe(0);
  });
  it('counts whole days across a DST change', () => {
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
    expect(daysBetween('2026-10-31', '2026-11-02')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
});
