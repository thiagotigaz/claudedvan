# Spec: garage mode, offline and phone-first

**Status:** Proposed — 2026-12-03, for the owner's review. Issue #95. The decision to add a
service worker: [ADR-0018](../adrs/0018-offline-garage-mode.md) (proposed). Tasks:
[garage-mode-tasks.md](garage-mode-tasks.md).

The builder follows the steps in the garage: dusty hands, a phone on a stand, often no signal.
This plan makes the app installable and usable offline, adds a large-text step view for the phone,
"Done" in one tap, and keeps the screen awake.

## 1. Goals

- Install the app on a phone and open it with no signal: steps, 3D and the voice of your build.
- A step view for a phone on a stand: one step per screen, text readable at arm's length, big
  Back, Done and Next buttons, usable with one hand or a Bluetooth page turner.
- "Done" in one tap, written to the build's existing `done` list.
- The screen stays on while the step view is open.
- Measure the 3D on phones before deciding how much 3D the step view shows.

## 2. Non-goals

- No server, no accounts, no sync between devices (ADR-0014 stays as is).
- No offline queue for analytics.
- No change to step text, the engine or the Build page's behaviour (one refactor, GM-09, moves
  the 3D scene into its own component with the same output).
- No new dependency (ADR-0018).
- The general phone performance plan (bundle budget, lazy loading, a low-power mode) is #103.
  This plan measures and only adds what garage mode needs; see §8.

## 3. Stories

| # | As a… | I want to… | Works when |
|---|---|---|---|
| G1 | builder | install the app | Chrome shows Install; on iPhone, Share > Add to Home Screen. The app opens full screen with its own icon. |
| G2 | builder with no signal | open the app | The installed app (or a tab I opened before) opens, shows my builds, and every page works. |
| G3 | builder with no signal | hear the steps | Clips I've played are kept. "Save for offline" keeps every clip of my build, and says the size first. |
| G4 | builder at the van | follow one step on the phone | Garage view: the step title and its instructions in large text, one step per screen, with Back, Done and Next at the bottom. |
| G5 | builder with dusty hands | mark a step done | One tap on Done marks it and moves to the next step. Undo shows for 5 s. |
| G6 | builder | keep my hands free | Swipe or a page-turner pedal (arrow and Page Up/Down keys) changes steps; Space reads the step aloud. |
| G7 | builder | see what the step looks like | A picture of the step from the 3D, under the text. "Turn it" opens the 3D on Build at that step. |
| G8 | builder | not touch the phone to wake it | While garage view is open, the screen stays on. Where the browser can't, it says how to turn up auto-lock. |
| G9 | builder | get fixes | After a deploy, the app says "A new version is ready · Reload" and reloads only when I tap it. |
| G10 | builder on iPhone | bring my builds into the installed app | The installed app says once that it keeps its own builds, and points to "Open a file". |

## 4. Measurements (baseline, 2026-12-03, commit 17b8a44)

### 4.1 Bundle and voice

From `npm run build`: minified and gzip sizes as Vite reports them, brotli from Node's `zlib`.

| File | Minified | gzip | brotli |
|---|---|---|---|
| `index.html` | 1.5 KB | 0.6 KB | |
| CSS | 37 KB | 8.4 KB | 7.4 KB |
| Main chunk (React, engine, vans, modules, catalog) | 911 KB | 276 KB | 231 KB |
| Build page chunk (three.js, react-three-fiber) | 983 KB | 263 KB | 214 KB |
| **Shell to precache** | **1.93 MB** | **548 KB** | **453 KB** |
| `og.png` (not precached) | 1.17 MB | | |

Voice clips (`public/voice/`, not in git, measured in the local copy deploys are made from):

| Set | Texts | Clips recorded | Size |
|---|---|---|---|
| All clips in `manifest.json` | | 243 | 23.0 MB (plus 0.6 MB of voice previews) |
| Every sample on every van | 703 | 236 | 22.4 MB |
| Family of four, Transit 148 HR | 299 | 166 | 14.0 MB |
| Family with front bath, Transit | 218 | 181 | 16.0 MB |
| Couple, Sprinter 144 HR (smallest) | 123 | 112 | 9.2 MB |

Clips are 128 kbps mp3, about 85 to 95 KB each. With every text recorded (#85), the family build
would be about 25 MB and every sample on every van about 65 MB.

### 4.2 3D, in headless Chrome

**How.** A script (`perf3d.mjs`, committed as `scripts/perf3d.mjs` by GM-01) drove Chrome 158
headless through the DevTools protocol against `vite preview` of the production build:

- phone viewport 412 × 915, device pixel ratio 2.625, touch, `mobile: true`;
- CPU throttled 4× (`Emulation.setCPUThrottlingRate`, Lighthouse's mobile setting), also 1× and 6×;
- network unthrottled, and Lighthouse's "slow 4G" (1.6 Mbps, 150 ms) for the cold load;
- WebGL two ways: SwiftShader (software rendering on the CPU) and the Mac's GPU through Metal;
- a script injected before the app wraps `drawElements`/`drawArrays` to time the first 3D draw
  and count draw calls, and a rAF loop logs each frame that drew;
- step change: Arrow Right, time to the next frame drawn; orbit: a 3 s mouse drag on the canvas,
  moves sent 125 a second so the page, not the script, sets the frame rate.

**Results** (4× CPU, the family build; frame rates while orbiting the step named):

| Measure | Result |
|---|---|
| First paint, local network | 0.24 to 0.44 s |
| First 3D frame, local network | 0.65 to 0.91 s |
| Cold load on slow 4G: first paint / first 3D frame | 1.8 s / 3.6 s |
| Main-thread long tasks during load | 230 to 335 ms in total, the longest about 110 ms |
| Next step (compose + draw) | 20 to 70 ms |
| Canvas size on a 2.625× phone | 824 × 868 px: react-three-fiber already caps the pixel ratio at 2 |

| Orbit frame rate | Draw calls a frame | SwiftShader (software) | Mac GPU (Metal) |
|---|---|---|---|
| Step 4 of 60 (prep) | 81 | 52 fps, 17.5 ms median | 60 fps (the display's cap) |
| Step 24 of 60 (rough-in) | 135 | 28 fps, 35 ms | 60 fps |
| Step 51 of 60 (finish) | 244 | 18 fps, 55 ms | 60 fps |
| Step 24 at pixel ratio 1, 1.5, 2 | 135 | 30, 29, 28 fps | |
| Step 51 at pixel ratio 1, 2 | 244 | 20, 18 fps | |

**What it says, and what it doesn't:**

- JavaScript is not the problem: compose and a step change take tens of milliseconds at 4×, and
  load-time long tasks total about a third of a second.
- The first 3D frame on a phone network is about 3.6 s cold. From the service worker's cache it
  would be the local-network figure, under 1 s at 4×.
- Frame cost grows with **draw calls** (81 → 244 as the build fills in), hardly with pixels: in
  software rendering, pixel ratio 1 was only 5 to 10% faster than 2. Every box, run and anchor
  sphere is its own draw call.
- **These are not phone GPU numbers.** CPU throttling slows only the page's main thread.
  SwiftShader runs on the Mac's CPU, and Metal on its GPU, so the frame rates are a bracket, not a
  phone measurement. A real mid-range phone may be limited by pixels instead. GM-01 adds an
  on-screen meter and GM-02 has the owner read it on real phones.

## 5. Offline

### 5.1 What is cached

| What | How | When | Size |
|---|---|---|---|
| App shell: `index.html`, CSS, every JS chunk, `manifest.webmanifest`, icons | precache, one cache per build id (`shell-<id>`) | when the service worker installs | 1.9 MB (548 KB gzip to download) |
| `voice/manifest.json` | network first, cached copy if offline | each time the Build page or garage view reads it | 11 KB |
| A voice clip you play | cache first, kept after the first play (`voice` cache) | on play | ~90 KB each |
| Every clip of the active build | "Save for offline" | on the click, with a progress bar | 9 to 16 MB today, ~25 MB at most once all texts are recorded |
| Builds, finished steps, settings | localStorage, as today | unchanged | 1 to 3 KB a build |
| Catalog, prices, purchases, gallery | inside the main chunk | with the shell | |

Not cached: `og.png`, `robots.txt`, `sitemap.xml`, the voice previews, and anything from another
site (Google Analytics, stores, GitHub).

**Size budget.** The shell stays under 2.5 MB minified (750 KB gzip); the build plugin fails the
build above that (GM-05). Voice per build: "Save for offline" shows the size first, and asks again
above 40 MB.

**Why voice is per build and on demand.** All clips are 22 MB today and about 65 MB once every
text is recorded, for every visitor. One build is 9 to 16 MB, and only for people who ask.

**Storage.** "Save for offline" calls `navigator.storage.persist()` (on that click only, so
Firefox's prompt comes when expected) and shows `navigator.storage.estimate()` as "Using 14 MB on
this phone". "Remove offline files" clears the `voice` cache. Builds in localStorage are never
touched by the service worker.

### 5.2 The service worker

A hand-written worker, no dependency (ADR-0018). TypeScript in `src/sw/`, built to an unhashed
`/sw.js` by a plugin in `vite.config.ts`. The plugin writes into it:

- `BUILD_ID`: a short hash of the precached file names, so each deploy changes `sw.js`;
- `PRECACHE`: the list of files in §5.1.

Rules, as a pure function `routeFor(url, request)` with unit tests:

| Request | Answer |
|---|---|
| Not GET, or another origin | not handled: the browser goes to the network |
| A page load (navigation) of `/` | `index.html` from the shell cache; the network if the cache is missing |
| `/assets/*`, `/manifest.webmanifest`, `/icons/*` | shell cache, then network |
| `/voice/manifest.json` | network, then the cached copy; cache the fresh one |
| `/voice/*.mp3` | `voice` cache, then network, and keep it |
| `/api/*`, anything else | not handled |

On install it precaches the shell (all or nothing). On activate it deletes `shell-*` caches of
other build ids. It never deletes `voice`.

**Audio on iPhone.** Safari asks for audio with `Range` headers, which a cached response doesn't
answer. Instead of serving ranges, `speak.ts` fetches the clip (through the worker), makes a blob
URL and plays that. It works the same online.

**Registration.** In `src/main.tsx`, only when `import.meta.env.PROD`, after the page has loaded.
`npm run dev`, the tests and `npm run shots` never register it.

**Kill switch.** `SW_KILL=1 npm run build` emits a `sw.js` that deletes its caches and
unregisters itself. Deploying that build clears every visitor's worker on their next visit.

### 5.3 Updates

1. A deploy puts a new release folder live; its `sw.js` has a new `BUILD_ID`.
2. The browser checks `sw.js` on each launch. The app also calls `registration.update()` when it
   becomes visible, at most once an hour.
3. The new worker precaches the new shell in the background and waits.
4. The app shows a one-line banner: **"A new version is ready · Reload"**. In garage view it sits
   above the buttons and doesn't cover the text.
5. Reload tells the waiting worker to take over, then reloads. The old shell cache is deleted.

The app never reloads by itself, so nobody loses their place mid-step. A rollback (repointing
`current`) serves an older `sw.js`, which is also a change, so it reaches phones the same way.
Builds, finished steps and the voice cache carry over; `sanitizeRecipe` handles renamed modules,
as it does today.

### 5.4 What needs the network, and how it fails

| Feature | Offline |
|---|---|
| Analytics (gtag) | Not sent. gtag.js fails to load or its hits fail; the app doesn't notice (as when it's blocked today). |
| Store links ("Buy") | Open as usual; the new tab shows the browser's offline page. Next to the link: "needs a connection". |
| Submit to the gallery (GitHub) | The button is disabled with "Needs a connection". |
| Copy share link, Copy as JSON, Download, Open a file | Work: they are local. |
| Opening a share link | Works if the app is cached: the build is in the link. |
| Voice clips not saved | Silent, as for a text with no recording; Play moves on with its timer (as today). |
| Explore, Setup, Budget, Cut list, Drawings, Tools, Sources | Work: their data is in the main chunk. |

A small "Offline" pill shows in the top bar (and the garage header) while `navigator.onLine` is
false.

### 5.5 Installing

- `public/manifest.webmanifest`: `name` "claudedvan", `short_name` "claudedvan", `start_url`
  `/#garage`, `scope` `/`, `display` `standalone`, `theme_color` and `background_color` from the
  CSS variables, icons 192 and 512 px, plus a 512 px maskable icon.
- `index.html`: `<link rel="manifest">`, `<link rel="apple-touch-icon">` (180 px), `theme-color`.
- Icons: a simple van outline drawn as SVG in the repo, turned into PNGs by headless Chrome (no
  new dependency). The owner approves the look.
- **Install button.** Where the browser fires `beforeinstallprompt` (Chrome, Edge, Android), the
  offline panel (§6.4) shows "Install the app". On iPhone it shows one line: "Share, then Add to
  Home Screen".
- **iPhone keeps an installed app's builds apart from Safari's.** On first launch in standalone
  mode on iOS, the app shows once: "This app keeps its own builds. To bring yours: in Safari,
  Setup > My builds > Download all, then Open a file here." It's dismissed under
  `camper-workbench.ios-app-noted`.

## 6. Garage view

### 6.1 Where it lives

- Hash `#garage/<step id>`. It is a page of the app, not in the top nav (the nav already scrolls
  on phones). It hides the top bar and uses the whole screen.
- Entry points: a **Garage mode** button on the Build page's step bar, and the installed app opens
  on it (`start_url`). It opens at the step Build was on; with no step, the first step not done.
- "Exit" (top left) goes to `#build/<step>`.
- It does not import three.js. The picture (§6.3) loads the 3D chunk lazily.

### 6.2 Layout

Portrait, a phone at arm's length (390 × 844 css px is the reference):

| Part | What | Size |
|---|---|---|
| Header, 44 px | "‹ Exit", "Step 21 of 60 · Rough-in", the Offline pill, the ☀ awake toggle, "Use offline" | 17 px text |
| Title | "Pull every wire" | 30 px, bold |
| Not ready | "Done first: Insulate, Rivnuts", only if a needed step isn't done | 17 px |
| Instructions | numbered; the current one highlighted; tap one to hear it; scrolls if long | 22 px, line height 1.4 |
| Check and tools | "Before moving on: …", "Tools: drill, fish tape" | 17 px |
| Picture | a still of the step (§6.3), can be hidden | full width |
| Read bar, 52 px | "▶ Read", A−, A+ | |
| Bottom bar, 72 px | **‹ Back** · **✓ Done** (twice as wide) · **Next ›**, in the thumb zone | 20 px labels |

- **Text sizes:** title 30 px, instructions 22 px, small lines 17 px. A− and A+ step through three
  sizes (×0.85, ×1, ×1.25), kept in `camper-workbench.garage-size`. Page zoom still works.
- **Buttons:** at least 64 px tall and 25% of the width each, Done twice as wide, 8 px apart. No
  hover-only controls. Contrast at least WCAG AA in light and dark (dark helps under a work light).
- **One hand:** everything that changes steps is in the bottom third. Swipe left or right on the
  text changes steps (a horizontal swipe of 60 px or more; vertical scrolls).
- **Keys** (a Bluetooth page turner or a keyboard): Right, Page Down → next; Left, Page Up →
  back; Space → read aloud; Enter → Done.
- **Landscape** (phone on its side): text on the left, picture and buttons on the right.
- **A step that's done** shows "✓ Done on the van" in place of the Done button's label; tapping it
  again un-marks it, as on Build.
- **A shared build** (read-only) disables Done with "Progress is only kept on your own build", as
  Build does.

### 6.3 Picture of the step

- The 3D scene comes out of `BuildPage.tsx` into `<StepScene>` (GM-09) with the same props and the
  same look, so Build and garage view draw the same thing.
- Garage view renders it once, at pixel ratio at most 1.5, from the step's own view, takes the
  frame as an image, and drops the WebGL context. The picture is a still `<img>`: no battery spent
  on a 3D view nobody turns. A new step renders a new still (about 50 ms after the first).
- "Turn it" under the picture opens `#build/<step>/<view>`.
- "Hide pictures" turns them off and is remembered. Pictures start off where WebGL is missing,
  and turn off by themselves if the first one takes over 3 s (§8).

### 6.4 Offline panel

A "Use offline" button in the garage header opens a short panel:

| Line | When |
|---|---|
| "Install the app" | `beforeinstallprompt` fired |
| "On iPhone: Share, then Add to Home Screen" | iOS, not installed |
| "Save this build for offline · about 14 MB" | voice clips not all cached; the size is the sum of the build's clips |
| progress, then "Saved: 166 voice clips. 133 lines have no recording and stay silent." | while and after saving |
| "Using 15 MB on this phone · Remove offline files" | something is cached |
| "The app itself works offline" | the service worker is active |

### 6.5 Mark done

Done calls the same `setRecipe` the Build page uses, adding the step id to `recipe.done` of the
active build (saved to localStorage as today). Then:

1. it shows "Marked done · Undo" for 5 s;
2. it moves to the next step after 600 ms (so the tick is seen);
3. Undo removes the id and goes back.

The Build page's step rail, "x of 60 steps done" and the warnings see the same list, so the two
views always agree.

## 7. Keep the screen awake

- A hook `useWakeLock(active)` calls `navigator.wakeLock.request('screen')` while garage view is
  visible, and again on `visibilitychange` when the page comes back (the browser drops the lock
  when the page is hidden). It releases on leaving.
- A ☀ toggle in the garage header, on by default, kept in `camper-workbench.garage-awake`.
- **No API, or the request fails** (an old browser, low battery mode): the toggle hides and a
  one-time line says "This browser can't keep the screen on. Turn up Auto-Lock in Settings while
  you work."
- Support to check in GM-13: Chrome on Android, Safari on iPhone in a tab and installed.

## 8. 3D on phones

The headless numbers (§4.2) are good enough to start with a picture by default. What to do after
the owner's phone test (GM-02):

| On the mid-range phone, family build, step 51 | Then |
|---|---|
| Orbit 30 fps or more, first 3D from cache under 2 s | Nothing more. Pictures on by default. |
| 20 to 30 fps | Pixel ratio at most 1.5 on phones (`dpr={[1, 1.5]}`), antialias off on phones. Pictures on. (GM-12) |
| Under 20 fps, or first 3D over 4 s | The above, plus fewer draw calls: merge the static boxes of a step by material, and draw the anchor spheres as one instanced mesh. Pictures off by default on phones. Planned with #103. (GM-12) |
| No WebGL, or the context is lost | Text only. The `webgl` user property already counts this. |

GM-12 runs only if GM-02 lands in the second or third row.

## 9. Analytics

At most two events and one user property, through `track()`. No build names, recipes or step text.

| Event or property | When | Params |
|---|---|---|
| `garage_opened` | Garage view opens | `source`: `button` (from Build), `app` (the installed app's start), `link` |
| `offline_saved` | "Save for offline" finishes | `clips` (count), `mb` (rounded) |
| user property `display_mode` | on load | `standalone` or `browser` (installed or not) |

`garage` joins the `page` values in `src/analytics.ts`, and `cleanUrl` keeps `#garage/<step>` the
way it keeps `#build/<step>`. Hits made offline are lost.

## 10. Hosting (owner)

Caddy serves the release folder as plain files. The worker and the manifest need these headers, on
the live site and the dev site, without changing anything else (GM-03):

| Path | Header |
|---|---|
| `/sw.js` | `Cache-Control: no-cache`, `Content-Type: text/javascript` |
| `/`, `/index.html` | `Cache-Control: no-cache` |
| `/manifest.webmanifest` | `Cache-Control: no-cache`, `Content-Type: application/manifest+json` |
| `/assets/*` | `Cache-Control: public, max-age=31536000, immutable` (file names carry a hash) |
| `/voice/*.mp3` | `Cache-Control: public, max-age=31536000, immutable` (named by a hash of the words) |
| `/voice/manifest.json` | `Cache-Control: no-cache` |
| `/icons/*` | `Cache-Control: public, max-age=86400` |

Also: `encode zstd gzip` on, if it isn't (the JS is 548 KB gzip against 1.93 MB raw). No
`Service-Worker-Allowed` header is needed: `sw.js` sits at the root.

## 11. Related

| Issue | How it touches this plan |
|---|---|
| #103 Plan: performance on phones | Shares GM-01's meter and these numbers. Bundle budgets and fewer draw calls belong there. |
| #114 Phone-width screenshots | Garage view adds its own phone shots in GM-07. |
| #85 Record the missing voice clips | Until then, 133 of the family build's 299 lines are silent, online or not. |
| #86 Prune old clips | Smaller `public/voice/`; the voice cache only ever holds clips the build uses. |
| #97 Printable build binder | The other way to follow steps without a signal. No overlap in code. |

## 12. Open questions for the owner

| # | Question | Recommended |
|---|---|---|
| 1 | Where does the installed app open? | Garage view, at the step you were on (or the first step not done). |
| 2 | Does Done also move to the next step? | Yes, after 600 ms, with Undo for 5 s. One tap per step. |
| 3 | Register the service worker for every visitor, or only after "Use offline"? | Every visitor, in production. It costs the 3D chunk once (263 KB gzip, which most visitors load anyway), and it stops the 3D failing in tabs left open over a deploy. |
| 4 | Voice offline: per build on demand, or every clip? | Per build, on demand, plus every clip you play. All clips are 22 MB now and about 65 MB later. |
| 5 | Picture of the step in garage view: on or off by default? | On, as a still. Off by itself on slow phones or without WebGL. Final call after GM-02. |
| 6 | Which phones for the test (GM-02)? | One mid-range Android, two or three years old ($200 to $350 new), and your iPhone. |
| 7 | Garage mode in the top nav? | No. A button on Build, and the installed app opens on it. The nav already scrolls on phones. |
| 8 | Keep the screen on by default in garage view? | Yes, while garage view is open; a toggle turns it off and is remembered. |
| 9 | Re-encode clips at 64 kbps mono to halve offline size (no new ElevenLabs cost; needs `ffmpeg` on the deploy machine)? | Not now. Revisit if a build's clips pass 40 MB. |
| 10 | On iPhone, is "Download all, then Open a file" enough to move builds into the installed app? | Yes for now. Sync across devices is ADR-0014's stage 3. |
