import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { formatBuildHash, parseBuildHash } from './buildHash';

const stepIds = compose(RECIPES[0]).steps.map((s) => s.id);
const views = ['aisle', 'rear', 'side', 'top', 'under'] as const;
const parse = (h: string) => parseBuildHash(h, stepIds, views);

describe('parseBuildHash', () => {
  it('opens a step and a view', () => {
    expect(stepIds).toContain('galley-carcass');
    expect(stepIds).toContain('power-connect');
    expect(parse('#build/galley-carcass/aisle')).toMatchObject({ isBuild: true, step: 'galley-carcass', view: 'aisle', sel: null, sub: null });
    expect(parse('#build/power-connect/side')).toMatchObject({ isBuild: true, step: 'power-connect', view: 'side' });
  });

  it('falls back to the first step for a missing, malformed or unknown step', () => {
    for (const h of ['#build', '#build/', '#build/nope/aisle', '#build//x', '#build/%E0/aisle', '#build/galley-carcass%E0/aisle']) {
      expect(parse(h).step, h).toBe(stepIds[0]);
    }
  });

  it('ignores a view that does not exist', () => {
    expect(parse('#build/galley-carcass/nope').view).toBeUndefined();
    expect(parse('#build/galley-carcass/toString').view).toBeUndefined();
    expect(parse('#build/galley-carcass').view).toBeUndefined();
  });

  it('reads the selection and the instruction, and survives a malformed escape', () => {
    expect(parse('#build/galley-carcass/aisle/a%20b/3')).toMatchObject({ sel: 'a b', sub: 2 });
    expect(parse('#build/galley-carcass/aisle/%E0/2')).toMatchObject({ sel: null, sub: 1 });
    expect(parse('#build/galley-carcass/aisle/x/0').sub).toBeNull();
    expect(parse('#build/galley-carcass/aisle/x/abc').sub).toBeNull();
    expect(parse('#build/galley-carcass/aisle/x/1.5').sub).toBeNull();
  });

  it('says which hashes are not for the Build page', () => {
    for (const h of ['#setup', '#wiring', '#drawings/x', '#budget', '']) expect(parse(h).isBuild, h).toBe(false);
  });
});

describe('formatBuildHash', () => {
  it('round-trips through parseBuildHash', () => {
    const cases = [
      '#build/galley-carcass/aisle',
      '#build/power-connect/side/a%20b',
      '#build/power-connect/top/a%20b/4',
      '#build/galley-carcass/rear//2',
    ];
    for (const h of cases) {
      const p = parse(h);
      expect(formatBuildHash({ step: p.step, view: p.view ?? 'aisle', sel: p.sel, sub: p.sub }), h).toBe(h);
    }
  });
});
