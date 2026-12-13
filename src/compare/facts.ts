/**
 * "At a glance" and "Cost by phase": the numbers that decide between builds, from a composed
 * project, without React (compare-builds spec §5.2 and §6).
 */
import { cutsBody, recipeKey } from '../components/whatIf';
import { type Project } from '../engine/compose';
import { PHASES } from '../engine/types';
import { cardFacts } from '../gallery/explore';
import { usd } from '../model/format';
import { GAL_PER_PERSON_DAY } from '../modules/water';
import { moneyDelta, row, type Cell, type Row, type Section } from './rows';

/** One build's deciding numbers. */
export interface BuildFacts {
  /** the van's name */
  van: string;
  /** dollars: bought now, the spare money on top, bought later */
  now: number;
  spare: number;
  later: number;
  /** dollars bought now in each phase, in `PHASES` order; they add up to `now` within a cent */
  byPhase: number[];
  /** belted seats a module declares; undefined when none does (the van's own) */
  seats?: number;
  sleeps: number;
  freshGal?: number;
  /** days the fresh water lasts for `sleeps` people (at least 1), one decimal */
  waterDays?: number;
  /** days off the grid; Infinity when charging keeps up; undefined with no battery */
  powerDays?: number;
  hours: number;
  steps: number;
  /** steps that cut through the body */
  holes: number;
  fail: number;
  warn: number;
  problems: string[];
}

const cents = (x: number) => Math.round(x * 100) / 100;

function compute(p: Project): BuildFacts {
  const { seats, sleeps } = cardFacts(p);
  const byPhase = PHASES.map(() => 0);
  for (const l of p.bom) {
    if (l.later) continue;
    const phase = p.steps[p.stepIndex.get(l.step) ?? 0]?.phase ?? PHASES[0].id;
    byPhase[PHASES.findIndex((x) => x.id === phase)] += l.total;
  }
  const freshGal = p.facts.freshGal;
  return {
    van: p.van.name,
    now: p.totals.now,
    spare: p.totals.contingency,
    later: p.totals.later,
    byPhase: byPhase.map(cents),
    seats,
    sleeps,
    freshGal,
    waterDays: freshGal === undefined ? undefined : Math.round((freshGal / (GAL_PER_PERSON_DAY * Math.max(1, sleeps))) * 10) / 10,
    powerDays: p.facts.powerDays,
    hours: Math.round(p.steps.reduce((n, s) => n + (s.hours ?? 0), 0) * 10) / 10,
    steps: p.steps.length,
    holes: p.steps.filter(cutsBody).length,
    fail: p.checks.filter((c) => c.status === 'fail').length,
    warn: p.checks.filter((c) => c.status === 'warn').length,
    problems: p.problems,
  };
}

// Builds composed earlier, by key (the key covers the van, modules, values and swaps).
const cache = new Map<string, BuildFacts>();

/** A composed build's numbers, kept by `recipeKey` like `summaryOf`. */
export function buildFacts(project: Project): BuildFacts {
  const key = recipeKey(project.recipe);
  let f = cache.get(key);
  if (!f) {
    f = compute(project);
    if (cache.size > 400) cache.clear();
    cache.set(key, f);
  }
  return f;
}

const money = (n: number): Cell => ({ text: usd(n), money: n, mono: true });
const moneyRow = (id: string, label: string, cells: Cell[]) => row(id, label, cells, moneyDelta(cells));

/** Each column's count less the first column's; the first has none, nor has a column with no count. */
const countDelta = (ns: (number | undefined)[]): (number | undefined)[] =>
  ns.map((n, i) => (i === 0 || n === undefined || ns[0] === undefined ? undefined : n - ns[0]));

const countRow = (id: string, label: string, ns: (number | undefined)[], cell: (n: number | undefined) => Cell): Row =>
  row(id, label, ns.map(cell), countDelta(ns));

const plural = (n: number, one: string) => (n === 1 ? one : `${one}s`);

/** "At a glance" and "Cost by phase" for two or three builds, in the order given. */
export function glance(facts: BuildFacts[]): Section[] {
  const rows: Row[] = [];

  if (facts.some((f) => f.problems.length > 0)) {
    rows.push(
      row(
        'problems',
        'Problems',
        facts.map((f): Cell => (f.problems.length ? { text: `${f.problems.length} ${plural(f.problems.length, 'problem')}`, status: 'fail', list: f.problems } : { text: 'None' })),
      ),
    );
  }

  rows.push(
    row('van', 'Van', facts.map((f): Cell => ({ text: f.van }))),
    moneyRow('now', 'Build now', facts.map((f) => money(f.now))),
    moneyRow('spare', 'With spare money', facts.map((f) => money(f.now + f.spare))),
    moneyRow('later', 'Bought later', facts.map((f) => money(f.later))),
    countRow('seats', 'Seats', facts.map((f) => f.seats), (n) => ({ text: n === undefined ? "Van's own" : String(n) })),
    countRow('sleeps', 'Sleeps', facts.map((f) => f.sleeps), (n) => (n ? { text: String(n) } : { text: 'No bed', none: true })),
    row(
      'water',
      'Fresh water',
      facts.map((f): Cell =>
        f.freshGal === undefined || f.waterDays === undefined
          ? { text: 'No tank', none: true }
          : { text: `${f.freshGal} gal, ${f.waterDays} ${plural(f.waterDays, 'day')} for ${Math.max(1, f.sleeps)}` },
      ),
    ),
    row(
      'power',
      'Days off the grid',
      facts.map((f): Cell =>
        f.powerDays === undefined
          ? { text: 'No battery', none: true }
          : f.powerDays === Infinity
            ? { text: 'No limit' }
            : { text: `${f.powerDays.toFixed(1)} days` },
      ),
    ),
    row('work', 'Work', facts.map((f): Cell => ({ text: `${f.hours} h · ${f.steps} steps` })), countDelta(facts.map((f) => f.steps))),
    countRow('holes', 'Holes in the body', facts.map((f) => f.holes), (n) => ({ text: String(n) })),
    row(
      'checks',
      'Checks',
      facts.map((f): Cell =>
        f.fail === 0 && f.warn === 0
          ? { text: 'All pass', status: 'ok' }
          : { text: `${f.fail} fail · ${f.warn} warn`, status: f.fail > 0 ? 'fail' : 'warn' },
      ),
    ),
  );

  const phases = PHASES.map((ph, i) => moneyRow(ph.id, PHASE_LABELS[ph.id], facts.map((f) => money(f.byPhase[i] ?? 0))));

  return [
    { id: 'glance', name: 'At a glance', rows },
    { id: 'phase', name: 'Cost by phase', rows: phases },
  ];
}

/** Short row labels, spec §6. */
const PHASE_LABELS: Record<(typeof PHASES)[number]['id'], string> = {
  prep: 'Prep',
  floor: 'Floor',
  rough: 'Rough-in',
  close: 'Close',
  furniture: 'Furniture',
  finish: 'Finish',
};
