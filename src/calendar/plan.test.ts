import { describe, expect, it } from 'vitest';
import { plan, vsTarget, DEFAULTS } from './plan';
import type { Plan } from './plan';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { addDays, isSaturday } from './dates';
import type { Step } from '../engine/types';

// Saturday 2026-12-05. All dates below are fixed strings: no test reads the clock.
const SAT = '2026-12-05';

const st = (id: string, hours?: number, extra: Partial<Step> = {}): Step => ({
  id,
  phase: 'floor',
  order: 0,
  title: id,
  how: [],
  ...(hours === undefined ? {} : { hours }),
  ...extra,
});
const fake = (steps: Step[], done?: string[]) => ({ steps, recipe: { done } });
const ids = (p: Plan) => p.weekends.flatMap((w) => w.steps.map((s) => s.step));
const working = (p: Plan) => p.weekends.filter((w) => w.steps.length > 0).length;

describe('defaults', () => {
  it('are 8 hours and 14 online days', () => {
    expect(DEFAULTS).toEqual({ hours: 8, onlineDays: 14 });
  });
});

describe('packing', () => {
  it('splits a 10 h step in 8 h weekends as 8 + 2', () => {
    const p = plan(fake([st('a', 10)]), {}, SAT);
    expect(p.weekends).toHaveLength(2);
    expect(p.weekends[0].steps).toEqual([{ step: 'a', hours: 8, part: [1, 2] }]);
    expect(p.weekends[1].steps).toEqual([{ step: 'a', hours: 2, part: [2, 2] }]);
    expect(p.weekends[0].used).toBe(8);
    expect(p.weekends[1].used).toBe(2);
    expect(p.finish).toBe('2026-12-13');
  });

  it('splits a long step again when the rest is still too long', () => {
    const p = plan(fake([st('a', 20)]), {}, SAT);
    expect(p.weekends.map((w) => w.steps[0].part)).toEqual([[1, 3], [2, 3], [3, 3]]);
    expect(p.weekends.map((w) => w.used)).toEqual([8, 8, 4]);
  });

  it('starts a 3 h step next weekend when only 2 h are left', () => {
    const p = plan(fake([st('a', 6), st('b', 3)]), {}, SAT);
    expect(p.weekends[0].steps).toEqual([{ step: 'a', hours: 6 }]);
    expect(p.weekends[0].used).toBe(6);
    expect(p.weekends[1].steps).toEqual([{ step: 'b', hours: 3 }]);
  });

  it('never leaves build order, even when a later step would fit', () => {
    const p = plan(fake([st('a', 5), st('b', 4), st('c', 1)]), {}, SAT);
    expect(ids(p)).toEqual(['a', 'b', 'c']);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['a']);
    expect(p.weekends[1].steps.map((s) => s.step)).toEqual(['b', 'c']);
  });

  it('fills a weekend exactly', () => {
    const p = plan(fake([st('a', 3), st('b', 5), st('c', 1)]), {}, SAT);
    expect(p.weekends[0].used).toBe(8);
    expect(p.weekends[1].steps.map((s) => s.step)).toEqual(['c']);
  });

  it('packs a 0.5 h step in halves', () => {
    const p = plan(fake([st('a', 0.5), st('b', 0.5), st('c', 0.5)]), { hours: 1 }, SAT);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['a', 'b']);
    expect(p.weekends[0].used).toBe(1);
    expect(p.weekends[1].steps).toEqual([{ step: 'c', hours: 0.5 }]);
    expect(p.weekends[1].used).toBe(0.5);
  });

  it('uses the build hours a weekend', () => {
    const p = plan(fake([st('a', 10)]), { hours: 12 }, SAT);
    expect(p.weekends).toHaveLength(1);
    expect(p.weekends[0].hours).toBe(12);
    expect(p.weekends[0].own).toBe(false);
  });

  it('a weekend holding only 0 h steps still splits a long step', () => {
    const p = plan(fake([st('a', 0), st('b', 10)]), {}, SAT);
    expect(p.weekends[0].steps.map((s) => [s.step, s.hours])).toEqual([['a', 0], ['b', 8]]);
    expect(p.weekends[1].steps).toEqual([{ step: 'b', hours: 2, part: [2, 2] }]);
  });

  it('has nothing to plan when every step is done', () => {
    const p = plan(fake([st('a', 2)], ['a']), {}, SAT);
    expect(p.weekends).toEqual([]);
    expect(p.finish).toBeNull();
    expect(p.done).toEqual({ steps: 1, hours: 2 });
    expect(p.tooLong).toBe(false);
  });

  it('has nothing to plan with no steps', () => {
    const p = plan(fake([]), {}, SAT);
    expect(p.weekends).toEqual([]);
    expect(p.finish).toBeNull();
  });
});

describe('weekend hours', () => {
  it('a weekend set to 0 is off and empty; the steps move on', () => {
    const p = plan(fake([st('a', 8), st('b', 8)]), { weekends: { '2026-12-12': 0 } }, SAT);
    expect(p.weekends.map((w) => w.sat)).toEqual(['2026-12-05', '2026-12-12', '2026-12-19']);
    expect(p.weekends[1]).toMatchObject({ hours: 0, own: true, used: 0, steps: [], helpers: [] });
    expect(p.weekends[2].steps).toEqual([{ step: 'b', hours: 8 }]);
    expect(p.finish).toBe('2026-12-20');
  });

  it('a weekend set to 16 takes 16', () => {
    const p = plan(fake([st('a', 8), st('b', 16)]), { weekends: { '2026-12-12': 16 } }, SAT);
    expect(p.weekends[0]).toMatchObject({ hours: 8, own: false, used: 8 });
    expect(p.weekends[1]).toMatchObject({ hours: 16, own: true, used: 16 });
    expect(p.weekends[1].steps).toEqual([{ step: 'b', hours: 16 }]);
  });

  it('a weekend off at the start is listed and skipped', () => {
    const p = plan(fake([st('a', 2)]), { weekends: { [SAT]: 0 } }, SAT);
    expect(p.weekends[0]).toMatchObject({ sat: SAT, hours: 0, own: true, steps: [] });
    expect(p.weekends[1].steps).toEqual([{ step: 'a', hours: 2 }]);
  });

  it('does not read inherited keys as weekends', () => {
    const q = plan(fake([st('a', 2)]), { weekends: Object.create({ [SAT]: 0 }) }, SAT);
    expect(q.weekends[0]).toMatchObject({ hours: 8, own: false });
  });

  it('an own weekend of halves works', () => {
    const p = plan(fake([st('a', 2)]), { weekends: { [SAT]: 1.5 } }, SAT);
    expect(p.weekends[0].steps).toEqual([{ step: 'a', hours: 1.5, part: [1, 2] }]);
    expect(p.weekends[1].steps).toEqual([{ step: 'a', hours: 0.5, part: [2, 2] }]);
  });
});

describe('done and no estimate', () => {
  it('leaves done steps out and counts them; an unknown id is ignored', () => {
    const p = plan(fake([st('a', 3), st('b', 4), st('c', 5)], ['a', 'nope', 'a']), {}, SAT);
    expect(ids(p)).toEqual(['b', 'c']);
    expect(p.done).toEqual({ steps: 1, hours: 3 });
  });

  it('counts a done step with no hours as 0 hours', () => {
    const p = plan(fake([st('a'), st('b', 4)], ['a']), {}, SAT);
    expect(p.done).toEqual({ steps: 1, hours: 0 });
  });

  it('a step with no hours is noEstimate and takes no time', () => {
    const p = plan(fake([st('a', 8), st('b'), st('c', 2)]), {}, SAT);
    expect(p.noEstimate).toEqual(['b']);
    expect(p.weekends[0].steps).toEqual([
      { step: 'a', hours: 8 },
      { step: 'b', hours: 0 },
    ]);
    expect(p.weekends[0].used).toBe(8);
    expect(p.weekends[1].steps).toEqual([{ step: 'c', hours: 2 }]);
  });

  it('hours 0 takes no time and is not noEstimate', () => {
    const p = plan(fake([st('a', 0), st('b', 8)]), {}, SAT);
    expect(p.noEstimate).toEqual([]);
    expect(p.weekends).toHaveLength(1);
    expect(p.weekends[0].steps).toEqual([
      { step: 'a', hours: 0 },
      { step: 'b', hours: 8 },
    ]);
  });

  it('a done step with no estimate is not listed', () => {
    const p = plan(fake([st('a'), st('b', 1)], ['a']), {}, SAT);
    expect(p.noEstimate).toEqual([]);
  });
});

describe('waits', () => {
  const wait = { days: 1, why: 'glue cures', ref: 'data sheet' };

  it('wait days 1 ends the weekend; the next step starts the weekend after', () => {
    const p = plan(fake([st('a', 2, { wait }), st('b', 2, { needs: ['a'] }), st('c', 2)]), {}, SAT);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['a']);
    expect(p.weekends[0].endsEarly).toEqual({ step: 'a', days: 1, why: 'glue cures' });
    expect(p.weekends[1].steps.map((s) => s.step)).toEqual(['b', 'c']);
    expect(p.weekends[1].endsEarly).toBeUndefined();
  });

  it('wait days 10 starts two weekends later', () => {
    const p = plan(fake([st('a', 2, { wait: { ...wait, days: 10 } }), st('b', 2, { needs: ['a'] })]), {}, SAT);
    expect(p.weekends.map((w) => w.sat)).toEqual(['2026-12-05', '2026-12-12', '2026-12-19']);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['a']);
    expect(p.weekends[0].endsEarly).toMatchObject({ step: 'a', days: 10 });
    expect(p.weekends[1].steps).toEqual([]);
    expect(p.weekends[1].endsEarly).toBeUndefined();
    expect(p.weekends[2].steps.map((s) => s.step)).toEqual(['b']);
  });

  it('waits from the weekend where a split step ends', () => {
    const p = plan(fake([st('a', 10, { wait }), st('b', 1, { needs: ['a'] })]), {}, SAT);
    expect(p.weekends[0].steps[0].part).toEqual([1, 2]);
    expect(p.weekends[0].endsEarly).toBeUndefined();
    expect(p.weekends[1].steps.map((s) => s.step)).toEqual(['a']);
    expect(p.weekends[1].endsEarly).toMatchObject({ step: 'a' });
    expect(p.weekends[2].steps.map((s) => s.step)).toEqual(['b']);
  });

  it('only a step that needs the waited step is held back', () => {
    const p = plan(fake([st('a', 2, { wait }), st('c', 2), st('b', 2, { needs: ['a'] })]), {}, SAT);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['a', 'c']);
    expect(p.weekends[0].endsEarly).toMatchObject({ step: 'a' });
    expect(p.weekends[1].steps.map((s) => s.step)).toEqual(['b']);
  });

  it('ignores needs on done steps and on steps not in the build', () => {
    const p = plan(
      fake([st('a', 2, { wait }), st('b', 2, { needs: ['a', 'ghost'] })], ['a']),
      {},
      SAT,
    );
    expect(p.weekends).toHaveLength(1);
    expect(p.weekends[0].steps.map((s) => s.step)).toEqual(['b']);
    expect(p.weekends[0].endsEarly).toBeUndefined();
  });

  it('a wait on the last step changes nothing', () => {
    const p = plan(fake([st('a', 2, { wait })]), {}, SAT);
    expect(p.weekends).toHaveLength(1);
    expect(p.weekends[0].endsEarly).toBeUndefined();
  });

  it('skips a weekend that is off while waiting', () => {
    const p = plan(
      fake([st('a', 2, { wait }), st('b', 2, { needs: ['a'] })]),
      { weekends: { '2026-12-12': 0 } },
      SAT,
    );
    expect(p.weekends.map((w) => w.steps.map((s) => s.step))).toEqual([['a'], [], ['b']]);
  });
});

describe('helpers', () => {
  it('lists steps with the helper tool and steps with helper text', () => {
    const p = plan(
      fake([
        st('tool', 1, { tools: ['drill', 'helper'] }),
        st('text', 1, { helper: '4 × 8 ft panels go up overhead' }),
        st('plain', 1, { tools: ['drill'] }),
      ]),
      {},
      SAT,
    );
    expect(p.weekends[0].helpers).toEqual(['tool', 'text']);
  });

  it('lists a split helper step once in each weekend it touches', () => {
    const p = plan(fake([st('a', 10, { tools: ['helper'] })]), {}, SAT);
    expect(p.weekends[0].helpers).toEqual(['a']);
    expect(p.weekends[1].helpers).toEqual(['a']);
  });

  it('a weekend with no helper step has none', () => {
    const p = plan(fake([st('a', 1)]), {}, SAT);
    expect(p.weekends[0].helpers).toEqual([]);
  });
});

describe('first weekend', () => {
  const one = fake([st('a', 1)]);

  it('today on a Wednesday starts on the next Saturday', () => {
    expect(plan(one, {}, '2026-12-09').weekends[0].sat).toBe('2026-12-12');
  });
  it('today on a Sunday starts on the day before', () => {
    expect(plan(one, {}, '2026-12-13').weekends[0].sat).toBe('2026-12-12');
  });
  it('today on a Saturday starts today', () => {
    expect(plan(one, {}, '2026-12-12').weekends[0].sat).toBe('2026-12-12');
  });
  it('a future start wins over today', () => {
    expect(plan(one, { start: '2027-02-03' }, '2026-12-09').weekends[0].sat).toBe('2027-02-06');
  });
  it('a start in the past loses to today', () => {
    expect(plan(one, { start: '2026-01-01' }, '2026-12-09').weekends[0].sat).toBe('2026-12-12');
  });
  it('a start that is not a real date is ignored', () => {
    expect(plan(one, { start: '2027-02-30' }, '2026-12-09').weekends[0].sat).toBe('2026-12-12');
    expect(plan(one, { start: 'soon' }, '2026-12-09').weekends[0].sat).toBe('2026-12-12');
  });
  it('weekends are consecutive Saturdays', () => {
    const p = plan(fake([st('a', 40)]), { start: '2027-03-01' }, '2026-12-09');
    expect(p.weekends).toHaveLength(5);
    expect(p.weekends.every((w) => isSaturday(w.sat))).toBe(true);
    expect(p.weekends.map((w) => w.sat)).toEqual([
      '2027-03-06',
      '2027-03-13',
      '2027-03-20',
      '2027-03-27',
      '2027-04-03',
    ]);
  });
});

describe('limits', () => {
  it('stops at 260 weekends with tooLong', () => {
    const p = plan(fake([st('a', 300)]), { hours: 1 }, SAT);
    expect(p.weekends).toHaveLength(260);
    expect(p.tooLong).toBe(true);
    expect(p.weekends.at(-1)?.sat).toBe(addDays(SAT, 259 * 7));
    expect(p.finish).toBe(addDays(SAT, 259 * 7 + 1));
  });
  it('is not tooLong when the last step ends in the 260th weekend', () => {
    const p = plan(fake([st('a', 260)]), { hours: 1 }, SAT);
    expect(p.weekends).toHaveLength(260);
    expect(p.tooLong).toBe(false);
    expect(p.finish).not.toBeNull();
  });
  it('all weekends at 0 hours is tooLong with nothing planned', () => {
    const weekends = Object.fromEntries(
      Array.from({ length: 300 }, (_, i) => [new Date(Date.UTC(2026, 11, 5 + 7 * i)).toISOString().slice(0, 10), 0]),
    );
    const p = plan(fake([st('a', 1)]), { weekends }, SAT);
    expect(p.tooLong).toBe(true);
    expect(p.weekends).toHaveLength(260);
    expect(p.finish).toBeNull();
  });
});

describe('vsTarget', () => {
  // five full weekends: Dec 5, 12, 19, 26 and Jan 2
  const five = plan(fake([st('a', 8), st('b', 8), st('c', 8), st('d', 8), st('e', 8)]), {}, SAT);

  it('counts working weekends late', () => {
    expect(five.weekends.at(-1)?.sat).toBe('2027-01-02');
    expect(vsTarget(five, '2026-12-19')).toBe(2);
  });
  it('counts weekends early as a negative number', () => {
    expect(vsTarget(five, '2027-01-09')).toBe(-1);
  });
  it('is 0 on target, a Sunday target included', () => {
    expect(vsTarget(five, '2027-01-02')).toBe(0);
    expect(vsTarget(five, '2027-01-03')).toBe(0);
  });
  it('does not count weekends that are off as late', () => {
    const p = plan(fake([st('a', 8), st('b', 8)]), { weekends: { '2026-12-12': 0 } }, SAT);
    expect(vsTarget(p, '2026-12-05')).toBe(1);
  });
  it('is 0 when nothing is left to plan', () => {
    expect(vsTarget(plan(fake([]), {}, SAT), '2027-01-02')).toBe(0);
  });
  it('is 0 for a target that is not a real date', () => {
    expect(vsTarget(five, 'oops')).toBe(0);
  });
});

describe('the family build', () => {
  const project = compose(RECIPES[0]);
  const total = project.steps.reduce((n, s) => n + (s.hours ?? 0), 0);

  it('has hours on every step', () => {
    expect(project.steps.every((s) => s.hours !== undefined)).toBe(true);
  });

  it('at 8 h a weekend (nothing done)', () => {
    const p = plan(project, { hours: 8 }, SAT);
    expect(working(p)).toBe(44);
    expect(working(p)).toBeGreaterThanOrEqual(Math.ceil(total / 8));
    expect(p.tooLong).toBe(false);
    expect(p.done).toEqual({ steps: 0, hours: 0 });
    expect(p.noEstimate).toEqual([]);
    expect(ids(p).filter((id, i, all) => all.indexOf(id) === i)).toEqual(project.steps.map((s) => s.id));
  });

  it('at 16 h a weekend (nothing done)', () => {
    const p = plan(project, { hours: 16 }, SAT);
    expect(working(p)).toBe(21);
    expect(working(p)).toBeGreaterThanOrEqual(Math.ceil(total / 16));
    expect(p.tooLong).toBe(false);
  });

  it('at 1 h a weekend the plan stops at 260 with tooLong', () => {
    const p = plan(project, { hours: 1 }, SAT);
    expect(p.weekends).toHaveLength(260);
    expect(p.tooLong).toBe(true);
  });

  it('keeps every hour of the build', () => {
    const p = plan(project, { hours: 8 }, SAT);
    const planned = p.weekends.reduce((n, w) => n + w.used, 0);
    expect(planned).toBeCloseTo(total, 6);
  });
});
