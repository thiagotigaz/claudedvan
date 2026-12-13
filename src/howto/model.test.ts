import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import type { Step } from '../engine/types';
import { RECIPES } from '../recipes';
import { hasDetail, subStepProblems } from './model';

const step = (over: Partial<Step> = {}): Step => ({ id: 's1', phase: 'prep', order: 1, title: 'A step', how: ['one', 'two'], ...over });
const buys = (...items: string[]) => ({ bom: items.map((item) => ({ item })) });

describe('hasDetail', () => {
  for (const r of RECIPES) {
    it(`is false for every step of ${r.name}`, () => {
      for (const s of compose(r).steps) expect(hasDetail(s), s.id).toBe(false);
    });
  }

  it('is false for a step with only text, show, view and cite', () => {
    const s = step({ how: ['plain', { text: 'shown', show: ['fan'], view: 'top', cite: [{ name: 'X', url: 'https://example.com' }] }] });
    expect(hasDetail(s)).toBe(false);
  });

  it('is true for a sub-step with tools', () => {
    expect(hasDetail(step({ how: [{ text: 'x', tools: ['drill'] }] }))).toBe(true);
  });

  it('ignores a field that is undefined', () => {
    expect(hasDetail(step({ how: [{ text: 'x', tools: undefined }] }))).toBe(false);
  });
});

describe('subStepProblems', () => {
  it('reports a tool that is not in Step.tools', () => {
    const s = step({ tools: ['drill'], how: [{ text: 'x', tools: ['drill'] }, { text: 'y', tools: ['jigsaw'] }] });
    const out = subStepProblems(s, buys());
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('s1');
    expect(out[0]).toContain('sub-step 1');
    expect(out[0]).toContain('jigsaw');
  });

  it('reports a tool when the step lists none', () => {
    expect(subStepProblems(step({ how: [{ text: 'x', tools: ['drill'] }] }), buys())).toHaveLength(1);
  });

  it('reports a consumable the build does not buy', () => {
    const s = step({ how: [{ text: 'x', consumables: ['rust-primer'] }] });
    expect(subStepProblems(s, buys('dicor'))).toHaveLength(1);
    expect(subStepProblems(s, buys('rust-primer'))).toEqual([]);
  });

  it('reports a catalog part the build does not buy', () => {
    const s = step({ how: [{ text: 'x', parts: ['rust-primer'] }] });
    expect(subStepProblems(s, buys())).toHaveLength(1);
    expect(subStepProblems(s, buys('rust-primer'))).toEqual([]);
  });

  it('drops an unknown, non-catalog part id silently', () => {
    expect(subStepProblems(step({ how: [{ text: 'x', parts: ['no-such-part-in-3d'] }] }), buys())).toEqual([]);
  });

  it("accepts rust-primer and the step's tools on the family sample's fan step", () => {
    const project = compose(RECIPES[0]);
    const fan = project.steps.find((s) => s.id === 'fan');
    expect(fan).toBeDefined();
    const withDetail: Step = {
      ...fan!,
      how: [
        { text: 'drill', tools: ['drill'] },
        { text: 'prime', tools: ['deburr'], consumables: ['rust-primer'] },
      ],
    };
    expect(subStepProblems(withDetail, project)).toEqual([]);
  });
});
