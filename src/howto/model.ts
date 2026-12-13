import { item } from '../engine/catalog';
import { howOf, type Step } from '../engine/types';

const PLAIN = new Set(['text', 'show', 'view', 'cite']);

/** True when any sub-step of the step has a field beyond `text`, `show`, `view` and `cite`. */
export function hasDetail(step: Step): boolean {
  return step.how.some((h) => Object.entries(howOf(h)).some(([k, v]) => !PLAIN.has(k) && v !== undefined));
}

/**
 * What is wrong with a step's sub-steps: a `tools` id the step doesn't list, and a `consumables`
 * or catalog `parts` id the build never buys (any step). A `parts` id that isn't in the catalog is
 * a 3D part id; it is dropped silently, like a `needs` id from a module that isn't in the recipe.
 */
export function subStepProblems(step: Step, project: { bom: { item: string }[] }): string[] {
  const problems: string[] = [];
  const bought = new Set(project.bom.map((l) => l.item));
  const listed = new Set(step.tools ?? []);
  step.how.forEach((h, i) => {
    const sub = howOf(h);
    const where = `Step "${step.id}", sub-step ${i}`;
    for (const t of sub.tools ?? []) if (!listed.has(t)) problems.push(`${where}: tool "${t}" is not in the step's tools.`);
    for (const c of sub.consumables ?? []) if (!bought.has(c)) problems.push(`${where}: consumable "${c}" is not bought in this build.`);
    for (const p of sub.parts ?? []) if (item(p) && !bought.has(p)) problems.push(`${where}: part "${p}" is not bought in this build.`);
  });
  return problems;
}
