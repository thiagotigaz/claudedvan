/**
 * Reads instructions aloud on the Build page, only ever in the ElevenLabs voice that `npm run voice`
 * recorded into public/voice/. A text without a recording (one that changed with your own
 * dimensions, or a site deployed without the files) stays silent, so two voices never mix.
 */
import { voiceKey, type VoiceManifest } from '../engine/voice';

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

let stopCurrent: (() => void) | null = null;

/** Silence whatever is being read. */
export function stopSpeaking() {
  stopCurrent?.();
  stopCurrent = null;
}

/**
 * Read the texts one after another, stopping anything already playing. `onEnd` gets whether any
 * of them could be heard (false when the browser blocks sound or none has a recording), and is not
 * called after a stop. Returns the stop function.
 */
export function say(texts: string[], onEnd?: (spoke: boolean) => void): () => void {
  stopSpeaking();
  let live = true;
  // stops the clip that is sounding right now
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

  (async () => {
    const m = await loadManifest();
    let spoke = false;
    for (const text of texts) {
      if (!live) return;
      const url = fileFor(m, text);
      const ok = !!url && (await playFile(url));
      halt = () => {};
      spoke ||= ok;
    }
    if (live) {
      stopCurrent = null;
      onEnd?.(spoke);
    }
  })();
  return stop;
}
