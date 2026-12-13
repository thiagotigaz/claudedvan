import { describe, expect, it } from 'vitest';
import { RECIPES } from '../recipes';
import { CATALOG, alternatives } from './catalog';
import { compose } from './compose';
import { vanById } from '../vans';
import { MAX_TEXT, checkRecipe } from './validate';
import { resolveFinish } from '../finishes';

const family = RECIPES[0];

/** A build as it would arrive from a file or the gallery: plain JSON, read back. */
const json = (obj: unknown): unknown => JSON.parse(JSON.stringify(obj));

/** A catalog item that has a cheaper or dearer stand-in, for a real swap. */
const swappable = CATALOG.find((c) => alternatives(c.id).length > 1)!;
const standIn = alternatives(swappable.id).find((c) => c.id !== swappable.id)!;

const refused = (raw: unknown, pattern: RegExp) => {
  let result: ReturnType<typeof checkRecipe> | undefined;
  expect(() => (result = checkRecipe(raw))).not.toThrow();
  expect(result?.ok).toBe(false);
  if (result && !result.ok) {
    expect(result.error).toMatch(/^The build /);
    expect(result.error).toMatch(pattern);
  }
};

describe('checkRecipe accepts', () => {
  for (const r of RECIPES) {
    it(`the sample "${r.name}"`, () => {
      const c = checkRecipe(json(r));
      if (!c.ok) throw new Error(c.error);
      expect(c.recipe).toEqual({ ...r, swaps: r.swaps ?? {}, done: r.done ?? [] });
    });
  }

  it('a build without swaps, done, id or blurb, the way share links carry it', () => {
    const { name, van, modules, values, contingency } = family;
    const c = checkRecipe(json({ name, van, modules, values, contingency }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.swaps).toEqual({});
    expect(c.recipe.done).toEqual([]);
    expect(compose(c.recipe).problems).toEqual([]);
  });

  it('swaps between catalog items and a list of finished steps', () => {
    const c = checkRecipe(json({ ...family, swaps: { [swappable.id]: standIn.id }, done: ['wall-panels', 'floor'] }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.swaps).toEqual({ [swappable.id]: standIn.id });
    expect(c.recipe.done).toEqual(['wall-panels', 'floor']);
  });

  it('a calendar, keeping what is good and dropping a bad field without refusing the build', () => {
    const calendar = { start: '2027-01-02', hours: 7.5, onlineDays: 21, target: '2027-10-02', weekends: { '2027-01-09': 0 } };
    const kept = checkRecipe(json({ ...family, calendar }));
    if (!kept.ok) throw new Error(kept.error);
    expect(kept.recipe.calendar).toEqual(calendar);

    const bad = checkRecipe(json({ ...family, calendar: { ...calendar, hours: 99, weekends: { '2027-01-03': 8 } } }));
    if (!bad.ok) throw new Error(bad.error);
    expect(bad.recipe.calendar).toEqual({ start: '2027-01-02', onlineDays: 21, target: '2027-10-02' });

    const none = checkRecipe(json({ ...family, calendar: 'soon' }));
    if (!none.ok) throw new Error(none.error);
    expect(none.recipe).not.toHaveProperty('calendar');
  });

  it('spare money at both ends of 0 to 100', () => {
    expect(checkRecipe(json({ ...family, contingency: 0 })).ok).toBe(true);
    expect(checkRecipe(json({ ...family, contingency: 100 })).ok).toBe(true);
  });

  it('text values up to the limit', () => {
    expect(checkRecipe(json({ ...family, values: { 'galley-build.fridge': 'x'.repeat(MAX_TEXT) } })).ok).toBe(true);
  });

  it('starts its messages with the subject it is given', () => {
    const c = checkRecipe(json({ ...family, van: 'no-such-van' }), 'The file');
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.error).toBe('The file names a van this workbench does not know.');
  });
});

describe('checkRecipe refuses', () => {
  it('something that is not a build object', () => {
    for (const raw of [null, undefined, 42, 'text', true, [], [family]]) refused(raw, /does not hold a build/);
  });

  it('a missing or non-text name', () => {
    refused(json({ ...family, name: undefined }), /no build name/);
    refused(json({ ...family, name: 5 }), /no build name/);
  });

  it('an id or blurb of the wrong kind', () => {
    refused(json({ ...family, id: 7 }), /id/);
    refused(json({ ...family, id: 'x'.repeat(MAX_TEXT + 1) }), /id/);
    refused(json({ ...family, blurb: ['a'] }), /description/);
  });

  it('an unknown van', () => {
    refused(json({ ...family, van: 'no-such-van' }), /van this workbench does not know/);
    refused(json({ ...family, van: 42 }), /van this workbench does not know/);
    refused(json({ ...family, van: undefined }), /van this workbench does not know/);
  });

  it('an unknown module', () => {
    refused(json({ ...family, modules: { floor: 'no-such-module' } }), /module this workbench does not know: "no-such-module"/);
    refused(json({ ...family, modules: { floor: 7 } }), /module that is not an id/);
  });

  it('an unknown slot, or modules that are not an object', () => {
    refused(json({ ...family, modules: { nowhere: 'floor-foam-ply' } }), /unknown slot "nowhere"/);
    refused(json({ ...family, modules: [] }), /no modules/);
    refused(json({ ...family, modules: undefined }), /no modules/);
  });

  it('a module in the wrong slot', () => {
    refused(json({ ...family, modules: { walls: 'floor-foam-ply' } }), /puts "floor-foam-ply" in the wrong slot/);
  });

  it('an unknown swap id, on either side', () => {
    refused(json({ ...family, swaps: { 'no-such-part': standIn.id } }), /swaps a part this workbench does not know: "no-such-part"/);
    refused(json({ ...family, swaps: { [swappable.id]: 'no-such-part' } }), /for a part this workbench does not know/);
    refused(json({ ...family, swaps: { [swappable.id]: 3 } }), /for a part this workbench does not know/);
    refused(json({ ...family, swaps: [] }), /part swaps/);
  });

  it('a non-finite number', () => {
    // JSON cannot write these, but JSON.parse reads 1e999 as Infinity, and a file reader may hand over anything
    refused({ ...family, values: { 'solar-rigid.count': Number.NaN } }, /not a number or text/);
    refused({ ...family, values: { 'solar-rigid.count': Number.POSITIVE_INFINITY } }, /not a number or text/);
    refused(JSON.parse(`{"name":"x","van":"${family.van}","modules":{},"values":{"solar-rigid.count":1e999},"contingency":10}`), /not a number or text/);
    refused({ ...family, contingency: Number.NaN }, /spare money/);
    refused({ ...family, contingency: Number.POSITIVE_INFINITY }, /spare money/);
  });

  it('values that are not numbers or short text', () => {
    refused(json({ ...family, values: { 'solar-rigid.count': { n: 3 } } }), /not a number or text/);
    refused(json({ ...family, values: { 'solar-rigid.count': true } }), /not a number or text/);
    refused(json({ ...family, values: { 'solar-rigid.count': null } }), /not a number or text/);
    refused(json({ ...family, values: { 'galley-build.fridge': 'x'.repeat(MAX_TEXT + 1) } }), /too long/);
    refused(json({ ...family, values: [] }), /no values/);
  });

  it('a __proto__, constructor or prototype key, at any depth', () => {
    const base = JSON.stringify({ name: 'x', van: family.van, modules: {}, values: {}, contingency: 10 });
    const withKey = (path: string) => JSON.parse(base.replace(`"${path}":{}`, `"${path}":{"__proto__":{"polluted":1}}`));
    refused(JSON.parse(`{"__proto__":{"polluted":1},${base.slice(1)}`), /"__proto__"/);
    refused(withKey('values'), /"__proto__"/);
    refused(withKey('modules'), /"__proto__"/);
    refused(json({ ...family, values: { constructor: 1 } }), /"constructor"/);
    refused(json({ ...family, swaps: { prototype: standIn.id } }), /"prototype"/);
    refused(JSON.parse(`{${base.slice(1, -1)},"done":[{"constructor":1}]}`), /"constructor"/);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('spare money of -1 or 101, or not a number', () => {
    refused(json({ ...family, contingency: -1 }), /spare money/);
    refused(json({ ...family, contingency: 101 }), /spare money/);
    refused(json({ ...family, contingency: '12' }), /spare money/);
    refused(json({ ...family, contingency: null }), /spare money/);
    refused(json({ ...family, contingency: undefined }), /spare money/);
  });

  it('done that is not an array of short strings', () => {
    refused(json({ ...family, done: 'wall-panels' }), /finished steps/);
    refused(json({ ...family, done: { 0: 'wall-panels' } }), /finished steps/);
    refused(json({ ...family, done: ['wall-panels', 3] }), /finished steps/);
    refused(json({ ...family, done: [null] }), /finished steps/);
    refused(json({ ...family, done: ['x'.repeat(MAX_TEXT + 1)] }), /finished steps/);
  });

  it('a deeply nested payload without overflowing the stack', () => {
    let deep: unknown = 1;
    for (let i = 0; i < 100_000; i++) deep = { a: deep };
    refused({ ...family, values: { x: deep } }, /not a number or text/);
  });
});

describe('checkRecipe with finishes', () => {
  const paints = vanById(family.van).paints ?? [];
  const code = paints[0].code;
  // A van with no paint list. Ram ProMaster has none yet (docs/vans/promaster-paints.md); pick another
  // maker's van here if it gets one.
  const otherVan = 'promaster-136-hr';
  const finishes = { 'cabinet-fronts': 'paint/navy', walls: 'natural', exterior: `factory/${code}` };
  const drop = { unknownSwaps: 'drop' } as const;

  it('keeps valid finishes through json and checkRecipe', () => {
    const c = checkRecipe(json({ ...family, finishes }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toEqual(finishes);
    expect(c.droppedFinishes).toBeUndefined();
  });

  it('has no finishes key and no droppedFinishes when the build has none', () => {
    const c = checkRecipe(json({ ...family, finishes: undefined }));
    if (!c.ok) throw new Error(c.error);
    expect('finishes' in c.recipe).toBe(false);
    expect(c.droppedFinishes).toBeUndefined();
  });

  it('resolves the family sample exterior to factory/YZ with nothing dropped', () => {
    const c = checkRecipe(json(family));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toEqual({ exterior: 'factory/YZ' });
    expect(c.droppedFinishes).toBeUndefined();
    const r = resolveFinish({ group: 'exterior', finishes: family.finishes, paints: vanById(family.van).paints });
    expect(r.finish).toMatchObject({ material: 'factory', colour: 'YZ' });
    expect(r.ignored).toEqual([]);
  });

  it('refuses 201 entries, a 65-character key, and values that are not short text', () => {
    const many = Object.fromEntries(Array.from({ length: 201 }, (_, i) => [`part-${i}`, 'natural']));
    refused(json({ ...family, finishes: many }), /colours/);
    refused(json({ ...family, finishes: { [`${'a'.repeat(65)}`]: 'natural' } }), /colour/);
    refused(json({ ...family, finishes: { walls: 5 } }), /colour/);
    refused(json({ ...family, finishes: { walls: `paint/${'x'.repeat(48)}` } }), /colour/);
    refused(json({ ...family, finishes: ['natural'] }), /colours/);
    refused(json({ ...family, finishes: { 'Bad Key': 'natural' } }), /colour/);
  });

  it('accepts 200 entries and a 64-character key', () => {
    const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`part-${i}`, 'natural']));
    expect(checkRecipe(json({ ...family, finishes: many })).ok).toBe(true);
    expect(checkRecipe(json({ ...family, finishes: { [`${'a'.repeat(64)}`]: 'natural' } })).ok).toBe(true);
  });

  it('refuses a wrong shape in every mode', () => {
    expect(checkRecipe(json({ ...family, finishes: { walls: 5 } }), 'The file', drop).ok).toBe(false);
  });

  it('drops and counts an unknown material, in both modes', () => {
    const raw = json({ ...family, finishes: { walls: 'natural', 'cabinet-fronts': 'glitter/red' } });
    for (const options of [undefined, drop]) {
      const c = checkRecipe(raw, 'The build', options);
      if (!c.ok) throw new Error(c.error);
      expect(c.recipe.finishes).toEqual({ walls: 'natural' });
      expect(c.droppedFinishes).toBe(1);
    }
  });

  it('drops an unknown palette id and a malformed colour', () => {
    const c = checkRecipe(json({ ...family, finishes: { walls: 'paint/no-such-colour', ceiling: 'paint/#12', 'cabinet-boxes': 'paint/navy' } }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toEqual({ 'cabinet-boxes': 'paint/navy' });
    expect(c.droppedFinishes).toBe(2);
  });

  it('drops an exterior code from another van, or one not in the list', () => {
    const c = checkRecipe(json({ ...family, finishes: { exterior: 'factory/ZZ-not-ours' } }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toBeUndefined();
    expect(c.droppedFinishes).toBe(1);
  });

  it('accepts any exterior code for a van with no paint list, as resolveFinish does', () => {
    expect(vanById(otherVan).paints ?? []).toHaveLength(0);
    const d = checkRecipe(json({ ...family, van: otherVan, finishes: { exterior: `factory/${code}` } }));
    if (!d.ok) throw new Error(d.error);
    expect(d.recipe.finishes).toEqual({ exterior: `factory/${code}` });
    expect(d.droppedFinishes).toBeUndefined();
  });

  it('drops a material in a group it does not fit', () => {
    const c = checkRecipe(json({ ...family, finishes: { counters: 'paint/navy', walls: 'factory/YZ', exterior: 'natural' } }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toBeUndefined();
    expect(c.droppedFinishes).toBe(3);
  });

  it('keeps a part-id key that is not a group when material and colour parse', () => {
    const c = checkRecipe(json({ ...family, finishes: { 'some-part': 'stain/walnut' } }));
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.finishes).toEqual({ 'some-part': 'stain/walnut' });
  });
});

describe('checkRecipe with swaps of parts no longer in the catalog (#108)', () => {
  const other = CATALOG.find((c) => c.group !== '' && c.group !== swappable.group)!;
  const swaps = { [swappable.id]: standIn.id, 'renamed-part': standIn.id, [other.id]: 'removed-part' };
  const drop = { unknownSwaps: 'drop' } as const;

  it('refuses them by default, as share links and the gallery need', () => {
    refused(json({ ...family, swaps: { 'renamed-part': standIn.id } }), /swaps a part this workbench does not know: "renamed-part"/);
    expect(checkRecipe(json({ ...family, swaps }), 'The build', { unknownSwaps: 'refuse' }).ok).toBe(false);
  });

  it('drops and counts them for files, keeping the swaps that still work', () => {
    const c = checkRecipe(json({ ...family, swaps }), 'The file', drop);
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.swaps).toEqual({ [swappable.id]: standIn.id });
    expect(c.droppedSwaps).toBe(2);
  });

  it('drops a swap to a part of another group, which compose would ignore anyway', () => {
    const c = checkRecipe(json({ ...family, swaps: { [swappable.id]: other.id } }), 'The file', drop);
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.swaps).toEqual({});
    expect(c.droppedSwaps).toBe(1);
  });

  it('counts nothing when nothing was dropped', () => {
    const c = checkRecipe(json({ ...family, swaps: { [swappable.id]: standIn.id } }), 'The file', drop);
    if (!c.ok) throw new Error(c.error);
    expect(c.recipe.swaps).toEqual({ [swappable.id]: standIn.id });
    expect(c.droppedSwaps).toBeUndefined();
  });

  it('still refuses unknown vans and modules, and swaps that are not text', () => {
    expect(checkRecipe(json({ ...family, van: 'no-such-van' }), 'The file', drop).ok).toBe(false);
    expect(checkRecipe(json({ ...family, modules: { floor: 'no-such-module' } }), 'The file', drop).ok).toBe(false);
    expect(checkRecipe(json({ ...family, swaps: { [swappable.id]: 3 } }), 'The file', drop).ok).toBe(false);
    expect(checkRecipe(json({ ...family, swaps: [] }), 'The file', drop).ok).toBe(false);
  });
});
