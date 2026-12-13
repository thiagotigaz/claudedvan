// Puts the safety rules (rules.ts) on the steps of a composed build: one instruction per rule per step it names,
// when that step is in the build and the rule's `when` holds. `compose` calls it right after `applyManual`.
// The source is in `cite`, never in the text (spec §7.1).

import type { HowStep, Step } from '../engine/types';
import { SAFETY_RULES, type BuildFacts } from './rules';

export function applySafety(facts: BuildFacts, steps: Step[]): { extend: { step: string; how: HowStep[] }[] } {
  const have = new Set(steps.map((s) => s.id));
  const extend: { step: string; how: HowStep[] }[] = [];
  for (const rule of SAFETY_RULES) {
    if (!rule.when(facts)) continue;
    const ids = typeof rule.step === 'function' ? rule.step(facts) : [rule.step];
    for (const step of new Set(ids)) {
      if (!step || !have.has(step)) continue;
      extend.push({ step, how: [{ text: rule.text, cite: rule.cite, ...(rule.show ? { show: rule.show } : {}) }] });
    }
  }
  return { extend };
}
