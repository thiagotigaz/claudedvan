import { describe, expect, it } from 'vitest';
import { derive } from './derive';
import { fmtIn } from './format';
import { DECK_PANEL, DECK_SPAN } from './params';
import { compose, withModule } from '../engine/compose';
import { RECIPES } from '../recipes';

// the bunk geometry on its own: without the water tanks, which move the front posts to the bed
const DEFAULT_PARAMS = compose(withModule(RECIPES[0], 'water', undefined)).p;

describe('fmtIn', () => {
  it('formats shop fractions', () => {
    expect(fmtIn(60.375)).toBe('60 3/8"');
    expect(fmtIn(0.5)).toBe('1/2"');
    expect(fmtIn(30)).toBe('30"');
    expect(fmtIn(47.99)).toBe('48"');
  });
});

describe('derive with default parameters', () => {
  const g = derive(DEFAULT_PARAMS);

  it('has no failing checks', () => {
    expect(g.checks.filter((c) => c.status === 'fail')).toEqual([]);
  });

  it('keeps the bunk between the posts and under the ceiling', () => {
    expect(g.bunk.half).toBeLessThan(g.post.inner);
    expect(g.bunk.raised.mattressTop).toBeLessThan(g.p.interiorHeight);
    expect(g.bunk.sleep.frameBottom).toBeGreaterThan(g.lower.mattressTop);
  });

  it('rests the bunk exactly on the stretchers in the sleep position', () => {
    expect(g.stretcher.top).toBeCloseTo(g.bunk.sleep.frameBottom);
  });

  it('keeps posts inside the finished walls at every height', () => {
    for (let h = 0; h <= g.post.top; h += 1) {
      expect(g.post.outer).toBeLessThanOrEqual(g.halfAt(h) + 1e-9);
    }
  });

  it('fits the front drawers between the wheel wells and under the bed beams', () => {
    const total = 2 * g.drawers.opening + 3 * g.drawers.carcassT;
    expect(total).toBeCloseTo(g.p.betweenWells);
    expect(g.drawers.boxTop).toBeLessThan(g.lower.beamBottom);
  });

  it('splits the bed depth into slab bay, partition and front drawers with no overlap', () => {
    expect(g.slab.d0).toBeGreaterThanOrEqual(g.zone.d0);
    expect(g.partition.d0).toBeGreaterThan(g.slab.d1);
    expect(g.drawers.d0).toBeGreaterThan(g.partition.d1);
    expect(g.drawers.d1 + g.drawers.frontT).toBeCloseTo(g.zone.d1);
    expect(g.drawers.len).toBeGreaterThan(12);
  });

  it('stacks slab, stove bay and shelf under the bed beams', () => {
    expect(g.slab.bottom).toBeGreaterThan(0);
    expect(g.slab.fasciaTop).toBeLessThan(g.shelf.bottom);
    expect(g.shelf.top).toBeLessThan(g.lower.beamBottom);
    expect(g.slab.w).toBeLessThan(g.p.betweenWells);
  });

  it('puts the three bed beams inside the bed zone, the middle one on the partition', () => {
    const [rear, mid, front] = g.lower.beams;
    expect(rear.d0).toBeCloseTo(g.post.rear.d1);
    expect(front.d1).toBeCloseTo(g.post.front.d0);
    expect(mid.d0).toBeGreaterThan(rear.d1);
    expect(front.d0).toBeGreaterThan(mid.d1);
    const center = (mid.d0 + mid.d1) / 2;
    expect(center).toBeGreaterThan(g.partition.d0);
    expect(center).toBeLessThan(g.partition.d1);
    expect(g.lower.beamLen).toBeLessThan(g.lower.length);
  });

  it('meets the two deck sheets over the middle beam', () => {
    const [a, b] = g.lower.deckPieces;
    const mid = g.lower.beams[1];
    expect(a.d1).toBeCloseTo(b.d0);
    expect(a.d1).toBeGreaterThan(mid.d0);
    expect(a.d1).toBeLessThan(mid.d1);
    expect(a.d0).toBeCloseTo(g.zone.d0);
    expect(b.d1).toBeCloseTo(g.zone.d1);
  });

  it('puts the ledgers against the pillar faces, behind the finished wall, above the wheel wells', () => {
    expect(g.lower.ledger.x0).toBeGreaterThan(g.post.outer);
    expect(g.lower.ledger.x1).toBeCloseTo(g.shell.pillarAt(g.lower.ledger.top));
    expect(g.lower.ledger.x1).toBeLessThanOrEqual(g.lower.half);
    expect(g.lower.ledger.bottom).toBeGreaterThan(g.well.h);
  });

  it('bolts each ledger at every pillar it crosses', () => {
    const wall = g.anchors.filter((a) => a.type === 'wall');
    expect(wall.length).toBeGreaterThanOrEqual(4);
    for (const a of wall) expect(a.d).toBeGreaterThanOrEqual(g.zone.d0);
  });

  it('gives every post foot two bolts and a plate under steel', () => {
    expect(g.feet).toHaveLength(4);
    expect(g.anchors.filter((a) => a.type === 'post-foot')).toHaveLength(8);
    for (const f of g.feet) {
      expect(f.plate.top).toBeLessThan(f.base);
      for (const b of f.bolts) {
        expect(Math.abs(b.x)).toBeGreaterThan(Math.min(Math.abs(f.plate.x0), Math.abs(f.plate.x1)));
        expect(Math.abs(b.x)).toBeLessThan(Math.max(Math.abs(f.plate.x0), Math.abs(f.plate.x1)));
        expect(b.d).toBeGreaterThan(f.plate.d0);
        expect(b.d).toBeLessThan(f.plate.d1);
      }
    }
    // rear feet go through the van floor, front feet through the wheel tubs
    expect(g.feet.filter((f) => f.rear).every((f) => !f.onWell && f.plate.top < 0)).toBe(true);
    expect(g.feet.filter((f) => !f.rear).every((f) => f.onWell && f.plate.top > 0)).toBe(true);
  });
});

describe('derive for a bed without posts', () => {
  const center = (x: { d0: number; d1: number }) => (x.d0 + x.d1) / 2;
  const spans = (g: ReturnType<typeof derive>) => g.lower.beams.slice(1).map((b, i) => center(b) - center(g.lower.beams[i]));

  it('puts the rear and front beams at the edges of the bed', () => {
    const g = derive({ ...DEFAULT_PARAMS, beamInset: 0, zoneDepth: 56 });
    expect(g.lower.beams[0].d0).toBeCloseTo(g.zone.d0);
    expect(g.lower.beams[g.lower.beams.length - 1].d1).toBeCloseTo(g.zone.d1);
    expect(g.lower.beams).toContain(g.lower.middle);
  });

  it('adds beams so the deck never spans more than DECK_SPAN, and splits the deck over them', () => {
    const g = derive({ ...DEFAULT_PARAMS, beamInset: 0, zoneDepth: 76 });
    expect(g.lower.beams.length).toBeGreaterThan(3);
    for (const s of spans(g)) expect(s).toBeLessThanOrEqual(DECK_SPAN + 1e-9);
    const seams = g.lower.deckPieces.slice(1).map((dp) => dp.d0);
    for (const dp of g.lower.deckPieces) expect(dp.d1 - dp.d0).toBeLessThanOrEqual(DECK_PANEL);
    for (const s of seams) expect(g.lower.beams.some((b) => s > b.d0 && s < b.d1)).toBe(true);
    expect(g.lower.deckPieces[0].d0).toBeCloseTo(g.zone.d0);
    expect(g.lower.deckPieces[g.lower.deckPieces.length - 1].d1).toBeCloseTo(g.zone.d1);
  });

  it('leaves the bunk bed at three beams and two deck sheets', () => {
    const g = derive(DEFAULT_PARAMS);
    expect(g.lower.beams).toHaveLength(3);
    expect(g.lower.deckPieces).toHaveLength(2);
    expect(g.lower.middle).toBe(g.lower.beams[1]);
  });
});

describe('front posts on the bed', () => {
  const g = derive({ ...DEFAULT_PARAMS, frontPostsOnBed: 1 });
  it('start at the bottom of the bed beams and only the rear posts go through the floor', () => {
    expect(g.post.front.base).toBeCloseTo(g.lower.beamBottom);
    expect(g.feet).toHaveLength(2);
    expect(g.feet.every((f) => f.rear)).toBe(true);
    expect(g.anchors.filter((a) => a.type === 'post-foot')).toHaveLength(4);
  });
});
