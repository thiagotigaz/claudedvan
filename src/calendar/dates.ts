/** Dates here are local-time `YYYY-MM-DD` strings, with no time zone in them. */

const SHAPE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** A local date from a `YYYY-MM-DD` string (the month and day may overflow, as in `new Date`). */
function at(s: string, plusDays = 0): Date {
  const d = new Date(2000, 0, 1);
  // setFullYear, because `new Date(y, ...)` reads years 0 to 99 as 1900 to 1999
  d.setFullYear(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)) + plusDays);
  return d;
}

const fmt = (d: Date) => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** A real calendar date: `2026-02-30` is not. */
export function isRealDate(s: unknown): s is string {
  if (typeof s !== 'string' || !SHAPE.test(s)) return false;
  return fmt(at(s)) === s;
}

/** A real date that falls on a Saturday. */
export function isSaturday(s: unknown): s is string {
  return isRealDate(s) && at(s).getDay() === 6;
}

/** The date `n` days later (or earlier, when `n` is negative). */
export function addDays(date: string, n: number): string {
  return fmt(at(date, n));
}

/** The date if it is a Saturday, the day before if it is a Sunday, else the next Saturday. */
export function saturdayOf(date: string): string {
  const day = at(date).getDay();
  if (day === 6) return date;
  return addDays(date, day === 0 ? -1 : 6 - day);
}
