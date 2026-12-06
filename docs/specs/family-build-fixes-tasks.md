# Tasks: family build fixes

The work for [family-build-fixes.md](family-build-fixes.md) and
[ADR-0021](../adrs/0021-family-build-fixes.md). Each task is one PR, mergeable on its own, and leaves
`main` working. Once the owner approves the plan, each task becomes a GitHub issue in a milestone
"Family build fixes", under one epic issue (label `epic`); status lives there (ADR-0016).

**Three kinds of task:**

- **(a) Bugs an agent can fix now:** FB-01, FB-02. `agent-ready` as soon as the plan is approved.
- **(b) Fixes that wait for one owner decision:** FB-06 to FB-10. `blocked` on FB-03 (the decisions)
  until the owner answers; then `agent-ready`.
- **(c) Research in Ford's and the makers' published documents:** FB-04, FB-05. The owner has no
  van yet, so nothing here is measured.

**Rules for every task:**

- **Follow the spec.** If something in it is wrong, change the spec in the same PR and say why.
- **Numbers from data.** Dimensions come from the van profile or a module option, never a view
  (CLAUDE.md). A new part's size comes from its catalog row with the URL; a guess says so.
- **New geometry gets a test.** `src/engine/compose.test.ts` (every module in every van) keeps
  passing; every sample recipe keeps passing every check.
- **After changing a view or anything drawn in 3D,** run `npm run shots`, look at the PNGs (Build at
  the steps you changed, 1400 px and phone), and put before and after in the PR.
- **Recipe changes** to `family-four-transit` update [ADR-0012](../adrs/0012-owner-family-build.md)
  in the same PR (ADR-0012 says so), and the recipe's blurb if it names what changed.
- **Checks:** `npm test`, `npm run typecheck` and `npm run build` pass, locally and in CI.
- mergecrew branches may not touch `.github/`, `scripts/deploy.sh` or `.npmrc`, and never edit
  `docs/BACKLOG.md`.

| Id | Title | Kind | Depends on | Who | Closes |
|---|---|---|---|---|---|
| FB-01 | Draw the van ahead of the build area in 3D | a | — | mergecrew | #92 |
| FB-02 | Front bathroom on the passenger side stops at the door; bench USB on the bench; fixtures-in-furniture check | a | — | mergecrew | #91 |
| FB-03 | Owner picks D1 to D6 | b | — | owner | — |
| FB-04 | Find these van dimensions in Ford's published drawings | c | — | mergecrew (research) | — |
| FB-05 | Tank arch drawings from the makers; model the arch as a profile | c | FB-04 for the tub numbers | mergecrew (research), owner if a maker must be emailed | new issue (the arch half of #89) |
| FB-06 | Power cupboard under the bed (D1) | b | FB-03 | mergecrew | #67 |
| FB-07 | Battery count in the family build (D2) | b | FB-03, FB-06 | mergecrew | #68 |
| FB-08 | Diesel heater along the van under the bench (D3) | b | FB-03 | mergecrew | #82 |
| FB-09 | Water tanks boxed in (D4) | b | FB-03 | mergecrew | #89 |
| FB-10 | Galley over the driver tank (D5, D6) | b | FB-03 | mergecrew | #90 |

**Order.** FB-01, FB-02 and FB-04 start now. After FB-03: FB-06 then FB-07 (same files); FB-08,
FB-09 and FB-10 in parallel. FB-06, FB-07, FB-09 and FB-10 all touch the `family-four-transit`
recipe and ADR-0012: keep each edit to its own lines and rebase. FB-01 edits
`src/scene/Scene.tsx`, which MW-04 (mobile web, #136) also edits: whichever lands second rebases.

When the owner picks a non-recommended option in FB-03, the agent taking the task follows the
pick: the spec section lists what each option changes. Option "keep it" closes the issue with a
comment and an ADR-0012 note instead of code.

When the last task closes, one PR changes this spec's status line (ADR-0016).

## FB-01 Draw the van ahead of the build area (#92)

Spec §7. `ShellLines` in `src/scene/Scene.tsx` draws the outline from 0 to `g.shell.length`
(111" in the Transit 148 HR). Solar panels may use `ahead` (24") more roof, and the bench and
heater are drawn ahead of 111" too.

- Continue the outline from `g.shell.length` to the furthest `d1` of any solid in the project
  (pass it in from the caller; no dimension in the view), fainter and dashed, so it reads as
  "the van continues" and not as the build area.
- Don't clip or move any panel.
- **Test:** a unit test for the helper that returns the outline's far end: family build ≥ 131"
  (bench front), a build without a bench and without solar = `shell.length`.
- **Done when:** in `npm run shots`, the Build page at the solar panels step (family build) shows the
  third panel and the rack over a drawn roof line, and the bench inside the outline; nothing
  overlaps labels.

## FB-02 Front bathroom and the bench USB (#91)

Spec §6. Files: `src/modules/bathroom.ts`, `src/modules/galley.ts`, `src/modules/seats.ts`,
`src/engine/layout.ts` (or wherever build-wide checks live, next to `doorCheck`).

1. In `place()`, when the side is passenger and the position is `front`, end the bathroom 1/2"
   short of `g.shell.slider.d0` instead of at `shell.length − 1`. Update the `POSITION` note to say
   so. Driver side unchanged.
2. Move `usb-bench` to the seats module when a seats module is in the build: beside the seat,
   reachable when belted, clear of every solid. Galley modules publish it only when there's no
   seats module, and then at a spot clear of every solid.
3. Build-wide check `fixture-clear`: fails when a wall fixture (`dc`, `ac` with a `fitting`) sits
   inside another module's solid or directly above one within 12". "Solid" means furniture: boxes of
  `future`, `ply`, `lumber`, `drawer` or `metal` at least 6" in every direction. Thin sheets (floor
  build-up, bed decks, ledgers, counter tops), mattresses, wall layers and the base module's
  reservations are skipped, or every socket by a bed or over the floor would fail. Fixtures carry the
  `module` that published them, so a module's own sockets are fine in its own boxes.
- **Tests:** `toilet-cabinet` with `side: passenger, position: front` passes `bath-slider` and
  `slider-clear` in every Transit van; `family-bath-front-transit` passes `fixture-clear`; the new
  check fails on a fixture placed inside a cabinet (unit test).
- **Done when:** every sample passes every check, and `npm run shots` of the front-bathroom build
  shows the USB beside the bench, not above the toilet.

## FB-03 Owner decisions (owner)

Answer the table in spec §8 (D1 to D6), one line each, in a comment on this issue: "all
recommended" is enough. Then move FB-06 to FB-10 from `blocked` to `agent-ready`, and file the
`needs-plan` issue for a water heater if D6 is A.

## FB-04 Find the van dimensions in Ford's drawings (research)

Spec §7a. The owner has no van yet, so nothing is measured. Look for each value in Ford's published
documents: the Body and Equipment Mounting Manual (BEMM), the body builder layout book and Ford's
dimension sheets (`docs/vans/transit-148-hr.md` lists the ones already read). Read the **cargo** van's
drawings: the owner's reference van is a T-250 High Roof cargo van.

- sliding door opening rear edge, from the inside face of the closed rear doors;
- each wheel tub: start, length, height above the steel floor, how far it stands out from the
  pillar face; and the distance between the two tubs;
- each pillar's center from the rear doors, on both walls;
- the fuel tank's outboard edge from the center line.

Each value found becomes `spec` with the document's URL (and page) in `ref`, in
`src/vans/transit-148-hr.ts`,
with `docs/vans/transit-148-hr.md` updated. A value Ford doesn't publish stays `estimate`, and its
note says it was looked for and where. The bench's legs and folded length stay with #83.

- **Done when:** every value is either `spec` with a source or `estimate` with that note, and every
  sample still passes every check (or the PR says which check changed and why).

## FB-05 Tank arch drawings (research)

Spec §4, the arch. File as its own issue when the plan is approved, so #89 can close with FB-09.

- Find the maker's drawing with the pocket profile for the NW Conversions TR-C-24 and the TORVA
  20 gal tank (length at the floor, height, length at the top, depth from the wall). A source URL
  for every number in `data/catalog-water.csv`. If none is published, the owner asks the maker.
- Model the arch in `TANK_MODELS` as that profile, and compare it in `placeTank()` with the tub
  profile from FB-04. Keep `estimate: true` until the drawing is read.
- **Test:** `water.test.ts` covers an arch that is long enough at the floor but too short at the
  top.
- **Done when:** `tank-fit-*` shows `ok` for a sourced arch over the FB-04 tub, or `fail` with the
  inches that don't fit.

## FB-06 Power cupboard under the bed (#67, D1)

Spec §1, option A; ADR-0021. Files: `src/modules/power.ts`, `src/modules/electrical.ts`,
`src/modules/underbed.ts`.

- A `lifepo4-12v` option "Batteries and inverter go: in the bay / in a cupboard under the bed".
  The bay stays the default, so other builds don't change; the family recipe sets the cupboard.
  The under-bed module (each one that has an aisle drawer or bin on the bay side) gives that space
  up as a cupboard with a vented door and publishes the cupboard's box, as it publishes `g.under`
  today. Without such an under-bed module, the option falls back to the bay and says so in a check.
- The cupboard takes the batteries on a tray, the class T fuse, switch, shunt, busbars and inverter;
  the wall bay keeps the fuse block, DC-DC charger and anything other modules add (`all.bay`).
  Pack both with `packBay` and report both in `bay-fit` (one check, two lines of detail).
- One fused 2/0 pair from the cupboard busbars to a small bay busbar, under the bed deck, between
  the beams. Add it as a run with its feet in the shopping list; never under the floor.
- Battery straps anchor to the cupboard frame, not only the floor plywood.
- Fix `bayCheck`'s detail, which always says "behind the driver-side wheel well", to name the
  real side.
- Step text: the cupboard is built with the under-bed; `power-mount` and `power-connect` describe
  both places.
- **Tests:** in the family build with the cupboard, `bay-fit` is `ok` for one and for two 300 Ah
  batteries; in every van, the option composes without problems (compose.test).
- **Done when:** the family build's `bay-fit` is `ok`, every sample passes every check, and
  `npm run shots` (Build, power steps) shows the batteries in the cupboard and the board in the bay.

## FB-07 Battery count (#68, D2)

Spec §2. Set `lifepo4-12v.count` in `family-four-transit` to the D2 pick (2 for option A), update
ADR-0012's Power row and the 300 Ah question it points to.

- **Test:** in `compose.test.ts`, the family build's `ac-battery`, `energy-day` and `energy-days`
  are `ok` (option A), or the expected warnings for B or C.
- **Done when:** the Budget page total moves by the battery's catalog price (+$812 for A), and the
  checks above match.

## FB-08 Diesel heater along the van under the bench (#82, D3)

Spec §3, option A. File: `src/modules/heat.ts`.

- Under the bench, the heater turns along the van at the bench's driver end and moves outboard
  until its three holes are at least 1" clear of every `noDrill` zone in the van's manual
  (`src/engine/manual.ts`), and clear of the bench legs. If no spot under the bench is clear, it
  stays as today and the warning stays. This works for any van with a manual.
- The warm-air end faces the rear doors; the outlet goes through the bench back. The exhaust keeps
  the driver-side exit.
- Step text keeps the underneath check (ADR-0005) and adds: check the real bench's legs before
  drilling (#83).
- For D3 = B: set `diesel-heater.where: seat` in the recipe instead, and update ADR-0012.
- **Tests:** family build `no-drill-floor` is `ok`; `heater-room` and `heater-exhaust` stay `ok`;
  `heat.test.ts` covers a van whose zone leaves no room (the heater stays put and warns).
- **Done when:** the checks above pass and `npm run shots` (Build, heater steps, under view) shows
  the heater along the van with its holes outside the zone mark.

## FB-09 Water tanks boxed in (#89, D4)

Spec §4, option A; ADR-0021. File: `src/modules/water.ts`.

- The tank is held by the wall, the under-bed carcass side, the bed ledger above (a foam shim for
  the gap) and a 2x4 end cleat at each end bolted to an M8 rivnut in the nearest pillar
  (`g.shell.pillars`), plus the maker's straps where the catalog says they come with the tank.
  Without a carcass or a bed beside it, the module adds what is missing (an inboard cleat), and
  the check says which stops it has.
- Replace `tank-straps` with `tank-restraint`: lists each stop and fails when a direction has none.
  No load claim on anything that ends in the floor plywood.
- Parts and shopping list: cleats in the cut list, M8 rivnuts, no strap coil when the maker's
  straps are used.
- **Tests:** family build `tank-restraint` is `ok`; a build with tanks and no bed lists the inboard
  cleat; `water.test.ts` covers both.
- **Done when:** every sample passes every check and `npm run shots` (Build, tanks step) shows the
  cleats and two straps per tank. Closes #89 (the arch half moved to FB-05's issue).

## FB-10 Galley over the driver tank (#90, D5, D6)

Spec §5, option A. File: `src/modules/galley.ts`.

- An option for where the counter starts: "after the tank" (today) or "over the tank, at the bed".
  Over the tank, the rear bay is a cupboard whose shelf sits 1/2" above the tank top, carried by an
  inboard end panel on the floor and a wall cleat; nothing rests on the tank. The tank's front-end
  fixtures stay reachable through its door.
- `galley-clear` no longer counts a tank under that cupboard as a clash; it still fails for
  anything else, and for a tank taller than the shelf allows.
- Family recipe: the counter from the bed to the bench (about 56"), and the stove as D5 says (the
  slab's camp stove, used on the counter, if `galley-stove` is `ok`; else `none`). D6 = A: no hot
  water module; file the `needs-plan` issue if FB-03 didn't. Update ADR-0012's Galley row.
- **Tests:** the option composes in every van (compose.test); in the family build `galley-clear`,
  `galley-aisle` and `galley-stove` (if a stove is set) are `ok`.
- **Done when:** every sample passes every check and `npm run shots` (Build, galley steps; aisle
  view) shows the counter reaching the bed with the tank inside its rear cupboard.
