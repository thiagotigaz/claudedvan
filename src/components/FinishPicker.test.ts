import { describe, expect, it, vi } from 'vitest';
import { compose } from '../engine/compose';
import { FINISH_MODULE } from '../engine/finishes';
import { FINISH_COVERAGE } from '../finishes/coverage';
import { FINISH_DEFAULTS } from '../finishes/materials';
import { INTERIOR_SWATCHES, STAIN_TONES } from '../finishes/palette';
import { RECIPES } from '../recipes';
import {
  finishChangedParams,
  finishEditor,
  groupsInBuild,
  partKeys,
  withColour,
  withMaterial,
  withPaintCode,
  withoutPart,
} from './FinishPicker';
import { priceWithFinish, recipeKey } from './whatIf';

const family = RECIPES[0];

describe('picking a material', () => {
  it('paint and stain start from the first swatch', () => {
    expect(withMaterial({}, 'cabinet-fronts', 'paint')).toEqual({ 'cabinet-fronts': `paint/${INTERIOR_SWATCHES[0].id}` });
    expect(withMaterial({}, 'counters', 'stain')).toEqual({ counters: `stain/${STAIN_TONES[0].id}` });
  });

  it('keeps the colour when it still reads in the new material, else starts again', () => {
    const hex = { walls: 'paint/#2f4f4f' };
    expect(withMaterial(hex, 'walls', 'stain')).toEqual({ walls: 'stain/#2f4f4f' });
    const navy = { walls: 'paint/navy' };
    expect(withMaterial(navy, 'walls', 'stain')).toEqual({ walls: `stain/${STAIN_TONES[0].id}` });
  });

  it('clear and natural write the bare id, and the default writes nothing', () => {
    expect(withMaterial({}, 'walls', 'clear')).toEqual({ walls: 'clear' });
    expect(withMaterial({ walls: 'paint/navy' }, 'walls', 'natural')).toEqual({});
    expect(withMaterial({ 'cabinet-fronts': 'paint/navy' }, 'cabinet-fronts', 'clear')).toEqual({});
  });

  it('refuses a material that does not fit the group', () => {
    expect(withMaterial({}, 'counters', 'paint')).toEqual({});
    expect(withMaterial({}, 'walls', 'factory')).toEqual({});
  });

  it('never changes the record it was given', () => {
    const before = { walls: 'paint/navy', 'galley-door': 'paint/sage' };
    const copy = { ...before };
    withMaterial(before, 'walls', 'clear');
    withColour(before, 'walls', 'sage');
    withoutPart(before, 'galley-door');
    expect(before).toEqual(copy);
  });
});

describe('picking a colour', () => {
  it('keeps the material', () => {
    expect(withColour({ walls: 'paint/navy' }, 'walls', 'sage')).toEqual({ walls: 'paint/sage' });
    expect(withColour({ counters: 'stain/walnut' }, 'counters', '#AABBCC')).toEqual({ counters: 'stain/#aabbcc' });
  });

  it('writes nothing for a material with no colour, or a colour that is not one', () => {
    expect(withColour({}, 'walls', 'navy')).toEqual({});
    expect(withColour({ walls: 'paint/navy' }, 'walls', 'not-a-colour')).toEqual({ walls: 'paint/navy' });
  });
});

describe('the group default', () => {
  it('removes the key', () => {
    for (const [group, material] of Object.entries(FINISH_DEFAULTS)) {
      if (!material) continue;
      const g = group as keyof typeof FINISH_DEFAULTS;
      expect(withMaterial({ [g]: g === 'walls' ? 'paint/navy' : 'stain/walnut', keep: 'paint/sage' }, g, material), g).toEqual({ keep: 'paint/sage' });
    }
  });
});

describe('the exterior', () => {
  it('writes the maker code, and "Not set" removes it', () => {
    expect(withPaintCode({}, 'exterior', 'YZ')).toEqual({ exterior: 'factory/YZ' });
    expect(withPaintCode({ exterior: 'factory/YZ' }, 'exterior', undefined)).toEqual({});
    expect(withPaintCode({ exterior: 'factory/YZ' }, 'exterior', '')).toEqual({});
  });

  it('is not a colour for the other groups', () => {
    expect(withPaintCode({}, 'walls', 'YZ')).toEqual({});
  });
});

describe('a per-part override', () => {
  it('remove deletes the part key and leaves the rest', () => {
    const f = { 'cabinet-fronts': 'paint/navy', 'galley-door': 'paint/sage' };
    expect(partKeys(f)).toEqual(['galley-door']);
    expect(withoutPart(f, 'galley-door')).toEqual({ 'cabinet-fronts': 'paint/navy' });
  });
});

describe('a read-only picker', () => {
  it('writes nothing and counts nothing', () => {
    const onChange = vi.fn();
    const track = vi.fn();
    const ed = finishEditor({ finishes: { walls: 'paint/navy', 'galley-door': 'paint/sage' }, readOnly: true, onChange, track });
    ed.material('walls', 'clear');
    ed.colour('walls', 'sage');
    ed.paintCode('exterior', 'YZ');
    ed.removePart('galley-door');
    expect(onChange).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it('an editable one writes a new record and counts a material', () => {
    const onChange = vi.fn();
    const track = vi.fn();
    const ed = finishEditor({ finishes: undefined, readOnly: false, onChange, track });
    ed.material('walls', 'paint');
    expect(onChange).toHaveBeenCalledWith({ walls: `paint/${INTERIOR_SWATCHES[0].id}` });
    expect(track).toHaveBeenCalledWith('finish_changed', { group: 'walls', material: 'paint' });
    ed.colour('walls', 'sage');
    expect(track).toHaveBeenCalledTimes(1);
  });
});

describe('finish_changed', () => {
  it('carries the group and the material, exactly', () => {
    expect(finishChangedParams('cabinet-fronts', 'paint')).toEqual({ group: 'cabinet-fronts', material: 'paint' });
    expect(Object.keys(finishChangedParams('walls', 'stain')).sort()).toEqual(['group', 'material']);
  });
});

describe('the groups of a build', () => {
  it('are those with tagged parts', () => {
    const p = compose(family);
    const ids = groupsInBuild(p).map((g) => g.id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(p.solids.some((s) => s.finish === id) || p.surfaces.some((s) => s.finish === id), id).toBe(true);
    }
  });
});

describe('prices', () => {
  const total = (r: ReturnType<typeof priceWithFinish>) => r.now + r.later;

  it('two materials for one group have different keys and different prices', () => {
    const a = { ...family, finishes: { 'cabinet-fronts': 'paint/navy' } };
    const b = { ...family, finishes: { 'cabinet-fronts': 'clear' } };
    expect(recipeKey(a)).not.toBe(recipeKey(b));
    expect(recipeKey(a)).not.toBe(recipeKey({ ...family, finishes: undefined }));
    const paint = priceWithFinish(family, 'cabinet-fronts', 'paint/navy');
    const clear = priceWithFinish(family, 'cabinet-fronts', 'clear');
    expect(total(paint)).not.toBe(total(clear));
    expect(total(paint)).toBeGreaterThan(total(clear));
  });

  it('a swap leaves the recipe it was given alone', () => {
    const r = { ...family, finishes: { walls: 'paint/navy' } };
    priceWithFinish(r, 'walls', undefined);
    expect(r.finishes).toEqual({ walls: 'paint/navy' });
  });
});

describe('navy for the cabinet fronts', () => {
  it('adds primer and paint lines to the shopping list', () => {
    const plain = compose(family);
    const navy = compose({ ...family, finishes: { 'cabinet-fronts': 'paint/navy' } });
    const lines = (p: typeof navy, ids: string[]) => p.bom.filter((l) => l.module === FINISH_MODULE && l.step === 'finish-parts' && ids.includes(l.item));
    const primer = [FINISH_COVERAGE['primer-quart'].item, FINISH_COVERAGE['primer-gallon'].item];
    const paint = [FINISH_COVERAGE['paint-quart'].item, FINISH_COVERAGE['paint-gallon'].item];
    expect(lines(plain, [...primer, ...paint])).toHaveLength(0);
    expect(lines(navy, primer).length).toBeGreaterThan(0);
    expect(lines(navy, paint).length).toBeGreaterThan(0);
  });
});
