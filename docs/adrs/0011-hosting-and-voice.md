# ADR-0011: Static site on claudedvan.com; voice-over recorded offline

**Status:** Accepted — 2026-12-01.

## Decision

- The app is a static Vite build served by Caddy at https://claudedvan.com from
  `ubuntu@builder.supercloud.com.br`. `npm run deploy` tests, builds, uploads to a dated release
  folder under `/var/www/claudedvan/releases` and repoints `current`; roll back by repointing.
  Each visitor's build lives in their browser (localStorage) until a sharing feature exists.
- Voice-over: an ElevenLabs voice (Alice, a woman's voice the owner picked) reads every
  instruction while Play runs. `npm run voice` records clips offline into `public/voice/`
  (key `ELEVENLABS_API_KEY`, voice `ELEVENLABS_VOICE_ID` in `.env`, never committed, never
  shipped). Clips are keyed by a hash of voice, model and the spoken text; changed text records
  again. Text with no clip falls back to the browser's voice. `--dry-run` prints the character
  cost first; recording spends the owner's credits, so say the count before recording.
- Code lives at github.com/thiagotigaz/claudedvan, branch `main`. CI runs tests and build; PRs
  from `mergecrew/` branches auto-merge when CI passes (they may not touch `.github/`,
  `scripts/deploy.sh` or `.npmrc`).

## Consequences

- Mark bought writes a file, so it only works under `npm run dev`; the public site hides it.
- Postgres on the server is unused; it becomes relevant if builds are shared or stored online.
