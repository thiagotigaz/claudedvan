/**
 * Planned against real: what a build's plan costs, what was bought, what is left to buy
 * (spec §5, docs/specs/purchase-tracker.md).
 *
 * `summarize` is pure: it reads its two arguments and nothing else (no catalog lookups, no clock,
 * no storage). `compose` stays free of purchases.
 */
import type { PricedLine, Project } from '../engine/compose';
import { PHASES, type PhaseId } from '../engine/types';
import type { Purchase } from './store';

export type LineStatus = 'to-buy' | 'part' | 'bought';

/** One shopping line and what was bought for it. Money is in dollars, rounded to cents. */
export interface LineSummary {
  line: PricedLine;
  /** the phase of the line's step */
  phase: PhaseId;
  /** `qty × price` */
  planned: number;
  /** sum of the purchases' `qty`, in the catalog item's unit */
  bought: number;
  /** sum of the purchases' `paid` */
  spent: number;
  /** `max(0, qty − bought) × price` */
  left: number;
  status: LineStatus;
  /** oldest first, as given */
  purchases: Purchase[];
}

export interface Totals {
  planned: number;
  spent: number;
  left: number;
  /** `spent + left` */
  expected: number;
  /** `expected − planned`: positive means over, negative means under */
  diff: number;
}

/** The same numbers for the lines of "this build" and for the lines "bought later". */
export interface SplitTotals {
  build: Totals;
  later: Totals;
}

export interface Summary {
  /** by the line's current item (after swaps), in the order of `project.bom` */
  lines: Map<string, LineSummary>;
  /** purchases with no plan line: something not on the list */
  extras: Purchase[];
  /** purchases for a plan line that is no longer in the build */
  gone: Purchase[];
  /** every phase of `PHASES`, in order */
  phases: Record<PhaseId, SplitTotals>;
  /** the sum of the phases */
  whole: SplitTotals;
}

type Sums = { planned: number; spent: number; left: number };
const zero = (): Sums => ({ planned: 0, spent: 0, left: 0 });
const cents = (x: number) => Math.round(x * 100) / 100;

function totals(s: Sums): Totals {
  const expected = s.spent + s.left;
  return { planned: cents(s.planned), spent: cents(s.spent), left: cents(s.left), expected: cents(expected), diff: cents(expected - s.planned) };
}

/** Quantities are summed as floats: allow for a rounding error when comparing with the plan's qty. */
const EPS = 1e-9;

export function summarize(project: Project, purchases: Purchase[]): Summary {
  const byAsked = new Map<string, PricedLine>();
  const byItem = new Map<string, PricedLine>();
  for (const l of project.bom) {
    if (!byAsked.has(l.asked)) byAsked.set(l.asked, l);
    byItem.set(l.item, l);
  }

  // purchases for each line, by the line's current item
  const mine = new Map<string, Purchase[]>();
  const extras: Purchase[] = [];
  const gone: Purchase[] = [];
  /** the line a purchase counts for, if any */
  const lineOf = new Map<Purchase, PricedLine>();
  for (const p of purchases) {
    if (p.line === undefined) {
      extras.push(p); // an extra is never matched by item
      continue;
    }
    const l = byAsked.get(p.line) ?? (p.item !== undefined ? byItem.get(p.item) : undefined);
    if (!l) {
      gone.push(p);
      continue;
    }
    lineOf.set(p, l);
    const list = mine.get(l.item);
    if (list) list.push(p);
    else mine.set(l.item, [p]);
  }

  const byPhase = new Map<PhaseId, { build: Sums; later: Sums }>(PHASES.map((ph) => [ph.id, { build: zero(), later: zero() }]));
  const bucket = (phase: PhaseId, later: boolean | undefined) => byPhase.get(phase)![later ? 'later' : 'build'];
  const rows = new Map<string, LineSummary>();

  for (const l of project.bom) {
    const list = mine.get(l.item) ?? [];
    const phase = project.steps[project.stepIndex.get(l.step) ?? 0]?.phase ?? PHASES[0].id;
    let bought = 0;
    let spent = 0;
    for (const p of list) {
      bought += p.qty;
      spent += p.paid;
    }
    const planned = l.qty * l.price;
    const left = Math.max(0, l.qty - bought) * l.price;
    const status: LineStatus = bought <= 0 ? 'to-buy' : bought >= l.qty - EPS ? 'bought' : 'part';
    rows.set(l.item, { line: l, phase, planned: cents(planned), bought, spent: cents(spent), left: cents(left), status, purchases: list });
    // planned and left follow the line; spent follows each purchase's own phase, below
    const b = bucket(phase, l.later);
    b.planned += planned;
    b.left += left;
  }

  // Spent: every purchase in its own phase. A matched one follows its line's bought-later flag;
  // an extra or one no longer in the plan has no line, so it counts in "this build".
  for (const p of purchases) bucket(p.phase, lineOf.get(p)?.later).spent += p.paid;

  const whole = { build: zero(), later: zero() };
  const phases = {} as Record<PhaseId, SplitTotals>;
  for (const ph of PHASES) {
    const s = byPhase.get(ph.id)!;
    phases[ph.id] = { build: totals(s.build), later: totals(s.later) };
    for (const k of ['build', 'later'] as const) {
      whole[k].planned += s[k].planned;
      whole[k].spent += s[k].spent;
      whole[k].left += s[k].left;
    }
  }
  return { lines: rows, extras, gone, phases, whole: { build: totals(whole.build), later: totals(whole.later) } };
}
