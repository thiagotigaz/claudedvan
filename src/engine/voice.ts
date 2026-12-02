/**
 * The voice-over: which texts get read aloud, and the file name each one is saved under.
 *
 * `scripts/voice.mjs` loads this file through Vite to generate the mp3s, and the Build page uses
 * the same `voiceKey` to find them, so the two can never disagree about a name.
 */
import { compose } from './compose';
import { howOf, type Recipe } from './types';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';

/** The text as shown, tidied: runs of spaces and line breaks count as one space. */
export const speechText = (text: string) => text.replace(/\s+/g, ' ').trim();

const FRACTION: Record<string, [alone: string, after: string]> = {
  '1/2': ['half', 'a half'],
  '1/4': ['quarter', 'a quarter'],
  '3/4': ['three quarter', 'three quarters'],
  '1/8': ['eighth', 'an eighth'],
  '3/8': ['three eighths', 'three eighths'],
  '5/8': ['five eighths', 'five eighths'],
  '7/8': ['seven eighths', 'seven eighths'],
};

const article = (a: string | undefined, words: string) => (a ? (/^(eighth|8|1[18](?!\d))/.test(words) ? 'an ' : 'a ') : '');

/**
 * The words a voice should say: 1 1/2" becomes "1 and a half inches", 2x4 "2 by 4", 3 ft "3 feet".
 * Voices read inch marks and fractions badly otherwise.
 */
export function spokenText(text: string): string {
  return speechText(text)
    .replace(/(\d)x(\d)/g, '$1 by $2')
    .replace(/(\d"?) x (?=-?\d)/g, '$1 by ')
    .replace(/\b(an? )?(?:(\d+) (?=\d+\/))?(\d+(?:\/\d+)?)"/g, (_, a: string | undefined, whole: string | undefined, n: string) => {
      const w = FRACTION[n];
      const frac = n.includes('/');
      const words = !frac ? n : whole ? `${whole} and ${w?.[1] ?? n}` : (w?.[0] ?? n);
      // "a 14 inch square", "half inch plywood", but "26 and a half inches each side"
      const one = !!a || (frac && !whole) || n === '1';
      return `${article(a, words)}${words} ${one ? 'inch' : 'inches'}`;
    })
    .replace(/\b(an? )?(\d+) ft\b/g, (_, a: string | undefined, n: string) => `${article(a, n)}${n} ${a || n === '1' ? 'foot' : 'feet'}`)
    .replace(/\b(\d+) lb\b/g, '$1 pounds');
}

const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK = 0xffffffffffffffffn;

/** 64-bit FNV-1a over the UTF-8 bytes, as 16 hex digits. Small, synchronous, same in Node and every browser. */
export function fnv1a64(s: string): string {
  let h = FNV_OFFSET;
  for (const byte of new TextEncoder().encode(s)) h = ((h ^ BigInt(byte)) * FNV_PRIME) & MASK;
  return h.toString(16).padStart(16, '0');
}

/**
 * File name, without `.mp3`, of one text read by one voice and model. It hashes the spoken words, so
 * a new voice, model or wording means a new file, and nothing else does.
 */
export const voiceKey = (voice: string, model: string, text: string) => fnv1a64(`${voice}\n${model}\n${spokenText(text)}`);

/** What `public/voice/manifest.json` holds: the voice and model the files were made with, and key to file. */
export interface VoiceManifest {
  voice: string;
  model: string;
  files: Record<string, string>;
}

/** Every sample build on every van, the way the van picker swaps it (`{ ...recipe, van }`). */
export const everyBuild = (): Recipe[] => RECIPES.flatMap((r) => VANS.map((v) => ({ ...r, van: v.id })));

/** Every step title and instruction the given builds show, each once, in build order. */
export function voiceTexts(recipes: Recipe[] = everyBuild()): string[] {
  const out = new Set<string>();
  for (const r of recipes) {
    for (const s of compose(r).steps) {
      out.add(speechText(s.title));
      for (const h of s.how) out.add(speechText(howOf(h).text));
    }
  }
  out.delete('');
  return [...out];
}
