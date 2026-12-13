import type { CalendarSettings } from '../engine/types';
import { isRealDate, isSaturday, saturdayOf } from './dates';

/** What an unset field means. A calendar whose fields are all these is not stored. */
export const DEFAULTS = { hours: 8, onlineDays: 14 };

/** The most weekends with their own hours; the 105th and later are dropped. */
const MAX_WEEKENDS = 104;
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Hours from `min` to 40 in halves. */
const inHalves = (x: unknown, min: number): x is number =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= 40 && Number.isInteger(x * 2);

/**
 * Make anything read from storage, a file or pasted JSON into calendar settings the app can run.
 * Each good field is kept and each bad one dropped on its own; undefined when nothing is left.
 */
export function cleanCalendar(raw: unknown): CalendarSettings | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: CalendarSettings = {};
  if (typeof raw.start === 'string' && isRealDate(raw.start)) out.start = raw.start;
  if (inHalves(raw.hours, 1)) out.hours = raw.hours;
  if (typeof raw.onlineDays === 'number' && Number.isInteger(raw.onlineDays) && raw.onlineDays >= 0 && raw.onlineDays <= 90) out.onlineDays = raw.onlineDays;
  if (typeof raw.target === 'string' && isRealDate(raw.target)) out.target = raw.target;
  if (isPlainObject(raw.weekends)) {
    const weekends: Record<string, number> = {};
    let kept = 0;
    for (const key of Object.keys(raw.weekends)) {
      if (UNSAFE_KEYS.has(key) || !isSaturday(key)) continue;
      const v = raw.weekends[key];
      if (!inHalves(v, 0)) continue;
      if (kept >= MAX_WEEKENDS) break;
      weekends[key] = v;
      kept++;
    }
    if (kept > 0) out.weekends = weekends;
  }
  return Object.keys(out).length ? out : undefined;
}

/** The settings without the weekends before this one (`saturdayOf(today)`); no `weekends` left when none remain. */
export function pruneWeekends(settings: CalendarSettings, today: string): CalendarSettings {
  if (!settings.weekends) return settings;
  const first = saturdayOf(today);
  const weekends: Record<string, number> = {};
  let kept = 0;
  for (const [sat, hours] of Object.entries(settings.weekends)) {
    if (sat < first) continue;
    weekends[sat] = hours;
    kept++;
  }
  const { weekends: _old, ...rest } = settings;
  return kept > 0 ? { ...rest, weekends } : rest;
}

export type CalendarPatch = { [K in keyof CalendarSettings]?: CalendarSettings[K] | undefined };

/**
 * Apply a change, prune old weekends, and leave defaults out. A patch value of `undefined` clears a field.
 * Undefined when everything is a default.
 */
export function withSetting(settings: CalendarSettings | undefined, patch: CalendarPatch, today: string): CalendarSettings | undefined {
  const merged: CalendarPatch = { ...settings, ...patch };
  const next: CalendarSettings = {};
  if (merged.start !== undefined) next.start = merged.start;
  if (merged.hours !== undefined && merged.hours !== DEFAULTS.hours) next.hours = merged.hours;
  if (merged.onlineDays !== undefined && merged.onlineDays !== DEFAULTS.onlineDays) next.onlineDays = merged.onlineDays;
  if (merged.target !== undefined) next.target = merged.target;
  if (merged.weekends !== undefined) next.weekends = merged.weekends;
  const pruned = pruneWeekends(next, today);
  return Object.keys(pruned).length ? pruned : undefined;
}
