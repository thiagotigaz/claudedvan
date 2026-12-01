import { describe, expect, it } from 'vitest';
import { compose } from './compose';
import { MAX_PAYLOAD, decodeShare, shareHash } from './share';
import { RECIPES } from '../recipes';
import type { Recipe } from './types';

const family = RECIPES[0];

/** A link made by hand, as someone editing the payload would. */
const link = (obj: unknown) => `#share/${Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url')}`;
const good = { v: 1, name: 'Hand made', van: family.van, modules: { floor: 'floor-foam-ply', walls: 'walls-ply' }, values: {}, contingency: 10 };

const roundTrip = (r: Recipe) => {
  const d = decodeShare(shareHash(r));
  if (!d.ok) throw new Error(d.error);
  return d.recipe;
};

describe('share link round trip', () => {
  for (const r of RECIPES) {
    it(`${r.name} comes back the same`, () => {
      const back = roundTrip(r);
      expect(back.van).toBe(r.van);
      expect(back.modules).toEqual(r.modules);
      expect(back.values).toEqual(r.values);
      expect(back.contingency).toBe(r.contingency);
      expect(back.name).toBe(r.name);
    });
  }

  it('keeps changed numbers, choices and van values', () => {
    const r: Recipe = {
      ...family,
      values: { ...family.values, 'solar-rigid.count': 2, 'galley-build.fridge': 'chest', [`${family.van}.heightBare`]: 80 },
      contingency: 20,
    };
    const back = roundTrip(r);
    expect(back.values['solar-rigid.count']).toBe(2);
    expect(back.values['galley-build.fridge']).toBe('chest');
    expect(back.values[`${family.van}.heightBare`]).toBe(80);
    expect(back.contingency).toBe(20);
  });

  it('keeps a name with non-ASCII characters', () => {
    expect(roundTrip({ ...family, name: 'Café ✓ 🚐' }).name).toBe('Café ✓ 🚐');
  });

  it('is url-safe', () => {
    const hash = shareHash({ ...family, name: '???>>>~~~ Café ✓' });
    expect(hash.startsWith('#share/')).toBe(true);
    expect(hash.slice('#share/'.length)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('starts fresh: its own id, nothing done, no swaps', () => {
    const back = roundTrip({ ...family, done: ['wall-panels'], swaps: { a: 'b' } });
    expect(back.id).toBe('shared');
    expect(back.done).toEqual([]);
    expect(back.swaps).toEqual({});
  });

  it('composes without problems', () => {
    const back = roundTrip(family);
    expect(compose(back).problems).toEqual([]);
  });
});

describe('share link rejection', () => {
  const rejects = (hash: string) => {
    const results: ReturnType<typeof decodeShare>[] = [];
    expect(() => results.push(decodeShare(hash))).not.toThrow();
    const d = results[0];
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.error.length).toBeGreaterThan(0);
  };

  it('accepts the hand made baseline', () => {
    expect(decodeShare(link(good)).ok).toBe(true);
  });

  it('rejects a wrong prefix or no payload', () => {
    rejects('');
    rejects('#share');
    rejects('#share/');
    rejects('#setup');
    rejects('share/abc');
    rejects(`#shared/${shareHash(family).slice(7)}`);
  });

  it('rejects characters outside url-safe base64', () => {
    rejects('#share/garbage!');
    rejects('#share/ab+cd/ef==');
    rejects('#share/abc def');
    rejects('#share/%7B%7D');
    rejects('#share/é');
  });

  it('rejects truncated or garbled base64', () => {
    const hash = shareHash(family);
    rejects(hash.slice(0, 20));
    rejects(hash.slice(0, hash.length - 7));
    rejects(`${hash.slice(0, 30)}!!${hash.slice(32)}`);
    rejects('#share/garbage');
    rejects('#share/a');
  });

  it('rejects base64 that is not JSON, or invalid UTF-8', () => {
    rejects(`#share/${Buffer.from('not json at all').toString('base64url')}`);
    rejects(`#share/${Buffer.from([0xff, 0xfe, 0xfd, 0xc3, 0x28]).toString('base64url')}`);
  });

  it('rejects JSON that is not a build object', () => {
    rejects(link([]));
    rejects(link([good]));
    rejects(link(null));
    rejects(link(42));
    rejects(link('text'));
    rejects(link(true));
  });

  it('rejects an unknown or missing version', () => {
    rejects(link({ ...good, v: 2 }));
    rejects(link({ ...good, v: undefined }));
  });

  it('rejects an unknown van', () => {
    rejects(link({ ...good, van: 'no-such-van' }));
    rejects(link({ ...good, van: 42 }));
    rejects(link({ ...good, van: undefined }));
  });

  it('rejects an unknown module, an unknown slot, or a module in the wrong slot', () => {
    rejects(link({ ...good, modules: { floor: 'no-such-module' } }));
    rejects(link({ ...good, modules: { nowhere: 'floor-foam-ply' } }));
    rejects(link({ ...good, modules: { walls: 'floor-foam-ply' } }));
    rejects(link({ ...good, modules: { floor: 7 } }));
    rejects(link({ ...good, modules: [] }));
    rejects(link({ ...good, modules: undefined }));
  });

  it('rejects values that are not numbers or text', () => {
    rejects(link({ ...good, values: { 'solar-rigid.count': { n: 3 } } }));
    rejects(link({ ...good, values: { 'solar-rigid.count': true } }));
    rejects(link({ ...good, values: { 'solar-rigid.count': null } }));
    rejects(link({ ...good, values: { 'solar-rigid.count': [3] } }));
    rejects(link({ ...good, values: [] }));
  });

  it('rejects a bad spare money percentage', () => {
    rejects(link({ ...good, contingency: -1 }));
    rejects(link({ ...good, contingency: '12' }));
    rejects(link({ ...good, contingency: null }));
    rejects(link({ ...good, contingency: undefined }));
  });

  it('rejects a missing or non-text name', () => {
    rejects(link({ ...good, name: 5 }));
    rejects(link({ ...good, name: undefined }));
  });

  it('rejects an oversized payload', () => {
    rejects(`#share/${'A'.repeat(MAX_PAYLOAD + 1)}`);
    rejects(link({ ...good, name: 'x'.repeat(MAX_PAYLOAD * 2) }));
  });
});
