import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { fnv1a64, spokenText, voiceKey, voiceTexts } from './voice';
import { fileFor } from '../components/speak';

describe('voice file names', () => {
  it('match published FNV-1a 64 values, unicode included', () => {
    // the last one was computed independently in Python
    expect(fnv1a64('')).toBe('cbf29ce484222325');
    expect(fnv1a64('a')).toBe('af63dc4c8601ec8c');
    expect(fnv1a64('foobar')).toBe('85944171f73967e8');
    expect(fnv1a64('Ünïcode ½ inch — ok')).toBe('46b5ed93c7d204e0');
  });

  it('change with the voice, the model or the words, not with spacing', () => {
    const k = voiceKey('v1', 'm1', 'Glue 1/2" foam board.');
    expect(k).toMatch(/^[0-9a-f]{16}$/);
    expect(voiceKey('v1', 'm1', '  Glue 1/2"\n foam   board. ')).toBe(k);
    expect(voiceKey('v2', 'm1', 'Glue 1/2" foam board.')).not.toBe(k);
    expect(voiceKey('v1', 'm2', 'Glue 1/2" foam board.')).not.toBe(k);
    expect(voiceKey('v1', 'm1', 'Glue 3/4" foam board.')).not.toBe(k);
  });

  it('the generator script and the Build page name every file the same', () => {
    // the script runs in plain Node through Vite's module runner; the page finds files with fileFor
    const out = execFileSync('node', ['scripts/voice.mjs', '--list'], {
      encoding: 'utf8',
      env: { ...process.env, ELEVENLABS_VOICE_ID: 'test-voice', ELEVENLABS_MODEL: 'test-model' },
    });
    const lines = out.split('\n').filter((l) => /^[0-9a-f]{16} {2}/.test(l));
    const texts = voiceTexts();
    // Compare the texts themselves, so a failure names what is missing or extra.
    expect(lines.map((l) => l.slice(18))).toEqual(texts);
    const m = { voice: 'test-voice', model: 'test-model', files: {} as Record<string, string> };
    for (const l of lines) m.files[l.slice(0, 16)] = `${l.slice(0, 16)}.mp3`;
    for (const t of texts) expect(fileFor(m, t)).toBe(`/voice/${voiceKey('test-voice', 'test-model', t)}.mp3`);
  }, 30000);
});

describe('spoken words', () => {
  it('reads inches, fractions, lumber and feet as words', () => {
    expect(spokenText('starting 1 1/2" forward')).toBe('starting 1 and a half inches forward');
    expect(spokenText('Cut 1/2" plywood')).toBe('Cut half inch plywood');
    expect(spokenText('Drill a 1/8" pilot')).toBe('Drill an eighth inch pilot');
    expect(spokenText('Mark a 14" square 58" from the doors')).toBe('Mark a 14 inch square 58 inches from the doors');
    expect(spokenText('Slab 50" x 26" of 3/4" birch')).toBe('Slab 50 inches by 26 inches of three quarter inch birch');
    expect(spokenText('Cut two 2x4 ledgers')).toBe('Cut two 2 by 4 ledgers');
    expect(spokenText('a 54 x 75 mattress')).toBe('a 54 by 75 mattress');
    expect(spokenText('Leave 3 ft of tail, with a 4 ft level')).toBe('Leave 3 feet of tail, with a 4 foot level');
    expect(spokenText('Put 400 lb on it')).toBe('Put 400 pounds on it');
  });
});

describe('texts to record', () => {
  it('every sample build gives titles and instructions, each once', () => {
    const texts = voiceTexts();
    expect(texts.length).toBeGreaterThan(100);
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts.every((t) => t.trim() === t && t.length > 0)).toBe(true);
  });
});
