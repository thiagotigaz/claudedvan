# Tasks: garage mode, offline and phone-first

The work for [garage-mode.md](garage-mode.md) and
[ADR-0018](../adrs/0018-offline-garage-mode.md). Each task is one PR, mergeable on its own, and
leaves `main` working. Once the owner approves the plan, each task gets a GitHub issue with the
`garage` label in a "Garage mode" milestone; status lives there (ADR-0016).

**Who does what.** mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`
(ADR-0011), and never edit `docs/BACKLOG.md` (CLAUDE.md). Tasks marked **owner** need the server,
a real phone, or the owner's eye.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency,** runtime or dev (ADR-0018). Chrome for scripts is the one `npm run shots`
  already uses.
- **Frontend edits are additive.** Don't move or rename existing files, except where a task says
  so (GM-09).
- **Online without a service worker, everything works as before.** Private windows, `npm run dev`
  and browsers that block workers are the first case to check.
- **After a change to a page or view,** run `npm run shots` and look at the PNGs (CLAUDE.md).
  Check 1400 px, and phone width through DevTools (`SIZE=390x844 node scripts/shot3d.mjs …`, as
  #114 explains). Garage view also at 844 × 390 (landscape).
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- **Analytics:** each new event gets its row in the README Analytics table in the same PR. Params
  carry no build names, recipes or step text.

| Id | Title | Depends on | Who |
|---|---|---|---|
| GM-01 | 3D meter (`?perf=1`) and the headless probe | — | mergecrew |
| GM-02 | Measure on real phones | GM-01 on the dev site | owner |
| GM-03 | Hosting headers for the worker and the manifest | — | owner |
| GM-04 | Manifest and icons | — | mergecrew (icon look: owner) |
| GM-05 | Service worker: precache, voice cache, updates, kill switch | GM-04 | mergecrew (live only after GM-03) |
| GM-06 | Offline pill and what needs a connection | GM-05 | mergecrew |
| GM-07 | Garage view: one step per screen, Done, keys and swipe | — | mergecrew |
| GM-08 | Keep the screen awake | GM-07 | mergecrew |
| GM-09 | `<StepScene>` out of the Build page | — | mergecrew |
| GM-10 | Picture of the step in garage view | GM-07, GM-09 | mergecrew |
| GM-11 | Offline panel: install, save this build's voice, remove | GM-05, GM-07 | mergecrew |
| GM-12 | Lighter 3D on phones (only if GM-02 asks for it) | GM-02 | mergecrew |
| GM-13 | Garage test on real phones | GM-03 to GM-11 live | owner |

GM-01, GM-03, GM-04, GM-07 and GM-09 can start in parallel. GM-05 can merge before GM-03, but
isn't deployed to the live site until GM-03's headers are in.

---

### GM-01: 3D meter (`?perf=1`) and the headless probe

**May touch:** `src/scene/PerfMeter.tsx` (new), `src/pages/BuildPage.tsx` (render the meter when
asked), `scripts/perf3d.mjs` (new), `package.json` (a `perf` script), `README.md` (a line on both).

**Acceptance:**

- With `?perf=1` in the URL, the Build page shows a small box over the 3D: frames a second while
  the view moves, the median frame time, draw calls a frame (`gl.info.render.calls`), the canvas
  size and pixel ratio, the GPU name if the browser gives it, and the time from page start to the
  first 3D frame. Without the flag nothing changes and nothing extra loads.
- `scripts/perf3d.mjs` is the probe from spec §4.2: headless Chrome, a phone viewport, CPU
  throttling, SwiftShader or the GPU, slow 4G optional; it prints first paint, first 3D frame,
  long tasks, the step-change time, and orbit frame rate with draw calls. Settings by environment
  variable, like `shot3d.mjs`.
- `npm run perf` runs it against `vite preview`.

**Tests:** none beyond the checks; the meter is a debug aid.

**Verify:** `npm run build && npx vite preview`, then `npm run perf`; the numbers are in the range
of spec §4.2. Open `/?perf=1#build/slab/rear` and drag the 3D.

---

### GM-02: Measure on real phones (owner)

**May touch:** nothing in the repo. Numbers go in a comment on the issue.

**Acceptance:** on one mid-range Android (two or three years old) and on the owner's iPhone, with
GM-01 on the dev site, open `?perf=1` at steps 4, 24 and 51 of the family build (`#build/<step>`),
and record:

| Phone | Browser | Step | First 3D (s), first visit | First 3D (s), reload | Orbit fps | Draw calls | Canvas px |
|---|---|---|---|---|---|---|---|

Then pick the row of spec §8 that applies, and say whether GM-12 runs.

---

### GM-03: Hosting headers for the worker and the manifest (owner)

**May touch:** the server's Caddy config only. Nothing in the repo.

**Acceptance:**

- The headers of spec §10, on the live site and the dev site.
- `encode zstd gzip` on, if it wasn't.
- `curl -sI` on `/sw.js`, `/manifest.webmanifest`, `/`, one `/assets/*.js` and one
  `/voice/*.mp3` shows them. Until GM-04 and GM-05 ship, `/sw.js` and the manifest are 404s,
  which is fine.
- A rollback (repointing `current`) still works as before.

---

### GM-04: Manifest and icons

**May touch:** `public/manifest.webmanifest` (new), `public/icons/` (new: `icon.svg` and the
PNGs), `scripts/icons.mjs` (new), `index.html`, `README.md` (a line on the icons).

**Acceptance:**

- The manifest of spec §5.5. `start_url` is `/#garage`; until GM-07 ships, the app's router sends
  an unknown page to Build, so it still opens.
- `icon.svg`: a plain van outline, legible at 48 px, on the theme color. `scripts/icons.mjs`
  renders 180, 192 and 512 px PNGs and a 512 px maskable one (the van inside the middle 80%) with
  headless Chrome.
- `index.html` links the manifest, the apple touch icon and `theme-color` (light and dark).
- Chrome's DevTools > Application > Manifest shows no errors.

**Tests:** a test reads the manifest and checks the fields and that every icon file exists.

**Verify:** `npm run build && npx vite preview`; Chrome offers Install in the address bar. Post
the icons in the PR for the owner.

---

### GM-05: Service worker: precache, voice cache, updates, kill switch

**May touch:** `src/sw/` (new: `routes.ts`, `routes.test.ts`, `sw.ts`), `src/sw-register.ts`
(new), `src/main.tsx` (call it), `src/components/UpdateBanner.tsx` (new), `src/App.tsx` (render
the banner), `src/components/speak.ts` (play through a blob URL), `vite.config.ts` (the plugin),
`scripts/offline.mjs` (new), `src/styles.css`, `README.md` (how offline works, the kill switch).

**Acceptance:**

- **Build.** The plugin builds `src/sw/sw.ts` to an unhashed `dist/sw.js` (a classic script, no
  imports at runtime, under 10 KB), with `BUILD_ID` and `PRECACHE` written in (spec §5.2). Only
  `vite build` runs it; the dev server serves no worker.
- **Budget.** The build fails if the precached files add up to more than 2.5 MB minified, and says
  which files.
- **Routes** as spec §5.2's table, in a pure `routeFor(url, request)`.
- **Install and activate:** precache all or nothing into `shell-<BUILD_ID>`; on activate, delete
  other `shell-*` caches, never `voice`.
- **Voice:** clips cache on first play; `voice/manifest.json` network first with fallback.
  `speak.ts` fetches a clip, plays it through a blob URL and revokes it after.
- **Registration** only in production builds, after `load`. `registration.update()` when the app
  becomes visible, at most once an hour.
- **Updates:** "A new version is ready · Reload" (spec §5.3). Reload posts `SKIP_WAITING`, waits
  for `controllerchange`, then reloads once. The app never reloads by itself.
- **Kill switch:** `SW_KILL=1 npm run build` emits a `sw.js` that deletes its caches, unregisters
  itself and reloads open pages once.
- **`scripts/offline.mjs`:** headless Chrome against `vite preview`: loads the app, waits for the
  worker, goes offline (`Network.emulateNetworkConditions`), reloads, and checks that the Build
  page draws 3D and Setup lists the builds. Exits non-zero otherwise.

**Tests (vitest):**

- `routeFor` for each row of the table, including another origin, a POST, `/api/purchase`, a
  navigation with a hash, and `/voice/preview/*`.
- The plugin's precache list: has `index.html`, every chunk and the icons; has no `og.png`,
  `robots.txt`, `sitemap.xml` or `voice/`.
- `BUILD_ID` changes when a chunk name changes and not otherwise.

**Verify:** `npm run build && npx vite preview`, then `node scripts/offline.mjs`. By hand in
Chrome: load, go offline in DevTools, reload, step through Build. Build again with a change,
reload the preview: the banner shows; Reload brings the new version. `SW_KILL=1` build: the worker
is gone from DevTools > Application after one visit.

---

### GM-06: Offline pill and what needs a connection

**May touch:** `src/components/useOnline.ts` (new), `src/App.tsx` (the pill), `src/components/Buy.tsx`,
`src/pages/SetupPage.tsx` or `src/components/MyBuilds.tsx` (the Submit button), `src/styles.css`.

**Acceptance:**

- The "Offline" pill in the top bar while `navigator.onLine` is false (spec §5.4).
- Store links show "needs a connection" beside them while offline; they still open.
- "Submit to the gallery" is disabled with "Needs a connection" while offline.
- Nothing else changes online.

**Tests:** `useOnline` follows `online` and `offline` events.

**Verify:** `npm run shots` (online, unchanged). By hand: DevTools offline, check the pill, a Buy
link, and the Submit button.

---

### GM-07: Garage view: one step per screen, Done, keys and swipe

**May touch:** `src/pages/GaragePage.tsx` (new), `src/garage/` (new: pure helpers and tests),
`src/App.tsx` (the page, its hash, hiding the top bar), `src/pages/BuildPage.tsx` (the "Garage
mode" button only), `src/analytics.ts` and its test (`garage` page, `cleanUrl`, `garage_opened`),
`src/styles.css`, `scripts/shots.sh`, `README.md` (Pages, Analytics).

**Acceptance:**

- `#garage/<step>` as spec §6.1 and §6.2: the header, title, "Done first" line, instructions,
  check, tools; Read, A− and A+; Back, Done and Next at the bottom. No import of three.js
  (check the build: the page lives in the main chunk or its own small chunk).
- **Done** as spec §6.5, through the same `setRecipe` as Build, with Undo for 5 s and the move to
  the next step. Disabled on a shared build.
- **Keys:** Right and Page Down, Left and Page Up, Space, Enter (spec §6.2). **Swipe:** 60 px or more
  horizontally changes steps; vertical drags scroll.
- **Read** uses `say()` with the step title and its instructions, highlighting each as it's read.
- **Text size** in three steps, kept in `camper-workbench.garage-size`.
- **Landscape** layout at 844 × 390.
- Opens at the step Build was on, or the first step not done; "Exit" goes to `#build/<step>`.
- **Analytics:** `garage_opened` (`source`), `garage` in the `page` values, `cleanUrl` keeps
  `#garage/<step>`.
- **Screenshots:** `scripts/shots.sh` adds `garage-phone` (390 × 844) and `garage-landscape`
  (844 × 390) at the wires step, and `garage-done` with a few steps marked done (seeded).

**Tests:**

- The step to open at: from the hash, from Build's step, the first not done, all done.
- Done adds the id once; Undo removes it; a shared build can't change.
- The swipe helper: 60 px horizontal changes the step, a mostly vertical drag doesn't.

**Verify:** `npm run shots`, look at the three garage PNGs: nothing overlaps, the instructions are
at least 22 px, the bottom buttons are at least 64 px tall and fully on screen. Mark a step done
in garage view and check Build's rail shows it.

---

### GM-08: Keep the screen awake

**May touch:** `src/garage/useWakeLock.ts` (new) and its test, `src/pages/GaragePage.tsx`,
`src/styles.css`.

**Acceptance:**

- As spec §7: the lock while garage view is visible, again after `visibilitychange`, released on
  leaving; the ☀ toggle, on by default, kept in `camper-workbench.garage-awake`.
- Without the API, or when the request is refused: the toggle hides and the one-time line shows.
- No error reaches `app_error` when the lock is refused.

**Tests:** with a fake `navigator.wakeLock`: requests on show, re-requests after the page hides
and returns, releases on unmount, falls back when missing or when `request` rejects.

**Verify:** Chrome on Android over the dev site: garage view open, the screen stays on past the
phone's auto-lock time.

---

### GM-09: `<StepScene>` out of the Build page

**May touch:** `src/scene/StepScene.tsx` (new), `src/pages/BuildPage.tsx`. This task moves code
on purpose.

**Acceptance:**

- The `<Canvas>` and everything inside it moves from `BuildPage.tsx` to `<StepScene>`, which takes
  the project, the step, the view and the display options as props and reports clicks, hovers and
  the camera side. Build renders `<StepScene>`.
- No change in behaviour or look: hovering, clicking, labels, appear animations, views and the
  bunk slider work as before.
- `StepScene` takes an optional `dpr` (default as today) for GM-10 and GM-12.

**Tests:** existing tests pass.

**Verify:** `npm run shots` before and after; the `b-*` 3D shots match by eye (retake a blank one;
CLAUDE.md). Click a part, hover a part, change views, play a step.

---

### GM-10: Picture of the step in garage view

**May touch:** `src/garage/StepPicture.tsx` (new), `src/pages/GaragePage.tsx`, `src/styles.css`,
`scripts/shots.sh`.

**Acceptance:**

- As spec §6.3: the 3D chunk loads lazily; `<StepScene>` renders one frame at pixel ratio at most
  1.5 from the step's view, into an `<img>`; then the WebGL context is released. A new step makes
  a new still.
- "Turn it" opens `#build/<step>/<view>`. "Hide pictures" is remembered.
- Pictures start off without WebGL, and switch off by themselves (remembered, with a line saying
  so) if the first one takes more than 3 s.
- While a picture renders, the text and buttons work.

**Tests:** the on/off rule (setting, no WebGL, slow first render) as a pure function.

**Verify:** `npm run shots` with the picture on: the image is sharp at 390 px wide and doesn't push
the buttons off screen. In DevTools, the WebGL context count goes back to zero after each still.

---

### GM-11: Offline panel: install, save this build's voice, remove

**May touch:** `src/garage/OfflinePanel.tsx` (new), `src/garage/voiceFiles.ts` (new) and its
test, `src/pages/GaragePage.tsx`, `src/App.tsx` (the iOS note, the `display_mode` property),
`src/analytics.ts` (the property), `src/engine/voice.ts` (an optional `bytes` map in
`VoiceManifest`), `scripts/voice.mjs` (write `bytes`), `src/styles.css`, `README.md` (Analytics,
a line on offline).

**Acceptance:**

- The panel of spec §6.4, from "Use offline" in the garage header.
- **Install:** keeps the `beforeinstallprompt` event and shows "Install the app"; on iOS outside
  standalone mode, the "Share, then Add to Home Screen" line.
- **Save for offline:** the clip list is `voiceTexts([recipe])` through `voice/manifest.json`
  (`voiceFiles.ts`). It shows the total size first: from a `bytes` map that `npm run voice` now
  writes into the manifest (from the files on disk, with no new recording), or 90 KB a clip if the
  manifest has none. It asks again above 40 MB; calls `navigator.storage.persist()`; fetches the
  missing clips four at a time into the `voice` cache with a progress bar and Cancel; then says
  how many clips were saved and how many lines have no recording.
- **Remove offline files** empties the `voice` cache. The usage line comes from
  `navigator.storage.estimate()`.
- **iOS note** (spec §5.5), once, in standalone mode on iOS.
- **Analytics:** `offline_saved` (`clips`, `mb`); user property `display_mode`.

**Tests:**

- `voiceFiles`: the family build gives the expected clip count against a fixture manifest, with
  no duplicates; a text with no clip is counted as silent.
- The 40 MB question, and a cancel that leaves the cache with what was fetched.

**Verify:** on the dev site with GM-03 in: save the family build, go offline in DevTools, play a
step with Read aloud on, and hear it. Remove, and check the cache is empty.

---

### GM-12: Lighter 3D on phones (only if GM-02 asks for it)

**May touch:** `src/scene/StepScene.tsx`, `src/scene/Scene.tsx`, `src/pages/BuildPage.tsx`, and
what spec §8's row names.

**Acceptance:** spec §8's row that GM-02 picked:

- **20 to 30 fps:** pixel ratio `[1, 1.5]` and no antialias where `(pointer: coarse)` and the
  screen is under 900 px wide.
- **Under 20 fps:** the above, plus static boxes of a step merged by material and the anchor
  spheres drawn as one instanced mesh, with picking still naming the right part. Coordinate with
  the #103 plan.
- GM-01's meter, on the same phone, shows the gain; put both numbers in the PR.

**Tests:** the merged geometry has the same bounding box per part; picking returns the same part
id for a few known points.

**Verify:** `npm run shots`: desktop shots unchanged. `npm run perf` before and after.

---

### GM-13: Garage test on real phones (owner)

**May touch:** nothing in the repo. Results in a comment on the issue; anything broken becomes a
`follow-up` issue.

**Acceptance**, on the Android phone and the iPhone, from the live site:

1. Install the app. It opens on garage view, full screen, with its icon.
2. Save the family build for offline. Note the size it showed.
3. Airplane mode. Close the app fully and open it again. Step through ten steps with the buttons,
   a swipe, and a page turner or keyboard if there is one.
4. Mark three steps done, undo one. Open Build: the rail agrees.
5. Read aloud with no signal.
6. Leave it on a step for five minutes: the screen stays on (or the fallback line shows).
7. Back online, after a new deploy: the "new version" banner shows, and Reload works.
8. iPhone: a build made in Safari moves into the installed app with Download all and Open a file.
