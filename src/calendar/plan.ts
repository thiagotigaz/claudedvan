import type { Project } from '../engine/compose';
import type { CalendarSettings, Recipe, Step } from '../engine/types';
import { addDays, daysBetween, isRealDate, saturdayOf } from './dates';

/** Pure logic: no React, no DOM. `today` is an argument so tests never depend on the clock. */

export const DEFAULTS = { hours: 8, onlineDays: 14 };

/** the plan stops after this many weekends (five years) */
const MAX_WEEKENDS = 260;

export type PlannedStep = { step: string; hours: number; part?: [n: number, of: number] };
export type Weekend = {
  sat: string; // YYYY-MM-DD
  hours: number; // what the weekend has (0 = off)
  own: boolean; // its hours were set for this weekend
  used: number;
  steps: PlannedStep[];
  helpers: string[]; // step ids with `helper`
  endsEarly?: { step: string; days: number; why: string };
};
export type Plan = {
  weekends: Weekend[]; // from the first weekend to the last with work, off ones included
  finish: string | null; // Sunday of the last weekend with work; null when nothing is left
  done: { steps: number; hours: number };
  noEstimate: string[]; // step ids with no `hours`
  tooLong: boolean; // stopped at 260 weekends
};

/** The part of a Project the planner reads, so tests can pass a few made-up steps. */
export type PlanInput = Pick<Project, 'steps'> & { recipe: Pick<Recipe, 'done'> };

const needsHelper = (s: Step) => !!s.helper || !!s.tools?.includes('helper');

export function plan(project: PlanInput, settings: CalendarSettings, today: string): Plan {
  const doneIds = new Set(project.recipe.done ?? []);
  const done = { steps: 0, hours: 0 };
  const counted = new Set<string>();
  for (const s of project.steps) {
    if (!doneIds.has(s.id) || counted.has(s.id)) continue;
    counted.add(s.id);
    done.steps += 1;
    done.hours += s.hours ?? 0;
  }
  const todo = project.steps.filter((s) => !doneIds.has(s.id));

  // §5.1: the first weekend is on or after the start and on or after today (strings compare as dates)
  const start = settings.start !== undefined && isRealDate(settings.start) ? settings.start : today;
  const first = saturdayOf(start > today ? start : today);

  const ownWeekends = settings.weekends ?? {};
  const buildHours = settings.hours ?? DEFAULTS.hours;

  // where each step with a `wait` ended: the Saturday and the days its dependants must wait
  const waits = new Map<string, { endSat: string; days: number; why: string }>();
  // a step that needs a waited step can't start before its wait is over
  const blockedBy = (step: Step, sat: string) => {
    for (const n of step.needs ?? []) {
      const w = waits.get(n);
      if (w && !(sat > w.endSat && daysBetween(w.endSat, sat) >= w.days)) return { id: n, ...w };
    }
    return null;
  };

  const weekends: Weekend[] = [];
  const noEstimate: string[] = [];
  let i = 0; // next step to plan
  let left: number | null = null; // hours still to place of a step that is split across weekends
  let pieces: PlannedStep[] = []; // what has been placed of the current step

  while (i < todo.length && weekends.length < MAX_WEEKENDS) {
    const sat = addDays(first, 7 * weekends.length);
    const own = Object.hasOwn(ownWeekends, sat);
    const hours = own ? ownWeekends[sat] : buildHours;
    const wk: Weekend = { sat, hours, own, used: 0, steps: [], helpers: [] };
    weekends.push(wk);
    if (!(hours > 0)) continue; // off

    while (i < todo.length) {
      const step = todo[i];
      if (left === null) {
        const block = blockedBy(step, sat);
        if (block) {
          // a weekend with work ends early and says why; an empty one is just waited through
          if (wk.steps.length > 0) wk.endsEarly = { step: block.id, days: block.days, why: block.why };
          break;
        }
        if (step.hours === undefined) noEstimate.push(step.id);
      }

      const want: number = left ?? (step.hours !== undefined && step.hours > 0 ? step.hours : 0);
      let placed: number;
      let finished: boolean;
      if (want <= hours - wk.used) {
        placed = want;
        finished = true;
      } else if (wk.used === 0) {
        // "empty" means no hours used, so a weekend holding only 0 h steps still splits a long step
        placed = hours;
        finished = false;
      } else {
        break; // doesn't fit: the weekend ends and the step starts the next one
      }

      const piece: PlannedStep = { step: step.id, hours: placed };
      wk.steps.push(piece);
      wk.used += placed;
      pieces.push(piece);
      if (needsHelper(step) && !wk.helpers.includes(step.id)) wk.helpers.push(step.id);

      if (!finished) {
        left = want - placed;
        break; // the weekend is full; the rest continues next weekend
      }
      if (pieces.length > 1) pieces.forEach((p, k) => (p.part = [k + 1, pieces.length]));
      if (step.wait) waits.set(step.id, { endSat: sat, days: step.wait.days, why: step.wait.why });
      pieces = [];
      left = null;
      i += 1;
    }
  }

  const tooLong = i < todo.length;
  if (!tooLong) while (weekends.length > 0 && weekends[weekends.length - 1].steps.length === 0) weekends.pop();
  const last = [...weekends].reverse().find((w) => w.steps.length > 0);

  return {
    weekends,
    finish: last ? addDays(last.sat, 1) : null,
    done,
    noEstimate,
    tooLong,
  };
}

/**
 * Working weekends late (positive), early (negative) or 0 against a kept finish date (§5.6).
 * Late counts weekends with work after the target's weekend. Early is counted in calendar
 * weekends, because this function has no settings to know which weekends would have been off.
 */
export function vsTarget(p: Plan, target: string): number {
  if (!isRealDate(target) || p.finish === null) return 0;
  const targetSat = saturdayOf(target);
  const late = p.weekends.filter((w) => w.steps.length > 0 && w.sat > targetSat).length;
  if (late > 0) return late;
  const lastSat = saturdayOf(p.finish);
  return lastSat < targetSat ? -(daysBetween(lastSat, targetSat) / 7) : 0;
}
