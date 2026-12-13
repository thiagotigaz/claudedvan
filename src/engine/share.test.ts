import { describe, expect, it } from 'vitest';
import { compose } from './compose';
import { CATALOG } from './catalog';
import { MAX_PAYLOAD, SHARE_PREFIX, decodeShare, droppedLine, shareHash } from './share';
import { RECIPES } from '../recipes';
import { MATERIALS } from '../finishes';
import { vanById } from '../vans';
import { FINISH_GROUPS, type Recipe } from './types';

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

  it('starts fresh: its own id, nothing done, no unknown swaps', () => {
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

describe('frozen v1 links', () => {
  // frozen v1 fixtures: never regenerate. Made from `main` before share links went to v2; links
  // like these live for years and must open the same build forever.
  const FROZEN_V1: Record<string, string> = {
    'family-four-transit':
      '#share/eyJ2IjoxLCJuYW1lIjoiRmFtaWx5IG9mIGZvdXIsIFRyYW5zaXQgMTQ4IiwidmFuIjoidHJhbnNpdC0xNDgtaHIiLCJtb2R1bGVzIjp7ImZsb29yIjoiZmxvb3ItZm9hbS1wbHkiLCJ3YWxscyI6IndhbGxzLXBseSIsInZlbnQiOiJtYXh4ZmFuIiwic2VhdHMiOiJiZW5jaC1mb2xkIiwiYmVkIjoiYnVuay1vdmVyLWJlZCIsInVuZGVyYmVkIjoic2xhYi1kcmF3ZXJzIiwid2F0ZXIiOiJ3aGVlbC13ZWxsLXRhbmtzIiwiZ2FsbGV5IjoiZ2FsbGV5LWJ1aWxkIiwiYmF0aHJvb20iOiJ0b2lsZXQtY2FiaW5ldCIsInN0b3JhZ2UiOiJvdmVyaGVhZC1jYWJpbmV0cyIsImNsaW1hdGUiOiJyb29mLWFjLTEydiIsImhlYXQiOiJkaWVzZWwtaGVhdGVyIiwibWVkaWEiOiJjZWlsaW5nLXR2IiwicG93ZXIiOiJsaWZlcG80LTEydiIsInNvbGFyIjoic29sYXItcmlnaWQiLCJlbGVjdHJpY2FsIjoiZWxlY3RyaWNhbC1zdGFyIiwiYXVkaW8iOiJzb3VuZC1kc3AiLCJwbHVtYmluZyI6InBleC1yb3VnaGluIn0sInZhbHVlcyI6eyJjZWlsaW5nLXR2LnNpemUiOiI0MCIsImNlaWxpbmctdHYuZHJvcCI6NSwic291bmQtZHNwLmhlaWdodCI6NjAsImdhbGxleS1idWlsZC5zdGFydCI6Im92ZXIiLCJnYWxsZXktYnVpbGQubGVuZ3RoIjo1NiwiZ2FsbGV5LWJ1aWxkLnN0b3ZlIjoicG9ydGFibGUiLCJnYWxsZXktYnVpbGQuZnJpZGdlIjoidXByaWdodCIsInRvaWxldC1jYWJpbmV0Lmxlbmd0aCI6MjEsInRvaWxldC1jYWJpbmV0LnRvaWxldCI6ImNhc3NldHRlIiwibGlmZXBvNC0xMnYuZGNkYyI6IjUwIiwibGlmZXBvNC0xMnYucGxhY2UiOiJjdXBib2FyZCIsImxpZmVwbzQtMTJ2LmludmVydGVyIjoiMTAwMCIsImxpZmVwbzQtMTJ2LmNvdW50IjoyLCJzb2xhci1yaWdpZC5jb3VudCI6M30sImNvbnRpbmdlbmN5IjoxMn0',
    'bare-bones-transit':
      '#share/eyJ2IjoxLCJuYW1lIjoiQmFyZSBib25lcyB3ZWVrZW5kZXIsIFRyYW5zaXQgMTQ4IiwidmFuIjoidHJhbnNpdC0xNDgtaHIiLCJtb2R1bGVzIjp7ImZsb29yIjoiZmxvb3ItcGx5LW9ubHkiLCJ3YWxscyI6IndhbGxzLXBseSIsInZlbnQiOiJtYXh4ZmFuIiwiYmVkIjoiYnVuay1vdmVyLWJlZCIsInVuZGVyYmVkIjoib3Blbi1nYXJhZ2UiLCJlbGVjdHJpY2FsIjoiZWxlY3RyaWNhbC1zdGFyIn0sInZhbHVlcyI6eyJ3YWxscy1wbHkuaW5zdWxhdGlvbiI6Indvb2wifSwiY29udGluZ2VuY3kiOjEyfQ',
    'couple-transit':
      '#share/eyJ2IjoxLCJuYW1lIjoiQ291cGxlLCBUcmFuc2l0IDE0OCIsInZhbiI6InRyYW5zaXQtMTQ4LWhyIiwibW9kdWxlcyI6eyJmbG9vciI6ImZsb29yLWZvYW0tcGx5Iiwid2FsbHMiOiJ3YWxscy1wbHkiLCJ2ZW50IjoibWF4eGZhbiIsImJlZCI6InBsYXRmb3JtLWJlZCIsInVuZGVyYmVkIjoib3Blbi1nYXJhZ2UiLCJnYWxsZXkiOiJnYWxsZXktbGF0ZXIiLCJlbGVjdHJpY2FsIjoiZWxlY3RyaWNhbC1zdGFyIiwicGx1bWJpbmciOiJwZXgtcm91Z2hpbiJ9LCJ2YWx1ZXMiOnt9LCJjb250aW5nZW5jeSI6MTJ9',
  };

  for (const [id, hash] of Object.entries(FROZEN_V1)) {
    it(`${id}: decodes to the same recipe as before`, () => {
      const r = RECIPES.find((x) => x.id === id)!;
      expect(r).toBeDefined();
      let { modules, values } = r;
      if (id === 'family-four-transit') {
        // HW-08 moved the family sample to the 120V hot water and a 2,000 W inverter. The frozen link
        // still has no `hotwater` and the 1,000 W inverter, and must keep opening that same build.
        const { hotwater: _hotwater, ...frozenModules } = modules;
        modules = frozenModules;
        values = { ...values, 'lifepo4-12v.inverter': '1000' };
        // #140 made the passenger-side aisle opening a cupboard. The frozen link has no `slab-drawers.aisle`,
        // so it keeps opening the two aisle drawers it always had.
        delete values['slab-drawers.aisle'];
        // The cargo-van pick (bench bolted through the floor) came later too: the frozen link has no
        // `bench-fold.anchors`, so it keeps opening the factory anchors, the module default.
        delete values['bench-fold.anchors'];
      }
      expect(decodeShare(hash)).toEqual({
        ok: true,
        recipe: { id: 'shared', name: r.name, blurb: '', van: r.van, modules, values, contingency: r.contingency, swaps: {}, done: [] },
      });
    });
  }
});

describe('share link version 2', () => {
  const payloadOf = (hash: string) => JSON.parse(Buffer.from(hash.slice(SHARE_PREFIX.length), 'base64url').toString('utf8')) as Record<string, unknown>;
  const decoded = (hash: string) => {
    const d = decodeShare(hash);
    if (!d.ok) throw new Error(d.error);
    return d;
  };

  // a small seeded generator, so a failure repeats
  let seed = 188;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];

  /** A valid finish for every group, the exterior included. */
  const finishesFor = (vanId: string): Record<string, string> =>
    Object.fromEntries(
      FINISH_GROUPS.map((g) => {
        if (g.id === 'exterior') return [g.id, `factory/${vanById(vanId).paints?.[0]?.code ?? 'YZ'}`];
        const m = pick((['paint', 'stain', 'clear', 'natural'] as const).filter((id) => MATERIALS[id].fits.includes(g.id)));
        return [g.id, m === 'paint' ? pick(['paint/#2f4f4f', 'paint/#f2efe6']) : m === 'stain' ? 'stain/walnut' : m];
      }),
    );

  /** Up to `n` valid swaps: two different catalog items in the same non-empty group. */
  const swapsFor = (n: number): Record<string, string> => {
    const groups = new Map<string, string[]>();
    for (const c of CATALOG) if (c.group !== '') groups.set(c.group, [...(groups.get(c.group) ?? []), c.id]);
    const out: Record<string, string> = {};
    for (const ids of groups.values()) {
      if (ids.length < 2) continue;
      const from = pick(ids);
      out[from] = pick(ids.filter((x) => x !== from));
      if (Object.keys(out).length >= n) break;
    }
    return out;
  };

  for (const r of RECIPES) {
    it(`${r.name}: random finishes and swaps come back the same`, () => {
      const finishes = finishesFor(r.van);
      const swaps = swapsFor(10);
      expect(Object.keys(swaps).length).toBe(10);
      const d = decoded(shareHash({ ...r, finishes, swaps }));
      expect(d.recipe.finishes).toEqual(finishes);
      expect(d.recipe.swaps).toEqual(swaps);
      expect(d.recipe.modules).toEqual(r.modules);
      expect(d.recipe.values).toEqual(r.values);
      expect(d.recipe.name).toBe(r.name);
      expect(d.droppedSwaps).toBeUndefined();
      expect(d.droppedFinishes).toBeUndefined();
    });

    it(`${r.name}: with 7 group finishes and 10 swaps the link stays under 4,000 characters`, () => {
      const finishes = finishesFor(r.van);
      expect(Object.keys(finishes)).toHaveLength(7);
      const hash = shareHash({ ...r, finishes, swaps: swapsFor(10) });
      expect(hash.length).toBeLessThan(4000);
    });
  }

  it('writes v 2, and leaves swaps and finishes out when they are empty', () => {
    for (const r of [{ ...family, finishes: undefined }, { ...family, swaps: {}, finishes: {} }, { ...family, swaps: undefined, finishes: undefined }]) {
      const p = payloadOf(shareHash(r));
      expect(p.v).toBe(2);
      expect('swaps' in p).toBe(false);
      expect('finishes' in p).toBe(false);
    }
    // the family sample carries its sample colour
    expect(payloadOf(shareHash(family)).finishes).toEqual({ exterior: 'factory/YZ' });
    const swaps = swapsFor(1);
    const withBoth = payloadOf(shareHash({ ...family, swaps, finishes: { walls: 'natural' } }));
    expect(withBoth.swaps).toEqual(swaps);
    expect(withBoth.finishes).toEqual({ walls: 'natural' });
    const onlySwaps = payloadOf(shareHash({ ...family, swaps, finishes: {} }));
    expect('finishes' in onlySwaps).toBe(false);
  });

  it('never writes done, and starts fresh with its own id and nothing done', () => {
    const hash = shareHash({ ...family, done: ['wall-panels'], swaps: swapsFor(2), finishes: { walls: 'natural' } });
    expect('done' in payloadOf(hash)).toBe(false);
    const back = decoded(hash).recipe;
    expect(back.id).toBe('shared');
    expect(back.done).toEqual([]);
  });

  it('ignores a done typed into a payload', () => {
    const d = decoded(link({ ...good, v: 2, done: ['wall-panels', 'floor'] }));
    expect(d.recipe.done).toEqual([]);
    expect(decodeShare(link({ ...good, v: 2, done: 'not a list' })).ok).toBe(true);
  });

  it('drops a swap it does not know and counts it', () => {
    const [[from, to]] = Object.entries(swapsFor(1));
    // one good swap, one with parts that are not in the catalog, one with a stand-in that is not
    const d = decoded(link({ ...good, v: 2, swaps: { [from]: to, 'no-such-part': 'also-no-such-part', 'another-missing-part': from } }));
    expect(d.recipe.swaps).toEqual({ [from]: to });
    expect(d.droppedSwaps).toBe(2);
    expect(d.droppedFinishes).toBeUndefined();
  });

  it('drops a colour it does not know and counts it', () => {
    const d = decoded(link({ ...good, v: 2, finishes: { walls: 'paint/#2f4f4f', ceiling: 'paint/zzz', 'cabinet-boxes': 'stain/zzz' } }));
    expect(d.recipe.finishes).toEqual({ walls: 'paint/#2f4f4f' });
    expect(d.droppedFinishes).toBe(2);
    expect(d.droppedSwaps).toBeUndefined();
  });

  it('still refuses an unknown module in a v2 link', () => {
    const d = decodeShare(link({ ...good, v: 2, modules: { floor: 'no-such-module' }, swaps: {}, finishes: {} }));
    expect(d.ok).toBe(false);
  });

  it('refuses swaps or finishes that are not lists', () => {
    expect(decodeShare(link({ ...good, v: 2, swaps: [] })).ok).toBe(false);
    expect(decodeShare(link({ ...good, v: 2, finishes: 'natural' })).ok).toBe(false);
  });

  it('says a newer version made a link with v above 2', () => {
    const d = decodeShare(link({ ...good, v: 3 }));
    expect(d).toEqual({ ok: false, error: 'This link was made by a newer version of the workbench. Reload the page.' });
    expect(decodeShare(link({ ...good, v: 99 })).ok).toBe(false);
  });

  it('ignores swaps and finishes in a v1 link, as v1 always did', () => {
    const d = decoded(link({ ...good, swaps: { a: 'b' }, finishes: { walls: 'natural' } }));
    expect(d.recipe.swaps).toEqual({});
    expect(d.recipe.finishes).toBeUndefined();
    expect(d.droppedSwaps).toBeUndefined();
  });
});

describe('droppedLine', () => {
  it('is null when nothing was dropped', () => {
    expect(droppedLine({})).toBeNull();
    expect(droppedLine({ droppedSwaps: 0, droppedFinishes: 0 })).toBeNull();
  });

  it('reads right for one and for several', () => {
    expect(droppedLine({ droppedFinishes: 2, droppedSwaps: 1 })).toBe("2 colours and 1 part in this build aren't known here, so they use the defaults.");
    expect(droppedLine({ droppedFinishes: 1 })).toBe("1 colour in this build isn't known here, so it uses the default.");
    expect(droppedLine({ droppedSwaps: 1 })).toBe("1 part in this build isn't known here, so it uses the default.");
    expect(droppedLine({ droppedSwaps: 3 })).toBe("3 parts in this build aren't known here, so they use the defaults.");
    expect(droppedLine({ droppedFinishes: 1, droppedSwaps: 1 })).toBe("1 colour and 1 part in this build aren't known here, so they use the defaults.");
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
    rejects(link({ ...good, v: 3 }));
    rejects(link({ ...good, v: 0 }));
    rejects(link({ ...good, v: 'x' }));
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

describe('the weekend calendar never goes into a link', () => {
  const calendar = { start: '2027-01-02', hours: 7.5, onlineDays: 21, target: '2027-10-02', weekends: { '2027-01-09': 0, '2027-01-16': 4 } };
  const payloadOf = (hash: string) => JSON.parse(Buffer.from(hash.slice(SHARE_PREFIX.length), 'base64url').toString('utf8')) as Record<string, unknown>;

  it('shareHash writes no calendar, and the decoded build has none', () => {
    const hash = shareHash({ ...family, calendar });
    expect(payloadOf(hash)).not.toHaveProperty('calendar');
    expect(hash).toBe(shareHash(family));
    const d = decodeShare(hash);
    if (!d.ok) throw new Error(d.error);
    expect(d.recipe).not.toHaveProperty('calendar');
  });

  it('a hand-made v1 payload with a calendar decodes without it', () => {
    const d = decodeShare(link({ ...good, calendar }));
    if (!d.ok) throw new Error(d.error);
    expect(d.recipe).not.toHaveProperty('calendar');
  });

  it('a hand-made v2 payload with a calendar decodes without it', () => {
    const d = decodeShare(link({ ...good, v: 2, swaps: {}, finishes: {}, calendar }));
    if (!d.ok) throw new Error(d.error);
    expect(d.recipe).not.toHaveProperty('calendar');
  });
});
