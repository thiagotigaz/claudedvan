import { describe, expect, it } from 'vitest';
import { CATALOG, alternatives } from '../engine/catalog';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import {
  ALL_FORMAT,
  MAX_FILE_BUILDS,
  MAX_FILE_BYTES,
  ONE_FORMAT,
  SLUG_MAX,
  addFileBuilds,
  allBuildsFile,
  allBuildsFileName,
  fileText,
  fileTooBig,
  oneBuildFile,
  oneBuildFileName,
  openedMessage,
  readBuildFile,
  slug,
} from './file';
import { MAX_BUILDS, addBuild, type BuildsStore, type StoreDeps } from './store';

const family = RECIPES[0];
const swappable = CATALOG.find((c) => alternatives(c.id).length > 1)!;
const standIn = alternatives(swappable.id).find((c) => c.id !== swappable.id)!;

/** A build with everything a share link leaves out: finished steps and a swapped part. */
const full: Recipe = { ...structuredClone(family), name: 'Our van', done: ['strip', 'floor-insulate'], swaps: { [swappable.id]: standIn.id } };

const day = new Date(2026, 11, 3, 15, 30);

/** Ids and clock for the store, fixed for the tests. */
function deps(): StoreDeps {
  let n = 0;
  return { newId: () => `id-${++n}`, clock: () => day };
}

function oneStore(): BuildsStore {
  return { v: 1, active: 'mine', builds: [{ id: 'mine', recipe: structuredClone(family), createdAt: day.toISOString(), updatedAt: day.toISOString() }] };
}

const refusedFile = (text: string, pattern: RegExp) => {
  const r = readBuildFile(text);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error).toMatch(pattern);
};

describe('build files', () => {
  it('a round trip of one build keeps everything, finished steps and swaps included', () => {
    const file = oneBuildFile(full, day);
    expect(file).toMatchObject({ format: ONE_FORMAT, v: 1, exported: day.toISOString() });
    const r = readBuildFile(fileText(file));
    if (!r.ok) throw new Error(r.error);
    expect(r.kind).toBe('one');
    expect(r.recipes).toEqual([full]);
    expect(r.droppedSwaps).toBe(0);
  });

  it('a file of all builds opens as that many builds, in order', () => {
    const recipes = [full, ...RECIPES.slice(1)];
    const file = allBuildsFile(recipes, day);
    expect(file.format).toBe(ALL_FORMAT);
    const r = readBuildFile(fileText(file));
    if (!r.ok) throw new Error(r.error);
    expect(r.kind).toBe('all');
    expect(r.recipes).toHaveLength(recipes.length);
    expect(r.recipes.map((x) => x.name)).toEqual(recipes.map((x) => x.name));
    expect(r.recipes[0]).toEqual(full);
  });

  it('a bare recipe from "Copy as JSON" works', () => {
    const r = readBuildFile(JSON.stringify(full, null, 2));
    if (!r.ok) throw new Error(r.error);
    expect(r.kind).toBe('recipe');
    expect(r.recipes).toEqual([full]);
  });

  it('a file that starts with a byte order mark', () => {
    expect(readBuildFile(`﻿${fileText(oneBuildFile(full))}`).ok).toBe(true);
  });

  it('a renamed or removed part in swaps is dropped and counted, not refused (#108)', () => {
    const old = { ...full, swaps: { ...full.swaps, 'no-longer-sold': standIn.id } };
    const r = readBuildFile(fileText(oneBuildFile(old)));
    if (!r.ok) throw new Error(r.error);
    expect(r.droppedSwaps).toBe(1);
    expect(r.recipes[0].swaps).toEqual(full.swaps);
    expect(openedMessage(r.recipes, r.droppedSwaps)).toBe('Added “Our van” from the file. 1 swapped part is no longer in the catalog and was dropped.');
  });
});

describe('build files with finishes', () => {
  const finishes = { walls: 'paint/sage', 'cabinet-fronts': 'stain/walnut', exterior: 'factory/YZ' };
  const withFinishes: Recipe = { ...full, finishes };

  it('round-trips through a one-build file and an all-builds file', () => {
    const one = readBuildFile(fileText(oneBuildFile(withFinishes, day)));
    if (!one.ok) throw new Error(one.error);
    expect(one.recipes).toEqual([withFinishes]);
    expect(one.droppedFinishes).toBe(0);
    const all = readBuildFile(fileText(allBuildsFile([withFinishes, family], day)));
    if (!all.ok) throw new Error(all.error);
    expect(all.recipes[0]).toEqual(withFinishes);
    expect(all.recipes[0].finishes).toEqual(finishes);
  });

  it('round-trips a bare recipe with finishes', () => {
    const r = readBuildFile(JSON.stringify(withFinishes, null, 2));
    if (!r.ok) throw new Error(r.error);
    expect(r.recipes).toEqual([withFinishes]);
  });

  it('opens a file from before finishes existed', () => {
    const r = readBuildFile(fileText(oneBuildFile({ ...full, finishes: undefined }, day)));
    if (!r.ok) throw new Error(r.error);
    expect(r.recipes[0].finishes).toBeUndefined();
    expect(r.droppedFinishes).toBe(0);
  });

  it('drops a finish it does not know and counts it', () => {
    const bad = { ...full, finishes: { ...finishes, ceiling: 'glitter/red' } };
    const r = readBuildFile(fileText(oneBuildFile(bad, day)));
    if (!r.ok) throw new Error(r.error);
    expect(r.droppedFinishes).toBe(1);
    expect(r.recipes[0].finishes).toEqual(finishes);
  });

  it('says how many colours were dropped, next to dropped swaps', () => {
    expect(openedMessage([full], 0, 1)).toBe("Added “Our van” from the file. 1 colour in this file isn't known here, so it uses the default.");
    expect(openedMessage([full, family], 0, 2)).toBe("Added 2 builds from the file. 2 colours in this file aren't known here, so they use the defaults.");
    expect(openedMessage([full], 1, 2)).toBe(
      "Added “Our van” from the file. 1 swapped part is no longer in the catalog and was dropped. 2 colours in this file aren't known here, so they use the defaults.",
    );
  });
});

describe('a bad file adds nothing and says why', () => {
  it('a file over 1 MB', () => {
    const padded = { ...oneBuildFile(full), padding: 'x'.repeat(MAX_FILE_BYTES) };
    refusedFile(JSON.stringify(padded), /at most 1 MB/);
    expect(fileTooBig(MAX_FILE_BYTES)).toBeNull();
    expect(fileTooBig(MAX_FILE_BYTES + 1)).toMatch(/at most 1 MB/);
  });

  it('a file with 51 builds', () => {
    const many = Array.from({ length: MAX_FILE_BUILDS + 1 }, (_, i) => ({ ...family, name: `Build ${i}` }));
    refusedFile(fileText(allBuildsFile(many)), /holds 51 builds\. A file can hold at most 50/);
    // 50 is fine
    expect(readBuildFile(fileText(allBuildsFile(many.slice(1)))).ok).toBe(true);
  });

  it('a file with one bad build, saying which one', () => {
    const builds = [family, { ...family, van: 'no-such-van' }, family];
    refusedFile(fileText(allBuildsFile(builds as Recipe[])), /^Build 2 of 3 in the file names a van this workbench does not know\.$/);
    refusedFile(fileText(oneBuildFile({ ...family, modules: { floor: 'no-such-module' } } as unknown as Recipe)), /^The file names a module this workbench does not know: "no-such-module"\.$/);
  });

  it('a file of the wrong format', () => {
    refusedFile(JSON.stringify({ ...oneBuildFile(full), format: 'someone-elses-build' }), /^This isn't a claudedvan build file\.$/);
    refusedFile('{"hello": "world"}', /^This isn't a claudedvan build file\.$/);
    refusedFile('not json at all', /^This isn't a claudedvan build file\.$/);
    refusedFile('[1, 2, 3]', /^This isn't a claudedvan build file\.$/);
    refusedFile(JSON.stringify({ ...oneBuildFile(full), v: 2 }), /different version/);
    refusedFile(JSON.stringify({ format: ALL_FORMAT, v: 1, builds: {} }), /no list of builds/);
    refusedFile(JSON.stringify({ format: ALL_FORMAT, v: 1, builds: [] }), /no builds/);
    refusedFile(JSON.stringify({ format: ONE_FORMAT, v: 1 }), /^The file does not hold a build\.$/);
  });

  it('nothing is added from a refused file, and a file the browser has no room for adds nothing', () => {
    const store = oneStore();
    const almostFull = Array.from({ length: MAX_BUILDS - 2 }).reduce<BuildsStore>((s) => {
      const r = addBuild(s, family, undefined, deps());
      if (!r.ok) throw new Error(r.error.message);
      return r.store;
    }, store);
    expect(almostFull.builds).toHaveLength(MAX_BUILDS - 1);
    const r = addFileBuilds(almostFull, [family, family]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toBe(`The file has 2 builds and this browser has room for 1 more. Delete builds first; a browser keeps up to ${MAX_BUILDS}.`);
    expect(almostFull.builds).toHaveLength(MAX_BUILDS - 1);
  });
});

describe('adding the builds of a file', () => {
  it('adds each one from a file, keeps the file order on top, and opens the first', () => {
    const a = { ...family, name: 'A' };
    const b = { ...full, name: 'B' };
    const r = addFileBuilds(oneStore(), [a, b], deps());
    if (!r.ok) throw new Error(r.error.message);
    expect(r.store.builds.map((x) => x.recipe.name)).toEqual(['A', 'B', family.name]);
    expect(r.store.active).toBe(r.store.builds[0].id);
    expect(r.store.builds[0].from).toEqual({ kind: 'file' });
    expect(r.store.builds[1].recipe.done).toEqual(full.done);
    expect(r.store.builds[1].recipe.swaps).toEqual(full.swaps);
  });

  it('says what it added in one line', () => {
    expect(openedMessage([full], 0)).toBe('Added “Our van” from the file.');
    expect(openedMessage([full, family, family], 0)).toBe('Added 3 builds from the file.');
    expect(openedMessage([full, family], 2)).toBe('Added 2 builds from the file. 2 swapped parts are no longer in the catalog and were dropped.');
    expect(openedMessage([{ ...full, name: 'x'.repeat(60) }], 0)).toBe(`Added “${'x'.repeat(SLUG_MAX - 1)}…” from the file.`);
  });
});

describe('file names', () => {
  it('slugs the build name: special characters removed, accents dropped', () => {
    expect(slug('Our Transit — 4 beds & a galley!')).toBe('our-transit-4-beds-a-galley');
    expect(slug('Café van  (v2)')).toBe('cafe-van-v2');
    expect(slug('../../etc/passwd')).toBe('etc-passwd');
    expect(slug('🚐🚐')).toBe('build');
    expect(slug('')).toBe('build');
  });

  it('cuts names to 40 characters, without a dash at the end', () => {
    const long = 'A very long build name that goes on and on past forty characters';
    expect(slug(long).length).toBeLessThanOrEqual(SLUG_MAX);
    expect(slug(long)).toBe('a-very-long-build-name-that-goes-on-and');
    expect(slug(`${'x'.repeat(39)} yz`)).toBe('x'.repeat(39));
    expect(slug('x'.repeat(100))).toBe('x'.repeat(40));
  });

  it('one build is <slug>.claudedvan.json; all builds carry the date', () => {
    expect(oneBuildFileName('Family of four')).toBe('family-of-four.claudedvan.json');
    expect(allBuildsFileName(day)).toBe('claudedvan-builds-2026-12-03.json');
    expect(allBuildsFileName(new Date(2027, 0, 9))).toBe('claudedvan-builds-2027-01-09.json');
  });
});
