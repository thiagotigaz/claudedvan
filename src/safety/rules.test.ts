import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import { CITES, howOf, type Step } from '../engine/types';
import { E_CITES } from '../electrical/checks';
import { RECIPES } from '../recipes';
import { applySafety } from './apply';
import { SAFETY_RULES, type BuildFacts } from './rules';

const family = RECIPES.find((r) => r.id === 'family-four-transit')!;
const none: BuildFacts = { battery: false, ac: false, shoreAndInverter: false, propane: false, bed: false, bench: false, fuelHeater: false, holeSteps: [] };
/** the facts that make each rule hold, and the step it lands on */
const meets: Record<string, { facts: Partial<BuildFacts>; on: string[] }> = {
  'lfp-mount': { facts: { battery: true }, on: ['power-mount'] },
  'lfp-cold': { facts: { battery: true }, on: ['power-connect'] },
  'main-fuse-close': { facts: { battery: true }, on: ['power-connect'] },
  'ac-panel': { facts: { ac: true }, on: ['power-connect'] },
  transfer: { facts: { shoreAndInverter: true }, on: ['power-connect'] },
  'alarm-test': { facts: {}, on: ['safety-kit'] },
  'two-ways-out': { facts: { bed: true }, on: ['safety-kit'] },
  'lp-low': { facts: { propane: true, lpAlarmStep: 'hot-water' }, on: ['hot-water'] },
  'lp-locker': { facts: { propane: true, lpLockerStep: 'galley-top' }, on: ['galley-top'] },
  'exhaust-6in': { facts: { fuelHeater: true }, on: ['heater-holes', 'combi-holes'] },
  'bench-docs': { facts: { bench: true }, on: ['bench'] },
  'holes-from-below': { facts: { holeSteps: ['post-holes', 'heater-holes'] }, on: ['post-holes', 'heater-holes'] },
};
const every: Step[] = [
  'power-mount', 'power-connect', 'safety-kit', 'hot-water', 'galley-top', 'heater-holes', 'combi-holes', 'bench', 'post-holes',
].map((id) => ({ id }) as Step);
const where = (facts: BuildFacts, rule: string) => {
  const text = SAFETY_RULES.find((r) => r.id === rule)!.text;
  return applySafety(facts, every).extend.filter((e) => e.how.some((h) => howOf(h).text === text)).map((e) => e.step);
};
const textOf = (p: ReturnType<typeof compose>, step: string) => p.steps.find((s) => s.id === step)?.how.map((h) => howOf(h).text) ?? [];

describe('safety rules', () => {
  it('has the twelve rules of the spec, once each', () => {
    expect(SAFETY_RULES.map((r) => r.id).sort()).toEqual(Object.keys(meets).sort());
  });

  for (const rule of SAFETY_RULES) {
    it(`${rule.id}: on its step only when it holds`, () => {
      const m = meets[rule.id];
      expect(where({ ...none, ...m.facts }, rule.id).sort()).toEqual([...m.on].sort());
      // the build that doesn't meet it ('alarm-test' holds always, so it only needs its step)
      if (rule.id !== 'alarm-test') expect(where(none, rule.id)).toEqual([]);
    });
  }

  it('does nothing for a step the build does not have', () => {
    const p = applySafety({ ...none, battery: true, bed: true }, [{ id: 'power-mount' } as Step]);
    expect(p.extend.map((e) => e.step)).toEqual(['power-mount']);
  });

  it('every cite has a name and an https url, and no text names a source', () => {
    const names = [...Object.values(CITES), ...Object.values(E_CITES)].map((c) => c.name);
    for (const rule of SAFETY_RULES) {
      expect(rule.cite.length).toBeGreaterThan(0);
      for (const c of rule.cite) {
        expect(c.name).toBeTruthy();
        expect(c.url.startsWith('https://')).toBe(true);
      }
      for (const n of names) expect(rule.text).not.toContain(n);
    }
  });

  it('the new sources carry the spec section and the edition', () => {
    expect(CITES['M-LFP1'].section).toBe('4.4, 4.5.1, 4.7.3');
    expect(CITES['A-SW'].name).toBe('ABYC E-11 (2003)');
    expect(CITES['N-ESC'].name).toBe('NFPA 1192 (2021)');
    expect(CITES['M-SMOKE'].url.startsWith('https://')).toBe(true);
    expect(CITES['M-LFP2'].url.startsWith('https://')).toBe(true);
  });
});

describe('safety rules in the composed build', () => {
  const rule = (id: string) => SAFETY_RULES.find((r) => r.id === id)!.text;

  it('the family build, as it is, has no propane rules but has the battery and floor-hole ones', () => {
    const p = compose(family);
    for (const s of p.steps) {
      const t = s.how.map((h) => howOf(h).text);
      expect(t).not.toContain(rule('lp-low'));
      expect(t).not.toContain(rule('lp-locker'));
    }
    expect(textOf(p, 'power-mount').filter((t) => t === rule('lfp-mount'))).toHaveLength(1);
    expect(textOf(p, 'power-connect').filter((t) => t === rule('main-fuse-close'))).toHaveLength(1);
    expect(textOf(p, 'heater-holes').filter((t) => t === rule('holes-from-below'))).toHaveLength(1);
    expect(textOf(p, 'heater-holes').filter((t) => t === rule('exhaust-6in'))).toHaveLength(1);
  });

  it('the family build with a propane water heater gets the detector and locker rules, once each', () => {
    const p = compose(withModule(family, 'hotwater', 'water-heater-propane'));
    const all = p.steps.flatMap((s) => s.how.map((h) => howOf(h).text));
    expect(all.filter((t) => t === rule('lp-low'))).toHaveLength(1);
    expect(all.filter((t) => t === rule('lp-locker'))).toHaveLength(1);
    expect(textOf(p, 'hot-water')).toContain(rule('lp-low'));
    expect(textOf(p, 'hot-water')).toContain(rule('lp-locker'));
  });

  it('the rules come with their sources on the instruction', () => {
    const p = compose(family);
    const how = p.steps.find((s) => s.id === 'power-mount')!.how.map(howOf).find((h) => h.text === rule('lfp-mount'))!;
    expect(how.cite?.map((c) => c.name)).toEqual([CITES['M-LFP1'].name, CITES['M-LFP2'].name]);
  });
});
