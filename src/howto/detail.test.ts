import { describe, expect, it, vi } from 'vitest';
import { compose } from '../engine/compose';
import { MAXXFAN } from '../modules/vent';
import { RECIPES } from '../recipes';
import { howOf, type Step } from '../engine/types';
import { mergeDetail } from './detail';

const cite = { name: 'Maker manual', section: '1', url: 'https://example.com/manual' };
const step = (id: string, how: Step['how']): Step => ({ id, phase: 'prep', order: 1, title: id, how });

describe('mergeDetail', () => {
  it('returns the same steps and no problems when there is no detail', () => {
    const steps = [step('a', ['one'])];
    const out = mergeDetail(steps, undefined);
    expect(out.steps).toBe(steps);
    expect(out.problems).toEqual([]);
  });

  it('reports a key that names a missing step', () => {
    const out = mergeDetail([step('a', ['one'])], { b: { 0: { tools: ['drill'] } } });
    expect(out.problems).toHaveLength(1);
    expect(out.problems[0]).toContain('"b"');
  });

  it('reports an index past the list, a negative one and a non-integer one', () => {
    const out = mergeDetail([step('a', ['one', 'two'])], {
      a: { 2: { tools: ['x'] }, [-1 as number]: { tools: ['x'] }, [1.5 as number]: { tools: ['x'] }, 1: { tools: ['ok'] } },
    });
    expect(out.problems).toHaveLength(3);
    expect(howOf(out.steps[0].how[1]).tools).toEqual(['ok']);
  });

  it('keeps text, show, view and cite and adds the authored fields', () => {
    const line = { text: 'Drill it.', show: ['fan'], view: 'top' as const, cite: [cite] };
    const out = mergeDetail([step('a', [line])], { a: { 0: { tools: ['drill'], check: 'Four holes.', wait: { text: 'Dry', hours: 1 } } } });
    expect(out.problems).toEqual([]);
    expect(howOf(out.steps[0].how[0])).toEqual({ ...line, tools: ['drill'], check: 'Four holes.', wait: { text: 'Dry', hours: 1 } });
  });

  it('turns a string into a HowStep with the same text', () => {
    const out = mergeDetail([step('a', ['Plain line.'])], { a: { 0: { consumables: ['dicor'] } } });
    expect(out.steps[0].how[0]).toEqual({ text: 'Plain line.', consumables: ['dicor'] });
  });

  it('leaves lines with no key exactly as they were', () => {
    const second = { text: 'Second', show: ['x'] };
    const out = mergeDetail([step('a', ['First', second, 'Third'])], { a: { 2: { check: 'ok' } } });
    expect(out.steps[0].how[0]).toBe('First');
    expect(out.steps[0].how[1]).toBe(second);
  });

  it("does not change the module's own step", () => {
    const own = step('a', ['one']);
    mergeDetail([own], { a: { 0: { check: 'ok' } } });
    expect(own.how).toEqual(['one']);
  });
});

describe('compose', () => {
  const family = RECIPES[0];

  it('reports a module detail key that names a missing step or line', () => {
    const real = MAXXFAN.build;
    const spy = vi.spyOn(MAXXFAN, 'build').mockImplementation((ctx, v) => ({ ...real(ctx, v), detail: { nope: { 0: { check: 'x' } }, fan: { 9: { check: 'x' } } } }));
    try {
      const problems = compose(family).problems.filter((p) => p.startsWith(MAXXFAN.name));
      expect(problems).toHaveLength(2);
    } finally {
      spy.mockRestore();
    }
  });

  it("merges a module's detail before extend lines, which stay after it and untouched", () => {
    const plain = compose(family).steps.find((s) => s.id === 'fan')!;
    const real = MAXXFAN.build;
    const spy = vi.spyOn(MAXXFAN, 'build').mockImplementation((ctx, v) => ({
      ...real(ctx, v),
      detail: { fan: { 1: { tools: ['drill'] } } },
      extend: [{ step: 'fan', how: ['Added by another module.'] }],
    }));
    try {
      const p = compose(family);
      expect(p.problems).toEqual([]);
      const fan = p.steps.find((s) => s.id === 'fan')!;
      const base = plain.how.map(howOf);
      expect(fan.how).toHaveLength(plain.how.length + 1);
      expect(howOf(fan.how[1])).toEqual({ ...base[1], tools: ['drill'] });
      expect(fan.how[0]).toEqual(plain.how[0]);
      expect(fan.how[fan.how.length - 1]).toBe('Added by another module.');
    } finally {
      spy.mockRestore();
    }
  });
});
