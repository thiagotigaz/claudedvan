# Tasks: print the binder

The work for [print-binder.md](print-binder.md) and [ADR-0022](../adrs/0022-print-binder.md).
Each task is one PR, mergeable on its own, and leaves `main` working. Once the owner approves the
plan, each task becomes a GitHub issue in a milestone "Print binder", under one epic, label
`print-binder`; status lives there (ADR-0016).

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **No new dependency.** The browser prints; no PDF library (ADR-0022).
- **Legibility is the acceptance test.** Nothing on paper under 8 pt (spec §3.5).
- **Screens don't change** unless the task says so. Print rules go in `src/print.css` (imported
  once in `src/main.tsx`) or in the binder's own components. In `styles.css` only a screen rule
  that must not reach paper changes, by becoming `@media screen and (…)` (PB-01: the dark theme
  and the phone `max-width` rules). The Wiring page's existing `@media print` block in
  `styles.css` stays where it is. The `css` size budget is tight: if the binder tasks together
  would pass it, shrink or stop and open an issue for the owner (never edit `scripts/budget.json`).
- **Print check:** from PB-03 on, run `npm run binder` with the dev server running. It must pass.
  Open `.shots/binder-*.pdf` and look at the pages you changed. Put the section PNGs you changed
  and the page count, before and after, in the PR.
- **Screen shots:** if a task touches a page (a Print link, the Build page), run `npm run shots`
  and look at the desktop and phone PNGs.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`.

| Id | Title | Depends on | Who |
|---|---|---|---|
| PB-01 | Ctrl+P prints every page cleanly | MW-02 (#128), MW-05 (#131) | mergecrew |
| PB-02 | The binder page: `#print`, options, page setup, cover, Setup button, analytics | PB-01 | mergecrew |
| PB-03 | `npm run binder`: print to PDF and check text size, overlaps and width | PB-02, MW-01 (#127) | mergecrew |
| PB-04 | Shopping list by store, and the Budget's Print link | PB-03, MW-07 (#133) | mergecrew |
| PB-05 | Cut list and tools, and their pages' Print links | PB-03, MW-08 (#134) | mergecrew |
| PB-06 | Wiring and plumbing runs | PB-03 | mergecrew |
| PB-07 | Steps, without pictures, and the Build page's Print steps link | PB-03, MW-05 (#131) | mergecrew |
| PB-08 | Move the step scene out of `BuildPage.tsx` (no visible change) | MW-04 (#130), MW-05 (#131) | mergecrew |
| PB-09 | Step pictures | PB-07, PB-08 | mergecrew |
| PB-10 | Drawings on paper: scale, text boost, turned pages | PB-03, MW-06 (#132) | mergecrew |
| PB-11 | Print it on a real printer and save it as PDF on phones | PB-04 to PB-10 on dev | owner |

PB-01 to PB-03 go in order: PB-03 is the test for the rest. Then PB-04, 05, 06, 07 and 10 can run
in parallel; each adds one section file under `src/print/` and one entry to the section list.
PB-08 can start as soon as MW-04 and MW-05 merge, in parallel with all of them.

## PB-01 Ctrl+P prints every page cleanly

Spec §2, §3.8.

- New `src/print.css`, imported in `src/main.tsx`, all inside `@media print`.
- Hide: the top menu and the More sheet (MW-02), the share banner and notices, `.sheet-tools`,
  swap dropdowns, Mark bought, the Build page's play bar, view buttons, Show box and bottom bar
  (MW-05), the Drawings page's layer and slider controls.
- Force the light theme tokens in print, whatever `prefers-color-scheme` says.
- Show the build name and van at the top of the printed page (the brand line stays, the nav goes).
- Build page: the grid and step panel stop being fixed-height scroll boxes in print, so the whole
  step prints.
- Wide tables wrap instead of cutting off columns (Budget's "Needed at").
- Tools: every group prints. The Tools page opens all groups on `beforeprint` (inside
  `flushSync`, so they render before the print snapshot) and restores the open one on
  `afterprint`.
- A print-only line at the end of each page: "For the whole build on paper, use Print the binder
  on the Setup page."
- Look through the phone rules from Mobile web: any `@media (max-width: …)` rule that must not
  reach paper becomes `@media screen and (max-width: …)`.
- **Done when:** headless Chrome print-to-PDF (Letter) of Build, Budget, Cut list and Tools shows
  no menu, buttons or dropdowns; Budget's last column is on the page; Tools has every group; the
  Build step's text isn't cut off. Screens look the same in `npm run shots`. PR shows page 1 of
  each before and after.

## PB-02 The binder page

Spec §3.1, §3.2 (cover), §3.3 (cover), §3.4, §5.

- `src/pages/BinderPage.tsx`, sections in `src/print/`. Add `print` to `PAGES` in `App.tsx`
  with a flag that keeps it out of the menu; `#print` and `#print/<ids>` open it; ids are the
  fixed list `cover, shop, cut, tools, steps, wiring, drawings`. The page gets the `project` of
  the build being shown (`viewing`), so a previewed shared build prints too.
- A section list in `src/print/sections.ts`: id, title, component, and when it's available. Only
  sections that exist are listed, so this PR adds only the cover and each later task adds its
  section. No placeholders.
- Options (spec §3.1): section checkboxes, Steps (All, Not done yet, One phase), Pictures,
  "About N pages" (each section's laid-out height ÷ 9.8", rounded up per section), the Print
  button (`window.print()`), the phone hint. Steps and pictures are saved with `useStored` under
  `camper-workbench.binder`.
- The cover (spec §3.3): name, van, date, what's picked, totals, Read first, contents, the prices
  line.
- Page setup (spec §3.4): `@page` Letter, margins, margin boxes for build name, van, date and
  "Page n of N". The build name goes in through a `<style>` element with the name escaped as a
  CSS string. `@page :first` has no margin boxes. While the page is open, `document.title` is
  "<build> — binder — <date>"; it's restored on leaving. Check in Chrome that its own
  headers and footers don't print on top of the margin boxes; if they do, the hint says to turn
  them off.
- Date format "Dec 3, 2026", from the visitor's clock.
- A **Print the binder** button on Setup in "My builds, share and save", linking to `#print`.
- Analytics: `binder_print_clicked` with `sections`, `steps`, `pictures` (spec §5), sent with
  `track()`, and its row in the README Analytics table. README gets a short
  "Print the binder" paragraph.
- **Done when:** `#print` shows the options and the cover at paper width, at 1400 px and at
  390 px; Print opens the print dialog; a print-to-PDF of the cover is one page with no header or
  footer; nothing on it is under 8 pt; the menu doesn't list the page; the event fires once per
  press with no build data (a test like those in `analytics.test.ts`). The header and page
  numbers are checked in PB-04, the first task with a second page.

## PB-03 `npm run binder`

Spec §4. Takes the place of `npm run shots` for paper.

- `scripts/print.mjs`, the same DevTools approach as `scripts/shot3d.mjs` (factor the shared
  Chrome start-up into a small module if that keeps both short; MW-01 changes `shot3d.mjs`, so
  this waits for it). Add `"binder": "node scripts/print.mjs"` to `package.json`.
- Seeds one sample build at a time through `SEED` (as `scripts/shots-builds.json` does), one
  seed file per build: the family build and a couple build. For each, opens `#print` with every section, waits for
  `document.documentElement.dataset.binder === 'ready'` (the binder page sets it when its
  sections, and later its pictures, are done), then under `Emulation.setEmulatedMedia({ media:
  'print' })` at paper width:
  - `SMALL`: every visible text under 8 pt. HTML: computed font size × 0.75. SVG text: font size
    × the element's screen CTM scale × 0.75.
  - `OVERLAP`: text boxes that overlap inside one `svg` or one picture's tag layer.
  - `WIDE`: any element wider than 7.25".
  - `Page.printToPDF` with `preferCSSPageSize: true` → `.shots/binder-<build>.pdf`, `PAGES
    <build> <n>` from the PDF's page objects.
  - A screenshot of each section → `.shots/binder-<build>-<section>.png`.
  - Exits non-zero on any SMALL, OVERLAP or WIDE.
- A line in CLAUDE.md Commands and in the README next to `npm run shots`.
- **Done when:** `npm run binder` runs against the cover from PB-02, writes both PDFs and PNGs,
  and fails if a cover font is set to 7 pt (try it, then put it back).

## PB-04 Shopping list by store

Spec §3.3 "Shopping list by store".

- `src/print/shopping.ts`: `shoppingByStore(project)` → groups (preferred stores with lines,
  most lines first; Other stores sorted by name; No store yet; Buy later), lines in step order,
  subtotals. `itemNumber(url)` → Home Depot Internet number, Amazon ASIN, Lowe's item number,
  or none. Store names from `store()` in `src/components/Buy.tsx` (move it to `src/engine/` if
  importing a component file from engine code is awkward). Vitest tests for both, including that
  the grand total equals the Budget's planned total for every sample build.
- `src/print/ShoppingSection.tsx`: the table, checkboxes, links, "(estimate)", bought ticks.
- A **Print** link in the Budget page head to `#print/shop`.
- **Done when:** the family build's list prints grouped by store with every Budget line once,
  totals match the Budget, item numbers show for Home Depot and Amazon lines, pages after the
  cover show the build name and "Page n of N" in Chrome's PDF, `npm run binder` passes.

## PB-05 Cut list and tools

Spec §3.3 "Cut list" and "Tools".

- `src/print/CutSection.tsx`: boards at the catalog's `Length In` for each stock (96 in, 8 ft,
  if none, as `compose` buys), `packBoards` as on the Cut list page, one ☐ per board, the board
  count matching the shopping list; then the parts tables. Reuse the cut bar from the Cut list page (MW-08's
  short-piece rule) instead of a second copy.
- `src/print/ToolsSection.tsx`: every group and tool from `toolsFor(project)`, owned ticks from
  `camper-workbench.tools.owned`, the totals.
- **Print** links on the Cut list and Tools page heads to `#print/cut` and `#print/tools`.
- A test that the board count per stock in the cut section equals the shopping list's quantity
  for that stock's item, for every sample build.
- **Done when:** both sections print for the family build with every tool and every board, no
  cut label clipped, `npm run binder` passes.

## PB-06 Wiring and plumbing runs

Spec §3.3 "Wiring and plumbing runs".

- `src/print/runs.ts`: `runSheet(project)` → tables by system in `SYSTEM_LABEL` order, the ends
  (fixtures) with height, forward and across in inches (side from the sign of `x`, driver side
  negative), totals per cable or hose with the shopping line's quantity. Tests: every run and
  every fixture appears once; lengths match `run.ft`.
- `src/print/RunsSection.tsx`, inches with `fmtIn`.
- **Done when:** every run and end of the family build prints (39 runs and 37 ends on
  2026-12-09), grouped by system, `npm run binder` passes.

## PB-07 Steps, without pictures

Spec §3.3 "Steps". The picture slot is empty until PB-09.

- `src/print/StepsSection.tsx`: phase pages with the phase note, step count and hours; each step
  with number, phase, title, done box or ✓, hours and tools, why, done first, instructions, the
  layout marks table on the layout step (reuse `LayoutTable`'s rows, printed with ☐, not its
  buttons), the check box, the buy list.
- The Steps choice: all, not done yet (`recipe.done`), one phase.
- A **Print steps** link in the Build page's step panel to `#print/steps`.
- **Done when:** the family build prints all its steps (64 on 2026-12-09) in 6 phases, each phase
  on a new page, no step title alone at the bottom of a page; "Not done yet" with three steps
  marked done prints three fewer; `npm run binder` passes.

## PB-08 Move the step scene out of the Build page

ADR-0022 consequence. No visible change.

PF-04 already moved the `<Canvas>` into `src/scene/Build3D.tsx`; what is left in
`BuildPage.tsx` is the camera views, what a step shows and its labels. The shell and the new pure
files never import `three`, `@react-three/*` or `src/scene/Scene.tsx` (PF-02).

- `src/scene/views.ts`: the camera positions (`VIEWS` and `VIEW_KEYS` in `BuildPage.tsx`).
- `src/scene/stepParts.ts` (pure): what the 3D draws for a step (solids, surfaces, runs,
  fixtures, anchors) and its visibility and highlight rules, given `project`, the step, and the
  Build page's toggles.
- `src/scene/stepLabels.ts`: the label list the Build page builds today (`labels`, the
  `spot`/`want` rules, the grouping of runs past 8), as a pure function with tests (the layout
  step's labels name real parts; the wires step groups runs by system).
- `src/scene/StepMeshes.tsx`: the meshes part of `Build3D` (shell lines, boxes and `StillEdges`,
  surfaces, runs, fixtures, anchors, `LabelProjector`); `Build3D` keeps the `<Canvas>`, lights
  and `OrbitControls` and renders it. It stays in the lazy build-3d chunk.
- `src/scene/stack.ts` (pure): the tag stacking loop of `LabelProjector` (`Scene.tsx`) as
  `stackTags(tags, gap)`, so PB-09 stacks printed tags the same way.
- `BuildPage.tsx` uses all of these.
- **Done when:** `npm run shots` Build PNGs are the same as before (put a few side by side in the
  PR), tests pass, `BuildPage.tsx` is shorter by the moved code.

## PB-09 Step pictures

Spec §3.6.

- `src/print/StepPictures.tsx`, loaded with `lazy()` only when pictures are on: one hidden
  `<Canvas>` at 1600 × 900 px, `dpr` 1, `preserveDrawingBuffer`, `frameloop="demand"`. For each
  step in range: set the scene (`StepMeshes` with `stepParts`, the step's view from
  `src/scene/views.ts`), wait two frames, `canvas.toBlob('image/jpeg', 0.85)`, record each label's projected position as a
  percentage of the image (labels off the image are dropped), then the next step. Keep blob URLs
  by step id; revoke them on leaving; redo only when the build changes.
- The step page shows the `<img>` at 7.25" × 4.1" with the tags laid over it as HTML at 9 pt,
  stacked the way `LabelProjector` stacks them.
- The Print button shows progress and waits; `dataset.binder` becomes `ready` after the last
  picture. "Picture not ready" if printed earlier.
- No WebGL or a lost context: no pictures, the one-line note, and the binder still reaches
  `ready`.
- **Done when:** `npm run binder` passes with pictures for both builds and prints how long the
  pictures took; ten pictures picked across the phases show what their steps say (put them in
  the PR); with WebGL turned off (`--disable-webgl`), the binder prints without pictures.

## PB-10 Drawings on paper

Spec §3.3 "Drawings", §3.5.

- `src/print/drawScale.ts`: `printScale(bounds, area)` → n (whole numbers, halves below 4) and
  `textBoost(minText, n)` → boost ≥ 1. Tests with the five views' bounds for every sample build
  with a bunk bed.
- Each view exports its smallest text size next to its bounds (Side 1.3, others 1.5, Corner and
  Floor times their `K`).
- `ScaleCtx` composes: `CornerView` and `FloorView` provide `K × useContext(ScaleCtx)`.
  `Levels` and any other fixed label offset or gap in `prims.tsx` scale with `k`.
- `src/print/PrintSheet.tsx`: fixed viewBox = bounds, size in inches at 1:n, no zoom, the 12"
  grid only, 0.25 pt; line weights from spec §3.5; plywood hatch in print; the title strip,
  caption, legend and a 12" scale bar. Turned a quarter turn counter-clockwise on its page.
- `src/print/DrawingsSection.tsx`: the five views, one per page; off with the reason for builds
  without the bunk bed.
- **Done when:** `npm run binder` shows no SMALL or OVERLAP in drawings for the family build; the
  PR gives each view's computed scale and boost (spec §3.5 expected about 1:17 for Side, labels
  about 10 pt, from the bounds of 2026-12-03); a grayscale look at the side page
  (`filter: grayscale(1)`) still tells lumber from plywood; the Drawings page on screen is
  unchanged in `npm run shots`. If a boost makes labels collide, fix the view (spec §3.5), not
  the size.

## PB-11 Print it and save it as PDF (owner)

On the dev site, the family build:

- From a computer, print the whole binder on the garage printer, on Letter. Tape the Side
  drawing and the first cut list page on the wall; read the labels from arm's length. Take the
  shopping list to a store.
- On an iPhone (Safari) and an Android (Chrome): Setup → Print the binder → Print → save the
  PDF. Open it, tap a store link, check the pictures and page numbers.
- File anything wrong as a `bug` issue in the milestone, with a photo of the page.

Open questions for the owner are in the spec, §7.
