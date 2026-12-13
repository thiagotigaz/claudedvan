import { describe, expect, it } from 'vitest';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { recipeKey } from './whatIf';

const family = RECIPES.find((r) => r.id === 'family-four-transit')!;

describe('recipeKey', () => {
  it('differs when only the finishes differ', () => {
    const navy: Recipe = { ...family, finishes: { 'cabinet-fronts': 'paint/navy' } };
    const other: Recipe = { ...family, finishes: { 'cabinet-fronts': 'paint/sage' } };
    expect(recipeKey(navy)).not.toBe(recipeKey(family));
    expect(recipeKey(navy)).not.toBe(recipeKey(other));
  });

  it('reads no finishes and an empty finishes object the same', () => {
    expect(recipeKey({ ...family, finishes: {} })).toBe(recipeKey({ ...family, finishes: undefined }));
  });

  it('ignores the name, the blurb and the finished steps', () => {
    const key = recipeKey(family);
    expect(recipeKey({ ...family, name: 'Renamed' })).toBe(key);
    expect(recipeKey({ ...family, blurb: 'Another blurb' })).toBe(key);
    expect(recipeKey({ ...family, done: ['wall-finish'] })).toBe(key);
  });

  it('ignores a calendar carried on the recipe object', () => {
    const key = recipeKey(family);
    const withCalendar = { ...family, calendar: { start: '2027-01-01' } } as Recipe;
    expect(recipeKey(withCalendar)).toBe(key);
  });
});
