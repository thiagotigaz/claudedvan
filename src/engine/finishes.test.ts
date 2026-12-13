import { describe, expect, it } from 'vitest';
import { compose, choicesFor, withModule, type Project } from './compose';
import { item } from './catalog';
import { applyFinishes, solidArea, surfaceArea, unitsFor } from './finishes';
import { FINISH_COVERAGE } from '../finishes/coverage';
import { MATERIALS } from '../finishes/materials';
import { summarize } from '../purchases/summary';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';
import { FINISH_GROUPS, SLOTS, type FinishGroupId, type Solid, type Surface } from './types';

const family = RECIPES[0];
const WALL: FinishGroupId[] = ['walls', 'ceiling'];
const PARTS: FinishGroupId[] = ['cabinet-boxes', 'cabinet-fronts', 'counters', 'bed-frame'];
const STEP_IDS = ['wall-finish', 'finish-parts', 'finish-touchup'];
const PAINT_ITEMS = ['primer-quart', 'primer-gallon', 'paint-quart', 'paint-gallon', 'stain-quart'];

const solid = (over: Partial<Solid>): Solid => ({ part: 'x', kind: 'ply', step: 's', x0: 0, x1: 24, h0: 0, h1: 30, d0: 0, d1: 0.75, ...over }) as Solid;
const qty = (p: Project, item: string) => p.bom.filter((l) => l.item === item).reduce((t, l) => t + l.qty, 0);
const sqftOf = (p: Project, group: FinishGroupId) => p.solids.filter((s) => s.finish === group && !['mark', 'deadener', 'foam', 'insul', 'steel', 'future', 'vinyl', 'mattress'].includes(s.kind)).reduce((t, s) => t + solidArea(s), 0) / 144;

describe('areas', () => {
  it('a 24 x 30 x 3/4 panel counts both faces and the edges', () => {
    const want = 2 * 24 * 30 + 2 * 0.75 * (24 + 30);
    expect(solidArea(solid({}))).toBeCloseTo(want, 6);
    // the same panel on its side is the same panel
    expect(solidArea(solid({ x0: 0, x1: 0.75, h0: 0, h1: 24, d0: 0, d1: 30 }))).toBeCloseTo(want, 6);
  });

  it('lumber counts its four long faces', () => {
    expect(solidArea(solid({ kind: 'lumber', x1: 1.5, h1: 3.5, d1: 96 }))).toBeCloseTo(2 * (1.5 + 3.5) * 96, 6);
  });

  it('a wall ribbon is within 1% of its developed area by hand', () => {
    // a wall that leans in: half width 36 at the floor, 30 at 60 in, straight up from 0 to 60
    const g = { halfAt: (h: number) => 36 - (6 * Math.min(h, 60)) / 60 };
    const wall: Surface = { part: 'wall-panel', kind: 'panel', step: 'wall-panels', side: 1, h0: 0, h1: 60, d0: 10, d1: 110, offset: 0.5, finish: 'walls' } as Surface;
    const hand = Math.hypot(6, 60) * 100;
    expect(Math.abs(surfaceArea(wall, g, 72) - hand) / hand).toBeLessThan(0.01);
    // a flat wall is height x length
    const flat = { halfAt: () => 36 };
    expect(surfaceArea({ ...wall, h0: 10, h1: 70 }, flat, 72)).toBeCloseTo(60 * 100, 6);
  });

  it('a ceiling ribbon is the full width times its length', () => {
    const flat = { halfAt: () => 36 };
    const ceiling: Surface = { part: 'ceiling-panel', kind: 'panel', step: 'ceiling-panels', side: 0, h0: 72, h1: 72, d0: 0, d1: 100, offset: 0, finish: 'ceiling' } as Surface;
    expect(surfaceArea(ceiling, flat, 72)).toBeCloseTo(72 * 100, 6);
  });
});

describe('what a finish buys', () => {
  it('rounds whole units up, and picks quarts or gallons by cost', () => {
    const q = FINISH_COVERAGE['paint-quart'];
    const one = (q.coverage.value / (q.coats.value * (1 + q.waste.value))) * 0.99;
    expect(unitsFor('paint', one)).toEqual([{ id: 'paint-quart', qty: 1 }]);
    expect(unitsFor('paint', one * 1.01 + 1)).toEqual([{ id: 'paint-quart', qty: 2 }]);
    const big = unitsFor('paint', one * 9);
    expect(big.some((u) => u.id === 'paint-gallon')).toBe(true);
    expect(unitsFor('paint', 0)).toEqual([]);
  });
});

describe('the family build, by default', () => {
  const p = compose(family);

  it('has a clear coat line and no paint', () => {
    expect(qty(p, 'finish')).toBeGreaterThan(0);
    for (const id of PAINT_ITEMS) expect(qty(p, id), id).toBe(0);
  });

  it('has the finish-parts and touch-up steps, and no wall-finish', () => {
    expect(p.stepIndex.has('finish-parts')).toBe(true);
    expect(p.stepIndex.has('finish-touchup')).toBe(true);
    expect(p.stepIndex.has('wall-finish')).toBe(false);
  });

  it('resolves a finish for every tagged part, from the defaults', () => {
    expect(p.finishes.get('wall-panel')?.material).toBe('natural');
    expect(p.finishes.get('countertop')?.material).toBe('clear');
    // the van's steel is the exception: the family sample sets its exterior to Oxford White (Ford YZ)
    const steel = [...p.finishes.values()].filter((f) => f.material === 'factory');
    expect(steel.length).toBeGreaterThan(0);
    for (const f of steel) {
      expect(f.colour).toBe('YZ');
      expect(f.from).toBe('group');
    }
    for (const f of p.finishes.values()) if (f.material !== 'factory') expect(f.from).toBe('default');
  });

  it('points the module steps that cut the parts at the finish step', () => {
    const steps = new Set(p.solids.filter((s) => s.finish && PARTS.includes(s.finish)).map((s) => s.step));
    expect(steps.size).toBeGreaterThan(0);
    for (const id of steps) {
      const text = p.steps.find((s) => s.id === id)!.how.map((h) => (typeof h === 'string' ? h : h.text)).join(' ');
      expect(text, id).toContain('Finish the parts');
    }
  });
});

describe('painted cabinet fronts', () => {
  const r = { ...family, finishes: { 'cabinet-fronts': 'paint/#2f4f4f' } };
  const p = compose(r);

  it('buys primer and paint: area x coats / coverage, rounded up', () => {
    const area = sqftOf(p, 'cabinet-fronts');
    expect(area).toBeGreaterThan(5);
    for (const [role, quart] of [['primer', 'primer-quart'], ['paint', 'paint-quart']] as const) {
      const c = FINISH_COVERAGE[quart];
      const want = Math.ceil((area * c.coats.value * (1 + c.waste.value)) / c.coverage.value - 1e-9);
      // quarts win while they cost no more than one gallon; either way the cans cover it
      // re-pinned for #316 (finish prices and coverage read from store pages): the gallon is now cheaper than three paint quarts or two primer quarts, so the cutoff is by price, not a fixed four
      const gallons = qty(p, quart.replace('quart', 'gallon'));
      const covered = qty(p, quart) * c.coverage.value + gallons * FINISH_COVERAGE[`${role}-gallon` as 'paint-gallon'].coverage.value;
      expect(covered, role).toBeGreaterThanOrEqual(area * c.coats.value * (1 + c.waste.value) - 1e-6);
      const gallonItem = FINISH_COVERAGE[`${role}-gallon` as 'paint-gallon'].item;
      if (want * item(c.item)!.price <= item(gallonItem)!.price) {
        expect(qty(p, quart), role).toBe(want);
        expect(gallons, role).toBe(0);
      }
    }
  });

  it('still buys the clear coat for the other groups, and the painted fronts take paint, not clear', () => {
    expect(qty(p, 'finish')).toBeGreaterThan(0);
    const fronts = p.solids.filter((s) => s.finish === 'cabinet-fronts').map((s) => s.part);
    expect(fronts.length).toBeGreaterThan(0);
    for (const part of fronts) expect(p.finishes.get(part)?.material, part).toBe('paint');
    const boxes = p.solids.filter((s) => s.finish === 'cabinet-boxes' && s.kind !== 'future').map((s) => s.part);
    for (const part of boxes) expect(p.finishes.get(part)?.material, part).toBe('clear');
  });

  it('does not add the wall step', () => {
    expect(p.stepIndex.has('wall-finish')).toBe(false);
  });
});

describe('painted walls', () => {
  const p = compose({ ...family, finishes: { walls: 'paint/#f2efe6', ceiling: 'paint/#ffffff' } });
  const at = (id: string) => p.stepIndex.get(id)!;

  it('has the three steps and no problems', () => {
    expect(p.problems).toEqual([]);
    for (const id of STEP_IDS) expect(p.stepIndex.has(id), id).toBe(true);
  });

  it('puts wall-finish after the ceiling panels and before every furniture step', () => {
    expect(at('wall-finish')).toBeGreaterThan(at('ceiling-panels'));
    expect(at('wall-finish')).toBeGreaterThan(at('wall-panels'));
    for (const s of p.steps.filter((x) => x.phase === 'furniture')) expect(at('wall-finish'), s.id).toBeLessThan(at(s.id));
  });

  it('puts finish-parts before every furniture step that builds a tagged part, and touch-up before the mattresses', () => {
    const builds = new Set(p.solids.filter((s) => s.finish && PARTS.includes(s.finish)).map((s) => s.step));
    for (const id of builds) {
      if (p.steps[at(id)].phase === 'furniture') expect(at('finish-parts'), id).toBeLessThan(at(id));
    }
    expect(at('finish-touchup')).toBeLessThan(at('mattresses'));
    for (const id of builds) expect(at('finish-touchup'), id).toBeGreaterThan(at(id));
  });

  it('buys the primer and paint on the wall step, sized from the ribbons', () => {
    const lines = p.bom.filter((l) => l.step === 'wall-finish');
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.some((l) => l.item.startsWith('primer'))).toBe(true);
    expect(lines.some((l) => l.item.startsWith('paint'))).toBe(true);
  });

  it('gives each new step tools that exist, hours, and show tokens for parts', () => {
    for (const id of STEP_IDS) {
      const s = p.steps[at(id)];
      expect(s.tools?.length, id).toBeGreaterThan(0);
      expect(s.hours, id).toBeGreaterThan(0);
      expect(s.how.some((h) => typeof h !== 'string' && h.show?.length), id).toBe(true);
    }
    expect(p.steps[at('wall-finish')].tools).toContain('roller');
  });

  it('writes inches as shop fractions', () => {
    const text = STEP_IDS.flatMap((id) => p.steps[at(id)].how.map((h) => (typeof h === 'string' ? h : h.text))).join(' ');
    expect(text).toContain('3/8"');
    expect(text).not.toMatch(/0\.375/);
  });
});

describe('every group natural', () => {
  const natural = Object.fromEntries(FINISH_GROUPS.filter((g) => g.id !== 'exterior').map((g) => [g.id, 'natural']));
  const p = compose({ ...family, finishes: natural });

  it('adds none of the three steps and buys nothing', () => {
    for (const id of STEP_IDS) expect(p.stepIndex.has(id), id).toBe(false);
    for (const id of [...PAINT_ITEMS, 'finish']) expect(qty(p, id), id).toBe(0);
    expect(p.problems).toEqual([]);
  });

  it('applyFinishes on its own pushes nothing', () => {
    const steps: Project['steps'] = [];
    const lines: Parameters<typeof applyFinishes>[0]['lines'] = [];
    const extensions: Parameters<typeof applyFinishes>[0]['extensions'] = [];
    applyFinishes({ recipe: { ...family, finishes: natural }, g: p.g, height: p.p.interiorHeight, solids: p.solids, surfaces: p.surfaces, steps, lines, extensions });
    expect(steps).toEqual([]);
    expect(lines).toEqual([]);
    expect(extensions).toEqual([]);
  });
});

describe('a random valid finish per group, in every module and van', () => {
  // a small seeded generator, so a failure repeats
  let seed = 186;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  const valid = (g: FinishGroupId) => {
    const m = pick((['paint', 'stain', 'clear', 'natural'] as const).filter((id) => MATERIALS[id].fits.includes(g)));
    return m === 'paint' ? pick(['paint/#2f4f4f', 'paint/#f2efe6']) : m === 'stain' ? 'stain/walnut' : m;
  };

  it('composes with no problems, a priced list, and the new steps in order', () => {
    for (const van of VANS) {
      for (const slot of SLOTS) {
        for (const m of choicesFor(slot.id)) {
          const finishes = Object.fromEntries(FINISH_GROUPS.filter((g) => g.id !== 'exterior').map((g) => [g.id, valid(g.id)]));
          const p = compose({ ...withModule(family, slot.id, m.id), van: van.id, finishes });
          const at = `${m.id} in ${van.id} with ${JSON.stringify(finishes)}`;
          expect(p.problems, at).toEqual([]);
          const index = (id: string) => p.stepIndex.get(id);
          const wallsDone = WALL.some((g) => finishes[g] !== 'natural');
          expect(index('wall-finish') !== undefined, at).toBe(wallsDone);
          if (index('wall-finish') !== undefined) {
            for (const s of p.steps.filter((x) => x.phase === 'furniture')) expect(index('wall-finish')!, `${at}: ${s.id}`).toBeLessThan(index(s.id)!);
          }
          for (const id of ['finish-parts', 'finish-touchup']) {
            expect(index(id) !== undefined, `${at}: ${id}`).toBe(index('finish-parts') !== undefined);
          }
          for (const l of p.bom) expect(l.total, `${at}: ${l.item}`).toBeGreaterThan(0);
          for (const [part, f] of p.finishes) expect(MATERIALS[f.material], `${at}: ${part}`).toBeDefined();
        }
      }
    }
  }, 240000);
});

describe('purchases of the finish (PT-02)', () => {
  it('a purchase recorded against `finish` still matches the clear-coat line', () => {
    const p = compose(family);
    const l = p.bom.find((x) => x.item === 'finish')!;
    expect(l).toBeDefined();
    const s = summarize(p, [{ id: 'p0000001', line: 'finish', item: 'finish', phase: 'furniture', qty: l.qty, paid: 30, date: '2026-12-03' }]);
    expect(s.lines.get('finish')!.purchases).toHaveLength(1);
    expect(s.lines.get('finish')!.status).toBe('bought');
    expect(s.gone).toEqual([]);
  });
});
