# Tasks: finishes, the finished van, and sharing a whole build

The work for [finishes-and-finished-van.md](finishes-and-finished-van.md) (the spec) and
[ADR-0015](../adrs/0015-finishes-finished-van-and-share-v2.md), in dependency order. Each task is
one PR, mergeable on its own, and leaves `main` working. Section numbers (§) point at the spec.
AE-xx tasks are in PR #45 ([accounts-and-explore-tasks.md](accounts-and-explore-tasks.md)).

**Rules for every task:**

- Follow the spec's ids, shapes and budgets. If one is wrong, change the spec in the same PR and
  say why.
- Never invent a number, price, URL or paint code. Sourced numbers are `NumDef` with `source` and
  `ref` (ADR-0010); prices follow ADR-0008 (`Price Status`, `Checked`, several options, best value
  first, preferred stores first).
- Never hard-code a dimension in a view or page (CLAUDE.md). Camera spots, the exterior and the
  walk bounds come from the project.
- No build contents in analytics (§10). Every new event gets its README "Analytics" row in the
  same PR.
- `npm test`, `npm run typecheck` and `npm run build` pass. `src/engine/compose.test.ts` stays green.
- After any change to a page or view, run `npm run shots` and look at the PNGs: labels must not
  overlap linework or each other, and the 3D must show what the step or spot says. Retake a blank
  WebGL frame before debugging it (CLAUDE.md). Attach the shots that changed to the PR.
- mergecrew branches never edit `docs/BACKLOG.md`; put follow-ups in the PR description.
- README: update "How it is built", "Pages" and the shared-id lists as each task adds things.

| Id | Title | Depends on | Phase |
|---|---|---|---|
| FV-01 | Finish groups, materials and `Recipe.finishes` | — | 1 |
| FV-02 | Modules tag their parts with finish groups | FV-01 | 1 |
| FV-03 | Transit paint list and the exterior block in van profiles | FV-01 | 1 |
| FV-04 | Finishes in the shopping list, budget and steps | FV-02 | 1 |
| FV-05 | "Colors and finishes" on Setup; finish in the click panel | FV-03, FV-04 | 1 |
| FV-06 | Share link v2 and recipe migration | FV-01 (FV-03 for exterior codes) | 1 |
| FV-07 | `finishedParts`, finish materials and batching (pure) | FV-02 | 2 |
| FV-08 | Procedural exterior shell | FV-03 | 2 |
| FV-09 | The Van page: finished view, spots, click panel | FV-05, FV-07, FV-08 | 2 |
| FV-10 | Shared links open into the Van page | FV-06, FV-09 (AE-12 optional) | 2 |
| FV-11 | Phone pass: stats, budgets, touch | FV-09 | 2 |
| FV-12 | Moving parts: drawers, doors, TV, van doors | FV-09 | 3 |
| FV-13 | Walk-through mode | FV-09 | 3 |
| FV-14 | Saved builds keep finishes (server) | FV-06, AE-05 | 4 |
| FV-15 | CC0 textures and a "Simple colors" switch | FV-11 | 4 |
| FV-16 | Laminate, vinyl wrap, carpet liner, fabric | FV-04 | 4 |
| FV-17 | Sprinter and ProMaster: paints and body numbers | FV-03, FV-08 | 4 |
| FV-18 | Social preview images for public builds (optional) | FV-09, AE-06, AE-07, AE-11, AE-14 | 5 |

FV-03 can run alongside FV-02. FV-06 can start once FV-01 is in. FV-07 and FV-08 can run in
parallel. FV-12 and FV-13 can run in parallel. FV-14 can merge any time after AE-05 and FV-06, and
must merge before AE-11 reaches production, or saved builds lose their finishes (§9.5).

---

## FV-01: Finish groups, materials and `Recipe.finishes`

**Depends on:** nothing.

**May touch:** `src/engine/types.ts`, `src/engine/compose.ts` (`sanitizeRecipe` only),
`src/finishes/materials.ts` (new), `src/finishes/palette.ts` (new), `src/finishes/resolve.ts` (new),
`src/finishes/index.ts` (new), `src/finishes/finishes.test.ts` (new), `README.md` (How it is
built, the finish group list).

**Acceptance:**

- `FINISH_GROUPS` and `FinishGroupId` in `types.ts` exactly as spec §4.3. `Solid.finish?`,
  `Surface.finish?`, `Recipe.finishes?: Record<string, string>`, `Contribution.finishDefaults?`.
  `Motion` is **not** added yet (FV-12).
- `src/finishes/materials.ts`: `MATERIALS` with the first-release ids (§4.1: `factory`, `paint`,
  `stain`, `clear`, `natural`, `vinyl-plank`, `metal`), each with `fits: FinishGroupId[]`, a
  default color, and render hints `{ roughness, metalness }`. Buying data comes in FV-04; leave the
  field typed and empty.
- `src/finishes/palette.ts`: generic interior swatches and stain tones (§4.2), id, name, hex. No
  brand color names.
- `resolveFinish({ recipe, part, group, moduleDefaults, paints? })` returns `{ material, color,
  hex, from: 'part' | 'group' | 'module' | 'default' }` following §4.3 steps 1–4, plus
  `invalid: string[]` keys it ignored.
- `parseFinish('paint/#2f4f4f')` and `formatFinish` round-trip; a color is a `#rrggbb` hex, a
  palette id, a catalog id, or a paint code; anything else is invalid.
- `sanitizeRecipe` keeps `finishes` as a string map (the existing `strings()` helper), drops
  non-strings, and caps it at 300 entries. A recipe without `finishes` comes back without the key
  or with `{}`; both work everywhere.
- No visible change anywhere in the app.

**Tests** (`src/finishes/finishes.test.ts`):

- Part override beats group, group beats module default, module default beats material default.
- A material that doesn't fit the group (`paint` on `floor`) is ignored and reported in `invalid`.
- `#GGGGGG`, `#fff`, `javascript:`, a 200-character color and an unknown palette id are invalid.
- An `exterior` code not in the given paint list is invalid; with an empty list, any code is invalid.
- `sanitizeRecipe` keeps a valid `finishes` map, drops a number value, and drops entries past 300.
- Every sample in `RECIPES` still sanitizes to itself plus an empty or missing `finishes`.

**Verify:** `npm test`, `npm run typecheck`. No shots needed (no UI change).

---

## FV-02: Modules tag their parts with finish groups

**Depends on:** FV-01.

**May touch:** `src/modules/*.ts` (add `finish` to solids and surfaces, `finishDefaults`), 
`src/engine/geom.ts` (let `boxes().as()` carry `finish`), `src/engine/compose.ts` (collect
`finishDefaults` per module onto `Project`), `src/engine/compose.test.ts`, `README.md` (Add a
module: "tag visible parts with a finish group").

**Acceptance:**

- Every part listed in spec §4 table carries its group. `boxes().as({ finish })` sets it for the
  boxes that follow, like `layer` and `until` today.
- Surfaces `wall-panel` → `walls`, `ceiling-panel` → `ceiling`.
- `Project` gains `finishDefaults: Map<moduleId, Partial<Record<FinishGroupId, string>>>`.
- Module defaults reproduce today's look as closely as the materials allow: wood groups `clear`,
  the floor `vinyl-plank/vinyl`, hardware `metal` with the default items. `fabric` isn't in the
  first release, so mattresses and upholstery default to `natural` with a display color only
  (spec §4.1).
- No change to steps, BOM, checks or the Build page's look.

**Tests** (`compose.test.ts`, new `describe('finish groups')`):

- For every sample recipe and for every module in every van: every solid visible at the last step
  with the walls closed, except kinds `mark`, `deadener`, `foam`, `insul`, `steel`, `future`, and
  except an explicit allow-list of appliance and structure parts (`fridge-unit`, `tv`, `tv-mount`,
  `heater*`, `battery*`, `guide`, `post-foot`, `plate`, `blocks`, tanks, ...), has a `finish`.
  The allow-list lives in the test with a one-line reason per entry.
- Every `finish` value is in `FINISH_GROUPS`.
- The family build's `bom`, `steps` and `checks` are unchanged (snapshot of ids and totals before
  and after).

**Verify:** `npm test`. `npm run shots`: Build page shots must be pixel-identical in content
(nothing visible changes).

---

## FV-03: Transit paint list and the exterior block in van profiles

**Depends on:** FV-01.

**May touch:** `src/vans/paints/ford-transit.ts` (new), `src/vans/paints/index.ts` (new),
`src/engine/types.ts` (`Paint`, `VanProfile.paints?`, `VanProfile.exterior?`, `ExteriorKey`),
`src/vans/transit-*.ts` (point at the paint list; add `exterior`), `src/vans/index.test.ts`,
`src/engine/vanSources.ts` and `src/engine/vanSources.test.ts` (count exterior numbers too),
`src/pages/SourcesPage.tsx` (list exterior numbers and paint sources), `docs/vans/transit-ford-manuals.md`
or a new `docs/vans/transit-exterior.md`, `README.md` (Add a van).

**Acceptance:**

- `FORD_TRANSIT_PAINTS` holds exactly the rows of spec §6.3, Oxford White first, each with
  `code`, `name`, `years`, `ref` (the order guide URL for the newest year that lists it; the paint
  supplier URL only for the four 2020 codes), `hex`, `hexSource: 'estimate'`.
- Every Transit profile (`transit-130-lr`, `transit-130-mr`, `transit-148-lr`, `transit-148-mr`,
  `transit-148-hr`, `transit-148el-hr`, `transit-trail-148-hr`) has `paints` and an `exterior` block
  (spec §6.2). Values come from Ford documents already cited in `docs/vans/transit-lineup.md` and
  `transit-ford-manuals.md` where they exist (`spec` with `ref`); the cab-shape numbers are
  `estimate` with a note saying they are drawn from photos. Where sources disagree, the doc says
  which one the profile uses and why (ADR-0010).
- `EXTERIOR_PARAMS` (`exterior.windows`, `exterior.wheels`, choice defs) in
  `src/vans/paints/index.ts` or a new `src/vans/exterior.ts`, read with `valuesFor('exterior', ...)`.
- The Sources page lists each van's exterior numbers and paint list with links, and still counts
  estimates.
- `resolveFinish` for `exterior` validates codes against the van's list (wired through the
  `paints` argument from FV-01).

**Tests:**

- Every paint in every list has a non-empty code, name, `ref` starting with `https://`, years in
  order, and a `#rrggbb` hex. Codes are unique within a list.
- Every `exterior` value with `source: 'spec'` has a `ref` (extend the existing van source test).
- For every Transit profile, the rear axle (`wellStart + wellLength / 2`) plus `rearOverhang` is
  less than `lengthOverall`, and `heightOverall` is more than `heightBare + floorAboveGround`.
- Switching a recipe from a Transit to a ProMaster drops an `exterior` code (resolve reports it
  invalid).

**Verify:** `npm test`. `npm run shots`: check `sources.png` lists the paints legibly.

---

## FV-04: Finishes in the shopping list, budget and steps

**Depends on:** FV-02.

**May touch:** `src/engine/finishes.ts` (new), `src/engine/finishes.test.ts` (new),
`src/engine/compose.ts` (call `applyFinishes`; add `Project.finishes`), `src/finishes/materials.ts`
(buying data and sourced coverage), `data/catalog-finish.csv` (new), `data/catalog.csv` (only the
`finish` row, if it moves), `src/modules/galley.ts`, `bunk.ts`, `platform.ts` (drop the fixed
`finish` lot; reword "cut" lines when `finish-parts` exists), `src/modules/floor.ts` (vinyl as a
product finish), `src/engine/describe.ts` (`finish` on the result), `src/tools/index.ts` and
`data/catalog-tools-*.csv` (roller, brushes, sander if missing), `README.md` (shared step ids:
`wall-finish`, `finish-parts`, `finish-touchup`).

**Acceptance:**

- `applyFinishes` runs after `settle` and before step sorting, as spec §5 says, and does steps 1–7.
- Area rules as §5 step 1. Coverage, coats and waste per material are `NumDef` with sources. For
  `paint`, `stain`, `clear`: read coverage from the default catalog item's product page or label
  and cite it; if not found, `estimate` with a note, and say so in the PR.
- `data/catalog-finish.csv` uses the shared header. At least: interior latex paint (quart and
  gallon), primer (quart and gallon), wood stain (quart), water-based polyurethane (quart; the
  existing `finish` row's product), each in a `Group` with two or more buying options from
  preferred stores, best value as the default. Every row has `Price Status` and `Checked`.
- Quantities round up to whole units; a gallon replaces four quarts when it is cheaper.
- `wall-finish`, `finish-parts`, `finish-touchup` exactly as the §5 table, added only when needed,
  with `tools`, `hours`, plain step text with inches as shop fractions, and `show` tokens that
  point at the parts they finish (`cabinet*`-style prefixes are fine).
- Galley, bunk and platform no longer add `{ item: 'finish', qty: 1 }`. Module steps that cut
  parts say "cut (or use the parts cut in Finish the parts)" when `finish-parts` exists, or the
  step text is otherwise made consistent; every `show` token still resolves.
- A product finish (`vinyl-plank/<catalog id>`, `metal/<catalog id>`, a countertop species) acts
  as a swap of the module's item in the same `Group`; the finish wins over `recipe.swaps`.
- `describe(project, id)` returns `finish: { group, material, color, label }` and the finish's
  lines for a tagged part.
- The family build with every group on `clear`: the PR states the total before and after and
  explains any difference larger than $25.

**Tests** (`src/engine/finishes.test.ts`):

- Area of a 24" x 30" x 3/4" panel counts both faces and edges; a wall ribbon's area matches a
  hand calculation within 1%.
- Painting `cabinet-fronts` in the family build adds paint and primer lines with quantities that
  match area × coats ÷ coverage, rounded up.
- `wall-finish` comes after `ceiling-panels` and before every furniture step; `finish-parts` comes
  before every furniture step that builds a tagged part; `finish-touchup` before `mattresses`.
  With every group `natural`, none of the three steps exists and no finish line is bought.
- A `vinyl-plank` finish naming another `vinyl-floor` item prices that item; one naming an item
  from another group is ignored (like `swapItem`).
- `compose.test.ts` still passes for every module in every van with a random valid finish per
  group (seeded).

**Verify:** `npm test`. `npm run shots`: `budget.png` shows the new lines under their steps without
overlap; a Build shot of `wall-finish` (`b-wallfinish=build/wall-finish/aisle`, added to
`scripts/shots.sh`) shows the panels outlined.

---

## FV-05: "Colors and finishes" on Setup; finish in the click panel

**Depends on:** FV-03, FV-04.

**May touch:** `src/components/FinishPicker.tsx` (new), `src/pages/SetupPage.tsx` (one `FoldDef`,
about 10 lines), `src/components/whatIf.ts` (price change per material), `src/pages/BuildPage.tsx`
(click panel shows the finish), `src/pages/PartsPage.tsx` (a finish column), `src/analytics.ts`
(no change expected), `src/styles.css`, `README.md` (Pages, Analytics: `finish_changed`).

**Acceptance:**

- A "Colors and finishes" fold after the module groups, spec §11: one row per group that has parts
  in this build, a material select (only materials that fit), swatches, a color input, and the
  price change next to each material. The exterior row is a select of the van's paints showing
  name, code and years, with "approximate color" next to the swatch; with an empty list it says
  "No maker colors for this van yet".
- "Per part": overrides listed with the part name (`describe` title) and a remove button.
- Read-only (`readOnly`) disables every control, like the rest of Setup.
- The Build page's click panel shows the part's finish line ("Doors and drawer fronts: paint,
  Navy") and the finish's buy links (`LineRow`).
- `finish_changed` sends only `group` and `material`.

**Tests:**

- A component or pure-helper test: picking a material writes `finishes[group]`; picking a color
  keeps the material; "remove" deletes the part key; a read-only picker writes nothing.
- An analytics test: `finish_changed` params are exactly `{ group, material }` and never carry `#`.

**Verify:** `npm run shots`: `setup.png` with the fold open (add a `setup-finishes` shot opening it
through the fold's stored key or a hash), at 1400 px and 390 px. Swatches and labels must not
overlap; the paint select must be readable.

---

## FV-06: Share link v2 and recipe migration

**Depends on:** FV-01 (FV-03 for exterior code checks; without it, exterior codes are kept as
strings and checked later by `resolveFinish`).

**May touch:** `src/engine/share.ts`, `src/engine/share.test.ts`, `src/engine/migrate.ts` (new),
`src/engine/migrate.test.ts` (new), `src/engine/compose.ts` (`sanitizeRecipe` calls `migrate`),
`src/engine/validate.ts` (only if AE-05 is merged: same checks), `src/pages/SetupPage.tsx` (share
fold: "Include my progress", the long-link notice, guide text), `src/App.tsx` (the "colors not
available" notice), `src/analytics.ts` and `src/analytics.test.ts` (`share` gets `progress`),
`README.md` (Analytics row).

**Acceptance:**

- `shareHash(recipe, { progress })` writes `v: 2` with `swaps`, `finishes` and, only when
  `progress` is true, `done`; empty maps and arrays are left out.
- `decodeShare` accepts v1 exactly as today (same error texts) and v2. v2 checks: `swaps` keys
  and values are catalog ids (unknown ones dropped), `finishes` entries go through FV-01's
  validation (invalid ones dropped and counted), `done` is an array of step-id strings (at most
  500). A `v` above 2 fails with "This link was made by a newer version of the workbench. Reload
  the page."
- `Decoded` gains `dropped: number`; `App.tsx` shows "N colors in this build aren't available
  here, so they use the defaults." when it is above 0.
- `src/engine/migrate.ts` exports `migrate(raw)`, used by `sanitizeRecipe` and `decodeShare`
  (and `checkRecipe` if it exists), turning a v1-shaped recipe into the current shape. It is the
  one place later format changes go.
- `MAX_PAYLOAD` stays 16,000. Setup shows the long-link notice past 8,000 characters and disables
  "Copy share link" past 16,000, with the text from spec §9.2.
- The share fold's guide no longer says swaps are left out, and says progress is included only if
  ticked.
- `cleanUrl` of a v2 link gives `#setup` (and, after FV-10, `#van`).

**Tests:**

- **Frozen v1 fixtures:** three real v1 hashes generated from today's `main` for the family,
  bare-bones and couple samples, pasted as string constants. Each decodes to the same recipe as
  today. Never regenerate these.
- v2 round-trip for every sample with random valid finishes and swaps: decode(encode(r)) equals r
  (with `done` empty unless `progress`).
- `progress: false` leaves `done` out; `true` keeps it.
- Unknown finish and swap entries are dropped and counted; an unknown module is still fatal.
- `v: 3` fails with the newer-version message.
- The family build with 11 finishes, 20 overrides, 30 swaps and all steps done stays under 8,000
  characters (spec §9.2 measured 4,528).

**Verify:** `npm test`. Manually: copy a link on Setup with finishes, open it in a private window,
check the colors in the Setup fold. `npm run shots`: `setup.png` share fold with the checkbox.

---

## FV-07: `finishedParts`, finish materials and batching (pure)

**Depends on:** FV-02.

**May touch:** `src/engine/finished.ts` (new), `src/engine/finished.test.ts` (new),
`src/scene/materials.ts` (new: finish → `MeshStandardMaterial` / `MeshPhysicalMaterial` params),
`src/scene/batch.ts` (new), `src/scene/batch.test.ts` (new), `src/pages/BuildPage.tsx` (use
`finishedParts` for its last-step rule only if that is a pure refactor with identical output).

**Acceptance:**

- `finishedParts(project)` returns the solids, surfaces and wire ends visible after the last step
  with the walls closed (spec §8.2), excluding `mark`, `deadener`, `foam`, `insul`, `steel` kinds,
  runs, and `layer` parts covered by panels.
- `materialFor(resolved)` gives color, roughness, metalness (and clearcoat for `factory`), with no
  dependency on CSS variables.
- `batches(parts, finishes)` groups static boxes by material key into instance lists (position,
  scale, part id per instance), and lists separately what has to be drawn alone (surfaces, and
  later `motion` parts).
- No React in these files except `materials.ts` importing three types.

**Tests:**

- For every sample: no part of an excluded kind; every part in the result is visible at the last
  step on the Build page's rule (compare against the existing filter logic).
- Batch count for every sample is at most 40, and the family build's static draw calls are at
  most 60 including surfaces (spec §8.7 leaves the rest for the exterior and moving parts).
- Instance → part id mapping is complete and unique per instance.

**Verify:** `npm test`, `npm run typecheck`.

---

## FV-08: Procedural exterior shell

**Depends on:** FV-03.

**May touch:** `src/scene/exterior.ts` (new, pure geometry), `src/scene/exterior.test.ts` (new),
`src/scene/Exterior.tsx` (new component), `src/model/derive.ts` (only to expose what the shell needs
from `Geo`, no behavior change).

**Acceptance:**

- `exteriorGeometry(geo, exterior, options)` returns named pieces (`body`, `glass`, `tires`, `rims`,
  `trim`, `lights`, `rearDoorL`, `rearDoorR`, `slider`, `frontDoorL`, `frontDoorR`) as
  `BufferGeometry`, built as spec §8.3 says: the body follows `g.halfAt` pushed out by
  `wallCavity` and the skin; wheels at the rear axle (`wellStart + wellLength / 2`) and
  `wheelbaseActual` ahead; doors at `slideRear`, `slideWidth` and the rear opening.
- `exterior.windows` and `exterior.wheels` change glass and rims.
- With no `exterior` block, a plain box body from the interior numbers.
- No logos, badges or maker grille shapes.
- `<Exterior>` renders the pieces with one material each (paint from the resolved `exterior`
  finish), and a `cutaway` prop that hides the side facing the camera.

**Tests:**

- Total triangles at most 8,000 and pieces at most 8 materials for every van in `VANS`.
- The body's bounding box contains every solid of every sample recipe composed on that van.
- Rear wheel center within 1" of the wheel tub center in `d`; tire bottom at ground (0 at
  `-floorAboveGround`).
- Slider opening edges within 1" of `slideRear` and `slideRear + slideWidth` (or wherever the
  profile puts it).
- Same input, same output (deterministic), so screenshots are stable.

**Verify:** `npm test`. A temporary dev-only route is not needed: FV-09 shows it. If you want a
look before FV-09, add a `b-exterior` Build-page shot behind a `?exterior=1` dev flag and remove it
in the same PR.

---

## FV-09: The Van page: finished view, spots, click panel

**Depends on:** FV-05, FV-07, FV-08.

**May touch:** `src/pages/VanPage.tsx` (new, lazy), `src/scene/Finished.tsx` (new),
`src/engine/spots.ts` (new), `src/engine/spots.test.ts` (new), `src/App.tsx` (`PAGES`, `fromHash`,
lazy import, render), `src/pages/BuildPage.tsx` ("See it finished" on the last step),
`src/analytics.ts` and `src/analytics.test.ts` (`van` page; `#van/<spot>/<part>` cleans to `#van`;
`van_view_opened`, `van_spot`), `src/styles.css`, `scripts/shots.sh` (Van shots), `README.md`
(Pages, Analytics).

**Acceptance:**

- `#van/<spot>/<part>`; the page is a lazy chunk like Build.
- Renders `finishedParts` through `batches` (instanced) plus surfaces and `<Exterior>` in its
  paint, real colors independent of dark mode, no `Edges` except on the hovered or selected part,
  a ground plane and a blob shadow, `RoomEnvironment` reflections (no network fetch).
- `spots(project)` per spec §8.4, computed from `layout(project)`, `g.zone` and `g.shell`; only
  spots that exist in this build are offered; eye heights are `design` constants in `spots.ts`.
- Spots bar; OrbitControls; when the camera is inside the body the whole body draws, outside the
  near side is cut away.
- Click a part: the Build page's panel content (name, finish, size, step, priced lines with store
  links, swap when not read-only), plus "Change finish" writing a part override.
- The bunk slider works as on the Build page (recompose with `t`).
- `<Canvas frameloop="demand" dpr={[1, 2]}>`.

**Tests:**

- `spots.test.ts`: for every sample, every eye is inside the shell, above the floor, below the
  ceiling, outside every solid; `galley` exists only with a galley; `bunk` only with a bunk.
- `analytics.test.ts`: `cleanUrl('https://claudedvan.com/#van/galley/galley-door')` is
  `https://claudedvan.com/#van`; `routeOf` gives `{ page: 'van' }`.
- `fromHash` mapping for `van` (export or test a small pure helper).

**Verify:** `npm run shots` adds `v-outside`, `v-rear`, `v-slider`, `v-bed`, `v-bench`, `v-galley`,
`v-top` through `scripts/shot3d.mjs` at 1600 x 1000. Look at each: the spot shows what its name
says, nothing important is hidden behind the near wall, the selected-part panel doesn't cover the
van, labels are readable. Retake blank frames.

---

## FV-10: Shared links open into the Van page

**Depends on:** FV-06, FV-09. Uses AE-12's `#open/<id>` and "Save a copy to my builds" if merged;
otherwise only `#share/`.

**May touch:** `src/App.tsx` (where a share opens, the banner), `src/analytics.ts` and
`src/analytics.test.ts`, `src/styles.css`, `README.md` (Pages: share links).

**Acceptance:**

- `#share/…` (and `#open/<id>` when AE-12 is in) opens the Van page at `outside` with the
  read-only banner; the hash is replaced with `#van` (today: `#setup`), like `clearShareHash`.
- The banner adds "See the steps" (goes to `#build`), keeps "Use this build" (with its confirm)
  and "Back to my build", and "Save a copy to my builds" when AE-12 provides it.
- Read-only on the Van page: no "Change finish", no swaps; spots, orbit, slider, opening drawers
  (after FV-12) and walk (after FV-13) still work.
- `van_view_opened` with `from: 'share'` or `'open'`. `shared_build_opened` unchanged.

**Tests:**

- `fromHash`/share-routing helper: a share hash maps to the `van` page; a bad share hash keeps the
  error notice and leaves the local build untouched.
- `cleanUrl` of a v2 share hash is `#van` after the replace, never the payload.

**Verify:** `npm run shots` with a share link (add `v-shared=share/<fixture payload>` using one of
FV-06's frozen fixtures upgraded to v2): the banner and the van are both visible at 1400 px and
390 px. Manually open a link in a private window.

---

## FV-11: Phone pass: stats, budgets, touch

**Depends on:** FV-09.

**May touch:** `src/pages/VanPage.tsx`, `src/scene/Finished.tsx`, `scripts/shot3d.mjs` (print
stats; a `SIZE` per shot), `scripts/shots.sh` (phone-size Van shots), `src/styles.css`.

**Acceptance:**

- In dev only (`import.meta.env.DEV`), the page sets `window.__vanStats = { calls, triangles }`
  from `gl.info.render` after a frame. `shot3d.mjs` prints them next to each Van shot.
- The family build at 390 x 844 is within spec §8.7: at most 150 draw calls and 150,000
  triangles. If not, the PR fixes it (merge more, drop segments) rather than raising the budget.
- Spots bar and panel fit a phone: the panel becomes a bottom sheet under 640 px, the spots bar
  scrolls sideways, touch orbit and pinch zoom work, no hover-only information.
- First frame on the family build within 3 s in Chrome DevTools with 4x CPU slowdown and "Fast
  4G": measured once and written in the PR (not a CI check).

**Tests:** none new in CI beyond FV-07's batch count; the stats are checked by `npm run shots`.

**Verify:** `SIZE=390x844 npm run shots` for the Van shots; paste the printed stats into the PR.
Look at each phone shot for overlapping controls.

---

## FV-12: Moving parts: drawers, doors, TV, van doors

**Depends on:** FV-09.

**May touch:** `src/engine/types.ts` (`Motion`, `Solid.motion`), `src/engine/geom.ts`,
`src/modules/galley.ts`, `storage.ts`, `underbed.ts`, `media.ts` (set `motion`), `src/scene/Finished.tsx`
(animate groups), `src/scene/Exterior.tsx` (door pieces), `src/scene/batch.ts` (moving parts drawn
alone), `src/engine/compose.test.ts`, `src/pages/VanPage.tsx` ("Open all"), `README.md`
(Analytics: `part_opened`).

**Acceptance:**

- `Motion` as spec §8.5. Galley drawers and doors, overhead cabinet doors, under-bed drawers and
  slab, and the TV get one, each drawer box with its front in one `group` (e.g. `galley-drawer-3`).
- Click a moving part to open or close its group, eased over about 400 ms, with `frameloop`
  invalidation (no constant loop). "Open all" / "Close all".
- The TV is drawn folded up when closed and flips down when opened (today it is always down).
- Rear doors and the sliding door open from the `rear` and `slider` spots and on click.
- The Build page is unchanged: it still uses `open` and recomposes.
- `part_opened` with `kind` only.

**Tests:**

- For every sample: every `motion.group` has at least one part; every slide stays inside the van's
  width plus 30" (into the aisle or out the rear doors); every hinge angle is between -180 and 180
  and its pivot lies on an edge of the part's box.
- A drawer's open position matches today's `open` geometry within 1" (compare with
  `compose(r, { open: true })`).

**Verify:** `npm run shots` with `v-galley-open` and `v-rear-open` (a hash flag or a spot that opens
things). The open drawers must not pass through the bed or the other wall.

---

## FV-13: Walk-through mode

**Depends on:** FV-09.

**May touch:** `src/scene/Walk.tsx` (new), `src/engine/walk.ts` (new: pure collision against
`layout(project)` footprints), `src/engine/walk.test.ts` (new), `src/pages/VanPage.tsx`,
`src/styles.css`, `README.md` (Pages, Analytics: `walk_started`).

**Acceptance:**

- Spec §8.4 "Walk": desktop drag-look plus WASD/arrows; phones drag-look plus tap-to-walk (unless
  the owner answers open question 7 otherwise).
- `step(pos, move, project)` keeps the eye inside the floor area and out of every footprint, with
  a 6" margin; eye height is the standing `design` height, lowered under the bunk.
- Esc or a button leaves walk mode back to orbit at the same spot.

**Tests:** `walk.test.ts`: walking into the galley footprint stops at its edge; walking out the
rear doors stops at `d = 0`; a path down the aisle of every sample has no stuck point.

**Verify:** `npm run shots` with `v-walk` (a hash that starts walk mode at `galley`). Manually on a
phone: tap-to-walk and drag-look.

---

## FV-14: Saved builds keep finishes (server)

**Depends on:** FV-06 and AE-05 (and AE-06 for the end-to-end test).

**May touch:** `server/src/recipe.ts`, `server/src/recipe.test.ts`, `src/engine/validate.ts`,
`src/engine/validate.test.ts`, `docs/specs/accounts-and-explore.md` (§6 step 2: add `finishes`).

**Acceptance:**

- The zod shape accepts `finishes` as spec §9.5 says, and `checkRecipe` validates it with FV-01's
  rules, dropping unknown entries (not a 422).
- `parseRecipe` runs `migrate` before sanitizing.
- The accounts spec's §6 lists `finishes`.

**Tests:**

- A recipe with finishes round-trips through `parseRecipe` with every valid entry kept.
- 301 entries, a 65-character key, or a value with a space are rejected with a path.
- A saved build created with finishes and read back (AE-06 route test) still has them.

**Verify:** root and server `npm test` (or `pnpm`, after AE-01).

---

## FV-15: CC0 textures and a "Simple colors" switch

**Depends on:** FV-11.

**May touch:** `public/textures/**` (new), `public/textures/LICENSES.md` (new),
`src/scene/materials.ts`, `src/pages/VanPage.tsx`, `scripts/shots.sh`.

**Acceptance:**

- Tiling textures for wood (birch, pine, acacia), fabric, carpet liner and the floor, from Poly
  Haven or ambientCG, CC0 only. `LICENSES.md` lists each file, its source page URL, and the license
  page URL, checked on the day.
- 512 or 1,024 px, WebP or KTX2, at most 1.5 MB in all; loaded only on the Van page, after the
  first frame.
- Color still comes from the finish: a texture modulates it (a stain over wood grain).
- "Simple colors" switch (saved in localStorage) turns textures off; phones start with it off if
  the first frame took over 3 s.

**Tests:** a test that every file under `public/textures/` is listed in `LICENSES.md` and the total
size is under 1.5 MB.

**Verify:** `npm run shots` Van shots with and without textures; `__vanStats` unchanged in draw
calls.

---

## FV-16: Laminate, vinyl wrap, carpet liner, fabric

**Depends on:** FV-04.

**May touch:** `src/finishes/materials.ts`, `src/engine/finishes.ts`, `src/engine/finishes.test.ts`,
`data/catalog-finish.csv`, `src/modules/bunk.ts`, `platform.ts` (mattress cover instruction via
`extend`), `README.md`.

**Acceptance:**

- The four materials from spec §4.1 with buying data: laminate sheets 4 x 8 ft plus contact
  cement; vinyl wrap by the roll; automotive carpet liner by the yard plus spray adhesive;
  upholstery fabric by the yard. Sheet, roll and bolt sizes are read from the catalog items and
  cited; coverage of adhesives sourced or `estimate` with a note.
- Laminate packs onto sheets with the existing `packBoards`-style packing for areas (or a simple
  area ÷ sheet × waste, stated in the PR).
- Fabric yardage packs each mattress's cover pieces across the bolt width.
- Mattress covers add one instruction to `mattresses`.
- Several buying options per item, preferred stores first.

**Tests:** fabric yards for the family mattresses match a hand layout; laminate on the family
`cabinet-fronts` buys the expected sheet count; liner on walls adds adhesive.

**Verify:** `npm test`; `npm run shots` (`budget.png`, Setup fold).

---

## FV-17: Sprinter and ProMaster: paints and body numbers

**Depends on:** FV-03, FV-08.

**May touch:** `src/vans/paints/mercedes-sprinter.ts`, `src/vans/paints/ram-promaster.ts` (new),
`src/vans/sprinter-*.ts`, `src/vans/promaster-*.ts`, `docs/vans/sprinter-*.md`,
`docs/vans/promaster-*.md`, tests as in FV-03.

**Acceptance:**

- Paint lists only from a maker's document (order guide, brochure, or the maker's configurator
  page), with codes; supplier pages only to confirm a code for a name the maker lists (spec §6.3).
  If no maker document is found, the list stays empty and the PR says what was tried.
- `exterior` blocks with sources, nose numbers as estimates.
- `exteriorGeometry` passes FV-08's tests on every Sprinter and ProMaster profile; the ProMaster's
  front-wheel-drive nose and the Sprinter's longer hood come from their own numbers, not a Transit
  copy.

**Tests:** FV-03's paint and exterior tests run over every van automatically; nothing new unless a
new rule is needed.

**Verify:** `npm test`; `npm run shots` Van page `outside` for one Sprinter and one ProMaster
sample (`couple-sprinter`, `couple-promaster`).

---

## FV-18: Social preview images for public builds (optional)

**Depends on:** FV-09, AE-06, AE-07, AE-11, AE-14. **Only if the owner says yes** (spec §13,
question 6). **Who:** mergecrew for the code; the owner for the Caddy route on the VM.

**May touch:** `server/**` (preview route, storage), `src/components/MyBuilds.tsx` (upload on
publish), `src/pages/VanPage.tsx` (offscreen render at 1200 x 630), `docs/specs/accounts-and-explore.md`
(new routes), `README.md`.

**Acceptance:**

- On "make public", the browser renders the `outside` spot at 1200 x 630 and uploads a PNG to
  `PUT /api/projects/:id/preview` (owner only, at most 300 KB, `image/png` only, re-encoded or
  checked server-side).
- `GET /b/:id` returns a small HTML page with `og:title`, `og:image`, `twitter:card` and a
  redirect to `/#open/<id>`; private or missing builds get the site's generic tags and no image.
- Unpublishing or deleting the build, or deleting the account (AE-08), deletes the image.
- Caddy routes `/b/*` to the API (owner step, written in the PR).

**Tests:** server route tests: owner-only upload, size and type limits, the HTML has the tags for a
public build and not for a private one, delete cascades.

**Verify:** server tests; after deploy, paste a `/b/<id>` link into a chat that unfurls links.
