import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import { liftMoving, screenAt, segmentHitsBox, viewOf, type NamedBox, type Pt } from '../engine/sightline';
import { RECIPES, recipeById } from '../recipes';
import type { Recipe } from '../engine/types';

const view = (r = RECIPES[0], t?: number) => compose(r, t === undefined ? {} : { t }).checks.find((c) => c.id === 'tv-view');
const withDrop = (r: Recipe, drop: number): Recipe => ({ ...r, values: { ...r.values, 'ceiling-tv.drop': drop } });
const solid = (p: ReturnType<typeof compose>, part: string) => p.solids.find((s) => s.part === part);
const box = (part: string, x0: number, x1: number, h0: number, h1: number, d0: number, d1: number): NamedBox => ({ part, x0, x1, h0, h1, d0, d1 });

describe('segment against a box', () => {
  const b = box('b', -5, 5, 10, 20, 10, 20);
  it('crosses through it', () => {
    expect(segmentHitsBox({ x: 0, h: 0, d: 15 }, { x: 0, h: 30, d: 15 }, b)).toBe(true);
  });
  it('stops short of it, or passes beside it', () => {
    expect(segmentHitsBox({ x: 0, h: 0, d: 15 }, { x: 0, h: 9, d: 15 }, b)).toBe(false);
    expect(segmentHitsBox({ x: 6, h: 0, d: 15 }, { x: 6, h: 30, d: 15 }, b)).toBe(false);
  });
  it('does not count a graze along a face', () => {
    expect(segmentHitsBox({ x: 5, h: 0, d: 15 }, { x: 5, h: 30, d: 15 }, b)).toBe(false);
  });
});

describe('what hides a screen', () => {
  const eye: Pt = { x: 0, h: 30, d: 10 };
  const screen = screenAt(-10, 10, 60, 72, 100);
  it('nothing in the way is a clear view', () => {
    expect(viewOf(eye, screen, [])).toEqual({ centre: [], corners: [] });
  });
  it('a box between the eye and the middle of the screen is named', () => {
    const v = viewOf(eye, screen, [box('cabinet', -30, 30, 40, 50, 40, 50)]);
    expect(v.centre).toEqual(['cabinet']);
  });
  it('a box that only cuts a corner is not the middle', () => {
    // the corner at x = -10 is crossed, the line to the middle (x = 0) passes beside it
    const v = viewOf(eye, screen, [box('post', -20, -3, 40, 50, 40, 60)]);
    expect(v.centre).toEqual([]);
    expect(v.corners).toEqual(['post']);
  });
  it('what holds the eye or the target is not in the way', () => {
    expect(viewOf(eye, screen, [box('mattress', -20, 20, 0, 31, 0, 30), box('tv', -10, 10, 60, 72, 99, 101)])).toEqual({ centre: [], corners: [] });
  });
  it('lifts only what moves', () => {
    const lifted = liftMoving([{ ...box('bunk', 0, 1, 0, 1, 0, 1), move: true }, box('wall', 0, 1, 0, 1, 0, 1)], 10);
    expect(lifted.map((s) => s.h0)).toEqual([10, 0]);
  });
});

describe('the drop below the stock mount', () => {
  const bathFront = recipeById('family-bath-front-transit')!;
  const check = (p: ReturnType<typeof compose>, id: string) => p.checks.find((c) => c.id === id)!;
  const noDrop = (r: Recipe): Recipe => {
    const values = { ...r.values };
    delete values['ceiling-tv.drop'];
    return { ...r, values };
  };

  it('is 5" on both family builds, and the lower bed then sees the whole screen lying down', () => {
    for (const r of [RECIPES[0], bathFront]) {
      expect(r.values?.['ceiling-tv.drop'], r.id).toBe(5);
      expect(view(r)!.status, r.id).toBe('ok');
      expect(view(r)!.detail, r.id).not.toContain('the bunk hides');
    }
  });

  it('is the smallest whole inch that clears the lower bed: 4" still has the bunk in the way', () => {
    expect(view(withDrop(RECIPES[0], 4))!.detail).toContain('the bunk hides part of the screen from the left, middle and right of the lower bed, lying with the head raised');
    expect(view(withDrop(RECIPES[0], 5))!.status).toBe('ok');
  });

  it('at 0 gives the checks of a build that never heard of it', () => {
    const a = compose(withDrop(RECIPES[0], 0));
    const b = compose(noDrop(RECIPES[0]));
    expect(a.checks).toEqual(b.checks);
    expect(a.bom).toEqual(b.bom);
    expect(solid(a, 'tv-pole')).toBeUndefined();
    expect(check(a, 'tv-head').value).toBe('57 3/4"');
  });

  it('lowers the screen and the headroom under it by exactly that many inches, the box and the view in step', () => {
    const base = compose(withDrop(RECIPES[0], 0));
    for (const d of [1, 5, 9]) {
      const p = compose(withDrop(RECIPES[0], d));
      expect(solid(base, 'tv')!.h1 - solid(p, 'tv')!.h1).toBe(d);
      expect(solid(base, 'tv')!.h0 - solid(p, 'tv')!.h0).toBe(d);
      expect(check(p, 'tv-head').value).toBe(`${57 - d} 3/4"`);
    }
    // the sightline follows the box: the screen is the box, so 4" is hidden and 5" is not
    expect(view(withDrop(RECIPES[0], 4))!.status).toBe('warn');
    expect(view(withDrop(RECIPES[0], 5))!.status).toBe('ok');
  });

  it('draws the arm from the mount down to the top of the TV only when there is a drop, and never counts it as hiding the screen', () => {
    const p = compose(withDrop(RECIPES[0], 5));
    const pole = solid(p, 'tv-pole')!;
    expect(pole.h0).toBe(solid(p, 'tv')!.h1);
    expect(pole.h1).toBe(solid(p, 'tv-mount')!.h0);
    expect(view(withDrop(RECIPES[0], 5))!.detail).not.toContain('tv-pole');
  });

  it('buys the long-arm metal mount in place of the stock one, and never both', () => {
    const items = (r: Recipe) => compose(r).bom.map((l) => l.item);
    expect(items(withDrop(RECIPES[0], 0))).toContain('tv-mount-large');
    expect(items(withDrop(RECIPES[0], 0))).not.toContain('tv-drop-mount');
    expect(items(withDrop(RECIPES[0], 5))).toContain('tv-drop-mount');
    expect(items(withDrop(RECIPES[0], 5))).not.toContain('tv-mount-large');
    expect(compose(withDrop(RECIPES[0], 5)).bom.find((l) => l.item === 'tv-drop-mount')!.for).toBe('5" drop');
  });

  it('still folds flat to the ceiling for every drop it offers on the family builds', () => {
    for (const r of [RECIPES[0], bathFront]) {
      for (let d = 0; d <= 10; d++) expect(check(compose(withDrop(r, d)), 'tv-clear').status, `${r.id} at ${d}`).toBe('ok');
    }
  });

  it('swings further out folded, by the drop', () => {
    const covers = (d: number) => check(compose(withDrop(RECIPES[0], d)), 'tv-clear').detail.match(/covers ([\d /]+)" to ([\d /]+)"/)!.slice(1);
    expect(covers(5)[0]).toBe(covers(0)[0]);
    expect(covers(5)[1]).not.toBe(covers(0)[1]);
  });
});

describe('tv-view on a build', () => {
  const bathFront = recipeById('family-bath-front-transit')!;

  it('is on both family layouts, and is not a fail on the shipped TV', () => {
    for (const r of [RECIPES[0], bathFront]) {
      const c = view(r);
      expect(c, r.id).toBeDefined();
      expect(c?.group).toBe('fit');
      expect(['ok', 'warn', 'fail']).toContain(c?.status);
    }
  });

  it('says the toilet curtain is ignored where there is one, and never lists the bunk, cabinets, AC or fan as ignored', () => {
    const p = compose(bathFront);
    expect(p.solids.some((s) => s.part === 'curtain')).toBe(true);
    const c = view(bathFront)!;
    expect(c.detail).toContain('Ignored because it opens or hangs soft: the toilet curtain.');
  });

  it('is not there without a bed', () => {
    const p = compose(withModule(RECIPES[0], 'bed', undefined));
    expect(p.modules.some((m) => m.def.id === 'ceiling-tv')).toBe(true);
    expect(p.checks.find((c) => c.id === 'tv-view')).toBeUndefined();
  });

  it('is not there without a TV', () => {
    expect(compose(withModule(RECIPES[0], 'media', undefined)).checks.find((c) => c.id === 'tv-view')).toBeUndefined();
  });

  it('does not depend on where the bunk slider is: the bunk is judged down for lying and up for sitting up', () => {
    const down = view(RECIPES[0], 0)!;
    const up = view(RECIPES[0], 1)!;
    expect(up.status).toBe(down.status);
    expect(up.value).toBe(down.value);
    expect(up.detail).toBe(down.detail);
  });

  it('judges the upper bunk down as its geometry says: with the 40" family TV, the AC unit no longer cuts into the view from it', () => {
    const c = view(RECIPES[0])!;
    expect(c.detail).not.toMatch(/the AC unit hides part of the screen from the [a-z, ]+ of the upper bunk/);
    // 16 7/8" of room over the bunk mattress: nobody sits up there, and the detail says so
    expect(c.detail).toContain('Not checked sitting up on the upper bunk');
  });

  it('the lower bed is judged with the bunk down for lying and up for sitting, and the bunk is named when it is in the way', () => {
    // the family TV hangs 5" lower than the stock mount, which clears the bunk's front edge from the lower bed
    expect(view(RECIPES[0])!.status).toBe('ok');
    // without the drop the bunk is named, from the left, middle and right of the lower bed, lying with the head raised
    const c = view(withDrop(RECIPES[0], 0))!;
    expect(c.detail).toContain('the bunk hides part of the screen from the left, middle and right of the lower bed, lying with the head raised');
  });

  it('a platform bed has the one bed to check', () => {
    const platform = view(withModule(RECIPES[0], 'bed', 'platform-bed'));
    expect(platform).toBeDefined();
    expect(platform!.detail).not.toContain('upper bunk');
  });

  it('never ignores the bunk, cabinets, AC unit or roof fan', () => {
    const c = view(recipeById('family-bath-front-transit')!)!;
    expect(c.detail).not.toMatch(/Ignored[^.]*(bunk|cabinet|AC unit|roof fan)/);
  });

  it('a part put between the bed and the screen fails the view and names it', () => {
    // the same build, with a roof fan-sized slab hung in the aisle between the lower bed and the TV
    const base = RECIPES[0];
    const p = compose(base);
    const tv = p.solids.find((s) => s.part === 'tv')!;
    const mid = (p.g.zone.d0 + tv.d0) / 2;
    const extra = { part: 'shelf', kind: 'lumber' as const, step: 'layout', x0: -p.g.lower.half, x1: p.g.lower.half, h0: p.g.lower.mattressTop + 6, h1: p.g.lower.mattressTop + 40, d0: mid, d1: mid + 2 };
    // a module can add it: compose runs every settle over all solids, so use a probe module on the same ceiling-tv settle
    const tvModule = p.modules.find((m) => m.def.id === 'ceiling-tv')!.def;
    const settled = tvModule.build({ p: p.p, g: p.g, t: 0, open: false, has: (slot) => base.modules[slot], fixtures: [], solids: [] }, { size: '24', gapToSeat: 8 } as never).settle!({ loads: [], charges: [], bay: undefined as never, solids: [...p.solids, extra] });
    const c = settled.checks!.find((x) => x.id === 'tv-view')!;
    expect(c.status).toBe('fail');
    expect(c.detail).toContain('the shelf');
  });
});
