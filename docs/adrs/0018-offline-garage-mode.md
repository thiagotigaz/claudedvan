# ADR-0018: An installable app that works offline, with a small hand-written service worker

**Status:** Proposed — 2026-12-03, with the garage mode plan
([spec](../specs/garage-mode.md), [tasks](../specs/garage-mode-tasks.md), issue #95). It adds to
ADR-0011 (the site stays static files behind Caddy) and changes nothing in ADR-0014.

## Context

The builder follows the steps in a garage, often with no signal, on a phone on a stand, with
dusty hands. Today the app needs the network on every visit: the JavaScript, the 3D chunk and the
voice clips all come from the server, and nothing keeps them. A phone that loses signal mid-build
gets the browser's offline page.

What the app loads, measured on 2026-12-03 from `npm run build` at commit 17b8a44:

| What | Size | Note |
|---|---|---|
| App shell: `index.html`, CSS, main JS chunk | 950 KB (285 KB gzip) | React, the engine, vans, modules, the catalog CSVs |
| Build page chunk | 983 KB (263 KB gzip) | three.js and react-three-fiber |
| Voice clips, every sample on every van | 22.4 MB, 236 clips | only 236 of the 703 texts are recorded so far (#85) |
| Voice clips, one sample build | 9.2 to 16.0 MB | the family build: 166 of its 299 texts, 14.0 MB |

The catalog and the purchases are bundled into the main chunk. The only runtime fetches are
`voice/manifest.json`, the mp3 clips, and Google Analytics.

## Decision

1. **A service worker, written by hand, with no new dependency.** About 150 lines of TypeScript
   in `src/sw/`, built into an unhashed `/sw.js` by a small plugin in `vite.config.ts` (Vite's
   own API). The plugin writes the list of files to precache and a build id into `sw.js`, so
   every deploy produces a different `sw.js` and browsers pick it up.
2. **What it caches:**
   - **The app shell, precached per deploy:** `index.html`, the CSS and every JS chunk (the 3D
     chunk included), the manifest and the icons. Kept in a cache named after the build id. Old
     shell caches are deleted when the new worker takes over.
   - **Voice clips, on demand:** a clip is kept the first time it plays, and "Save for offline"
     fetches every clip of the active build. Clip names are hashes of their words, so this cache
     survives deploys. `voice/manifest.json` is network-first with the cached copy as fallback.
   - **Nothing else:** not `og.png`, not `robots.txt`, not anything from another site (Google
     Analytics, store links, GitHub).
3. **Updates never interrupt a step.** A new deploy installs in the background. The app then
   shows "A new version is ready · Reload"; it never reloads by itself. Rolling back (repointing
   `current` to an older release) works the same way, because the older `sw.js` differs too.
4. **Only production builds register it.** `npm run dev`, the tests and `npm run shots` never see
   a service worker. A build flag emits a `sw.js` that unregisters itself and clears its caches:
   the kill switch if a worker ever misbehaves.
5. **Everything still works without it.** Private windows, browsers that block service workers,
   and the first visit all run as today, online.
6. **Screen Wake Lock API, no fallback hack.** Where the API is missing, the garage view says how
   to turn up the phone's auto-lock instead. No silent looping video (NoSleep.js style).
7. **`navigator.storage.persist()` only on a click of "Save for offline".** The saved-builds spec
   (§4) avoids it because Firefox shows a prompt; on an explicit "save for offline" the prompt is
   expected.

## Consequences

- The site becomes installable (Add to Home Screen, or Chrome's Install) and opens with no signal.
- The first visit downloads the 3D chunk in the background even if the visitor never opens Build:
  263 KB gzip, once. Build is the default page, so most visitors load it anyway.
- After a deploy, a tab that was open keeps working: today it can fail to load the 3D chunk,
  because the old release's file names are gone from `current`.
- Hosting needs headers for `sw.js`, the manifest and long-lived assets (owner task GM-03). The
  site stays static files; no server code.
- Analytics hits sent while offline are lost, not queued. That is accepted.
- **iOS keeps an installed web app's storage apart from Safari's.** Builds made in Safari don't
  appear in the installed app. The way across is the build file (SB-05): "Download all" in Safari,
  "Open a file" in the app. The installed app says so once on iOS.
- A service worker bug can serve a broken app to returning visitors until it updates. The kill
  switch, unit tests of the routing rules, and an offline check script (GM-05) are the guard.

## Alternatives considered

- **vite-plugin-pwa (Workbox).** The standard choice, and it supports Vite 8. Rejected: a dry run of
  `npm install -D vite-plugin-pwa` adds 425 packages to a lockfile of 159 (Babel, Rollup, Terser,
  ajv), for a precache list of five files and three routes. The parts we would use (precache with
  revisions, cache cleanup, an update prompt) are short to write and test. Revisit if the routes
  grow past what one file can hold.
- **A manifest only, no service worker.** Installable, but the installed app shows the browser's
  offline page with no signal. Fails the main story.
- **Precache every voice clip.** 22 MB today for every visitor, about 65 MB once all 703 texts
  are recorded. Per-build on demand keeps it to the build you're working on.
- **A native wrapper (Capacitor) or an app store app.** A second codebase and store reviews for
  one family's build. No.
- **NoSleep.js or a looping video to keep the screen on.** A dependency, a battery cost, and
  autoplay quirks, for browsers that are becoming rare.
