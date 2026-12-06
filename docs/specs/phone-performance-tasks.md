# Tasks: phone performance

The work for [phone-performance.md](phone-performance.md). Each task is one PR, mergeable on its own,
and leaves `main` working. Once the owner approves the plan, each task becomes a GitHub issue in a
milestone "Phone performance", label `phone-performance`, under one epic issue; status lives there
(ADR-0016).

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.**
- **Nothing looks different.** Same layout, same 3D, desktop and phone. Check `npm run shots`
  (desktop and the `-phone.png` shots from MW-01) before and after.
- **Numbers in the PR.** Paste the `npm run perf` lines the task's "Done when" names, before and
  after, three runs. Don't edit `scripts/budget.json`: only the owner changes it (#290). If your
  change misses a size target, say so in the PR and open an issue.
- **Mobile web first.** Where a task touches a file a mobile web task (epic #136) is changing, it
  waits for that task: see "Depends on".
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`.

| Id | Title | Depends on | Who |
|---|---|---|---|
| PF-01 | `npm run perf`: load times and frame rate on an emulated phone | — | mergecrew |
| PF-02 | Size budget checked by `npm run build` | — | mergecrew |
| PF-03 | Load Google Analytics after the page is ready | PF-01, #127 (MW-01) | mergecrew |
| PF-04 | Build: step text first, 3D in its own chunk | PF-01, PF-02, PF-03, PF-05, #130 (MW-04), #131 (MW-05) | mergecrew |
| PF-05 | 3D: one batch for the outlines of still boxes | PF-01, #130 (MW-04) | mergecrew |
| PF-06 | Catalog Spec and Notes load with Parts and Tools | PF-02, #133 (MW-07) | mergecrew |
| PF-07 | Six rare pages lazy, prefetched when idle | PF-02, PF-04, PF-06, #128 (MW-02) | mergecrew |
| PF-08 | Field timings in GA4: `page_timing` and `orbit_fps` | PF-03, PF-04 | mergecrew |
| PF-09 | Real phone check and GA4 custom metrics | PF-03 to PF-08 on dev, with #135 (MW-09) | owner |

PF-01 and PF-02 can start now: they touch no file the mobile web tasks change. Then PF-03 (after
MW-01) and PF-05 (after MW-04) in parallel; PF-06 after MW-07; PF-04 after MW-05 and PF-05; PF-07 and
PF-08 last.

## PF-01 `npm run perf`

Spec §2. A new `scripts/perf.mjs` and a `"perf"` script in `package.json`. Copy what you need from
`scripts/shot3d.mjs` (Chrome over the DevTools protocol, SwiftShader WebGL); don't edit `shot3d.mjs`
or `shots.sh` (MW-01 is changing them).

- Builds nothing itself: it expects `npm run build` done, starts `vite preview` on a free port, and
  stops it at the end.
- Phone: 390 × 844, dpr 3, `mobile: true`. CPU 4× (`Emulation.setCPUThrottlingRate`). Fresh
  profile and cache off for every load.
- Networks: `4g` (165 ms, 8.1 Mbit/s down, 1.35 up) and `slow4g` (562.5 ms, 1.44 down, 0.675 up),
  through `Network.emulateNetworkConditions`.
- Moments, from a script added with `Page.addScriptToEvaluateOnNewDocument`: first paint and LCP
  (`PerformanceObserver`), step text (`.steptitle` appears), first 3D frame (first call of the wrapped
  `drawElements`/`drawArrays`/`…Instanced` on both WebGL contexts), long tasks; JS bytes from
  `Network.loadingFinished` for scripts of our origin.
- `--gtag`: at the `load` event, load a 163 KB-gzip stand-in script from the preview server (write
  it into `dist/` and remove it after), because localhost never loads gtag.js and the live site always
  does.
- `fps` mode: on a Build step, a 4 s mouse drag on the canvas; frames per second and draw calls per
  frame.
- `next` mode: → key to the next painted step title, five times.
- Default run: Build at steps 4 (`tank-order`), 24 (`rough-check`) and 51 (`mattresses`), Setup and
  Budget, both networks; prints Markdown tables to paste in a PR. `--runs 3` prints the median.
- README: a line under Commands.

**Done when:** on `main`, three runs print numbers within 10% of spec §3.2 and §3.3: Build slow 4G
step text ≈ 5.0 s and first 3D ≈ 5.2 s (≈ 6.1 s with `--gtag`); step 51 ≈ 465 draw calls per frame.

## PF-02 Size budget in the build

Spec §4.1 and §6. A plugin in `vite.config.ts`, next to `purchases()`, with its logic in
`scripts/budget.mjs` (a plain function, unit-tested in `scripts/budget.test.mjs`) and the numbers in
`scripts/budget.json`.

- In `generateBundle`, it walks the chunk graph: the **shell** is the entry chunk plus everything it
  imports statically; **build-3d** is the chunk holding `src/scene/Scene.tsx` plus what it imports
  that isn't in the shell (today that is the whole Build chunk); each other lazy chunk is its own line.
  CSS is one line.
- Sizes are `node:zlib` gzip, level 9, in KB.
- Fails with `this.error` when a line is over its budget, or when any shell module is under
  `node_modules/three/`, `@react-three/`, or `three-stdlib`. Prints a table either way.
- Budgets start at today's sizes plus 1 KB, so `main` passes: shell 277, build-3d 264, CSS 9.
- README: a short "Size budget" section: what it checks, where the numbers are, "lowering is fine,
  raising needs the owner".

**Done when:** `npm run build` prints the table and passes on `main`; adding a 20 KB string to
`App.tsx` makes it fail with the shell line named (try it, then undo; say so in the PR); importing
`three` in `App.tsx` fails too.

## PF-03 Google Analytics after the page is ready

Spec §5.2. In `src/analytics.ts`, after MW-01 (#127) has changed its `viewport` property.

- A `pageReady()` export. Build calls it at its first 3D frame (or when the 3D fails); every other
  page counts as ready at `load`.
- gtag.js loads at `pageReady`, then `requestIdleCallback` with a 2 s timeout (or `setTimeout` 0
  where it doesn't exist), and never later than 8 s after `load`.
- Nothing else changes: `dataLayer` keeps the events sent before, the `webgl` user property is set
  as today.
- Tests for the timing rule (fake timers): loads at ready + idle, loads at 8 s without ready, loads
  once.
- README Analytics: "after the page is ready" instead of "after the page has painted".

**Done when:** with `npm run perf -- --gtag`, Build's first 3D frame on slow 4G is ≤ 5.3 s (today
6.1 s) and on 4G ≤ 1.55 s (today 1.66 s).

## PF-04 Build: step text first, 3D in its own chunk

Spec §5.1. After MW-04 (#130) and MW-05 (#131), which change the Build page's layout, and PF-05, which
changes the canvas contents.

- New `src/scene/Build3D.tsx`: the `<Canvas>` and everything in it, lazy-loaded. `BuildPage` passes
  what it needs as props (scene data, colours, handlers, the controls ref, the label elements).
- `BuildPage` is imported normally in `App.tsx` again. It and the modules it imports must not import
  `three`, `@react-three/*` or `Scene.tsx` (the PF-02 shell rule catches it). Types only is fine
  (`import type`).
- Start the 3D download in `App.tsx` as soon as the page is `build` (call the `import()` there), so it
  overlaps the first render.
- While it loads, the 3D box keeps its size and shows "Loading the 3D view…"; step rail, text, Mark
  done, Play, Read aloud, arrow keys and the MW-05 bottom bar work.
- `pageReady()` (PF-03) moves into `Build3D`'s first frame.
- Size: shell up by at most 10 KB (the owner adjusts `scripts/budget.json`; see #290).

**Done when:** `npm run perf`: Build step text on slow 4G ≤ 3.1 s (today 5.0 s) and on 4G ≤ 1.2 s
(today 1.29 s); first 3D frame no later than before this PR; build-3d ≤ 258 KB gzip; the `b-*.png`
shots look the same.

## PF-05 3D: one batch for the outlines of still boxes

Spec §5.3. In `src/scene/Scene.tsx` and the `shown.map(...)` in `BuildPage.tsx`, after MW-04 (#130).

- A `StillEdges` component: the outlines of every box that isn't this step's, hovered, selected or
  appearing, merged into one line object per colour and opacity. Rebuild it with `useMemo` when the
  boxes or their colours change; dispose the old geometry.
- `Box` gets an `edges` flag; still boxes render without their own `<Edges>`.
- Fixture outlines can stay as they are (26 per frame at step 51).
- A test that the merged geometry has 12 edges per box, at the box's corners.

**Done when:** `npm run perf -- fps`: step 51 ≥ 45 fps and ≤ 280 draw calls per frame (today 20 fps,
465); step 24 ≥ 35 fps (today 29); hover, click, this-step highlight and the appear animation work
as before; the `b-*.png` shots look the same.

## PF-06 Catalog Spec and Notes load with Parts and Tools

Spec §5.4. After MW-07 (#133), which changes the Parts table.

- A plugin in `vite.config.ts` gives `virtual:catalog` (every catalog row without Spec and Notes,
  in today's order: `catalog.csv` first, then the others by name) and `virtual:catalog-details`
  (id → `{ spec, notes }`). The CSV files and their columns don't change. Types in a `.d.ts`.
- `src/engine/catalog.ts` builds `CATALOG` from `virtual:catalog`; `spec` and `notes` leave
  `CatalogItem` and go on a `CatalogDetails` type.
- `PartsPage` and `ToolsPage` load the details with `import('virtual:catalog-details')` and show
  spec and notes when they arrive. Parts search includes them once loaded.
- `compose.test.ts` and the catalog tests still pass; a new test: every catalog id has a details
  entry and the other way round.

**Done when:** the shell line in the PF-02 table drops by at least 32 KB gzip (the catalog goes from
59 to about 25 KB); Parts shows the same specs and notes as before; Tools shows the same specs.

## PF-07 Six rare pages lazy, prefetched when idle

Spec §5.5. In `App.tsx`, after MW-02 (#128), PF-04 and PF-06.

- Drawings, Cut list, Budget, Tools, Sources and Parts become `lazy()` pages. Setup, Explore and Build
  stay as they are.
- After the page's content shows, on `requestIdleCallback`, prefetch the six page chunks and the 3D
  chunk with `import()`, unless `navigator.connection?.saveData`.
- The fallback while a page loads is one muted line, the same as Build's.

**Done when:** the shell is ≤ 235 KB gzip; each page chunk ≤ 15 KB; Setup content on slow 4G is no
later than before the PR; after the idle prefetch, switching to Drawings takes ≤ 100 ms at 4× CPU (by
`npm run perf` or a DevTools trace in the PR).

## PF-08 Field timings in GA4

Spec §7. In `src/analytics.ts`, `BuildPage.tsx` and `Build3D.tsx`.

- `page_timing`, once per page load, sent when gtag.js loads: `page`, `fcp_ms`, `lcp_ms`,
  `content_ms`, `first_3d_ms`, `js_kb`, `net`. Leave out a value the browser doesn't give.
- `orbit_fps`, once per visit: after the first 2 s of turning the 3D, frames drawn per second during
  those 2 s, `draws` from `renderer.info.render.calls`, `step_index`.
- Whole numbers only; no free text. Unit tests for both shapes.
- README Analytics: two rows.

**Done when:** on dev with `?ga_debug=1`, both events appear in GA4 DebugView with numbers (the owner
confirms in PF-09); tests pass; nothing is sent on localhost.

## PF-09 Real phone and GA4 metrics (owner)

With MW-09 (#135), once PF-03 to PF-08 are on dev.

- GA4 Admin → Custom definitions: add custom metrics for `fcp_ms`, `lcp_ms`, `content_ms`,
  `first_3d_ms` (milliseconds), `fps` and `draws` (standard).
- On your phone, on cellular with Wi-Fi off, in a private tab: open dev.claudedvan.com on Build. Note
  roughly when the step text and the 3D appear, and whether turning the 3D at step 51 (Mattresses)
  feels smooth. Same on claudedvan.com before the PF work is deployed, if you can.
- Comment on the epic with the phone model and what you saw; file anything slow as a `bug`.

**Done when:** the comment is on the epic and the six custom metrics exist in GA4.
