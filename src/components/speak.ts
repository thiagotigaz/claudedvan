/**
 * Reads instructions aloud on the Build page. A text plays from public/voice/ when
 * `npm run voice` made a file for it; anything else (texts that changed with your own dimensions,
 * or a site deployed without the files) goes to the browser's own voice.
 */
import { spokenText, voiceKey, type VoiceManifest } from '../engine/voice';

const DIR = `${import.meta.env.BASE_URL}voice/`;

let manifest: Promise<VoiceManifest | null> | undefined;
/** Fetched once. A missing file, or a server that answers with the app's HTML, means no recordings. */
const loadManifest = () =>
  (manifest ??= fetch(`${DIR}manifest.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => (m && typeof m.voice === 'string' && typeof m.model === 'string' && m.files && typeof m.files === 'object' ? (m as VoiceManifest) : null))
    .catch(() => null));

/** The recording of a text, if there is one. */
export const fileFor = (m: VoiceManifest | null, text: string) => {
  const f = m?.files[voiceKey(m.voice, m.model, text)];
  return f ? DIR + f : undefined;
};

const FEMALE = /female|woman|samantha|victoria|karen|moira|tessa|serena|fiona|allison|ava\b|susan|zira|hazel|jenny|aria\b|libby|sonia|natasha|google us english|google uk english female/i;

/** A female English voice from the browser's list: US first, then any English. Undefined if there is none. */
export function femaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const her = voices.filter((v) => /^en([-_]|$)/i.test(v.lang) && FEMALE.test(v.name));
  return her.find((v) => /^en[-_]us$/i.test(v.lang) && v.localService) ?? her.find((v) => /^en[-_]us$/i.test(v.lang)) ?? her[0];
}

/** The browser lists its voices a moment after the page loads; wait a little for them. */
async function browserVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const now = synth.getVoices();
  if (now.length) return now;
  await new Promise<void>((resolve) => {
    const done = () => {
      synth.removeEventListener?.('voiceschanged', done);
      resolve();
    };
    synth.addEventListener?.('voiceschanged', done);
    setTimeout(done, 600);
  });
  return synth.getVoices();
}

let stopCurrent: (() => void) | null = null;

/** Silence whatever is being read. */
export function stopSpeaking() {
  stopCurrent?.();
  stopCurrent = null;
}

/**
 * Read the texts one after another, stopping anything already playing. `onEnd` gets whether any
 * of them could be heard (false when the browser blocks sound or has no voice), and is not called
 * after a stop. Returns the stop function.
 */
export function say(texts: string[], onEnd?: (spoke: boolean) => void): () => void {
  stopSpeaking();
  let live = true;
  // stops the clip or utterance that is sounding right now
  let halt = () => {};
  const stop = () => {
    live = false;
    halt();
  };
  stopCurrent = stop;

  const playFile = (url: string) =>
    new Promise<boolean>((resolve) => {
      const a = new Audio(url);
      halt = () => {
        a.pause();
        resolve(false);
      };
      a.onended = () => resolve(true);
      a.onerror = () => resolve(false);
      a.play().catch(() => resolve(false));
    });

  const browserSay = async (text: string) => {
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
    const voice = femaleVoice(await browserVoices(synth));
    if (!live) return false;
    return new Promise<boolean>((resolve) => {
      const u = new SpeechSynthesisUtterance(spokenText(text));
      u.lang = voice?.lang ?? 'en-US';
      if (voice) u.voice = voice;
      // some browsers never fire `end`; go on after a generous guess at the length
      const guard = setTimeout(() => resolve(true), 4000 + text.length * 120);
      const finish = (ok: boolean) => {
        clearTimeout(guard);
        resolve(ok);
      };
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      halt = () => {
        synth.cancel();
        finish(false);
      };
      synth.cancel();
      synth.speak(u);
    });
  };

  (async () => {
    const m = await loadManifest();
    let spoke = false;
    for (const text of texts) {
      if (!live) return;
      const url = fileFor(m, text);
      const ok = (url && (await playFile(url))) || (live && (await browserSay(text)));
      halt = () => {};
      spoke ||= !!ok;
    }
    if (live) {
      stopCurrent = null;
      onEnd?.(spoke);
    }
  })();
  return stop;
}
