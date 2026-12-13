import { describe, expect, it } from 'vitest';
import { PAGE_IDS, isExploreHash, pageFromHash } from './nav';

describe('#explore', () => {
  it('opens Setup', () => {
    expect(pageFromHash('#explore')).toBe('setup');
    expect(pageFromHash('#explore/some-build')).toBe('setup');
    expect(pageFromHash('#explore', true)).toBe('setup');
  });
  it('is recognised by its first segment only', () => {
    expect(isExploreHash('#explore')).toBe(true);
    expect(isExploreHash('#explore/x')).toBe(true);
    expect(isExploreHash('#setup')).toBe(false);
    expect(isExploreHash('#exploration')).toBe(false);
    expect(isExploreHash('')).toBe(false);
  });
  it('is not a page', () => {
    expect(PAGE_IDS).not.toContain('explore');
  });
});

describe('pageFromHash', () => {
  it('reads the old 3d page as build, and a share link as setup', () => {
    expect(pageFromHash('#3d')).toBe('build');
    expect(pageFromHash('#share/abc')).toBe('setup');
  });
  it('opens a known page', () => {
    for (const id of PAGE_IDS) expect(pageFromHash(`#${id}`)).toBe(id);
    expect(pageFromHash('#build/strip/aisle')).toBe('build');
  });
  it('starts on build, or on setup for a first visit with no hash', () => {
    expect(pageFromHash('')).toBe('build');
    expect(pageFromHash('', true)).toBe('setup');
    expect(pageFromHash('#nope')).toBe('build');
    expect(pageFromHash('#nope', true)).toBe('build');
  });
});
