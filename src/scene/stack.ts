/**
 * Top to bottom: a tag that lands on one already placed moves down below it (`gap` pixels apart).
 * Sorts `tags` in place by `top`, changes `top` where a tag had to move, and returns the same array.
 * No three.js here: the printed tags use it too.
 */
export function stackTags<T extends { x: number; w: number; h: number; top: number }>(tags: T[], gap: number): T[] {
  tags.sort((a, b) => a.top - b.top);
  for (let i = 0; i < tags.length; i++) {
    const t = tags[i];
    for (let moved = true; moved; ) {
      moved = false;
      for (let j = 0; j < i; j++) {
        const o = tags[j];
        const across = Math.abs(t.x - o.x) < (t.w + o.w) / 2 + gap;
        if (across && t.top < o.top + o.h + gap && o.top < t.top + t.h + gap) {
          t.top = o.top + o.h + gap;
          moved = true;
        }
      }
    }
  }
  return tags;
}
