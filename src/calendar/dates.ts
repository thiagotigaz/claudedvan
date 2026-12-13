/**
 * Local calendar dates as `YYYY-MM-DD` strings. The arithmetic runs on UTC midnights built from
 * the parsed parts, so a daylight-saving change never moves a day. No React, no DOM.
 */

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
const FORMAT = /^\d{4}-\d{2}-\d{2}$/;

const parts = (s: string): [number, number, number] => {
  const [y, m, d] = s.split('-').map(Number);
  return [y, m, d];
};
const utc = (s: string) => {
  const [y, m, d] = parts(s);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

/** The local date of `d` (now unless given). */
export const today = (d: Date = new Date()): string =>
  `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** True for a well-formed date that exists on the calendar (not 2027-02-29). */
export const isRealDate = (s: string): boolean => {
  if (typeof s !== 'string' || !FORMAT.test(s)) return false;
  return fromUtc(utc(s)) === s;
};

export const isSaturday = (s: string): boolean => new Date(utc(s)).getUTCDay() === 6;

/** `s` plus `n` whole days (`n` may be negative). */
export const addDays = (s: string, n: number): string => fromUtc(utc(s) + n * 86_400_000);

/** The weekend's Saturday: the date if Saturday, the day before if Sunday, else the next Saturday. */
export const saturdayOf = (s: string): string => {
  const dow = new Date(utc(s)).getUTCDay();
  if (dow === 6) return s;
  if (dow === 0) return addDays(s, -1);
  return addDays(s, 6 - dow);
};

/** Whole days from `a` to `b`: positive when `b` is later. */
export const daysBetween = (a: string, b: string): number => Math.round((utc(b) - utc(a)) / 86_400_000);
