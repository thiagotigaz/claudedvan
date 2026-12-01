import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import type { Recipe, SlotId } from '../engine/types';
import { recipeById } from '../recipes';
import { WELL_SIDE } from '../model/params';
import { GALLON, overlaps, POCKET, TANK_PAD, TANK_WALL, tankShape, volume, type Box } from './water';

const family = recipeById('family-four-transit')!;
const withTanks = (r: Recipe, values: Recipe['values'] = {}): Recipe => ({ ...r, modules: { ...r.modules, water: 'wheel-well-tanks' }, values: { ...r.values, ...values } });
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id)!;
const meet = (a: Box, b: Box): Box => ({ x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), h0: Math.max(a.h0, b.h0), h1: Math.min(a.h1, b.h1), d0: Math.max(a.d0, b.d0), d1: Math.min(a.d1, b.d1) });

describe('capacity', () => {
  // no bed: no ledger notch and no post pockets, so the tank is a plain upside-down L
  const { g, p } = compose(family);
  const ctx = { g, p, has: (s: SlotId) => (s === 'bed' ? undefined : 'x'), solids: [] };
  const W = TANK_WALL;

  it('is the box over the well, less the walls and the tub, in gallons', () => {
    const t = tankShape(ctx, -1, { fit: 'set', height: 20, front: 0, rear: 0 });
    const { well } = g;
    const xo = g.halfAt(20) - 0.25;
    const top = (xo - well.x0 - 2 * W) * (20 - W - (well.h + W)) * (well.d1 - well.d0 - 2 * W);
    const leg = (WELL_SIDE - 2 * W) * (well.h + W - (TANK_PAD + W)) * (well.d1 - well.d0 - 2 * W);
    expect(t.cubic).toBeCloseTo(top + leg, 6);
    expect(t.gal).toBeCloseTo((top + leg) / GALLON, 6);
    expect(t.fullLb).toBeGreaterThan(t.gal * 8.34);
  });

  it('reaching back past the tub adds the full height behind it', () => {
    const a = tankShape(ctx, 1, { fit: 'set', height: 20, front: 0, rear: 0 });
    const b = tankShape(ctx, 1, { fit: 'set', height: 20, front: 0, rear: 10 });
    // the reach section, inside the walls, less where the grown tub reaches into it
    const inner = { x0: b.xi + W, x1: b.xo - W, h0: TANK_PAD + W, h1: 20 - W, d0: b.outer.d0 + W, d1: b.outer.d1 - W };
    const tub = { ...b.tub, x0: b.tub.x0 - W, h1: b.tub.h1 + W, d0: b.tub.d0 - W, d1: b.tub.d1 + W };
    expect(b.cubic).toBeCloseTo(volume(inner) - volume(meet(inner, tub)), 6);
    expect(b.gal - a.gal).toBeGreaterThan(10 * (b.xo - b.xi - 2 * W) * (g.well.h - TANK_PAD - 2 * W) / GALLON);
  });

  it('the shell is the outer box less the tub, in disjoint boxes', () => {
    const t = tankShape(ctx, -1, { fit: 'set', height: 20, front: 3, rear: 2 });
    const sum = t.shell.reduce((s, b) => s + volume(b), 0);
    expect(sum).toBeCloseTo(volume(t.outer) - volume(meet(t.outer, t.tub)), 6);
    for (const [i, a] of t.shell.entries()) for (const b of t.shell.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
  });

  it('shows the gallons and the full weight for each side', () => {
    const c = check(withTanks(family), 'tank-driver');
    expect(c.value).toMatch(/^\d+(\.\d)? gal, \d+ lb full$/);
    expect(c.status).toBe('ok');
  });
});

describe('the post pocket', () => {
  const p = compose(withTanks(family));
  const tanks = p.solids.filter((s) => s.part === 'tank-driver' || s.part === 'tank-passenger');
  const front = p.g.feet.filter((f) => f.onWell);

  it('lets each front post stand on the tub through the tank', () => {
    expect(front).toHaveLength(2);
    for (const s of p.solids.filter((x) => ['post-front', 'post-foot'].includes(x.part))) {
      for (const t of tanks) expect(overlaps(s, t), `${s.part} in ${t.part}`).toBe(false);
    }
    expect(check(withTanks(family), 'tank-pocket').status).toBe('ok');
  });

  it('is a gap right through the tank at the foot, with a plywood pad at the bottom', () => {
    const pads = p.solids.filter((s) => s.part === 'post-pad');
    expect(pads).toHaveLength(2);
    for (const f of front) {
      const pad = pads.find((x) => Math.sign(x.x0) === f.s)!;
      expect(pad.h1).toBeCloseTo(p.g.well.h);
      expect(pad.d1 - pad.d0).toBeLessThan(POCKET);
      const x = (pad.x0 + pad.x1) / 2;
      for (const h of [p.g.well.h + 0.5, (p.g.well.h + p.g.lower.beamBottom) / 2]) {
        expect(tanks.some((t) => x > t.x0 && x < t.x1 && h > t.h0 && h < t.h1 && f.d > t.d0 && f.d < t.d1)).toBe(false);
      }
    }
  });

  it('costs capacity, so a build without posts holds more', () => {
    const couple = recipeById('couple-transit')!;
    const set = { 'wheel-well-tanks.fit': 'set', 'wheel-well-tanks.height': 20 };
    const gal = (r: Recipe) => parseFloat(check(withTanks(r, set), 'tank-driver').value);
    expect(gal(family)).toBeLessThan(gal(couple));
  });
});

describe('under the bed', () => {
  for (const id of ['family-four-transit', 'family-four-promaster', 'couple-transit']) {
    it(`stays under the beams and ledgers in ${id}`, () => {
      const r = withTanks(recipeById(id)!);
      const p = compose(r);
      expect(p.problems).toEqual([]);
      const tanks = p.solids.filter((s) => s.part.startsWith('tank-') && ['drawer', 'well'].includes(s.kind));
      expect(tanks.length).toBeGreaterThan(2);
      for (const t of tanks) expect(t.h1).toBeLessThanOrEqual(p.g.lower.beamBottom - 0.25 + 1e-9);
      for (const s of p.solids.filter((x) => ['ledger', 'bed-beam', 'carcass', 'drawer', 'partition'].includes(x.part))) {
        for (const t of tanks) expect(overlaps(s, t), `${t.part} hits ${s.part}`).toBe(false);
      }
      expect(p.checks.filter((c) => c.id.startsWith('tank') && c.status === 'fail')).toEqual([]);
      expect(p.checks.find((c) => c.id === 'tank-beams')?.status).toBe('ok');
    });
  }

  it('fails when a set height runs into the bed', () => {
    expect(check(withTanks(family, { 'wheel-well-tanks.fit': 'set', 'wheel-well-tanks.height': 30 }), 'tank-beams').status).toBe('fail');
  });

  it('fails when the driver tank reaches back into the electrical bay', () => {
    expect(check(withTanks(family), 'tank-clear').status).toBe('ok');
    expect(check(withTanks(family, { 'wheel-well-tanks.rearDriver': 12 }), 'tank-clear').status).toBe('fail');
    expect(check(withTanks(family, { 'wheel-well-tanks.rearPassenger': 12 }), 'tank-clear').status).toBe('ok');
  });
});

describe('balance and fixtures', () => {
  it('warns when one side is much heavier', () => {
    expect(check(withTanks(family), 'tank-balance').status).toBe('ok');
    expect(check(withTanks(family, { 'wheel-well-tanks.passenger': 'none' }), 'tank-balance').status).toBe('warn');
    expect(check(withTanks(family, { 'wheel-well-tanks.rearPassenger': 20 }), 'tank-balance').status).toBe('warn');
  });

  it('publishes the fresh tanks, a fill inlet and a wired level sensor per tank', () => {
    const p = compose(withTanks(family));
    const ids = p.fixtures.map((f) => f.id);
    for (const id of ['tank', 'tank-2', 'tank-fill', 'tank-level', 'tank-2-level']) expect(ids, id).toContain(id);
    const tank = p.fixtures.find((f) => f.id === 'tank')!;
    expect(tank.system).toBe('cold');
    expect(tank.x).toBeLessThan(0);
    expect(tank.h).toBeLessThan(p.g.lower.beamBottom / 2 + 6);
    for (const f of p.fixtures.filter((x) => x.id.endsWith('-level'))) {
      expect(f.cable).toBe('wire-14-2');
      expect(p.runs.some((r) => r.to === f.label), f.id).toBe(true);
    }
  });

  it('a grey side publishes a grey tank instead of a second fresh one', () => {
    const p = compose(withTanks(family, { 'wheel-well-tanks.passenger': 'grey' }));
    const ids = p.fixtures.map((f) => f.id);
    expect(ids).toContain('grey-tank');
    expect(ids).toContain('grey-tank-level');
    expect(ids).not.toContain('tank-2');
    expect(p.solids.find((s) => s.part === 'tank-passenger')?.kind).toBe('well');
  });

  it('with no tanks on either side it adds nothing', () => {
    const p = compose(withTanks(family, { 'wheel-well-tanks.driver': 'none', 'wheel-well-tanks.passenger': 'none' }));
    expect(p.solids.some((s) => s.part.startsWith('tank-'))).toBe(false);
    expect(p.bom.some((l) => l.item === 'tank-custom')).toBe(false);
  });
});

describe('the floor and the bed with tanks', () => {
  const p = compose(withTanks(family));
  it('the wells step only frames the tub', () => {
    expect(p.solids.some((s) => s.part === 'well')).toBe(false);
    expect(p.solids.some((s) => s.part === 'well-frame')).toBe(true);
    expect(p.steps.find((s) => s.id === 'wells')!.title).toMatch(/tank/);
    expect(compose(withModule(family, 'water', undefined)).solids.some((s) => s.part === 'well')).toBe(true);
  });

  it('orders the tanks early and sets them before the carcass and the posts', () => {
    const at = (id: string) => p.stepIndex.get(id)!;
    expect(at('tank-template')).toBe(at('layout') + 1);
    expect(at('tanks')).toBeLessThan(at('carcass'));
    expect(at('tanks')).toBeLessThan(at('posts'));
    expect(at('wall-panels')).toBeLessThan(at('tanks'));
    const posts = p.steps.find((s) => s.id === 'posts')!;
    expect(posts.how.some((h) => typeof h !== 'string' && /pocket/.test(h.text))).toBe(true);
  });

  it('buys one custom tank per side when the template goes out', () => {
    const l = p.bom.find((x) => x.item === 'tank-custom')!;
    expect(l.qty).toBe(2);
    expect(l.step).toBe('tank-template');
  });
});
