import { describe, expect, it } from 'vitest';
import { RECIPES } from '../recipes';
import { CATALOG, alternatives } from './catalog';
import { compose } from './compose';
import { MAX_TEXT, checkRecipe } from './validate';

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
