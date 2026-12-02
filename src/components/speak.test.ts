import { afterEach, describe, expect, it, vi } from 'vitest';
import { voiceKey } from '../engine/voice';

// speak.ts keeps the manifest once fetched, so each test loads a fresh copy
const load = async () => {
  vi.resetModules();
  return import('./speak');
};

/** A browser whose clips finish right away. It also has speechSynthesis, which must never be used. */
function fakeBrowser(manifest?: object) {
  const played: string[] = [];
  const synth = { getVoices: () => [], cancel: vi.fn(), speak: vi.fn() };
  vi.stubGlobal('fetch', vi.fn(async () => (manifest ? new Response(JSON.stringify(manifest)) : new Response('<!doctype html>', { status: 404 }))));
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal(
    'Audio',
    class {
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public src: string) {
        played.push(src);
      }
      play() {
        setTimeout(() => this.onended?.(), 0);
        return Promise.resolve();
      }
      pause() {}
    },
  );
  return { played, synth };
}

afterEach(() => vi.unstubAllGlobals());

describe('reading aloud', () => {
  it('plays only the recordings, and leaves a text without one silent instead of using the browser voice', async () => {
    const key = voiceKey('v', 'm', 'Recorded one.');
    const { played, synth } = fakeBrowser({ voice: 'v', model: 'm', files: { [key]: `${key}.mp3` } });
    const { say } = await load();
    const spoke = await new Promise((resolve) => say(['Recorded one.', 'Changed with your dimensions.'], resolve));
    expect(spoke).toBe(true);
    expect(played).toEqual([`/voice/${key}.mp3`]);
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it('says it could not speak when nothing has a recording, so Play falls back to its timer', async () => {
    const { synth } = fakeBrowser();
    const { say } = await load();
    expect(await new Promise((resolve) => say(['Anything'], resolve))).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it('a stop silences it and never reports an end', async () => {
    const key = voiceKey('v', 'm', 'One');
    fakeBrowser({ voice: 'v', model: 'm', files: { [key]: `${key}.mp3` } });
    const { say } = await load();
    const onEnd = vi.fn();
    const stop = say(['One', 'Two'], onEnd);
    stop();
    await new Promise((r) => setTimeout(r, 20));
    expect(onEnd).not.toHaveBeenCalled();
  });
});
