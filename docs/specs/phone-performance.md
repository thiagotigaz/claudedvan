# Phone performance: fast on a phone, not only working

**Status:** Approved by the owner — 2026-12-03. Tasks: [`phone-performance-tasks.md`](phone-performance-tasks.md).
Decision: [ADR-0019](../adrs/0019-phone-performance.md).

The owner's top priority is "the website works fine on a phone". The [mobile web plan](mobile-web.md)
makes every page usable on a phone. This plan makes them fast. It goes after the mobile web tasks
wherever both touch the same files (`App.tsx`, `BuildPage.tsx`, `analytics.ts`, the Parts page), and
it doesn't change any layout.

## 1. In short

| | Today, slow 4G | After this plan |
|---|---|---|
| Build: step text readable | 5.9 s | ≤ 3.0 s |
| Build: first 3D frame | 6.1 s | ≤ 5.0 s |
| Turning the 3D at step 51 | 20 fps | ≥ 45 fps |
| JavaScript before any page shows | 276 KB | ≤ 235 KB |

Three causes, each with a measured fix:

1. **The Build page's step text waits for three.js.** The text and the 3D are one 263 KB chunk, which
   only starts downloading after the 276 KB main chunk has run. Fix: the text goes with the main
   chunk; only the 3D waits (PF-04).
2. **Google Analytics competes with the 3D.** gtag.js (163 KB) starts loading at the page's `load`
   event, which comes before the 3D chunk has arrived. It costs 0.9 s on slow 4G. Fix: load it
   after the page is ready (PF-03).
3. **Every box in the 3D draws its outline separately.** At step 51 a frame is 465 draw calls, and
   half of them are box outlines. Removing them in a test took step 51 from 20 to 57 fps. Fix: draw
   all still outlines as one batch (PF-05).

Smaller: catalog specs and notes that only Parts and Tools show (34 KB, PF-06), and six pages most
visits never open (17 KB, PF-07). A size budget in `npm run build` keeps it that way (PF-02).

## 2. How it was measured

All numbers are from 2026-12-03, at commit 9068848 (same code as the live site: the chunk names
match).

**Sizes.** `npm run build`, gzip sizes from Vite's report. What is in each chunk: a build with
`--sourcemap`, each minified byte counted to the source file its source-map segment points at, then
each group gzipped on its own (so group sizes are close but don't add up exactly). The catalog CSVs
are inlined as strings without a mapping; they were measured by finding the strings in the chunk.
The live site serves zstd; its transfer sizes are within 4% of these gzip sizes (checked with
`curl`). Assets are cached for a year (`immutable`), so a repeat visit only downloads the HTML: all
load numbers below are cold first visits, the case a shared link opens.

**Load times.** Headless Chrome over the DevTools protocol (the `scripts/shot3d.mjs` method), against
`npx vite preview` (gzip on, HTTP/1.1), fresh profile and cache off for every load:

- Phone: 390 × 844, device pixel ratio 3, mobile emulation.
- CPU: 4× slowdown (`Emulation.setCPUThrottlingRate`), on an Apple-silicon Mac. That stands in for a
  mid-range phone; the owner's phone check (PF-09) calibrates it.
- **4G**: DevTools "Fast 4G" values, 165 ms round trip, 8.1 Mbit/s down, 1.35 up.
- **Slow 4G**: DevTools "Slow 4G" values, 563 ms round trip, 1.44 Mbit/s down, 0.68 up.
- Moments, read from inside the page: first paint (`first-contentful-paint`), page content
  (`largest-contentful-paint`), Build step text (the step title is in the page, MutationObserver),
  first 3D frame (first WebGL draw call, by wrapping `drawElements`/`drawArrays`), blocking time
  (long tasks over 50 ms, from first paint to the 3D frame).
- Build and Setup: three runs each; they agreed within 0.03 s, so the tables show one. Other pages:
  one run.
- `vite preview` and localhost never load Google Analytics. "With GA" adds a 163 KB-gzip script
  loaded as `analytics.ts` loads gtag.js, standing in for it (measured 163 KB gzip from Google):
  after the `load` event and once the page is ready (on Build the first 3D draw call, on other pages
  at once), at idle (`requestIdleCallback`, 2 s timeout), and at the latest 8 s after `load`. The
  numbers before PF-03 had it at the `load` event, which put it on the network ahead of the 3D on
  Build; the rule changed so the measurement follows the code. The live site always has it.

**Frame rate.** Same browser, page loaded on a Build step, then a 4 s mouse drag on the 3D (an event
every ~16 ms). Frames counted with `requestAnimationFrame`, draw calls per frame from the wrapped
WebGL calls. WebGL is software (SwiftShader, as in `npm run shots`). Two limits: the drag can't
produce more than about 57 frames a second, so 57 is the ceiling; and CPU slowdown doesn't change
the result (same fps at 1× and 4×), because the cost sits in software WebGL. So the fps rank the
steps and show a fix's gain; draw calls per frame are the number that carries over to a phone.

**Step change.** → key to the next painted frame with the new step title, 4× CPU, five times per step.

## 3. What is slow and why

### 3.1 What loads

| Page | JS before content | Then | Total JS (gzip) |
|---|---|---|---|
| Setup, Explore, Drawings, Cut list, Budget, Tools, Sources, Parts | main chunk 276 KB | — | 276 KB |
| Build | main chunk 276 KB | Build chunk 263 KB (text and 3D) | 539 KB |
| Every page, live site | | gtag.js 163 KB at `load` | +163 KB |
| CSS, every page | 8.4 KB | | |

**Main chunk** (`index-*.js`, 911 KB, 276 KB gzip):

| What | Raw | Gzip | Needed by |
|---|---|---|---|
| React and React DOM | 213 KB | 66 KB | everything |
| Modules (`src/modules`): geometry, parts, step text | 240 KB | 75 KB | `compose`, every page |
| Catalog CSVs (495 rows), of which Spec and Notes | 186 KB, 106 KB | 59 KB, 38 KB | prices: every page; Spec and Notes: only Parts and Tools |
| Vans (`src/vans`) | 76 KB | 12 KB | every page |
| The eight non-Build pages | 41 KB | 12 KB | one page at a time |
| Components, views, engine, model, tools, builds, App, analytics | 126 KB | 46 KB | mostly every page |

**Build chunk** (`BuildPage-*.js`, 983 KB, 263 KB gzip):

| What | Raw | Gzip |
|---|---|---|
| three.js | 565 KB | 150 KB |
| @react-three/fiber (it carries its own React renderer) | 163 KB | 51 KB |
| three-stdlib (OrbitControls, the fat lines behind `Edges`) | 23 KB | 7 KB |
| @react-three/drei (OrbitControls, Edges) | 3 KB | 1 KB |
| Build page code (BuildPage, LayoutTable, Scene, describe, voice, speak) | 30 KB | 10 KB |
| Small deps (react-use-measure, its-fine, zustand) | 8 KB | 3 KB |

Not a problem: drei is already trimmed to what is used (3 KB); dropping it would save at most 8 KB.
three.js is mostly the WebGL renderer, which the 3D needs. Voice-over clips load only on Play.

### 3.2 Load times today

| Moment | 4G | 4G with GA | Slow 4G | Slow 4G with GA |
|---|---|---|---|---|
| Build: first paint ("Loading the 3D view…") | 1.09 s | 1.13 s | 2.90 s | 2.91 s |
| Build: step text | 1.29 s | 1.46 s | 5.00 s | 5.91 s |
| Build: first 3D frame | 1.48 s | 1.66 s | 5.18 s | 6.11 s |
| Setup: content | 1.17 s | | 3.27 s | |
| Budget: content | 1.09 s | | 3.00 s | |
| Blocking time, Build (step 4 to step 51) | 40–120 ms | | 40–120 ms | |

On slow 4G the step text waits 2.1 s after first paint for a chunk that is 95% 3D. Page `load`
fires at 2.8 s, before the Build chunk arrives, so gtag.js then shares the line with it.

Things tried that did not help (each measured, then undone):

| Tried | Result on slow 4G | Why |
|---|---|---|
| Preload the Build chunk from `index.html` | Build 3D 0.4 s sooner, but first paint 1.4 s later and Setup 1.5 s later | Every page pays for three.js |
| Lazy-load all eight other pages (with the catalog details also removed) | Main chunk −77 KB (−31 KB from the pages), but Setup content still 0.2 s later | The page chunk is a second round trip (0.56 s), and its shared deps a third |

So: no preloading three.js for pages that don't show it, and a page that visits land on stays in the
main chunk. One extra round trip on slow 4G costs as much as 100 KB of download.

### 3.3 The 3D

| Step | Draw calls per frame | fps |
|---|---|---|
| 4, Order the tanks | 144 | 56 (the ceiling) |
| 24, Rough-in check | 211 | 29 |
| 51, Mattresses | 465 | 20 |
| 60, Shakedown | 503 | 19 |

At step 51 each frame draws about 219 meshes, 219 outlines, and 26 wall surfaces and van lines. Each `Box` has a drei
`<Edges>` with a line width, which is a fat line: its own object, shader uniforms and draw call.

| Same test without box outlines | Draw calls | fps |
|---|---|---|
| Step 24 | 168 | 38 |
| Step 51 | 271 | 57 (the ceiling) |

Pixel ratio barely matters in this test (dpr 1: 30 and 21 fps at steps 24 and 51). Changing steps is
fast already: 35–90 ms at 4× CPU at steps 4, 24 and 51.

## 4. Targets

For a mid-range phone, measured as in §2. Final numbers, after every task:

| Moment | Today 4G (with GA) | Target 4G | Today slow 4G (with GA) | Target slow 4G |
|---|---|---|---|---|
| First paint, any page | 1.09–1.18 s | ≤ 1.0 s | 2.9–3.3 s | ≤ 2.7 s |
| Setup: content | 1.17 s | ≤ 1.1 s | 3.27 s | ≤ 3.0 s |
| Build: step text | 1.46 s | ≤ 1.1 s | 5.91 s | ≤ 3.0 s |
| Build: first 3D frame | 1.66 s | ≤ 1.5 s | 6.11 s | ≤ 5.0 s |
| Blocking time | 40–120 ms | ≤ 200 ms | | |
| Step 51 orbit | 20 fps, 465 draws | ≥ 45 fps, ≤ 280 draws | | |
| Next step | 35–90 ms | ≤ 100 ms | | |

### 4.1 Size budget

JavaScript from our own site, gzip, what a page downloads before its content shows:

| Load | Today | Budget |
|---|---|---|
| Shell: main chunk and what it imports (every page) | 276 KB | ≤ 235 KB |
| Build 3D chunk and what it imports beyond the shell | 263 KB (the whole Build chunk) | ≤ 258 KB |
| Any lazy page chunk beyond the shell | — | ≤ 15 KB |
| CSS | 8.4 KB | ≤ 12 KB |
| three.js in the shell | no | never |

Where the shell's 41 KB goes: −34 KB catalog Spec and Notes (PF-06), −17 KB six pages (PF-07), +8 KB
Build step text moves in (PF-04). The Build page total goes from 539 to about 490 KB; the gain on
Build is mostly order (text first, analytics last), not size.

The budget is checked by `npm run build` (§6). PF-02 starts it at today's sizes; each task that cuts
a size lowers its line in the same PR, down to the numbers above.

## 5. Fixes

| Fix | Task | Measured gain |
|---|---|---|
| Step text with the main chunk; 3D in its own chunk, loading while you read | PF-04 | Step text 5.0 → about 2.9 s on slow 4G (the Budget page, which has no 3D wait, shows content at 3.0 s today) |
| gtag.js after the page is ready | PF-03 | First 3D 6.11 → 5.18 s slow 4G, 1.66 → 1.48 s 4G |
| One batch for the outlines of still boxes | PF-05 | Step 51: 465 → about 270 draws, 20 → 57 fps; step 24: 29 → 38 fps |
| Catalog Spec and Notes load with Parts and Tools | PF-06 | Shell −34 KB (59 → 25 KB of catalog) |
| Six rare pages lazy, prefetched when idle | PF-07 | Shell −17 KB |

### 5.1 Step text first (PF-04)

- `BuildPage` goes back into the main chunk; everything that imports three.js, fiber or drei (the
  `<Canvas>` and what is inside it, `Scene.tsx`) moves to a lazy `Build3D` component.
- The 3D chunk starts downloading as soon as the app knows the Build page is showing, not when the
  canvas mounts.
- Until it arrives, the 3D box keeps its size (no jump) and says "Loading the 3D view…". The step
  rail, step text, Mark done, Play, Read aloud and the arrow keys all work meanwhile.
- If WebGL fails, the text stays usable (today's error path).

### 5.2 Analytics after the page is ready (PF-03)

`analytics.ts` loads gtag.js when the page says it is ready: on Build, at the first 3D frame (or when
the 3D fails); on other pages, at `load`. Then it waits for an idle moment (`requestIdleCallback`,
2 s timeout), and never later than 8 s after `load`. Events sent before then wait in `dataLayer`,
as they do today before gtag.js arrives. A visitor who leaves in those seconds sends nothing; on 4G
that is about 1.5 s, on slow 4G about 5 s.

### 5.3 Outlines in one batch (PF-05)

- Boxes that are still (not this step's, not hovered, not selected, not appearing) get no `<Edges>`
  of their own. Their outlines are merged into one line object per look (colour, opacity), rebuilt
  when the set of boxes or their colours change, not every frame.
- Boxes that change (this step, hovered, selected, appearing) keep their own `<Edges>`, so the
  highlight widths and the appear animation stay as they are.
- Hover and click still find the part: the meshes are unchanged; only outlines are merged.
- The batch uses the same line width as today (1). three's `LineSegments2` or a plain
  `LineSegments` with vertex colours both work; pick the one that looks the same in the shots.

### 5.4 Catalog details later (PF-06)

The CSVs don't change (CLAUDE.md: keep the columns). A small plugin in `vite.config.ts` gives two
virtual modules from `data/catalog*.csv`: the catalog without Spec and Notes (what `compose`, prices,
store links and the Budget page need), and an id → {spec, notes} map. Parts and Tools import the map
with a dynamic `import()` and show spec and notes once it arrives (a moment, on the same visit);
search on Parts includes them once loaded.

### 5.5 Rare pages lazy (PF-07)

Drawings, Cut list, Budget, Tools, Sources and Parts become lazy chunks. Setup, Explore and Build stay
in the shell, because visits land there (first visit, shared links, returning visitors). After the
page's content is shown and the browser is idle, the app prefetches the six page chunks and the 3D
chunk, unless the browser asks to save data (`navigator.connection.saveData`). A direct link to one
of the six pages pays one round trip more (0.17 s on 4G); that's accepted (open question 3).

### 5.6 Not planned, unless the numbers call for it

| Idea | Do it when |
|---|---|
| Instanced boxes (one draw per look instead of one per box) | PF-05 misses 45 fps at step 51, or field data (PF-08) shows phone orbits under 30 fps |
| A low-power 3D option (pixel ratio 1, no antialias, fewer outlines) | More than 1 in 10 phone orbits under 30 fps after PF-05 (PF-08) |
| `preserveDrawingBuffer: false` | Nothing in the app reads the canvas back (it was on from the first commit, likely for screenshots). Software WebGL can't show its cost; on phone GPUs it can cost a copy per frame. Try it if the owner's phone stutters (PF-09). |
| Swap drei for three's own OrbitControls and lines | Never for size alone: at most 8 KB |

## 6. Checking it

- **Size, in every build (PF-02).** A plugin in `vite.config.ts` reads the chunk graph at the end of
  `vite build`, gzips each chunk, adds up the budgets in §4.1 and fails the build when one is over,
  printing a table. CI already runs `npm run build`, so no change to `.github/` (mergecrew can't edit
  it). Budgets live in `scripts/budget.json`. Lowering a number is fine in any PR; raising one needs
  the owner's OK in the PR.
- **Time and frame rate, on demand (PF-01).** `npm run perf` runs the measurements in §2 against a
  production build and prints the tables. Too slow and noisy for CI; every PF PR pastes its before
  and after.
- **In the field (PF-08).** Below.
- **Real phone (PF-09).** The owner, with the mobile web check (MW-09).

## 7. Analytics

GA4 doesn't measure speed by itself, so the app sends two events. No new dependency: the
`web-vitals` library (about 2 KB) would give first paint and LCP, which take a few lines with
`PerformanceObserver`, and INP, which we don't need (changing steps takes under 100 ms). It can't
give the two moments that matter here, step text and first 3D frame.

| Event | When | Params |
|---|---|---|
| `page_timing` | Once per page load, when gtag.js loads | `page`, `fcp_ms`, `lcp_ms` (where the browser reports it), `content_ms` (Build: step text), `first_3d_ms` (Build), `js_kb` (our scripts' transfer size; 0 means cached), `net` (`4g`, `3g`… where the browser reports it, else `unknown`) |
| `orbit_fps` | Once per visit, after the first 2 s of turning the 3D | `fps`, `draws` (draw calls per frame), `step_index` |

Values are whole numbers, as everything `analytics.ts` sends. The existing `viewport` user property
splits phones from desktops. To see averages in GA4, the owner registers the `_ms`, `fps` and `draws`
params as custom metrics (PF-09); until then they show in Explorations as parameters.

## 8. Out of scope

Layout and touch (the mobile web plan), offline and installable app (#95), a CDN or server changes
(Caddy already serves zstd, HTTP/2 and HTTP/3, and year-long caching), image work (the only image is
the 1.1 MB share card, which pages don't load).

## 9. Open questions for the owner

**Owner's answers, 2026-12-03:** all recommended.

| Question | Recommended |
|---|---|
| 1. Targets for both 4G and slow 4G, or 4G only? | Both. Slow 4G is what a campground or a back road gives, and it is where today's 6 s shows. |
| 2. Load Google Analytics after the page is ready, losing visitors who leave in the first seconds (about 1.5 s on 4G, 5 s on slow 4G)? | Yes. Those visits are few, and the 3D comes 0.9 s sooner on slow 4G for everyone. |
| 3. Should the budget fail the build (blocks auto-merge), or only warn? | Fail. A warning in a CI log is never read; a failing build makes the PR say why it needs more. |
| 4. A direct link to Drawings, Cut list, Budget, Tools, Sources or Parts opens one round trip later (0.17 s on 4G). OK? | Yes. Visits land on Build, Setup and Explore; the other six are reached from the menu, by then already prefetched. |
| 5. Build a low-power 3D option now? | No. After PF-05 the slowest step reaches this test's ceiling. Decide with PF-08's field numbers and your phone (PF-09). |
