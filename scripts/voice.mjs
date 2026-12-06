// Read every step title and instruction aloud with ElevenLabs, ahead of time, into public/voice/.
// The site only ever serves the mp3s, so the API key never leaves this machine.
//
//   npm run voice -- --dry-run   count the characters and files, call nothing
//   npm run voice -- --preview   one sample sentence in a few female voices, to pick one
//   npm run voice                make every file that is missing
//   npm run voice -- --list      print each text, its file name and the words sent
//
// Needs ELEVENLABS_API_KEY in .env. Optional: ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfigFromFile, runnerImport as viteRunnerImport } from 'vite';

// runnerImport ignores vite.config.ts, but the catalog comes from its virtual:catalog plugin.
const { config: viteConfig } = (await loadConfigFromFile({ command: 'serve', mode: 'development' }, 'vite.config.ts')) ?? { config: {} };
const runnerImport = (id, opts) => viteRunnerImport(id, { ...opts, plugins: viteConfig.plugins });

const API = 'https://api.elevenlabs.io/v1';
const OUT = 'public/voice';
// Sarah, a premade voice, until you pick one with --preview
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
const KEY = process.env.ELEVENLABS_API_KEY;
const FORMAT = 'mp3_44100_128';
const GAP_MS = 400;
const args = new Set(process.argv.slice(2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The texts and the hash come from the app's own TypeScript (src/engine/voice.ts). Vite's module
// runner loads it the way the dev server does, ?raw CSV imports included, with no extra package.
const { module: voice } = await runnerImport('/src/engine/voice.ts', { logLevel: 'error' });

const fail = (msg) => {
  console.error(`\nStopped: ${msg}`);
  process.exit(1);
};
const needKey = () => {
  if (KEY) return;
  console.error('No ElevenLabs key. Add this line to .env in the project folder, then run again:\n\n  ELEVENLABS_API_KEY=...\n');
  process.exit(1);
};

/** POST one text, retrying when ElevenLabs says to slow down. Returns the mp3 bytes. */
async function speak(text, voiceId) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/text-to-speech/${voiceId}?output_format=${FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: MODEL }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    const body = await res.text().catch(() => '');
    if ((res.status === 429 || res.status >= 500) && attempt < 6) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * 2 ** attempt;
      console.log(`  ${res.status}, waiting ${Math.round(wait / 1000)} s and trying again`);
      await sleep(wait);
      continue;
    }
    throw new Error(`ElevenLabs said ${res.status}: ${body.slice(0, 300)}`);
  }
}

if (args.has('--list')) {
  const list = voice.voiceTexts().map((t) => `${voice.voiceKey(VOICE, MODEL, t)}  ${t}\n${' '.repeat(18)}says: ${voice.spokenText(t)}`);
  // One write, exit once it is flushed: process.exit() right after many
  // console.log calls can cut piped output short (the test reads it via a pipe).
  await new Promise((done) => process.stdout.write(`${list.join('\n')}\n`, done));
  process.exit(0);
}

if (args.has('--preview')) {
  needKey();
  // a real instruction from the layout step, so you hear what the app will sound like
  const { compose } = (await runnerImport('/src/engine/compose.ts', { logLevel: 'error' })).module;
  const { RECIPES } = (await runnerImport('/src/recipes/index.ts', { logLevel: 'error' })).module;
  const layout = compose(RECIPES[0]).steps.find((s) => s.id === 'layout');
  const texts = layout.how.map((h) => voice.spokenText(typeof h === 'string' ? h : h.text));
  const sample = texts.find((t) => t.length >= 60 && t.length <= 220) ?? texts[0];

  const res = await fetch(`${API}/voices`, { headers: { 'xi-api-key': KEY } });
  if (!res.ok) fail(`ElevenLabs said ${res.status} listing voices: ${(await res.text()).slice(0, 300)}`);
  const { voices } = await res.json();
  // female premade voices, calm and clear ones first
  const calm = /calm|soft|warm|gentle|sooth|clear|pleasant|confident|professional|mature|narrat|informative|educational|audiobook/i;
  const score = (v) => {
    const words = [v.description, ...Object.values(v.labels ?? {})].filter(Boolean).join(' ');
    return (words.match(new RegExp(calm, 'gi')) ?? []).length + (/american|british/i.test(v.labels?.accent ?? '') ? 0.5 : 0);
  };
  const picks = voices
    .filter((v) => v.category === 'premade' && v.labels?.gender === 'female')
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  if (!picks.length) fail('No premade female voices came back from /v1/voices.');

  mkdirSync(join(OUT, 'preview'), { recursive: true });
  console.log(`Sample (${sample.length} characters each): "${sample}"\n`);
  for (const v of picks) {
    const file = join(OUT, 'preview', `${v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp3`);
    writeFileSync(file, await speak(sample, v.voice_id).catch((e) => fail(e.message)));
    const about = [v.labels?.accent, v.labels?.age, v.labels?.description ?? v.labels?.descriptive, v.labels?.use_case].filter(Boolean).join(', ');
    console.log(`${v.name.padEnd(12)} ${v.voice_id}  ${about}\n  ${file}`);
    await sleep(GAP_MS);
  }
  console.log('\nListen, then put the one you like in .env as ELEVENLABS_VOICE_ID=<id> and run: npm run voice');
  process.exit(0);
}

// ---- the full set ----
const texts = voice.voiceTexts();
// `say` is what gets sent and billed: the text with inch marks and fractions written out as words
const items = texts.map((text) => ({ text, say: voice.spokenText(text), key: voice.voiceKey(VOICE, MODEL, text) }));
const have = new Set(existsSync(OUT) ? readdirSync(OUT) : []);
const todo = items.filter((x) => !have.has(`${x.key}.mp3`));
const chars = (list) => list.reduce((s, x) => s + x.say.length, 0);

console.log(`Voice ${VOICE}, model ${MODEL}`);
console.log(`${items.length} texts, ${chars(items)} characters in all.`);
console.log(`${todo.length} files to make, ${chars(todo)} characters. That is what ElevenLabs will charge for this run.`);
if (args.has('--dry-run')) process.exit(0);
needKey();

mkdirSync(OUT, { recursive: true });
const writeManifest = () => {
  const files = {};
  for (const x of items) if (existsSync(join(OUT, `${x.key}.mp3`))) files[x.key] = `${x.key}.mp3`;
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify({ voice: VOICE, model: MODEL, files }, null, 1) + '\n');
  return Object.keys(files).length;
};
try {
  for (const [i, x] of todo.entries()) {
    console.log(`${i + 1}/${todo.length}  ${x.text.slice(0, 70)}${x.text.length > 70 ? '...' : ''}`);
    writeFileSync(join(OUT, `${x.key}.mp3`), await speak(x.say, VOICE));
    if (i < todo.length - 1) await sleep(GAP_MS);
  }
} catch (e) {
  console.error(`\nStopped: ${e.message}`);
  process.exitCode = 1;
} finally {
  // whatever got made so far is usable, even if a request failed; run again to make the rest
  console.log(`manifest.json lists ${writeManifest()} of ${items.length} texts.`);
}
