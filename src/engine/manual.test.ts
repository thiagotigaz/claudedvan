import { describe, expect, it } from 'vitest';
import { RECIPES } from '../recipes';
import { compose, withModule } from './compose';
import { placeZones } from './manual';
import { howOf, type Recipe } from './types';

const family = RECIPES.find((r) => r.id === 'family-four-transit')!;
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id);
const text = (r: Recipe, step: string) => compose(r).steps.find((s) => s.id === step)?.how.map((h) => howOf(h).text).join('\n') ?? '';

describe("Ford's BEMM in the build", () => {
  it('places the fuel tank zone from the B pillar, behind the sliding door', () => {
    const p = compose(family);
    const [tank] = placeZones(p.van.manual, p.p);
    expect(tank.at.d0).toBeCloseTo(p.p.slideRear + p.p.slideWidth - 63);
    expect(tank.at.x0).toBe(-20);
    expect(tank.at.x1).toBe(5);
  });

  it('adds its rules, with the page, to the steps the build has', () => {
    expect(text(family, 'strip')).toMatch(/boron steel.*Ford BEMM 12\/2020, p\. 146/s);
    expect(text(family, 'wires')).toMatch(/CCP2/);
    expect(text(family, 'wires')).toMatch(/never at the 60 A CCP1/);
    expect(text(family, 'power-connect')).toMatch(/13\.0 V/);
    expect(text(family, 'layout')).toMatch(/fuel tank zone/i);
  });

  it('the family build keeps its heater holes out of the tank zone', () => {
    expect(check(family, 'no-drill-floor')?.status).toBe('ok');
  });

  it('warns about heater holes over the tank, and adds the care to the step that drills them', () => {
    // a heater on the floor against the driver wall, with its holes in the fuel filler zone
    const r = { ...family, values: { ...family.values, 'diesel-heater.where': 'floor', 'diesel-heater.side': 'driver', 'diesel-heater.at': 135 } };
    const c = check(r, 'no-drill-floor');
    expect(c?.status).toBe('warn');
    expect(c?.detail).toMatch(/Diesel heater holes/);
    expect(text(r, 'heater-holes')).toMatch(/drill stop/);
    // the post feet are at the rear doors, far behind the tank
    expect(c?.detail).not.toMatch(/Post foot/);
    expect(text(r, 'post-holes')).not.toMatch(/drill stop and a drill shield/);
  });

  it('passes when nothing is drilled over the tank', () => {
    const r = withModule(family, 'heat', undefined);
    expect(check(r, 'no-drill-floor')?.status).toBe('ok');
  });

  it('leaves vans without a manual alone', () => {
    const r: Recipe = { ...family, van: 'promaster-159-hr' };
    expect(check(r, 'no-drill-floor')).toBeUndefined();
    expect(text(r, 'strip')).not.toMatch(/BEMM/);
  });
});

describe('folding 2nd-row bench', () => {
  it('replaces the factory bench and keeps four belted seats', () => {
    const p = compose(family);
    expect(p.solids.filter((s) => s.part === 'bench').every((s) => s.module === 'bench-fold')).toBe(true);
    expect(p.checks.find((c) => c.id === 'belted-seats')?.value).toBe('4');
    const bare = compose(withModule(family, 'seats', undefined));
    expect(bare.solids.filter((s) => s.part === 'bench').every((s) => s.module === 'base')).toBe(true);
  });

  it('bolts the bench through the floor on a cargo van, and drills nothing on the factory anchors', () => {
    const bathFront = RECIPES.find((r) => r.id === 'family-bath-front-transit')!;
    for (const r of [family, bathFront]) {
      const p = compose(r);
      expect(p.holes.filter((h) => h.step === 'bench-holes'), r.id).toHaveLength(4);
      expect(p.steps.some((s) => s.id === 'bench-holes' && s.phase === 'floor'), r.id).toBe(true);
      expect(p.bom.some((l) => l.item === 'bench-hardware'), r.id).toBe(true);
      expect(p.problems, r.id).toEqual([]);
      expect(check(r, 'no-drill-floor')?.status, r.id).toBe('ok');

      const f = { ...r, values: { ...r.values, 'bench-fold.anchors': 'factory' } };
      const q = compose(f);
      expect(q.holes.some((h) => h.step === 'bench-holes'), r.id).toBe(false);
      expect(q.steps.some((s) => s.id === 'bench-holes'), r.id).toBe(false);
      expect(q.bom.some((l) => l.item === 'bench-hardware'), r.id).toBe(false);
      expect(check(f, 'no-drill-floor')?.status, r.id).toBe('ok');
    }
  });

  it('says what is in the way when it folds flat, and clears when it folds short', () => {
    expect(check(family, 'bench-fold-room')?.status).toBe('warn');
    expect(check({ ...family, values: { ...family.values, 'bench-fold.folded': 18 } }, 'bench-fold-room')?.status).toBe('ok');
  });
});

describe('TV sizes', () => {
  it('prices and draws the size picked, and reads an old numeric size', () => {
    for (const [size, item] of [['24', 'tv-12v'], ['32', 'tv-12v-32'], ['40', 'tv-12v-40']] as const) {
      const p = compose({ ...family, values: { ...family.values, 'ceiling-tv.size': size } });
      expect(p.bom.some((l) => l.item === item), size).toBe(true);
      const tv = p.solids.find((s) => s.part === 'tv')!;
      expect(tv.x1 - tv.x0).toBeCloseTo(Number(size) * 0.87);
    }
    const old = compose({ ...family, values: { ...family.values, 'ceiling-tv.size': 32 } });
    expect(old.bom.some((l) => l.item === 'tv-12v-32')).toBe(true);
  });

  it('runs the 32" and 40" sets on 10 AWG so the branch stays under the 3% drop, and the 24" on 14 AWG', () => {
    for (const [size, cable] of [['24', 'wire-14-2'], ['32', 'wire-10-2'], ['40', 'wire-10-2']] as const) {
      const p = compose({ ...family, values: { ...family.values, 'ceiling-tv.size': size } });
      expect(p.fixtures.find((f) => f.id === 'tv-power')?.cable, size).toBe(cable);
      expect(p.checks.find((c) => c.id === 'voltage-drop')?.detail ?? '', size).not.toMatch(/TV power/);
    }
  });

  it('lists a curtain the folded screen passes over, and does not count it as a clash', () => {
    const bathFront = RECIPES.find((r) => r.id === 'family-bath-front-transit')!;
    const base = compose(bathFront);
    const curtain = base.solids.find((s) => s.part === 'curtain')!;
    expect(curtain).toBeDefined();
    // the screen's mount sits at `shell.length - gapToSeat`: read the shell length off the TV, drawn at `at - 0.75`
    const tv = base.solids.find((s) => s.part === 'tv')!;
    const shellLength = tv.d0 + 0.75 + 8;
    // put the fold (which starts 1" behind the mount) over the middle of the curtain
    const gap = shellLength - ((curtain.d0 + curtain.d1) / 2 - 5);
    expect(gap).toBeGreaterThanOrEqual(2);
    const c = check({ ...bathFront, values: { ...bathFront.values, 'ceiling-tv.gapToSeat': gap } }, 'tv-clear');
    expect(c?.detail).toMatch(/folds over the curtain, which moves aside/);
    expect(c?.detail).not.toMatch(/screen hits:[^.]*curtain/);
  });
});

describe('full sound system', () => {
  it('puts the amplifier in the bay, a head unit on the wall, and tunes it at the end', () => {
    const p = compose(family);
    expect(p.problems).toEqual([]);
    expect(p.solids.some((s) => s.part === 'amp')).toBe(true);
    expect(p.fixtures.some((f) => f.id === 'head-unit')).toBe(true);
    for (const item of ['dsp-amp', 'head-unit-marine', 'sub-10-sealed', 'amp-kit-8awg', 'rca-cable']) expect(p.bom.some((l) => l.item === item), item).toBe(true);
    const tune = p.steps.find((s) => s.id === 'sound');
    expect(tune?.phase).toBe('finish');
    expect(p.loads.some((l) => l.label === 'Sound system')).toBe(true);
  });

  it('can play from the van radio instead, and says it needs the key on', () => {
    const p = compose({ ...family, values: { ...family.values, 'sound-dsp.source': 'factory' } });
    expect(p.bom.some((l) => l.item === 'head-unit-marine')).toBe(false);
    expect(p.checks.find((c) => c.id === 'sound-source')?.status).toBe('warn');
  });
});
