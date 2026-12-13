import { howOf, type Contribution, type How, type Step } from '../engine/types';

/**
 * Merge a module's authored `detail` into the `how` lines of the steps that module returned.
 * Keyed by step id and the 0-based index in the module's own list, so call it right after the
 * module's steps are collected, before any `extend`, manual, finish or safety line is added.
 * A line with no key is left as it was (a string stays a string). A key that names a step the
 * module didn't return, or an index outside its list, is reported and ignored.
 */
export function mergeDetail(steps: Step[], detail: Contribution['detail']): { steps: Step[]; problems: string[] } {
  if (!detail) return { steps, problems: [] };
  const problems: string[] = [];
  const out = steps.map((s) => ({ ...s, how: [...s.how] }));
  for (const [id, byIndex] of Object.entries(detail)) {
    const targets = out.filter((s) => s.id === id);
    if (!targets.length) {
      problems.push(`Detail names step "${id}", which the module does not return.`);
      continue;
    }
    for (const [key, extra] of Object.entries(byIndex)) {
      const at = Number(key);
      for (const step of targets) {
        if (!Number.isInteger(at) || at < 0 || at >= step.how.length) {
          problems.push(`Detail for step "${id}" names line ${key}, but the step has ${step.how.length} line${step.how.length === 1 ? '' : 's'}.`);
          continue;
        }
        const line: How = step.how[at];
        const base = howOf(line);
        const given = Object.fromEntries(Object.entries(extra).filter(([, v]) => v !== undefined));
        step.how[at] = { ...base, ...given, text: base.text };
      }
    }
  }
  return { steps: out, problems };
}
