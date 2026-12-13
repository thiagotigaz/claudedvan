# Camper Van Workbench

A local app for planning a camper van build, step by step, in 3D, with prices.

You pick a van and one module for each part of the build: floor, walls, roof fan, bed, under the
bed, galley, batteries, solar, heat, hot water, wiring, speakers, plumbing. The app then gives you:

- the build order, with every step in sequence (walls stay open until every wire and pipe is in and tested),
- a 3D view of the van at each step, where you can click any part, wire or pipe for its price,
- a cut list and a priced shopping list, in the order you need to buy things.

Swap a module and everything updates. A build is a small piece of JSON, so it can be shared.

> **An experiment, not build advice.** claudedvan ("Claude'd van") is planned and written almost
> entirely by AI: Claude, and the agents of [mergecrew](https://github.com/mergecrew/mergecrew),
> which open most of this repo's pull requests. Dimensions marked `estimate` are not
> manufacturer specs, prices drift, and nothing here has been checked by an electrician, an
> engineer or a van upfitter. Before you cut, drill, wire or hang anything, check it against the
> manufacturer's documents and ask a qualified person. See [Disclaimer](#disclaimer).

## Run it

```sh
npm install      # first time only
npm run dev      # then open http://localhost:5173
```

```sh
npm test         # engine and geometry tests
npm run typecheck
npm run build    # production build into dist/
npm run shots    # screenshot every page into .shots/ (dev server must be running)
npm run perf     # load times and frame rate on an emulated phone (run npm run build first)
npm run deploy   # test, build and publish to https://claudedvan.com
```

The live site is a static build: each visitor's build lives in their own browser. Marking items
bought writes `data/purchases.csv`, so it only works under `npm run dev`.

## Size budget

`npm run build` checks the gzip size (level 9, each chunk on its own) of four things and prints a
table either way: the shell (the entry chunk and its static imports), build-3d (the 3D scene and
what only it loads), every other lazy chunk (`lazy` in the file, 25 KB each, or its own line), and
the CSS. It also fails if any
three.js module (`three`, `@react-three/*`, `three-stdlib`) is in the shell. If a line is over,
the build fails and names it. The numbers are in `scripts/budget.json` and the logic is in
`scripts/budget.mjs`.

Each budget keeps roughly 25–40% headroom over the current size, so ordinary features fit and the
check only catches real regressions (a big dependency, three.js leaking into the shell). Only the
owner changes `scripts/budget.json`, up or down: a PR that makes a chunk smaller leaves its budget
alone, and a PR that needs more room stops and opens an issue for the owner instead.

## Pages

- **Build**: every step in order, grouped by phase. The 3D view shows the van as it is after
  that step, with the step's parts outlined. Click a part, wire or pipe to see what it is, what
  it costs and which step builds it. Arrow keys move between steps. "Under the van" shows the
  backing plates. Links: `#build/<step>/<view>`; Back and Forward walk the steps.
- **Setup**: a first-time visitor starts on a "Pick your van" step, then sees the full page. Pick a sample, a van, and a module per slot, then the colours and finishes of the walls, cabinets and the rest (paint, stain, clear coat; the van's own paint for the outside). Each option shows how the whole build's
  price changes with it. Open a module's options to change its dimensions. Copy the build as JSON, or
  paste one in to load it. Your build is saved in this browser.
  **Builds to start from:** the "Start from a build" fold shows cards, the gallery builds the owner
  picked (`src/gallery/`) and then the samples, with a van filter. Each card shows the van, price,
  seats and how many it sleeps; "Look around" opens the build read-only on every page and "Start
  from this" adds it to your builds. The old link `#explore` opens the cards. To get a build of
  yours in the gallery, use "Submit to the gallery" (see [Adding a gallery build](#adding-a-gallery-build)).
  **Compare builds:** the Compare tab shows two or three builds side by side (yours, your other
  saved builds or the samples): what each one costs, what only one of them has, and what differs.
  "Only what differs" is on at first, and your choices are kept in this browser. Compare has its
  own address, `#compare`, and Back returns to "Plan the build". The Van row of "At a glance" is
  a picker: any build can be tried on any van (its modules and options stay, the van's own
  measurements apply), and "Save as a new build" keeps the result as a build of its own.
  **Build files:** in My builds, "Download" saves one build as `<name>.claudedvan.json` and
  "Download all" saves every build in `claudedvan-builds-<date>.json`. Unlike a share link, a file
  keeps the finished steps, swapped parts and finishes (colours), so it is the backup and the way to
  another browser. "Open a file" adds every build in one (or a build from "Copy as JSON"), checked
  like a share link; a swapped part or a colour that is not known here is dropped, with a note.
  A file also carries each build's purchases (an optional `purchases` field; the format is still
  `v: 1`, so older files open with none), and "Open a file" stores them under the new build. A bad
  purchase refuses the whole file. Files up to 4 MB open. Budget reminds you to download a build
  with purchases once it has not been downloaded for 14 days (the day is kept in this browser).
  A file also keeps the build's weekend calendar settings (an optional `calendar` field in the
  build; the format is still `v: 1`, so older files open without it, and a bad field is dropped
  rather than refusing the file). A share link never carries them.
  Code: `src/builds/file.ts`.
- **Drawings**: dimensioned side, rear, top, corner and floor drawings of the lifting-bunk bed.
- **Wiring**: the build's one-line diagram as a tree of 12 V, Charging and 120 V parts. Every
  circuit is a row with its wire, run length, draw, fuse and voltage drop, and a pip for pass,
  warning or fail. Tap a row for what to write on both ends of the wire, where it runs from, the
  step that pulls it and the limits used. Link: `#wiring`; also on the `wires` and `power-connect`
  steps. A drawing of the parts (boxes and wires, colour plus ✓ ▲ ✕ for status) sits above the
  rows; a tap on a box or a wire scrolls to its part of the rows and opens it. A build without
  Electrical rough-in shows a one-line note. Code: `src/pages/WiringPage.tsx`,
  `src/components/OneLine.tsx`, `src/components/WiringDiagram.tsx`, no three.js.
- **Cut list**: every part with its size, and how the cuts pack onto boards.
- **Budget**: the shopping list, priced from the catalog, grouped by phase or category.
- **Tools**: every tool your build's steps call for, by kind (cutting, drilling, measuring, the van's
  steel, electrical, plumbing, finishing, safety), with the step that first needs it, cheaper
  stand-ins (a circular saw for the track and miter saws), and buying options from
  `data/catalog-tools-*.csv`. Tick what you own; the totals are what is left to buy. Steps name
  tools by id (`tools: ['jigsaw']`); the list is in `src/tools/index.ts`.
- **Sources**: for each van, every dimension that links to a published or builder source, with its
  source kind, and how many of the van's numbers are still estimates.

## Voice-over

On the Build page, tick **Read aloud** next to Play. A woman's voice reads each instruction, and
Play waits for her to finish before moving on. The recordings are made ahead of time with
ElevenLabs, so the public site only serves mp3 files and never sees the API key. Only that one voice
is ever used: a text without a recording, like one that changed with your own dimensions, stays
silent and Play moves on with its timer. `npm run voice` records every sample build on every van.

Put the key in `.env` in the project folder (it is not in git):

```sh
ELEVENLABS_API_KEY=...
ELEVENLABS_VOICE_ID=...   # optional: the voice you picked from the preview
ELEVENLABS_MODEL=...      # optional: eleven_multilingual_v2 if left out
```

```sh
npm run voice -- --dry-run   # characters and files this run would cost, calls nothing
npm run voice -- --preview   # one layout instruction in 4 female voices, in public/voice/preview/
npm run voice                # every recording that is missing, into public/voice/
npm run voice -- --list      # every text, its file name, and the words sent
```

ElevenLabs charges per character sent. All three sample builds come to about 18,000 characters;
the dry run prints the exact number. Each file is named by a hash of the voice, the model and the
words, so running it again only pays for texts that are new or changed. A new voice or model
records everything again.

`public/voice/` is not in git. Run `npm run voice` on the machine you deploy from before
`npm run deploy`, or the site goes up without recordings and uses the browser's voice.

## Analytics

`src/analytics.ts` sends anonymous usage statistics to Google Analytics 4. It is the only file that talks to `gtag`; everything else calls `track(event, params)`.

- **Where:** only https://claudedvan.com. https://dev.claudedvan.com sends only with `?ga_debug=1`, to GA4 DebugView. Localhost, `npm run dev` and the tests send nothing.
- **How:** gtag.js loads from Google after the page is ready; if it is blocked, nothing changes. No Google signals and no ad personalization, and ad storage is denied.
- **What:** page views (sent by the app on each page and each Build step you stop on), and the events below. Values are ids, counts and short strings, never free text or your build. A share link carries the whole build in its hash, so every hit goes out with a `page_location` cut down to the page and the step (`https://claudedvan.com/#build/layout`).

| Event | When | Params |
|---|---|---|
| `van_selected` | A van is picked | `van_id`, `make`, `source` (`picker` or `setup`) |
| `sample_selected` | "Start from this" on a sample card, on Setup | `sample_id` |
| `build_created` | A build is added: "Start from this" on a sample or gallery card on Setup, "Use this build" on a shared build, "Start from this build", "New build", Duplicate or "Open a file" in My builds (one event per build in the file), or "Save as a new build" under a Compare column on another van | `source` (`sample`, `share`, `gallery`, `new`, `copy`, `file` or `compare`) |
| `build_switched` | Another build is opened in My builds | |
| `build_deleted` | A build is deleted in My builds and not undone (sent when the 10 s Undo closes) | |
| `build_file_downloaded` | "Download" or "Download all" in My builds, or "Download" in Budget's reminder | `count` (builds in the file) |
| `build_file_opened` | A file is picked with "Open a file" | `valid` (`yes` if its builds were added, else `no`), `count` (builds added) |
| `gallery_build_opened` | "Look around" on a card on Setup | `build_id` (the gallery or sample id), `kind` (`gallery` or `sample`) |
| `explore_filtered` | The van filter in Setup's "Start from a build" fold changes | `van_id` (`all` for all vans) |
| `gallery_submit_clicked` | "Submit to the gallery" is pressed on Setup | `van_id`, `link_in_body` (`no` when the link was too long and went to the clipboard) |
| `module_changed` | A part of the build is swapped on Setup | `slot`, `from_option`, `to_option` |
| `finish_changed` | A finish material is picked on Setup | `group`, `material` |
| `setup_section_opened` | A Setup section opens | `section` |
| `wiring_viewed` | A Wiring section is opened or its segment tapped, or a box or wire of the drawing is tapped | `section` (`12v`, `charging`, `120v`), `from` (`diagram`, `list`) |
| `build_step_viewed` | You stop on a Build step for 1.5 s | `step_index`, `step_id`, `phase`, `method` (`arrow`, `key`, `picker`, `link` or `play`) |
| `model_orbited` | First drag of the 3D view on a step | `step_id` |
| `page_timing` | Once per page load, when gtag.js loads | `page`, `fcp_ms`, `lcp_ms`, `content_ms` (Build), `first_3d_ms` (Build), `js_kb`, `net`. Values are whole numbers; a value the browser doesn't report is left out |
| `orbit_fps` | Once per visit, after the first 2 s of turning the 3D view | `fps`, `draws`, `step_index` |
| `part_clicked` | A part, wire or pipe is clicked in 3D | `part_id`, `step_id` |
| `voice_played`, `voice_paused` | Play or pause with Read aloud on | `step_id` |
| `slider_used` | The bunk slider moves, once per step | `step_id` |
| `part_slid` | A moving part is tapped in 3D, or "Open all" / "Close all" is pressed (one event for each part that changed) | `mover_kind` (`slab` for the slab, `drawer` for drawers and the fridge tray), `state` (`open` or `closed`, where it is going), `via` (`tap` or `all`) |
| `setup_view_changed` | The Above / Rear doors tab on the Setup map is changed | `view` (`above` or `rear`) |
| `setup_open_toggled` | The Closed / Open switch on the Setup map is changed | `state` (`open` or `closed`, where it is going) |
| `purchase_recorded` | A new purchase is saved on Budget (not an edit or a delete) | `kind` (`plan`, `other` or `extra`), `partial` (`yes` or `no`). No money, name, store or note is sent |
| `purchases_file` | A CSV is downloaded, the shopping list is downloaded, or a CSV is imported on Budget | `action` (`export`, `list` or `import`), `valid` (`yes` or `no`, import only). No file contents, names or money are sent |
| `compare_opened` | Compare is shown | `source` (`tab`, `address` for `#compare`, `my_builds` or `explore`, for the buttons in My builds and on an opened card), `builds` (`2` or `3`) |
| `compare_changed` | A choice in Compare changes | `what` (`build`, `added`, `removed`, `differences` or `van`), `build` (`A`, `B` or `C`), `kind` (where a picked build comes from: `current`, `saved`, `sample` or `gallery`), `on` (`yes` or `no`, for `differences`), `van_id` (the van picked in a column, for `van`). No build name, build id or JSON is sent |
| `buy_link_clicked` | A store link is clicked | `item_id`, `store`, `page`, `step_id` on Build |
| `share` | A share link is copied | `method`, `content_type` |
| `shared_build_opened` | A share link is opened | `valid` |
| `build_json_copied`, `build_json_loaded` | The build JSON is copied or loaded | |
| `outbound_clicked` | Any other link off the site | `domain`, `page` |
| `app_error` | A crash, a failed promise, a page that broke, or WebGL lost | `kind`, `message` (100 characters, links removed) |

| User property | When | Values |
|---|---|---|
| `viewport` | On load | `phone` (under 700 px), `tablet` (700 to 1100 px, 1100 included), `desktop` (over 1100 px) |
| `webgl` | On load | `yes` or `no` |
| `builds` | On load and when the count changes | How many builds this browser keeps: `1`, `2`, `3-5` or `6+` |

## How it is built

```
src/engine/    types, compose (recipe to project), layout (top-down footprints), catalog loader, describe (click info), tests
src/vans/      one file per van model: bare shell dimensions
src/modules/   one file per module: options, geometry, steps, parts, shopping list
src/recipes/   sample builds
src/gallery/   builds the owner picked, shown as cards on Setup, one file each, checked and composed by gallery.test.ts
src/finishes/  finish groups' materials, palette and resolve (pure logic, no React)
src/model/     geometry of the bunk bed and the shell, used by the modules and the drawings
src/scene/     3D components
src/views/     2D drawing views
src/pages/     Build, Setup, Drawings, Cut list, Budget, Sources
data/          catalog*.csv (prices, shared, one file per area), purchases.csv (what this build has bought)
```

**Van profile**: the bare steel shell. Each number has a `source`: `spec` (published),
`estimate` (a guess until measured), `measured`, or `design` (a choice). Measure every estimate
on the real van and change it on the Setup page or in the profile file.

**Module**: fills one slot. It declares its options, then, given the shell, returns:

- `steps`, each in a phase with an `order` and the steps it `needs`,
- `solids`, `surfaces`, `runs` and `fixtures` for 3D, each tagged with the step that builds it,
- `bom` lines that point at catalog ids, with quantities computed from its geometry,
- `parts` for the cut list, and `checks`,
- `holes` it drills through the floor steel, so the van maker's no-drill zones can be checked,
- `loads` it draws from the battery each day, for the energy budget; a battery bank sums them in
  `settle`, which runs once every module has contributed. A load with `acW` runs through the
  inverter: a bank leaves it out of the daily energy when its inverter is too small or missing, and
  the `inverter-size` check says so,
- `facts`: numbers it reports for comparing builds (`freshGal`, `greyGal`, `powerDays`,
  `usableWh`), from `build` or from `settle`; `compose` merges them into `Project.facts`, `{}` when
  no module reports any,
- `solids` may carry `mover: <id>`, and `movers` (`Contribution.movers`) declare each moving part's
  closed travel in inches. `compose` fills in `module` and collects them in `Project.movers`;
  `placed(solid, project, open)` in `src/engine/movers.ts` shifts a box by `fraction × travel`. A
  duplicate id, a bad step, an unknown mover tag or a mover with no solid goes into `problems` through
  `moverProblems`. The kitchen slab, every drawer and a chest fridge's tray are movers, drawn
  closed. On Build, tapping one slides
  it (`BuildPage` keeps a fraction per mover, not saved, and `Build3D` moves each mover's group);
  `placed(s, project, 1)` gives its open box in tests. `compose` also adds the checks
  `open-<mover id>` (the fully open part hits no furniture) and, for parts that open into the aisle,
  `aisle-<mover id>` (the clear width beside it, a number to read, never a fail).

Modules talk to each other through fixtures. The bed, galley and fan ask for a USB socket, a fridge
feed or a water stub at a point. The electrical and plumbing modules route a run to every one of them.

**Layout options**: the electrical bay goes behind either rear wheel well, with the wire chase on
its wall, the other wall or both. Wires reach the other wall over the ceiling and pass over the
sliding door opening, never through it. Water runs low along the wall the tank is on, rises over a
wheel tub only where it has to, and crosses the van only under the floor, in a rib valley. Hot lines
start at a water heater when there is one. A bathroom goes on either side, right ahead of the bed
or at the front by the bench; its checks catch the sliding door, a narrow aisle, or landing on the
galley. A build-wide check fails if any socket, stub or cabinet stands in the sliding door opening.
`layout(project)` in `src/engine/layout.ts` returns the floor plan as labeled rectangles.

**Van maker's manual**: a profile can carry `manual` (`VanManual` in `src/engine/types.ts`): rules
from the maker's upfit manual, each tied to a step id and a page, which `compose` adds to that step
whenever the build has it; and floor zones not to drill (over the fuel tank), measured from the B
pillar. `src/engine/manual.ts` marks the zones at layout, adds the maker's drilling care to every
step whose holes fall inside one, and adds the "Floor holes clear of the fuel tank" check. The
Transits use Ford's BEMM (`src/vans/fordTransitManual.ts`, notes in `docs/vans/transit-ford-manuals.md`).

**Safety rules**: `SAFETY_RULES` in `src/safety/rules.ts` are instructions tied to a step id and to
what the build has (a battery bank, 120V branches, propane, a bed, floor holes). `compose` adds
them to the steps after the van maker's rules, through `applySafety` in `src/safety/apply.ts`.
Each one carries its sources (`cite`), never in its text.

**Phases** are fixed: prep, floor, rough-in, close, furniture, finish. Every step sits in one of
them, so wiring always comes before the panels. `compose` sorts the steps and reports any step that
needs something later.

**Check groups** are fixed too (`CHECK_GROUPS` in `src/engine/types.ts`): `safety`, `electrical` and
`fit`. A check may carry a `group`; one with none counts as `fit`. It may also carry `sources`, the
rules it is measured against (`Cite`: a name, a section and a link). Nothing reads either yet, so
the lists look the same.

**Recipe**: a van id, a module id per slot, changed values keyed `<module>.<option>`, and a
contingency percent.

### Add a van

Copy `src/vans/transit-148-hr.ts`, change the numbers and sources, and set `make`, `wheelbase` and `roof` so it lands in the right group of the Setup van picker; `src/vans/index.ts` finds it automatically. For the research steps, what each number means, where to find body builder guides, and the PR checklist, see [`docs/vans/README.md`](docs/vans/README.md). A Transit profile sets `paints: FORD_TRANSIT_PAINTS` (from `src/vans/paints/`, listed in [`docs/vans/transit-paints.md`](docs/vans/transit-paints.md)); a van with no maker's paint list leaves `paints` out.

### Add a module

Copy the closest file in `src/modules/`, give it a new `id` and the same `slot`, and list it in
`src/modules/index.ts`. Then:

- reuse the shared step ids other modules depend on: `layout`, `floor-insulate`, `floor-ply`,
  `floor-vinyl`, `wells`, `rivnuts`, `insulate`, `wires`, `rough-check`, `furring`, `wall-panels`,
  `ceiling-panels`, and the three steps the finishes add: `wall-finish`, `finish-parts`,
  `finish-touchup` (they come from the finish stage in `src/engine/finishes.ts`, not from a module),
- the finish group ids (`FINISH_GROUPS` in `src/engine/types.ts`) are fixed too: `walls`, `ceiling`,
  `cabinet-boxes`, `cabinet-fronts`, `counters`, `bed-frame`, `exterior`; no part id may equal one,
- tag every part that shows with the walls closed with a finish group: `boxes().as({ finish })` (or
  `finish` on a `Surface`). `at()` clears the tag and `as()` replaces it, so call `as` again after
  each `at`. A part that belongs to no group (an appliance, structural metal) goes on the allow-list
  in `src/engine/compose.test.ts`, with the reason,
- put any new item in `data/catalog.csv`, or in a new `data/catalog-<area>.csv` with the same header
  (every `data/catalog*.csv` is read; ids must be unique across files),
- a powered fixture says what it draws: any fixture with a `cable` and a `dc`, `ac` or `main` system
  sets `draw` with `amps` (peak current, not the daily average in `loads`), `source` (`spec` or
  `estimate`), `ref` (the manual or spec sheet page, required for a `spec` draw), `fuse` where the
  maker names one, and `drop` (10 for lights, 3 for everything else). A test fails without it.
- the power system's ratings go in `power` parts (`PowerPart` in `src/engine/types.ts`), published by
  the power, solar and climate modules. `compose` hands them, the runs and the fixtures to
  `circuits()` (`src/electrical/circuits.ts`), which returns `Project.circuits`: per branch the wire,
  the run's length, amps, fuse (the maker's or sized) and voltage drop, plus the battery and
  charging sources. A van's `manual.upfit` (Ford's CCP2) is where the charging pair starts.
- the modules buy what those circuits need: the power module adds the inverter's DC fuse, the fuse
  block's feed fuse, the 120V breaker panel (when there are 120V branches and a source) and a
  transfer switch (when shore power and a separate inverter feed the panel; an inverter-charger has
  one inside), the solar module the controller's output fuse, and 120V outlets are GFCI receptacles
  (`fitting: 'gfci'`). The shore inlet run is 10/3. The `power-connect` step's last instruction
  lists the fuse sizes with the circuits on each, written by `compose` from `Project.circuits`. The
  AC checks `ac-breakers` and `shore-inlet` fail when a build lacks the panel or the cable.

The tests compose every module in every van and fail on any problem.

### Adding a gallery build

"Submit to the gallery" (Setup, "My builds, share and save") opens a new issue titled
"Gallery: <build name>" with the build's share link, its van, an optional credit line and two
boxes: Apache-2.0 consent and nothing private in the name. Building the URL is
`src/gallery/submit.ts`. To add one (owner, or a task the owner starts):

1. Check both boxes are ticked. The credit is a first name or handle, only if they wrote one; never an email.
2. Get the recipe JSON: open the share link, then "Copy as JSON" on Setup (on the preview, or after
   "Use this build"). Or decode it in code: `decodeShare('#share/…')` from `src/engine/share.ts`.
3. Write `src/gallery/<id>.ts` exporting a `GalleryBuild`: `{ id, recipe, credit?, note?, added }`.
   The id is lowercase letters, digits and dashes and not a sample's id; use it as `recipe.id` too.
   Give the recipe a `blurb`, drop `done`, `swaps` and `calendar`, and set `added` to today (`YYYY-MM-DD`).
4. List it in `GALLERY` in `src/gallery/index.ts`, newest first.
5. `npm test`: `gallery.test.ts` checks it like a share link and composes it on its van.
6. Open a PR; once merged, close the issue with a link to it.

## Tracking purchases

`data/catalog.csv` holds the prices and links. Keep the column names; the app reads them by header.
When you buy something, add a row to `data/purchases.csv` with its `Id`, `bought` and what you
paid. The Budget page updates on save.

On Budget, "Download CSV" and "Download shopping list" save your purchases or the list as a spreadsheet
file, and "Import CSV" reads one back. The old `Id,Status,Actual USD,Notes` file still imports: its
`bought` rows become purchases.

## Safety rules built into the design

The rope only moves the bunk. When anyone is on it, the bunk sits on the 2x4 rests. When it is
parked high, steel pegs through the posts hold it. Nothing printed and nothing roped ever carries a
person. The only holes through the floor are the four post feet and the drain, and each is checked
from underneath before drilling.

## Contributing

Issues and pull requests are welcome. Pull requests from people are reviewed and merged by hand;
only pull requests that mergecrew's GitHub App opens from a branch in this repository merge
themselves once `ci` passes.

## Disclaimer

This is a hobby project, provided as is, with no warranty (see the license). It is not
professional electrical, structural, gas, plumbing or vehicle advice, and it does not check local
codes, vehicle weight ratings or the manufacturer's body builder rules. Store links are plain links
with no affiliate tags; nobody here is paid by any store.

## License

[Apache 2.0](LICENSE).
