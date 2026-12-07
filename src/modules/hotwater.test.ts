import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import { CATALOG, item } from '../engine/catalog';
import { howOf, type Recipe } from '../engine/types';
import { RECIPES, recipeById } from '../recipes';
import { VANS } from '../vans';
import { keepOuts, overlaps } from './heat';

const family = RECIPES[0];
const couple = recipeById('couple-transit')!;
const withHeater = (r: Recipe, values: Recipe['values'] = {}): Recipe => ({ ...withModule(r, 'hotwater', 'water-heater-120v'), values: { ...r.values, ...values } });
const fitOf = (r: Recipe) => compose(r).checks.find((c) => c.id === 'wh-fit')!;

/** The heater's body, and its whole box: the body is 13 3/4" tall, and its pipes add 3". */
const boxOf = (p: ReturnType<typeof compose>) => {
  const body = p.solids.find((s) => s.part === 'water-heater-body')!;
  return { body, box: { part: 'water-heater', x0: body.x0, x1: body.x1, d0: body.d0, d1: body.d1, h0: body.h0, h1: body.h1 + 3 } };
};

describe('the 120V water heater, in the family galley', () => {
  it('lands in a place that is free, or says exactly why not', () => {
    const p = compose(withHeater(family));
    const fit = p.checks.find((c) => c.id === 'wh-fit')!;
    if (fit.status === 'fail') {
      expect(fit.detail).toContain('No room:');
      return;
    }
    expect(fit.status).toBe('ok');
    const { body, box } = boxOf(p);
    // nothing built, and none of the space the galley keeps: the pump, the sink's trap, the fridge, the tank
    for (const s of p.solids.filter((s) => s.part !== 'water-heater-body' && s.kind !== 'mark' && !s.layer && s.h1 > 0.01)) expect(overlaps(s, body), s.part).toBe(false);
    const keeps = keepOuts(p.fixtures);
    expect(keeps.map((k) => k.part)).toEqual(expect.arrayContaining(['pump', 'sink-cold']));
    for (const k of keeps) expect(overlaps(k, box), k.part).toBe(false);
  });

  it('goes under the sink, in the bay the sink stands over, in this build', () => {
    // pinned to the family galley's 19 1/2" sink bay: if the galley changes and this fails, read where it lands now
    const p = compose(withHeater(family));
    const fit = p.checks.find((c) => c.id === 'wh-fit')!;
    expect(fit.status).toBe('ok');
    expect(fit.value).toBe('under the galley sink');
    const { body } = boxOf(p);
    const sink = p.solids.find((s) => s.part === 'sink')!;
    const door = p.solids.filter((s) => s.part === 'galley-door' && s.h0 > 1).find((s) => s.d0 < (sink.d0 + sink.d1) / 2 && s.d1 > (sink.d0 + sink.d1) / 2)!;
    expect(body.d0).toBeGreaterThanOrEqual(door.d0 - 0.0625);
    expect(body.d1).toBeLessThanOrEqual(door.d1 + 0.0625);
    // under the bowl, with the trap's room to spare
    expect(body.h1 + 3).toBeLessThanOrEqual(sink.h0);
    expect(fit.detail).toContain('under the galley sink');
  });

  it('models the sink trap as a sourced part: 11 1/4" long and 4 1/8" under the bowl', () => {
    const p = compose(withHeater(family));
    const f = p.fixtures.find((f) => f.id === 'sink-cold')!;
    const trap = keepOuts(p.fixtures).find((k) => k.part === 'sink-cold')!;
    expect(trap.x1 - trap.x0).toBe(11.25);
    // from the supply stops to the bowl's bottom, 3" above them, so it hangs at least 4 1/8" under the bowl
    expect(trap.h1 - f.h).toBe(3);
    expect(trap.h1 - trap.h0).toBeGreaterThanOrEqual(4.125);
    // and no longer a column from the floor up
    expect(trap.h0).toBeGreaterThan(20);
  });

  it('can be told to go somewhere else, and says what is wrong with it', () => {
    // the family galley has no other door bay
    const bay = fitOf(withHeater(family, { 'water-heater-120v.where': 'bay' }));
    expect(bay.status).toBe('fail');
    expect(bay.detail).toContain('No room:');
    // the cupboard over the tank has 15 1/4" above its shelf, and the heater needs 16 3/4"
    const cupboard = fitOf(withHeater(family, { 'water-heater-120v.where': 'cupboard' }));
    expect(cupboard.status).toBe('fail');
    expect(cupboard.detail).toContain('15 1/4" clear above its shelf');
    expect(cupboard.detail).toContain('16 3/4"');
  });

  it('waits for the built galley, not for a step that is not there', () => {
    const p = compose(withHeater(family));
    expect(p.problems).toEqual([]);
    const step = p.steps.find((s) => s.id === 'hot-water')!;
    expect(step.needs).toContain('galley-appliances');
    expect(step.needs).not.toContain('galley');
    expect(p.steps.some((s) => s.id === 'galley-appliances')).toBe(true);
  });
});

describe('the 120V water heater, anywhere', () => {
  it('is never turned on its side, in any van', () => {
    let placed = 0;
    for (const van of VANS) {
      const p = compose({ ...withHeater(family), van: van.id });
      const body = p.solids.find((s) => s.part === 'water-heater-body');
      if (!body) continue;
      placed++;
      // 13 3/4" tall, standing on its base: only its footprint turns (13 3/4" x 10 3/4")
      expect(body.h1 - body.h0, van.id).toBeCloseTo(13.75, 5);
      const [short, long] = [body.x1 - body.x0, body.d1 - body.d0].sort((a, b) => a - b);
      expect(short, van.id).toBeCloseTo(10.75, 5);
      expect(long, van.id).toBeCloseTo(13.75, 5);
    }
    expect(placed).toBeGreaterThan(0);
  });

  it('fails with the reason in a galley with no sink and no bed module', () => {
    const r = withHeater(withModule(withModule(withModule(family, 'galley', undefined), 'underbed', undefined), 'bed', undefined));
    const fit = fitOf(r);
    expect(fit.status).toBe('fail');
    expect(fit.value).toBe('no room');
    expect(fit.detail).toContain('No room:');
    expect(fit.detail).toContain('the galley has no sink with cabinet doors under it');
    expect(fit.detail).toContain('there is no bed module to go under');
  });

  it('gives its weight in full as an estimate, and warns to drain it below freezing', () => {
    // under the couple's bed or anywhere: the text is the same
    const p = compose(withHeater(recipeById('bare-bones-transit')!));
    const fit = p.checks.find((c) => c.id === 'wh-fit')!;
    expect(fit.status).toBe('ok');
    expect(fit.detail).toContain('38 lb (estimate: 2.7 gal x 8.34 + 15.5)');
    const freeze = p.checks.find((c) => c.id === 'wh-freeze')!;
    expect(freeze.status).toBe('warn');
    expect(freeze.detail).toMatch(/drain/i);
    expect(freeze.detail).toMatch(/frost damage/i);
  });

  it('says to strap it upright to the cabinet frame, how the relief line ends, and what plugs in', () => {
    const p = compose(withHeater(couple));
    const text = p.steps.find((s) => s.id === 'hot-water')!.how.map((h) => howOf(h).text).join(' ');
    expect(text).toMatch(/upright/);
    expect(text).toMatch(/cabinet frame/);
    expect(text).toMatch(/within 6" above, or anywhere below, the structural floor/);
    expect(text).toMatch(/never cap/i);
    expect(text).toMatch(/before you ever plug it in/);
    expect(text).toMatch(/own outlet: no power strip/);
  });

  it('buys an expansion tank on the cold side, a catalog row that meets the Bosch manual', () => {
    const p = compose(withHeater(couple));
    const line = p.bom.find((l) => l.item.startsWith('wh-expansion'))!;
    expect(line.item).toBe('wh-expansion-g5w');
    expect(item(line.item)).toBeDefined();
    expect(line.step).toBe('hot-water');
    expect(item('wh-expansion')).toBeUndefined();
    const group = CATALOG.filter((c) => c.group === 'wh-expansion');
    expect(group.length).toBeGreaterThanOrEqual(2);
    // Home Depot first, and the manual's 0.5 gal minimum: a row below it says so in its notes (see the catalog)
    expect(group[0].link).toContain('homedepot.com');
    expect(group.every((c) => c.priceStatus === 'listing' && c.price > 0)).toBe(true);
  });

  it('the propane heater is unchanged: no cabinet bay for a wall cutout', () => {
    const p = compose(withModule(withModule(couple, 'underbed', undefined), 'hotwater', 'water-heater-propane'));
    const fit = p.checks.find((c) => c.id === 'wh-fit')!;
    expect(fit.value).not.toMatch(/sink|cupboard|cabinet/);
  });
});
