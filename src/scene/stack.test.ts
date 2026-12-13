import { describe, expect, it } from 'vitest';
import { stackTags } from './stack';

const GAP = 3;
type Tag = { x: number; w: number; h: number; top: number };

const overlap = (t: Tag, o: Tag, gap: number) =>
  Math.abs(t.x - o.x) < (t.w + o.w) / 2 + gap && t.top < o.top + o.h + gap && o.top < t.top + t.h + gap;

/** a small repeatable random number source, so a failure can be run again */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('stackTags', () => {
  it('leaves a lone tag where it is', () => {
    const t = { x: 40, w: 60, h: 16, top: 25 };
    expect(stackTags([t], GAP)).toEqual([{ x: 40, w: 60, h: 16, top: 25 }]);
  });

  it('moves a tag that lands on another down below it', () => {
    const [a, b] = stackTags(
      [
        { x: 100, w: 50, h: 16, top: 10 },
        { x: 110, w: 50, h: 16, top: 12 },
      ],
      GAP,
    );
    expect(a.top).toBe(10);
    expect(b.top).toBe(10 + 16 + GAP);
  });

  it('leaves tags that are far apart across, or already clear above and below', () => {
    const tags = [
      { x: 0, w: 40, h: 16, top: 0 },
      { x: 200, w: 40, h: 16, top: 0 },
      { x: 0, w: 40, h: 16, top: 50 },
    ];
    expect(stackTags(tags, GAP).map((t) => t.top)).toEqual([0, 0, 50]);
  });

  it('sorts by top and pushes a pile of identical tags into a column', () => {
    const tags = Array.from({ length: 5 }, () => ({ x: 10, w: 30, h: 10, top: 20 }));
    const out = stackTags(tags, GAP);
    expect(out.map((t) => t.top)).toEqual([20, 33, 46, 59, 72]);
  });

  it('never leaves two tags overlapping, for random sets', () => {
    const rand = rng(7);
    for (let n = 0; n < 200; n++) {
      const tags: Tag[] = Array.from({ length: 1 + Math.floor(rand() * 14) }, () => ({
        x: Math.floor(rand() * 300),
        w: 20 + Math.floor(rand() * 80),
        h: 10 + Math.floor(rand() * 20),
        top: Math.floor(rand() * 200),
      }));
      const out = stackTags(tags, GAP);
      for (let i = 0; i < out.length; i++) for (let j = 0; j < i; j++) expect(overlap(out[i], out[j], GAP)).toBe(false);
    }
  });
});
