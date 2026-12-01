import { describe, expect, it } from 'vitest';
import { hasSavedBuild } from './saved';

const KEY = 'camper-workbench.recipe';
const store = (data: Record<string, string>) => ({ getItem: (k: string) => (k in data ? data[k] : null) });

describe('hasSavedBuild', () => {
  it('is false when nothing is saved (first visit)', () => {
    expect(hasSavedBuild(store({}), KEY)).toBe(false);
  });

  it('is false when only other keys are saved', () => {
    expect(hasSavedBuild(store({ other: '1' }), KEY)).toBe(false);
  });

  it('is true when a build is saved (returning visitor)', () => {
    expect(hasSavedBuild(store({ [KEY]: '{"van":"transit-148-hr"}' }), KEY)).toBe(true);
  });

  it('is true for a corrupt value, which loads as the sample', () => {
    expect(hasSavedBuild(store({ [KEY]: '{not json' }), KEY)).toBe(true);
  });

  it('is unknown when storage throws, so it is not a first visit', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
    };
    const r = hasSavedBuild(broken, KEY);
    expect(r).toBe('unknown');
    expect(r === false).toBe(false);
  });
});
