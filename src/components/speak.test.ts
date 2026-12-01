import { afterEach, describe, expect, it, vi } from 'vitest';
import { voiceKey } from '../engine/voice';

// speak.ts keeps the manifest once fetched, so each test loads a fresh copy
const load = async () => {
  vi.resetModules();
  return import('./speak');
};
const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService, default: false, voiceURI: name }) as SpeechSynthesisVoice;
const VOICES = [voice('Daniel', 'en-GB'), voice('Alex', 'en-US'), voice('Amélie', 'fr-CA'), voice('Karen', 'en-AU'), voice('Samantha', 'en-US')];

/** A browser with speechSynthesis that finishes each utterance right away, and no recordings. */
function fakeBrowser(manifest?: object) {
  const spoken: SpeechSynthesisUtterance[] = [];
  const played: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async () => (manifest ? new Response(JSON.stringify(manifest)) : new Response('<!doctype html>', { status: 404 }))));
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => VOICES,
    cancel: vi.fn(),
    speak: (u: SpeechSynthesisUtterance) => {
      spoken.push(u);
      setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 0);
    },
  });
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
  return { spoken, played };
}

afterEach(() => vi.unstubAllGlobals());

describe('reading aloud', () => {
  it('picks a female English voice, US first', async () => {
    const { femaleVoice } = await load();
    expect(femaleVoice(VOICES)?.name).toBe('Samantha');
    expect(femaleVoice(VOICES.filter((v) => v.name !== 'Samantha'))?.name).toBe('Karen');
    expect(femaleVoice([voice('Alex', 'en-US')])).toBeUndefined();
  });

  it('without recordings, the browser voice reads the spoken words', async () => {
    const { spoken, played } = fakeBrowser();
    const { say } = await load();
    const spoke = await new Promise((resolve) => say(['Step title', 'Cut 1/2" plywood.'], resolve));
    expect(spoke).toBe(true);
    expect(played).toEqual([]);
    expect(spoken.map((u) => u.text)).toEqual(['Step title', 'Cut half inch plywood.']);
    expect(spoken[0].voice?.name).toBe('Samantha');
  });

  it('plays the recording when the manifest has it, the browser voice for the rest', async () => {
    const key = voiceKey('v', 'm', 'Recorded one.');
    const { spoken, played } = fakeBrowser({ voice: 'v', model: 'm', files: { [key]: `${key}.mp3` } });
    const { say } = await load();
    await new Promise((resolve) => say(['Recorded one.', 'Changed with your dimensions.'], resolve));
    expect(played).toEqual([`/voice/${key}.mp3`]);
    expect(spoken.map((u) => u.text)).toEqual(['Changed with your dimensions.']);
  });

  it('says it could not speak when there is no voice at all, so Play falls back to its timer', async () => {
    fakeBrowser();
    vi.stubGlobal('speechSynthesis', undefined);
    const { say } = await load();
    expect(await new Promise((resolve) => say(['Anything'], resolve))).toBe(false);
  });

  it('a stop silences it and never reports an end', async () => {
    fakeBrowser();
    const { say } = await load();
    const onEnd = vi.fn();
    const stop = say(['One', 'Two'], onEnd);
    stop();
    await new Promise((r) => setTimeout(r, 20));
    expect(onEnd).not.toHaveBeenCalled();
  });
});
