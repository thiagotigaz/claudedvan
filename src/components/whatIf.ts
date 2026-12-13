import { choicesFor, compose, withModule, type Project } from '../engine/compose';
import { SLOTS, type Check, type Recipe, type Step } from '../engine/types';

/**
 * A step "cuts the body" when it makes a hole through the van's steel: its id ends in -hole or
 * -holes, or it is a prep or floor step whose title says hole (the roof fan, the toilet vent).
 * One step can drill several holes (four post feet), so this counts steps, not holes.
 */
export const cutsBody = (s: Step) => /-holes?$/.test(s.id) || ((s.phase === 'prep' || s.phase === 'floor') && /\bholes?\b/i.test(s.title));

/** What the Setup page needs to know about a whole build, small enough to keep many of. */
export interface Summary {
  now: number;
  later: number;
  steps: number;
  /** titles of the steps that cut through the body */
  holes: string[];
  /** per module id: how many steps it brings and which of them cut the body */
  byModule: Map<string, { steps: number; holes: string[] }>;
  /** checks that fail or warn */
  bad: Check[];
  problems: string[];
}

export function summarize(p: Project): Summary {
  const byModule = new Map<string, { steps: number; holes: string[] }>();
  for (const s of p.steps) {
    const e = byModule.get(s.module ?? '') ?? { steps: 0, holes: [] };
    e.steps++;
    if (cutsBody(s)) e.holes.push(s.title);
    byModule.set(s.module ?? '', e);
  }
  return {
    now: p.totals.now,
    later: p.totals.later,
    steps: p.steps.length,
    holes: p.steps.filter(cutsBody).map((s) => s.title),
    byModule,
    bad: p.checks.filter((c) => c.status !== 'ok'),
    problems: p.problems,
  };
}

/** What changes prices, steps and checks; the name, blurb, spare money and finished steps do not. */
export const recipeKey = (r: Recipe) => JSON.stringify([r.van, r.modules, r.values, r.swaps ?? {}, r.finishes ?? {}]);

// Builds composed earlier, by key. Flipping an option and back, or comparing, costs nothing the second time.
const cache = new Map<string, Summary>();
export function summaryOf(r: Recipe, project?: Project): Summary {
  const key = recipeKey(r);
  let s = cache.get(key);
  if (!s) {
    s = summarize(project ?? compose(r));
    if (cache.size > 400) cache.clear();
    cache.set(key, s);
  }
  return s;
}

/**
 * The build with one group's finish swapped for `finish` (a string `formatFinish` made, valid for
 * its material: an invalid one is ignored when composing and would price as the old finish).
 */
export const priceWithFinish = (recipe: Recipe, group: string, finish: string | undefined): Summary => {
  const finishes = { ...recipe.finishes };
  if (finish === undefined) delete finishes[group];
  else finishes[group] = finish;
  return summaryOf({ ...recipe, finishes });
};

/**
 * The build as it is, and the build with each alternative in each slot: `slot:module`, and
 * `slot:` for leaving an optional slot empty. The options already picked reuse the build itself.
 */
export function whatIfs(recipe: Recipe): { base: Summary; options: Map<string, Summary> } {
  const base = summaryOf(recipe);
  const options = new Map<string, Summary>();
  for (const slot of SLOTS) {
    const chosen = recipe.modules[slot.id];
    for (const def of choicesFor(slot.id)) options.set(`${slot.id}:${def.id}`, def.id === chosen ? base : summaryOf(withModule(recipe, slot.id, def.id)));
    if (!slot.required) options.set(`${slot.id}:`, !chosen ? base : summaryOf(withModule(recipe, slot.id, undefined)));
  }
  return { base, options };
}
