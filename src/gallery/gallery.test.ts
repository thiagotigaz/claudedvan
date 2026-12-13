import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';
import { ALL_VANS, OWNER_LABEL, OWNER_SAMPLE, cardFacts, defaultVan, exploreCards, galleryErrors, vansOf } from './explore';
import { GALLERY, type GalleryBuild } from '.';

const family = RECIPES.find((r) => r.id === OWNER_SAMPLE)!;
const entry = (id: string, recipe: Recipe = { ...structuredClone(family), id }, more: Partial<GalleryBuild> = {}): GalleryBuild => ({ id, recipe, added: '2026-12-03', ...more });

describe('the gallery', () => {
  it('every gallery build passes checkRecipe and composes on its van with no errors; ids are unique and not sample ids', () => {
    expect(galleryErrors(GALLERY, RECIPES)).toEqual([]);
  });

  it('no gallery build carries a calendar, which is private to a browser or a file', () => {
    expect(GALLERY.filter((g) => g.recipe.calendar !== undefined).map((g) => g.id)).toEqual([]);
  });

  it('a good entry passes', () => {
    expect(galleryErrors([entry('a-good-one')])).toEqual([]);
  });

  it('catches an id used twice, or used by a sample', () => {
    expect(galleryErrors([entry('twice'), entry('twice')])).toEqual(['Gallery build "twice": another gallery build has this id.']);
    expect(galleryErrors([entry(OWNER_SAMPLE)])).toEqual([`Gallery build "${OWNER_SAMPLE}": a sample has this id.`]);
    expect(galleryErrors([entry('Has Spaces')])[0]).toMatch(/lowercase letters/);
  });

  it('catches a build checkRecipe refuses', () => {
    const bad = { ...structuredClone(family), van: 'no-such-van' };
    expect(galleryErrors([entry('bad-van', bad)])).toEqual(['Gallery build "bad-van" names a van this workbench does not know.']);
    const wrongSlot = { ...structuredClone(family), modules: { ...family.modules, floor: 'walls-ply' } };
    expect(galleryErrors([entry('wrong-slot', wrongSlot)])[0]).toMatch(/wrong slot/);
  });

  it('catches a build that composes with a problem or a failing check', () => {
    const { floor: _floor, ...noFloor } = family.modules;
    const errors = galleryErrors([entry('no-floor', { ...structuredClone(family), modules: noFloor })]);
    expect(errors).toContain('Gallery build "no-floor": Nothing picked for Floor.');
    expect(errors.some((e) => /fails the check/.test(e))).toBe(true);
  });

  it('catches a bad date or an email as the credit', () => {
    expect(galleryErrors([entry('no-date', undefined, { added: 'yesterday' })])[0]).toMatch(/YYYY-MM-DD/);
    expect(galleryErrors([entry('email', undefined, { credit: 'sam@example.com' })])[0]).toMatch(/never an email/);
    expect(galleryErrors([entry('handle', undefined, { credit: 'Sam' })])).toEqual([]);
  });
});

describe('Explore cards', () => {
  const g = [entry('on-a-sprinter', { ...structuredClone(RECIPES.find((r) => r.van.startsWith('sprinter'))!), id: 'on-a-sprinter' }), entry('on-a-transit')];

  it('lists gallery builds first, then the samples', () => {
    const cards = exploreCards(ALL_VANS, g, RECIPES);
    expect(cards.map((c) => c.id)).toEqual(['on-a-sprinter', 'on-a-transit', ...RECIPES.map((r) => r.id)]);
    expect(cards.map((c) => c.kind)).toEqual(['gallery', 'gallery', ...RECIPES.map(() => 'sample')]);
  });

  it('labels the family sample as the owner\'s own build, and no other card', () => {
    const labelled = exploreCards(ALL_VANS).filter((c) => c.label);
    expect(labelled.map((c) => [c.id, c.label])).toEqual([[OWNER_SAMPLE, OWNER_LABEL]]);
  });

  it('the van filter shows only that van\'s builds', () => {
    for (const van of VANS) {
      const cards = exploreCards(van.id, g, RECIPES);
      expect(cards.every((c) => c.recipe.van === van.id)).toBe(true);
      expect(cards.length).toBe([...g.map((x) => x.recipe), ...RECIPES].filter((r) => r.van === van.id).length);
    }
    expect(exploreCards('transit-148-hr', g, RECIPES).map((c) => c.id)).toContain('on-a-transit');
    expect(exploreCards('transit-148-hr', g, RECIPES).map((c) => c.id)).not.toContain('on-a-sprinter');
  });

  it('a gallery card keeps its kind and id, so Start from this adds a gallery build', () => {
    const card = exploreCards(ALL_VANS, g, RECIPES).find((c) => c.id === 'on-a-transit')!;
    expect(card.kind).toBe('gallery');
    expect(card.recipe).toBe(g[1].recipe);
  });

  it('vansOf gives the distinct vans in card order', () => {
    const cards = exploreCards(ALL_VANS, g, RECIPES);
    const vans = vansOf(cards);
    expect(new Set(vans).size).toBe(vans.length);
    expect(vans[0]).toBe(g[0].recipe.van);
    expect(vans).toEqual([...new Set(cards.map((c) => c.recipe.van))]);
  });

  it('defaultVan gives your van when a card is on it', () => {
    const cards = exploreCards(ALL_VANS, g, RECIPES);
    expect(defaultVan(cards, 'transit-148-hr')).toBe('transit-148-hr');
  });

  it('defaultVan gives ALL_VANS when no card is on your van', () => {
    const cards = exploreCards(ALL_VANS, g, RECIPES);
    expect(defaultVan(cards, 'no-such-van')).toBe(ALL_VANS);
    expect(defaultVan([], 'transit-148-hr')).toBe(ALL_VANS);
  });

  it('a van with no builds has no cards', () => {
    const lonely = VANS.find((v) => ![...RECIPES, ...GALLERY.map((x) => x.recipe)].some((r) => r.van === v.id));
    if (lonely) expect(exploreCards(lonely.id)).toEqual([]);
  });
});

describe('card facts', () => {
  it('the family build seats four and sleeps four', () => {
    const p = compose(family);
    expect(cardFacts(p)).toEqual({ price: p.totals.now, seats: 4, sleeps: 4 });
  });

  it('a platform bed sleeps two; no bench leaves the seats unknown', () => {
    const couple = RECIPES.find((r) => r.modules.bed === 'platform-bed' && !r.modules.seats)!;
    const f = cardFacts(compose(couple));
    expect(f.sleeps).toBe(2);
    expect(f.seats).toBeUndefined();
  });
});
